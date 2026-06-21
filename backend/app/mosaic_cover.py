from pathlib import Path
from uuid import UUID

from PIL import Image
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Album, Photo

UPLOAD_ROOT = Path(__file__).resolve().parents[2] / settings.upload_dir
MOSAIC_SIZE = 512
GRID = 3
TILE = MOSAIC_SIZE // GRID


def _resolve_photo_path(display_url: str, album_id: UUID) -> Path | None:
    if not display_url.startswith("/uploads/"):
        return None
    rel = display_url.removeprefix("/uploads/")
    path = UPLOAD_ROOT / rel
    return path if path.is_file() else None


def generate_mosaic_cover(album_id: UUID, db: Session) -> str | None:
    photos = (
        db.query(Photo)
        .filter(Photo.album_id == album_id)
        .order_by(Photo.order_index.asc())
        .limit(9)
        .all()
    )
    if len(photos) < 9:
        return None

    canvas = Image.new("RGB", (MOSAIC_SIZE, MOSAIC_SIZE), (3, 0, 20))
    for i, photo in enumerate(photos):
        path = _resolve_photo_path(photo.display_url, album_id)
        if not path:
            continue
        try:
            tile = Image.open(path).convert("RGB")
            tile = tile.resize((TILE, TILE), Image.Resampling.LANCZOS)
        except OSError:
            continue
        row, col = divmod(i, GRID)
        canvas.paste(tile, (col * TILE, row * TILE))

    album_dir = UPLOAD_ROOT / str(album_id)
    album_dir.mkdir(parents=True, exist_ok=True)
    out_path = album_dir / "mosaic_cover.jpg"
    canvas.save(out_path, format="JPEG", quality=88, optimize=True)
    return f"/uploads/{album_id}/mosaic_cover.jpg"


def maybe_set_mosaic_cover(album: Album, db: Session) -> bool:
    if album.cover_photo_url:
        return False
    count = db.query(Photo).filter(Photo.album_id == album.id).count()
    if count < 9:
        return False
    url = generate_mosaic_cover(album.id, db)
    if not url:
        return False
    album.cover_photo_url = url
    db.commit()
    db.refresh(album)
    return True
