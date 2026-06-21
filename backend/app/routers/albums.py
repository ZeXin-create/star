from uuid import UUID

from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.album_access import (
    PREMIUM_THEMES,
    get_accessible_album,
    is_album_owner,
    require_premium,
)
from app.constellation import (
    generate_constellation,
    parse_constellation_data,
    serialize_constellation_data,
)
from app.database import get_db
from app.deps import generate_invite_code, generate_share_id, get_current_user
from app.models import Album, MosaicCell, Photo, User, VisitorStar
from app.mosaic_cover import generate_mosaic_cover
from app.mosaic_render import MOSAIC_CELL_COUNT
from app.schemas import (
    AlbumCreate,
    AlbumDetail,
    AlbumListResponse,
    AlbumPermanentDelete,
    AlbumSummary,
    AlbumTrashSummary,
    AlbumUpdate,
    ConstellationOut,
    PartnerBindRequest,
    PartnerJoinRequest,
    VisitorStarOut,
)

router = APIRouter(prefix="/api/albums", tags=["albums"])


def _ensure_invite_code(album: Album, db: Session) -> str:
    if album.invite_code:
        return album.invite_code
    for _ in range(10):
        code = generate_invite_code()
        exists = db.query(Album).filter(Album.invite_code == code).first()
        if not exists:
            album.invite_code = code
            db.commit()
            db.refresh(album)
            return code
    raise HTTPException(status_code=500, detail="无法生成邀请码")


def _album_detail(album: Album, user: User, db: Session) -> AlbumDetail:
    partner_nickname = None
    partner_birthday = None
    if album.partner_user_id:
        partner = db.get(User, album.partner_user_id)
        if partner:
            partner_nickname = partner.nickname or partner.email
            partner_birthday = partner.birthday

    invite_code = None
    if is_album_owner(album, user):
        invite_code = _ensure_invite_code(album, db)

    mosaic_filled = 0
    if album.mosaic_enabled:
        mosaic_filled = (
            db.query(MosaicCell).filter(MosaicCell.album_id == album.id).count()
        )

    return AlbumDetail(
        id=album.id,
        name=album.name,
        star_sentence=album.star_sentence,
        star_sentence_en=album.star_sentence_en,
        share_id=album.share_id,
        theme_type=album.theme_type,
        bgm_url=album.bgm_url,
        is_public=album.is_public,
        cover_photo_url=album.cover_photo_url,
        partner_user_id=album.partner_user_id,
        partner_nickname=partner_nickname,
        partner_birthday=partner_birthday,
        invite_code=invite_code,
        is_owner=is_album_owner(album, user),
        anniversary_date=album.anniversary_date,
        meeting_location=album.meeting_location,
        has_constellation=parse_constellation_data(album.constellation_data) is not None,
        mosaic_enabled=album.mosaic_enabled,
        mosaic_closed_at=album.mosaic_closed_at,
        mosaic_image_url=album.mosaic_image_url,
        mosaic_fill_ratio=round(mosaic_filled / MOSAIC_CELL_COUNT, 4) if MOSAIC_CELL_COUNT else 0,
    )


def _owner_display_name(user: User) -> str:
    return user.nickname or user.username or user.email or "我"


async def _generate_album_constellation(album: Album, db: Session) -> dict:
    owner = db.get(User, album.user_id)
    if not owner:
        raise HTTPException(status_code=404, detail="相册主人不存在")

    partner_name = None
    partner_birthday = None
    if album.partner_user_id:
        partner = db.get(User, album.partner_user_id)
        if partner:
            partner_name = partner.nickname or partner.email or "伴侣"
            partner_birthday = partner.birthday

    data = await generate_constellation(
        album_id=album.id,
        album_name=album.name,
        owner_name=_owner_display_name(owner),
        owner_birthday=owner.birthday,
        partner_name=partner_name,
        partner_birthday=partner_birthday,
        meeting_location=album.meeting_location,
        anniversary_date=album.anniversary_date,
    )
    album.constellation_data = serialize_constellation_data(data)
    db.commit()
    db.refresh(album)
    return data


TRASH_RETENTION_DAYS = 30


def _purge_expired_trash(user: User, db: Session) -> None:
    cutoff = datetime.utcnow() - timedelta(days=TRASH_RETENTION_DAYS)
    expired = (
        db.query(Album)
        .filter(
            Album.user_id == user.id,
            Album.deleted_at.isnot(None),
            Album.deleted_at < cutoff,
        )
        .all()
    )
    for album in expired:
        db.delete(album)
    if expired:
        db.commit()


def _build_album_summary(
    album: Album, photo_count: int, user: User, db: Session
) -> AlbumSummary:
    preview = album.cover_photo_url
    if not preview:
        first_photo = (
            db.query(Photo.display_url)
            .filter(Photo.album_id == album.id)
            .order_by(Photo.order_index.asc())
            .first()
        )
        if first_photo:
            preview = first_photo[0]

    return AlbumSummary(
        id=album.id,
        name=album.name,
        cover_photo_url=album.cover_photo_url,
        preview_photo_url=preview,
        star_sentence=album.star_sentence,
        share_id=album.share_id,
        photo_count=photo_count,
        created_at=album.created_at,
        is_partner=album.user_id != user.id,
    )


@router.get("")
def list_albums(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    search: str | None = Query(None),
):
    base = db.query(Album).filter(
        Album.deleted_at.is_(None),
        or_(Album.user_id == user.id, Album.partner_user_id == user.id),
    )
    if search and search.strip():
        base = base.filter(Album.name.ilike(f"%{search.strip()}%"))

    total = base.count()

    album_ids = (
        base.order_by(Album.created_at.desc())
        .offset(offset)
        .limit(limit)
        .with_entities(Album.id)
        .all()
    )
    id_list = [row[0] for row in album_ids]
    if not id_list:
        return AlbumListResponse(albums=[], total=total, has_more=False)

    rows = (
        db.query(Album, func.count(Photo.id).label("photo_count"))
        .outerjoin(Photo, Photo.album_id == Album.id)
        .filter(Album.id.in_(id_list))
        .group_by(Album.id)
        .all()
    )
    order_map = {aid: i for i, aid in enumerate(id_list)}
    rows.sort(key=lambda r: order_map[r[0].id])

    albums = [_build_album_summary(album, photo_count, user, db) for album, photo_count in rows]
    return AlbumListResponse(
        albums=albums,
        total=total,
        has_more=offset + len(albums) < total,
    )


@router.get("/trash")
def list_trash(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _purge_expired_trash(user, db)

    rows = (
        db.query(Album, func.count(Photo.id).label("photo_count"))
        .outerjoin(Photo, Photo.album_id == Album.id)
        .filter(Album.user_id == user.id, Album.deleted_at.isnot(None))
        .group_by(Album.id)
        .order_by(Album.deleted_at.desc())
        .all()
    )

    now = datetime.utcnow()
    items = []
    for album, photo_count in rows:
        deleted_at = album.deleted_at or now
        purge_at = deleted_at + timedelta(days=TRASH_RETENTION_DAYS)
        days_left = max(0, (purge_at - now).days)
        items.append(
            AlbumTrashSummary(
                id=album.id,
                name=album.name,
                cover_photo_url=album.cover_photo_url,
                photo_count=photo_count,
                deleted_at=deleted_at,
                days_until_purge=days_left,
            )
        )
    return {"albums": items}


@router.post("/{album_id}/restore")
def restore_album(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = db.get(Album, album_id)
    if not album or album.user_id != user.id or album.deleted_at is None:
        raise HTTPException(status_code=404, detail="相册不在回收站中")

    album.deleted_at = None
    db.commit()
    db.refresh(album)

    photo_count = db.query(Photo).filter(Photo.album_id == album.id).count()
    return {"album": _build_album_summary(album, photo_count, user, db)}


@router.delete("/{album_id}/permanent")
def permanent_delete_album(
    album_id: UUID,
    body: AlbumPermanentDelete,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = db.get(Album, album_id)
    if not album or album.user_id != user.id or album.deleted_at is None:
        raise HTTPException(status_code=404, detail="相册不在回收站中")

    if body.confirm_name.strip() != album.name:
        raise HTTPException(status_code=400, detail="相册名称不匹配，无法彻底删除")

    db.delete(album)
    db.commit()
    return {"success": True}


@router.post("", status_code=201)
def create_album(
    body: AlbumCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = Album(
        user_id=user.id,
        name=body.name.strip(),
        star_sentence=body.star_sentence.strip() if body.star_sentence else None,
        share_id=generate_share_id(),
        invite_code=generate_invite_code(),
        is_public=body.is_public,
    )
    db.add(album)
    db.commit()
    db.refresh(album)

    return {
        "album": AlbumSummary(
            id=album.id,
            name=album.name,
            cover_photo_url=album.cover_photo_url,
            preview_photo_url=None,
            star_sentence=album.star_sentence,
            share_id=album.share_id,
            photo_count=0,
            created_at=album.created_at,
            is_partner=False,
        )
    }


@router.post("/join")
def join_album_by_invite(
    body: PartnerJoinRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    code = body.invite_code.strip().upper()
    album = (
        db.query(Album)
        .filter(Album.invite_code == code, Album.deleted_at.is_(None))
        .first()
    )
    if not album:
        raise HTTPException(status_code=404, detail="邀请码无效")

    if album.user_id == user.id:
        raise HTTPException(status_code=400, detail="不能加入自己创建的相册")

    if album.partner_user_id and album.partner_user_id != user.id:
        raise HTTPException(status_code=400, detail="该相册已有伴侣")

    album.partner_user_id = user.id
    db.commit()
    db.refresh(album)

    return {"album": _album_detail(album, user, db)}


@router.get("/{album_id}")
def get_album(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    return {"album": _album_detail(album, user, db)}


@router.put("/{album_id}")
def update_album(
    album_id: UUID,
    body: AlbumUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)

    if body.name is not None:
        album.name = body.name.strip()
    if body.star_sentence is not None:
        album.star_sentence = body.star_sentence.strip() or None
    if body.star_sentence_en is not None:
        album.star_sentence_en = body.star_sentence_en.strip() or None
    if body.cover_photo_url is not None:
        album.cover_photo_url = body.cover_photo_url
    if body.theme_type is not None:
        if body.theme_type in PREMIUM_THEMES:
            require_premium(user, "高级主题")
        album.theme_type = body.theme_type
    if body.bgm_url is not None:
        if body.bgm_url.strip():
            require_premium(user, "自定义背景音乐")
        album.bgm_url = body.bgm_url.strip() or None
    if body.is_public is not None:
        if not is_album_owner(album, user):
            raise HTTPException(status_code=403, detail="仅相册创建者可修改公开设置")
        album.is_public = body.is_public
    if body.anniversary_date is not None:
        album.anniversary_date = body.anniversary_date
    if body.meeting_location is not None:
        album.meeting_location = body.meeting_location.strip() or None
    if body.mosaic_enabled is not None:
        if not is_album_owner(album, user):
            raise HTTPException(status_code=403, detail="仅相册创建者可修改星空拼图设置")
        album.mosaic_enabled = body.mosaic_enabled
        if not body.mosaic_enabled:
            album.mosaic_closed_at = None

    db.commit()
    db.refresh(album)
    return {"album": _album_detail(album, user, db)}


@router.post("/{album_id}/mosaic-cover")
def create_mosaic_cover(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    count = db.query(Photo).filter(Photo.album_id == album.id).count()
    if count < 9:
        raise HTTPException(status_code=400, detail="需要至少 9 张照片才能生成九宫格封面")

    url = generate_mosaic_cover(album.id, db)
    if not url:
        raise HTTPException(status_code=500, detail="封面生成失败")

    album.cover_photo_url = url
    db.commit()
    db.refresh(album)
    return {"album": _album_detail(album, user, db)}


@router.post("/{album_id}/partner")
def bind_partner_by_email(
    album_id: UUID,
    body: PartnerBindRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db, owner_only=True)

    if album.partner_user_id:
        raise HTTPException(status_code=400, detail="该相册已有伴侣，请先解除绑定")

    partner = db.query(User).filter(User.email == body.email.strip().lower()).first()
    if not partner:
        raise HTTPException(status_code=404, detail="未找到该邮箱对应的用户")

    if partner.id == user.id:
        raise HTTPException(status_code=400, detail="不能绑定自己")

    album.partner_user_id = partner.id
    db.commit()
    db.refresh(album)

    return {"album": _album_detail(album, user, db)}


@router.delete("/{album_id}/partner")
def remove_partner(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db, owner_only=True)
    album.partner_user_id = None
    db.commit()
    db.refresh(album)
    return {"album": _album_detail(album, user, db)}


@router.get("/{album_id}/constellation")
def get_constellation(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    data = parse_constellation_data(album.constellation_data)
    if not data:
        raise HTTPException(status_code=404, detail="尚未生成星座故事")
    return {"constellation": ConstellationOut.model_validate(data)}


@router.post("/{album_id}/constellation/generate")
async def generate_album_constellation(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    data = await _generate_album_constellation(album, db)
    return {"constellation": ConstellationOut.model_validate(data)}


@router.get("/{album_id}/visitor-stars")
def list_visitor_stars(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db, owner_only=True)
    stars = (
        db.query(VisitorStar)
        .filter(VisitorStar.album_id == album.id)
        .order_by(VisitorStar.created_at.desc())
        .all()
    )
    return {"stars": [VisitorStarOut.model_validate(s) for s in stars]}


@router.delete("/{album_id}")
def delete_album(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db, owner_only=True)

    album.deleted_at = datetime.utcnow()
    db.commit()
    return {"success": True}
