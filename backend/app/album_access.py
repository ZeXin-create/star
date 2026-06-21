import uuid

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import Album, User

PREMIUM_THEMES = {"aurora", "divine"}


def user_is_paid(user: User) -> bool:
    return bool(user.is_paid)


def can_access_album(album: Album, user: User) -> bool:
    if album.user_id == user.id:
        return True
    if album.partner_user_id and album.partner_user_id == user.id:
        return True
    return False


def is_album_owner(album: Album, user: User) -> bool:
    return album.user_id == user.id


def get_accessible_album(
    album_id: uuid.UUID, user: User, db: Session, *, owner_only: bool = False
) -> Album:
    album = (
        db.query(Album)
        .filter(Album.id == album_id, Album.deleted_at.is_(None))
        .first()
    )
    if not album:
        raise HTTPException(status_code=404, detail="相册不存在")

    if owner_only:
        if album.user_id != user.id:
            raise HTTPException(status_code=404, detail="相册不存在")
    elif not can_access_album(album, user):
        raise HTTPException(status_code=403, detail="无权访问此相册，伴侣关系可能已解除")

    return album


def require_premium(user: User, feature: str) -> None:
    if not user_is_paid(user):
        raise HTTPException(status_code=403, detail=f"{feature} 为会员专属功能")
