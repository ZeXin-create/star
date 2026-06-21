"""Business logic for album star-mosaic sessions."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import Album, MosaicCell, Photo, User
from app.mosaic_render import (
    MOSAIC_CELL_COUNT,
    MOSAIC_GRID,
    cell_index_to_row_col,
    extract_rgb_from_url,
    render_mosaic_image,
)
from app.mosaic_manager import mosaic_manager


def _user_nickname(user: User | None) -> str:
    if not user:
        return "访客"
    return (user.nickname or user.username or user.email or "星旅人")[:50]


def mosaic_is_open(album: Album) -> bool:
    if not album.mosaic_enabled:
        return False
    if album.mosaic_closed_at and album.mosaic_closed_at <= datetime.utcnow():
        return False
    return True


def cell_to_dict(cell: MosaicCell) -> dict:
    return {
        "id": str(cell.id),
        "cell_index": cell.cell_index,
        "row": cell.row,
        "col": cell.col,
        "r": cell.r,
        "g": cell.g,
        "b": cell.b,
        "photo_id": str(cell.photo_id),
        "nickname": cell.nickname,
        "placed_at": cell.placed_at.isoformat(),
    }


def get_mosaic_state(db: Session, album: Album) -> dict:
    cells = (
        db.query(MosaicCell)
        .filter(MosaicCell.album_id == album.id)
        .order_by(MosaicCell.cell_index.asc())
        .all()
    )
    filled = len(cells)
    return {
        "album_id": str(album.id),
        "enabled": album.mosaic_enabled,
        "open": mosaic_is_open(album),
        "closed_at": album.mosaic_closed_at.isoformat() if album.mosaic_closed_at else None,
        "grid_size": MOSAIC_GRID,
        "cell_count": MOSAIC_CELL_COUNT,
        "filled_count": filled,
        "fill_ratio": round(filled / MOSAIC_CELL_COUNT, 4) if MOSAIC_CELL_COUNT else 0,
        "image_url": album.mosaic_image_url,
        "cells": [cell_to_dict(c) for c in cells],
    }


async def place_photo_on_mosaic(
    db: Session,
    album: Album,
    photo: Photo,
    user: User | None,
    *,
    r: int | None = None,
    g: int | None = None,
    b: int | None = None,
) -> MosaicCell | None:
    if not mosaic_is_open(album):
        return None

    existing = (
        db.query(MosaicCell)
        .filter(MosaicCell.album_id == album.id, MosaicCell.photo_id == photo.id)
        .first()
    )
    if existing:
        return existing

    filled = db.query(MosaicCell).filter(MosaicCell.album_id == album.id).count()
    if filled >= MOSAIC_CELL_COUNT:
        raise HTTPException(status_code=400, detail="星空拼图已满，无法继续放置")

    if r is None or g is None or b is None:
        rgb = extract_rgb_from_url(photo.display_url)
        if not rgb:
            raise HTTPException(status_code=400, detail="无法从照片提取颜色")
        r, g, b = rgb

    cell_index = filled
    row, col = cell_index_to_row_col(cell_index)
    cell = MosaicCell(
        album_id=album.id,
        cell_index=cell_index,
        row=row,
        col=col,
        r=max(0, min(255, int(r))),
        g=max(0, min(255, int(g))),
        b=max(0, min(255, int(b))),
        photo_id=photo.id,
        user_id=user.id if user else None,
        nickname=_user_nickname(user),
    )
    db.add(cell)
    db.commit()
    db.refresh(cell)

    image_url = render_mosaic_image(album.id, db)
    if image_url:
        album.mosaic_image_url = image_url
        db.commit()

    await mosaic_manager.broadcast_cell(album.id, cell_to_dict(cell), image_url)
    return cell


async def place_photo_by_id(
    db: Session,
    album: Album,
    photo_id: UUID,
    user: User,
    *,
    r: int | None = None,
    g: int | None = None,
    b: int | None = None,
) -> MosaicCell:
    photo = db.get(Photo, photo_id)
    if not photo or photo.album_id != album.id:
        raise HTTPException(status_code=404, detail="照片不存在")

    if not mosaic_is_open(album):
        raise HTTPException(status_code=400, detail="星空拼图未开启或已结束")

    cell = await place_photo_on_mosaic(db, album, photo, user, r=r, g=g, b=b)
    if not cell:
        raise HTTPException(status_code=400, detail="无法放置星星")
    return cell
