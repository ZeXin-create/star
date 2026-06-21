import json
import uuid

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.auth_utils import decode_access_token
from app.database import SessionLocal
from app.models import Album, User
from app.album_access import can_access_album
from app.presence import presence_manager

router = APIRouter(tags=["presence"])


@router.websocket("/ws/albums/{album_id}/presence")
async def album_presence(websocket: WebSocket, album_id: str):
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=4401)
        return

    try:
        payload = decode_access_token(token)
        user_id = str(payload["sub"])
    except ValueError:
        await websocket.close(code=4401)
        return

    db: Session = SessionLocal()
    try:
        user = db.get(User, uuid.UUID(user_id))
        if not user:
            await websocket.close(code=4401)
            return
        album = db.get(Album, uuid.UUID(album_id))
        if not album or album.deleted_at is not None or not can_access_album(album, user):
            await websocket.close(code=4403)
            return
        nickname = user.nickname or user.email or user.username or "用户"
    finally:
        db.close()

    client_id = str(uuid.uuid4())

    await presence_manager.connect(
        album_id=album_id,
        client_id=client_id,
        websocket=websocket,
        user_id=user_id,
        nickname=nickname,
    )

    try:
        await websocket.send_text(
            json.dumps({"type": "joined", "client_id": client_id})
        )
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue
            if msg.get("type") == "page_change":
                page_index = int(msg.get("page_index", 0))
                await presence_manager.set_page(album_id, client_id, page_index)
            elif msg.get("type") == "bgm_sync":
                src = msg.get("src")
                if src is not None and not isinstance(src, str):
                    continue
                playing = bool(msg.get("playing", False))
                current_time = float(msg.get("current_time", 0))
                await presence_manager.sync_bgm(
                    album_id, client_id, src, playing, current_time
                )
            elif msg.get("type") == "bgm_request_state":
                await presence_manager.send_bgm_state(album_id, client_id)
    except WebSocketDisconnect:
        pass
    finally:
        await presence_manager.disconnect(album_id, client_id)
