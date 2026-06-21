from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.album_access import get_accessible_album
from app.database import get_db
from app.deps import get_current_user
from app.models import Album, DiaryEntry, Photo, User
from app.schemas import DiaryEntryCreate, DiaryEntryOut, DiaryEntryUpdate

router = APIRouter(prefix="/api/diary", tags=["diary"])


def _entry_out(entry: DiaryEntry, db: Session) -> DiaryEntryOut:
    photo_url = None
    if entry.photo_id:
        photo = db.get(Photo, entry.photo_id)
        if photo:
            photo_url = photo.display_url
    return DiaryEntryOut(
        id=entry.id,
        title=entry.title,
        title_en=entry.title_en,
        body=entry.body,
        body_en=entry.body_en,
        event_date=entry.event_date,
        album_id=entry.album_id,
        photo_id=entry.photo_id,
        photo_display_url=photo_url,
        image_url=entry.image_url,
        created_at=entry.created_at,
    )


@router.get("")
def list_diary_entries(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entries = (
        db.query(DiaryEntry)
        .filter(DiaryEntry.user_id == user.id)
        .order_by(DiaryEntry.event_date.desc())
        .all()
    )
    return {"entries": [_entry_out(e, db) for e in entries]}


@router.post("", status_code=201)
def create_diary_entry(
    body: DiaryEntryCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.album_id:
        get_accessible_album(body.album_id, user, db)
    if body.photo_id:
        photo = db.get(Photo, body.photo_id)
        if not photo:
            raise HTTPException(status_code=404, detail="照片不存在")
        get_accessible_album(photo.album_id, user, db)

    entry = DiaryEntry(
        user_id=user.id,
        title=body.title.strip(),
        title_en=body.title_en.strip() if body.title_en else None,
        body=body.body.strip() if body.body else None,
        body_en=body.body_en.strip() if body.body_en else None,
        event_date=body.event_date,
        album_id=body.album_id,
        photo_id=body.photo_id,
        image_url=body.image_url,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return {"entry": _entry_out(entry, db)}


@router.patch("/{entry_id}")
def update_diary_entry(
    entry_id: UUID,
    body: DiaryEntryUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = db.get(DiaryEntry, entry_id)
    if not entry or entry.user_id != user.id:
        raise HTTPException(status_code=404, detail="日记不存在")

    if body.title is not None:
        entry.title = body.title.strip()
    if body.title_en is not None:
        entry.title_en = body.title_en.strip() or None
    if body.body is not None:
        entry.body = body.body.strip() or None
    if body.body_en is not None:
        entry.body_en = body.body_en.strip() or None
    if body.event_date is not None:
        entry.event_date = body.event_date
    if body.album_id is not None:
        if body.album_id:
            get_accessible_album(body.album_id, user, db)
        entry.album_id = body.album_id
    if body.photo_id is not None:
        entry.photo_id = body.photo_id
    if body.image_url is not None:
        entry.image_url = body.image_url

    db.commit()
    db.refresh(entry)
    return {"entry": _entry_out(entry, db)}


@router.delete("/{entry_id}")
def delete_diary_entry(
    entry_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = db.get(DiaryEntry, entry_id)
    if not entry or entry.user_id != user.id:
        raise HTTPException(status_code=404, detail="日记不存在")
    db.delete(entry)
    db.commit()
    return {"success": True}
