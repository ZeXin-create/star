import json
import uuid
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.album_access import can_access_album, get_accessible_album, is_album_owner
from app.database import SessionLocal, get_db
from app.deps import get_current_user, get_optional_user
from app.models import Album, Photo, User
from app.mosaic_manager import mosaic_manager
from app.mosaic_render import render_mosaic_image
from app.mosaic_service import cell_to_dict, get_mosaic_state, place_photo_by_id, place_photo_on_mosaic
from app.routers.share import _get_public_album
from app.schemas import MosaicPlaceRequest, MosaicSessionOut, MosaicSettingsUpdate

router = APIRouter(tags=["mosaic"])


def _nickname_from_user(user: User | None) -> str:
    if not user:
        return "访客"
    return (user.nickname or user.username or user.email or "访客")[:24]


@router.get("/api/mosaic/albums/{album_id}")
def get_album_mosaic(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    return {"mosaic": get_mosaic_state(db, album)}


@router.put("/api/mosaic/albums/{album_id}/settings")
async def update_mosaic_settings(
    album_id: UUID,
    body: MosaicSettingsUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db, owner_only=True)

    if body.enabled is not None:
        album.mosaic_enabled = body.enabled
        if not body.enabled:
            album.mosaic_closed_at = None
    if body.close is not None:
        album.mosaic_closed_at = datetime.utcnow() if body.close else None

    db.commit()
    db.refresh(album)
    return {"mosaic": get_mosaic_state(db, album)}


@router.post("/api/mosaic/albums/{album_id}/place")
async def place_mosaic_cell(
    album_id: UUID,
    body: MosaicPlaceRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    cell = await place_photo_by_id(
        db,
        album,
        body.photo_id,
        user,
        r=body.r,
        g=body.g,
        b=body.b,
    )
    db.refresh(album)
    return {"cell": cell_to_dict(cell), "mosaic": get_mosaic_state(db, album)}


@router.post("/api/mosaic/albums/{album_id}/backfill")
async def backfill_mosaic(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Place all existing photos that are not yet on the mosaic canvas."""
    album = get_accessible_album(album_id, user, db)
    if not album.mosaic_enabled:
        raise HTTPException(status_code=400, detail="请先开启星空拼图")

    photos = (
        db.query(Photo)
        .filter(Photo.album_id == album.id)
        .order_by(Photo.order_index.asc())
        .all()
    )
    placed = 0
    for photo in photos:
        try:
            cell = await place_photo_on_mosaic(db, album, photo, user)
            if cell:
                placed += 1
        except HTTPException as exc:
            if exc.status_code == 400 and "已满" in str(exc.detail):
                break
            raise

    db.refresh(album)
    return {"placed": placed, "mosaic": get_mosaic_state(db, album)}


@router.post("/api/mosaic/albums/{album_id}/export")
def export_mosaic_image(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    url = render_mosaic_image(album.id, db)
    if not url:
        raise HTTPException(status_code=400, detail="暂无星星可导出")
    album.mosaic_image_url = url
    db.commit()
    return {"image_url": url, "mosaic": get_mosaic_state(db, album)}


@router.get("/api/share/{share_id}/mosaic")
def get_shared_mosaic(share_id: str, db: Session = Depends(get_db)):
    album = _get_public_album(share_id, db)
    if not album.mosaic_enabled:
        raise HTTPException(status_code=404, detail="该相册未开启星空拼图")
    return {"mosaic": get_mosaic_state(db, album)}


@router.websocket("/ws/mosaic/{album_id}")
async def mosaic_websocket(websocket: WebSocket, album_id: UUID):
    db = SessionLocal()
    client_id = str(uuid.uuid4())
    try:
        token = websocket.query_params.get("token")
        user: User | None = None
        if token:
            from app.auth_utils import decode_access_token

            try:
                payload = decode_access_token(token)
                sub = payload.get("sub")
                if sub:
                    user = db.get(User, UUID(str(sub)))
            except ValueError:
                pass

        album = db.get(Album, album_id)
        if not album or album.deleted_at is not None:
            await websocket.close(code=4404)
            return

        share_id = websocket.query_params.get("share_id")
        if user and can_access_album(album, user):
            pass
        elif share_id and album.share_id == share_id and album.is_public and album.mosaic_enabled:
            pass
        else:
            await websocket.close(code=4403)
            return

        await mosaic_manager.connect(album_id, client_id, websocket)
        state = get_mosaic_state(db, album)
        await mosaic_manager.send_snapshot(websocket, {"mosaic": state}, client_id)

        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue
            if msg.get("type") == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))
    except WebSocketDisconnect:
        pass
    finally:
        await mosaic_manager.disconnect(album_id, client_id)
        db.close()
