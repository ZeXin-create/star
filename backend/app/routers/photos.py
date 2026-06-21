import os
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, File, Header, HTTPException, UploadFile
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.album_access import get_accessible_album
from app.config import settings
from app.database import get_db
from app.deps import get_current_user
from app.models import Album, Photo, PhotoRating, User
from app.mosaic_cover import generate_mosaic_cover, maybe_set_mosaic_cover
from app.mosaic_service import place_photo_on_mosaic
from app.photo_exif import extract_photo_exif
from app.photo_ratings import _my_ratings, _rating_stats, photo_to_out, rate_photo
from app.photo_thumbs import generate_thumbnail, thumb_url_for
from app.schemas import (
    FeaturedPhotoOut,
    PhotoBatchCaption,
    PhotoBatchDelete,
    PhotoOut,
    PhotoRateRequest,
    PhotoUpdate,
    ReorderRequest,
    StardustLeaderboardEntry,
    StardustLeaderboardOut,
)

router = APIRouter(tags=["photos"])

UPLOAD_ROOT = Path(__file__).resolve().parents[2] / settings.upload_dir


def _ensure_upload_dir():
    UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)


@router.get("/api/albums/{album_id}/photos")
def list_photos(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_accessible_album(album_id, user, db)
    photos = (
        db.query(Photo)
        .filter(Photo.album_id == album_id)
        .order_by(Photo.order_index.asc())
        .all()
    )
    ids = [p.id for p in photos]
    stats = _rating_stats(db, ids)
    my = _my_ratings(db, ids, user_id=user.id)
    return {
        "photos": [photo_to_out(p, stats, my) for p in photos],
    }


@router.get("/api/albums/{album_id}/featured-photos")
def featured_photos(
    album_id: UUID,
    min_score: float = 4.0,
    limit: int = 6,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_accessible_album(album_id, user, db)
    rows = (
        db.query(
            Photo,
            func.avg(PhotoRating.score).label("avg_score"),
            func.count(PhotoRating.id).label("rating_count"),
        )
        .outerjoin(PhotoRating, PhotoRating.photo_id == Photo.id)
        .filter(Photo.album_id == album_id)
        .group_by(Photo.id)
        .having(func.avg(PhotoRating.score) >= min_score)
        .order_by(func.avg(PhotoRating.score).desc())
        .limit(limit)
        .all()
    )
    return {
        "photos": [
            FeaturedPhotoOut(
                id=photo.id,
                display_url=photo.display_url,
                thumb_url=thumb_url_for(photo.display_url),
                caption=photo.caption,
                stardust_score=round(float(avg_score), 1),
                rating_count=int(rating_count),
            )
            for photo, avg_score, rating_count in rows
            if avg_score is not None
        ],
    }


@router.get("/api/albums/{album_id}/stardust-leaderboard")
def stardust_leaderboard(
    album_id: UUID,
    limit: int = 10,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_accessible_album(album_id, user, db)

    rows = (
        db.query(
            Photo,
            func.avg(PhotoRating.score).label("avg_score"),
            func.count(PhotoRating.id).label("rating_count"),
        )
        .join(PhotoRating, PhotoRating.photo_id == Photo.id)
        .filter(Photo.album_id == album_id)
        .group_by(Photo.id)
        .having(func.count(PhotoRating.id) >= 1)
        .order_by(func.avg(PhotoRating.score).desc(), func.count(PhotoRating.id).desc())
        .limit(limit)
        .all()
    )

    leaderboard = [
        StardustLeaderboardEntry(
            rank=i + 1,
            id=photo.id,
            display_url=photo.display_url,
            thumb_url=thumb_url_for(photo.display_url),
            caption=photo.caption,
            stardust_score=round(float(avg_score), 1),
            rating_count=int(rating_count),
        )
        for i, (photo, avg_score, rating_count) in enumerate(rows)
    ]

    since = datetime.utcnow() - timedelta(hours=24)
    today_row = (
        db.query(
            Photo,
            func.avg(PhotoRating.score).label("avg_score"),
            func.count(PhotoRating.id).label("rating_count"),
        )
        .join(PhotoRating, PhotoRating.photo_id == Photo.id)
        .filter(Photo.album_id == album_id, PhotoRating.created_at >= since)
        .group_by(Photo.id)
        .order_by(func.avg(PhotoRating.score).desc(), func.count(PhotoRating.id).desc())
        .first()
    )

    today_star = None
    if today_row:
        photo, avg_score, rating_count = today_row
        today_star = FeaturedPhotoOut(
            id=photo.id,
            display_url=photo.display_url,
            thumb_url=thumb_url_for(photo.display_url),
            caption=photo.caption,
            stardust_score=round(float(avg_score), 1),
            rating_count=int(rating_count),
        )
    elif leaderboard:
        top = leaderboard[0]
        today_star = FeaturedPhotoOut(
            id=top.id,
            display_url=top.display_url,
            thumb_url=top.thumb_url,
            caption=top.caption,
            stardust_score=top.stardust_score,
            rating_count=top.rating_count,
        )

    return StardustLeaderboardOut(today_star=today_star, leaderboard=leaderboard)


@router.post("/api/albums/{album_id}/photos", status_code=201)
async def upload_photos(
    album_id: UUID,
    files: list[UploadFile] = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    x_content_hash: str | None = Header(None, alias="X-Content-Hash"),
):
    album = get_accessible_album(album_id, user, db)

    if not files:
        raise HTTPException(status_code=400, detail="请选择照片")
    if len(files) > 20:
        raise HTTPException(status_code=400, detail="单次最多上传 20 张")

    _ensure_upload_dir()
    album_dir = UPLOAD_ROOT / str(album_id)
    album_dir.mkdir(parents=True, exist_ok=True)

    last = (
        db.query(Photo)
        .filter(Photo.album_id == album_id)
        .order_by(Photo.order_index.desc())
        .first()
    )
    next_index = (last.order_index + 1) if last else 0
    created: list[Photo] = []

    for upload in files:
        ext = Path(upload.filename or "photo.jpg").suffix.lower() or ".jpg"
        if ext not in {".jpg", ".jpeg", ".png", ".webp", ".heic"}:
            ext = ".jpg"

        content = await upload.read()
        content_hash = (x_content_hash or "").strip().lower() or None

        if content_hash:
            existing = (
                db.query(Photo)
                .filter(Photo.album_id == album_id, Photo.content_hash == content_hash)
                .first()
            )
            if existing:
                raise HTTPException(
                    status_code=409,
                    detail={
                        "message": "这张星尘已存在",
                        "photo_id": str(existing.id),
                        "order_index": existing.order_index,
                    },
                )

        photo_id = uuid.uuid4()
        filename = f"{photo_id}{ext}"
        filepath = album_dir / filename
        filepath.write_bytes(content)
        generate_thumbnail(filepath)

        taken_at, camera_model = extract_photo_exif(content)

        url = f"/uploads/{album_id}/{filename}"
        photo = Photo(
            id=photo_id,
            album_id=album.id,
            original_url=url,
            display_url=url,
            order_index=next_index,
            taken_at=taken_at,
            camera_model=camera_model,
            content_hash=content_hash,
        )
        next_index += 1
        db.add(photo)
        created.append(photo)

    db.commit()
    for photo in created:
        db.refresh(photo)

    maybe_set_mosaic_cover(album, db)

    if album.mosaic_enabled:
        db.refresh(album)
        for photo in created:
            try:
                await place_photo_on_mosaic(db, album, photo, user)
            except HTTPException:
                break

    stats = _rating_stats(db, [p.id for p in created])
    my: dict[UUID, int] = {}
    return {"photos": [photo_to_out(p, stats, my) for p in created]}


@router.patch("/api/photos/{photo_id}")
def update_photo(
    photo_id: UUID,
    body: PhotoUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    photo = db.get(Photo, photo_id)
    if not photo:
        raise HTTPException(status_code=404, detail="照片不存在")

    album = db.get(Album, photo.album_id)
    if not album:
        raise HTTPException(status_code=404, detail="照片不存在")

    get_accessible_album(album.id, user, db)

    if body.caption is not None:
        photo.caption = body.caption.strip() or None

    db.commit()
    db.refresh(photo)
    stats = _rating_stats(db, [photo.id])
    my = _my_ratings(db, [photo.id], user_id=user.id)
    return {"photo": photo_to_out(photo, stats, my)}


@router.post("/api/photos/{photo_id}/rate")
def rate_photo_endpoint(
    photo_id: UUID,
    body: PhotoRateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    photo = db.get(Photo, photo_id)
    if not photo:
        raise HTTPException(status_code=404, detail="照片不存在")

    get_accessible_album(photo.album_id, user, db)
    rate_photo(db, photo, body.score, user=user)
    stats = _rating_stats(db, [photo.id])
    my = _my_ratings(db, [photo.id], user_id=user.id)
    return {"photo": photo_to_out(photo, stats, my)}


@router.delete("/api/photos/{photo_id}/rate")
def delete_photo_rating(
    photo_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    photo = db.get(Photo, photo_id)
    if not photo:
        raise HTTPException(status_code=404, detail="照片不存在")

    get_accessible_album(photo.album_id, user, db)

    rating = (
        db.query(PhotoRating)
        .filter(PhotoRating.photo_id == photo.id, PhotoRating.user_id == user.id)
        .first()
    )
    if rating:
        db.delete(rating)
        db.commit()

    stats = _rating_stats(db, [photo.id])
    my = _my_ratings(db, [photo.id], user_id=user.id)
    return {"photo": photo_to_out(photo, stats, my)}


@router.delete("/api/photos/{photo_id}")
def delete_photo(
    photo_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    photo = db.get(Photo, photo_id)
    if not photo:
        raise HTTPException(status_code=404, detail="照片不存在")

    album = db.get(Album, photo.album_id)
    if not album:
        raise HTTPException(status_code=404, detail="照片不存在")

    get_accessible_album(album.id, user, db)

    db.delete(photo)
    db.commit()
    return {"success": True}


@router.post("/api/photos/batch-delete")
def batch_delete_photos(
    body: PhotoBatchDelete,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body.photo_ids:
        return {"success": True, "deleted": 0}

    photos = db.query(Photo).filter(Photo.id.in_(body.photo_ids)).all()
    if not photos:
        return {"success": True, "deleted": 0}

    album_id = photos[0].album_id
    get_accessible_album(album_id, user, db)

    deleted = 0
    for photo in photos:
        if photo.album_id != album_id:
            continue
        db.delete(photo)
        deleted += 1

    db.commit()
    return {"success": True, "deleted": deleted}


@router.patch("/api/photos/batch-caption")
def batch_caption_photos(
    body: PhotoBatchCaption,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body.photo_ids:
        return {"success": True, "updated": 0}

    photos = db.query(Photo).filter(Photo.id.in_(body.photo_ids)).all()
    if not photos:
        return {"success": True, "updated": 0}

    album_id = photos[0].album_id
    get_accessible_album(album_id, user, db)

    caption = body.caption.strip() or None
    updated = 0
    for photo in photos:
        if photo.album_id != album_id:
            continue
        photo.caption = caption
        updated += 1

    db.commit()
    return {"success": True, "updated": updated}


@router.post("/api/photos/reorder")
def reorder_photos(
    body: ReorderRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_accessible_album(body.album_id, user, db)

    for index, photo_id in enumerate(body.photo_ids):
        photo = db.get(Photo, photo_id)
        if photo and photo.album_id == body.album_id:
            photo.order_index = index

    db.commit()
    return {"success": True}
