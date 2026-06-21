from datetime import datetime
from uuid import UUID

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import Photo, PhotoRating, User
from app.photo_thumbs import thumb_url_for
from app.schemas import PhotoOut


def _rating_stats(db: Session, photo_ids: list[UUID]) -> dict[UUID, tuple[float | None, int]]:
    if not photo_ids:
        return {}
    rows = (
        db.query(
            PhotoRating.photo_id,
            func.avg(PhotoRating.score),
            func.count(PhotoRating.id),
        )
        .filter(PhotoRating.photo_id.in_(photo_ids))
        .group_by(PhotoRating.photo_id)
        .all()
    )
    return {
        photo_id: (float(avg) if avg is not None else None, int(count))
        for photo_id, avg, count in rows
    }


def _my_ratings(
    db: Session,
    photo_ids: list[UUID],
    user_id: UUID | None = None,
    visitor_key: str | None = None,
) -> dict[UUID, int]:
    if not photo_ids:
        return {}
    q = db.query(PhotoRating).filter(PhotoRating.photo_id.in_(photo_ids))
    if user_id:
        q = q.filter(PhotoRating.user_id == user_id)
    elif visitor_key:
        q = q.filter(PhotoRating.visitor_key == visitor_key)
    else:
        return {}
    return {r.photo_id: r.score for r in q.all()}


def photo_to_out(
    photo: Photo,
    stats: dict[UUID, tuple[float | None, int]],
    my_ratings: dict[UUID, int],
) -> PhotoOut:
    avg, count = stats.get(photo.id, (None, 0))
    return PhotoOut(
        id=photo.id,
        display_url=photo.display_url,
        thumb_url=thumb_url_for(photo.display_url),
        original_url=photo.original_url,
        caption=photo.caption,
        order_index=photo.order_index,
        taken_at=photo.taken_at,
        camera_model=photo.camera_model,
        stardust_score=round(avg, 1) if avg is not None else None,
        rating_count=count,
        my_rating=my_ratings.get(photo.id),
    )


def rate_photo(
    db: Session,
    photo: Photo,
    score: int,
    user: User | None = None,
    visitor_key: str | None = None,
) -> PhotoRating:
    if user:
        existing = (
            db.query(PhotoRating)
            .filter(PhotoRating.photo_id == photo.id, PhotoRating.user_id == user.id)
            .first()
        )
    elif visitor_key:
        existing = (
            db.query(PhotoRating)
            .filter(
                PhotoRating.photo_id == photo.id,
                PhotoRating.visitor_key == visitor_key,
            )
            .first()
        )
    else:
        raise ValueError("需要用户或访客标识")

    if existing:
        existing.score = score
        existing.updated_at = datetime.utcnow()
        rating = existing
    else:
        rating = PhotoRating(
            photo_id=photo.id,
            user_id=user.id if user else None,
            visitor_key=visitor_key if not user else None,
            score=score,
        )
        db.add(rating)

    db.commit()
    db.refresh(rating)
    return rating
