from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.album_access import get_accessible_album
from app.database import get_db
from app.deps import get_current_user
from app.models import User
from app.schemas import StarCompanionActivity, StarCompanionOut
from app.star_companion import get_companion, record_activity

router = APIRouter(prefix="/api/albums", tags=["companion"])


@router.get("/{album_id}/companion", response_model=StarCompanionOut)
def read_companion(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    if not album.partner_user_id:
        raise HTTPException(status_code=400, detail="需要绑定情侣后才能养成星伴")
    return get_companion(db, album, user)


@router.post("/{album_id}/companion/activity", response_model=StarCompanionOut)
def post_companion_activity(
    album_id: UUID,
    body: StarCompanionActivity,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    if not album.partner_user_id:
        raise HTTPException(status_code=400, detail="需要绑定情侣后才能养成星伴")
    try:
        return record_activity(db, album, user, body.activity)
    except ValueError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
