from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_optional_user
from app.galaxy_coords import activity_to_color, compute_activity, deterministic_coords
from app.models import Album, GalaxyWish, MosaicCell, Photo, User
from app.mosaic_render import MOSAIC_CELL_COUNT
from app.schemas import (
    GalaxyLinkOut,
    GalaxyPlanetOut,
    GalaxyResponse,
    GalaxyWishCreate,
    GalaxyWishOut,
    GalaxyWishTrail,
)

MAX_GALAXY_WISHES = 50

router = APIRouter(prefix="/api/galaxy", tags=["galaxy"])


def _user_display_name(user: User | None) -> str:
    if not user:
        return "未知星体"
    return user.nickname or user.username or user.email or "未知星体"


def _primary_public_album_by_user(public_albums: list[Album]) -> dict[UUID, Album]:
    by_user: dict[UUID, Album] = {}
    for album in public_albums:
        existing = by_user.get(album.user_id)
        if not existing or album.updated_at > existing.updated_at:
            by_user[album.user_id] = album
    return by_user


def _representative_planet_id(
    user_id: UUID,
    primary_album_by_user: dict[UUID, Album],
) -> str:
    album = primary_album_by_user.get(user_id)
    if album:
        return str(album.id)
    return str(user_id)


@router.get("", response_model=GalaxyResponse)
def get_galaxy(db: Session = Depends(get_db)):
    public_albums = (
        db.query(Album)
        .filter(Album.is_public.is_(True), Album.deleted_at.is_(None))
        .order_by(Album.updated_at.desc())
        .all()
    )

    if not public_albums:
        return GalaxyResponse(planets=[], links=[])

    album_ids = [album.id for album in public_albums]
    photo_counts: dict[UUID, int] = dict(
        db.query(Photo.album_id, func.count(Photo.id))
        .filter(Photo.album_id.in_(album_ids))
        .group_by(Photo.album_id)
        .all()
    )
    mosaic_counts: dict[UUID, int] = dict(
        db.query(MosaicCell.album_id, func.count(MosaicCell.id))
        .filter(MosaicCell.album_id.in_(album_ids))
        .group_by(MosaicCell.album_id)
        .all()
    )

    owners_with_public = {album.user_id for album in public_albums}
    primary_album_by_user = _primary_public_album_by_user(public_albums)

    planets: list[GalaxyPlanetOut] = []
    planet_ids: set[str] = set()

    for album in public_albums:
        planet_id = str(album.id)
        if planet_id in planet_ids:
            continue
        owner = db.get(User, album.user_id)
        photo_count = photo_counts.get(album.id, 0)
        activity = compute_activity(photo_count, album.view_count, album.updated_at)
        partner_planet_id = (
            _representative_planet_id(album.partner_user_id, primary_album_by_user)
            if album.partner_user_id
            else None
        )
        shared_count = sum(
            1
            for other in public_albums
            if other.user_id == album.user_id
            and other.partner_user_id == album.partner_user_id
            and album.partner_user_id is not None
        )

        mosaic_filled = mosaic_counts.get(album.id, 0)

        planets.append(
            GalaxyPlanetOut(
                id=planet_id,
                name=album.name,
                star_sentence=album.star_sentence or "",
                activity_level=activity,
                coordinates=deterministic_coords(planet_id),
                color=activity_to_color(activity),
                last_active_at=album.updated_at.isoformat(),
                partner_id=partner_planet_id,
                shared_album_count=shared_count if partner_planet_id else 0,
                share_id=album.share_id,
                entity_type="album",
                mosaic_enabled=album.mosaic_enabled,
                mosaic_fill_ratio=round(mosaic_filled / MOSAIC_CELL_COUNT, 4)
                if MOSAIC_CELL_COUNT
                else 0,
                mosaic_image_url=album.mosaic_image_url,
            )
        )
        planet_ids.add(planet_id)

    partner_user_ids = {
        album.partner_user_id for album in public_albums if album.partner_user_id is not None
    }
    for user_id in partner_user_ids:
        if user_id in owners_with_public:
            continue
        planet_id = str(user_id)
        if planet_id in planet_ids:
            continue
        user = db.get(User, user_id)
        if not user:
            continue

        partner_albums = [a for a in public_albums if a.partner_user_id == user_id]
        best_album = max(partner_albums, key=lambda a: a.updated_at)
        owner_id = best_album.user_id
        photo_count = photo_counts.get(best_album.id, 0)
        activity = compute_activity(photo_count, best_album.view_count, best_album.updated_at)
        shared_count = len(partner_albums)

        partner_planet_id = _representative_planet_id(owner_id, primary_album_by_user)

        planets.append(
            GalaxyPlanetOut(
                id=planet_id,
                name=_user_display_name(user),
                star_sentence=best_album.star_sentence or "",
                activity_level=activity,
                coordinates=deterministic_coords(planet_id),
                color=activity_to_color(activity),
                last_active_at=best_album.updated_at.isoformat(),
                partner_id=partner_planet_id,
                shared_album_count=shared_count,
                share_id=None,
                entity_type="user",
            )
        )
        planet_ids.add(planet_id)

    links: list[GalaxyLinkOut] = []
    seen_edges: set[tuple[str, str]] = set()

    def add_link(source: str, target: str) -> None:
        if source == target or source not in planet_ids or target not in planet_ids:
            return
        edge = tuple(sorted((source, target)))
        if edge in seen_edges:
            return
        seen_edges.add(edge)
        links.append(GalaxyLinkOut(source=source, target=target))

    for album in public_albums:
        if not album.partner_user_id:
            continue
        owner_planet = _representative_planet_id(album.user_id, primary_album_by_user)
        partner_planet = _representative_planet_id(album.partner_user_id, primary_album_by_user)
        add_link(owner_planet, partner_planet)
        add_link(str(album.id), partner_planet)

    owner_albums: dict[UUID, list[Album]] = {}
    for album in public_albums:
        owner_albums.setdefault(album.user_id, []).append(album)
    for user_albums in owner_albums.values():
        if len(user_albums) < 2:
            continue
        rep = str(max(user_albums, key=lambda a: a.updated_at).id)
        for album in user_albums:
            add_link(str(album.id), rep)

    return GalaxyResponse(planets=planets, links=links)


def _wish_out(wish: GalaxyWish) -> GalaxyWishOut:
    trail = None
    if (
        wish.trail_start_x is not None
        and wish.trail_start_y is not None
        and wish.trail_start_z is not None
        and wish.trail_end_x is not None
        and wish.trail_end_y is not None
        and wish.trail_end_z is not None
    ):
        trail = GalaxyWishTrail(
            start_x=wish.trail_start_x,
            start_y=wish.trail_start_y,
            start_z=wish.trail_start_z,
            end_x=wish.trail_end_x,
            end_y=wish.trail_end_y,
            end_z=wish.trail_end_z,
        )
    return GalaxyWishOut(
        id=wish.id,
        nickname=wish.nickname,
        wish_text=wish.wish_text,
        created_at=wish.created_at,
        trail=trail,
    )


@router.get("/wishes")
def list_galaxy_wishes(
    limit: int = Query(default=20, ge=1, le=MAX_GALAXY_WISHES),
    db: Session = Depends(get_db),
):
    wishes = (
        db.query(GalaxyWish)
        .order_by(GalaxyWish.created_at.desc())
        .limit(limit)
        .all()
    )
    return {"wishes": [_wish_out(w) for w in wishes]}


@router.post("/wishes", status_code=201)
def create_galaxy_wish(
    body: GalaxyWishCreate,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    wish_text = body.wish_text.strip()
    if not wish_text:
        raise HTTPException(status_code=400, detail="愿望不能为空")

    if user:
        nickname = user.nickname or user.username or user.email or "星旅人"
        visitor_key = None
        user_id = user.id
    else:
        nickname = (body.nickname or "").strip() or "匿名旅人"
        visitor_key = (body.visitor_key or "").strip() or None
        user_id = None

    trail = body.trail
    wish = GalaxyWish(
        user_id=user_id,
        visitor_key=visitor_key,
        nickname=nickname[:50],
        wish_text=wish_text[:100],
        trail_start_x=trail.start_x if trail else None,
        trail_start_y=trail.start_y if trail else None,
        trail_start_z=trail.start_z if trail else None,
        trail_end_x=trail.end_x if trail else None,
        trail_end_y=trail.end_y if trail else None,
        trail_end_z=trail.end_z if trail else None,
    )
    db.add(wish)
    db.commit()
    db.refresh(wish)
    return {"wish": _wish_out(wish)}
