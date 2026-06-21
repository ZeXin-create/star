from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.constellation import parse_constellation_data
from app.database import get_db
from app.models import Album, Photo, PhotoRating, VisitorStar
from app.photo_ratings import _my_ratings, _rating_stats, rate_photo
from app.schemas import (
    ConstellationOut,
    PhotoRateRequest,
    ShareAlbumOut,
    SharePhotoOut,
    VisitorStarCreate,
    VisitorStarOut,
    VisitorStarStatusOut,
)

router = APIRouter(prefix="/api/share", tags=["share"])


def _get_public_album(share_id: str, db: Session) -> Album:
    album = (
        db.query(Album)
        .filter(Album.share_id == share_id, Album.deleted_at.is_(None), Album.is_public.is_(True))
        .first()
    )
    if not album:
        raise HTTPException(status_code=404, detail="相册不存在或已设为私密")
    return album


@router.get("/{share_id}")
def get_shared_album(
    share_id: str,
    track: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    album = _get_public_album(share_id, db)

    if track:
        album.view_count += 1
        db.commit()

    photos = (
        db.query(Photo)
        .filter(Photo.album_id == album.id)
        .order_by(Photo.order_index.asc())
        .all()
    )

    ids = [p.id for p in photos]
    stats = _rating_stats(db, ids)

    return {
        "album": ShareAlbumOut(
            name=album.name,
            star_sentence=album.star_sentence,
            cover_photo_url=album.cover_photo_url,
            theme_type=album.theme_type,
            bgm_url=album.bgm_url,
            view_count=album.view_count,
            has_constellation=parse_constellation_data(album.constellation_data) is not None,
            mosaic_enabled=album.mosaic_enabled,
            share_id=album.share_id,
        ),
        "photos": [
            SharePhotoOut(
                id=p.id,
                display_url=p.display_url,
                caption=p.caption,
                stardust_score=(
                    round(stats[p.id][0], 1) if p.id in stats and stats[p.id][0] else None
                ),
                rating_count=stats.get(p.id, (None, 0))[1],
            )
            for p in photos
        ],
    }


@router.get("/{share_id}/constellation")
def get_shared_constellation(share_id: str, db: Session = Depends(get_db)):
    album = _get_public_album(share_id, db)
    data = parse_constellation_data(album.constellation_data)
    if not data:
        raise HTTPException(status_code=404, detail="尚未生成星座故事")
    return {"constellation": ConstellationOut.model_validate(data)}


@router.get("/{share_id}/stars")
def get_visitor_star_status(
    share_id: str,
    visitor_key: str | None = Query(default=None, max_length=64),
    db: Session = Depends(get_db),
):
    album = _get_public_album(share_id, db)
    total = (
        db.query(VisitorStar).filter(VisitorStar.album_id == album.id).count()
    )
    has_marked = False
    if visitor_key:
        has_marked = (
            db.query(VisitorStar)
            .filter(
                VisitorStar.album_id == album.id,
                VisitorStar.visitor_key == visitor_key,
            )
            .first()
            is not None
        )
    return VisitorStarStatusOut(total=total, has_marked=has_marked)


@router.post("/{share_id}/stars")
def create_visitor_star(
    share_id: str,
    body: VisitorStarCreate,
    db: Session = Depends(get_db),
):
    album = _get_public_album(share_id, db)

    existing = (
        db.query(VisitorStar)
        .filter(
            VisitorStar.album_id == album.id,
            VisitorStar.visitor_key == body.visitor_key,
        )
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="你已点亮过这颗星")

    star = VisitorStar(
        album_id=album.id,
        visitor_key=body.visitor_key.strip(),
        visitor_name=body.visitor_name.strip() if body.visitor_name else None,
        blessing=body.blessing.strip() if body.blessing else None,
    )
    db.add(star)
    db.commit()
    db.refresh(star)
    return {"star": VisitorStarOut.model_validate(star)}


@router.post("/{share_id}/photos/{photo_id}/rate")
def rate_shared_photo(
    share_id: str,
    photo_id: str,
    body: PhotoRateRequest,
    db: Session = Depends(get_db),
):
    album = _get_public_album(share_id, db)
    if not body.visitor_key:
        raise HTTPException(status_code=400, detail="需要访客标识")

    from uuid import UUID

    photo = db.get(Photo, UUID(photo_id))
    if not photo or photo.album_id != album.id:
        raise HTTPException(status_code=404, detail="照片不存在")

    rate_photo(db, photo, body.score, visitor_key=body.visitor_key.strip())
    stats = _rating_stats(db, [photo.id])
    my = _my_ratings(db, [photo.id], visitor_key=body.visitor_key.strip())
    avg, count = stats.get(photo.id, (None, 0))
    return {
        "photo": SharePhotoOut(
            id=photo.id,
            display_url=photo.display_url,
            caption=photo.caption,
            stardust_score=round(avg, 1) if avg is not None else None,
            rating_count=count,
            my_rating=my.get(photo.id),
        ),
    }
