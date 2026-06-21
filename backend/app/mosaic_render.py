"""Star-mosaic rendering and color extraction for collaborative galaxy canvas."""

from __future__ import annotations

from pathlib import Path
from uuid import UUID

from PIL import Image
from sqlalchemy.orm import Session

from app.config import settings
from app.models import MosaicCell

UPLOAD_ROOT = Path(__file__).resolve().parents[2] / settings.upload_dir
MOSAIC_GRID = 64
MOSAIC_CELL_COUNT = MOSAIC_GRID * MOSAIC_GRID
MOSAIC_EXPORT_SIZE = 512
TILE_SIZE = MOSAIC_EXPORT_SIZE // MOSAIC_GRID
MOSAIC_BG = (3, 0, 20)


def _resolve_photo_path(display_url: str) -> Path | None:
    if not display_url.startswith("/uploads/"):
        return None
    path = UPLOAD_ROOT / display_url.removeprefix("/uploads/")
    return path if path.is_file() else None


def extract_rgb_from_path(path: Path) -> tuple[int, int, int]:
    """Downscale to 8×8 and average RGB — one star color per photo."""
    img = Image.open(path).convert("RGB")
    small = img.resize((8, 8), Image.Resampling.LANCZOS)
    pixels = list(small.getdata())
    if not pixels:
        return (120, 80, 200)
    r = sum(p[0] for p in pixels) // len(pixels)
    g = sum(p[1] for p in pixels) // len(pixels)
    b = sum(p[2] for p in pixels) // len(pixels)
    return (r, g, b)


def extract_rgb_from_url(display_url: str) -> tuple[int, int, int] | None:
    path = _resolve_photo_path(display_url)
    if not path:
        return None
    try:
        return extract_rgb_from_path(path)
    except OSError:
        return None


def cell_index_to_row_col(cell_index: int) -> tuple[int, int]:
    return divmod(cell_index, MOSAIC_GRID)


def render_mosaic_image(album_id: UUID, db: Session) -> str | None:
    cells = (
        db.query(MosaicCell)
        .filter(MosaicCell.album_id == album_id)
        .order_by(MosaicCell.cell_index.asc())
        .all()
    )
    if not cells:
        return None

    canvas = Image.new("RGB", (MOSAIC_EXPORT_SIZE, MOSAIC_EXPORT_SIZE), MOSAIC_BG)
    for cell in cells:
        color = (cell.r, cell.g, cell.b)
        tile = Image.new("RGB", (TILE_SIZE, TILE_SIZE), color)
        canvas.paste(tile, (cell.col * TILE_SIZE, cell.row * TILE_SIZE))

    album_dir = UPLOAD_ROOT / str(album_id)
    album_dir.mkdir(parents=True, exist_ok=True)
    out_path = album_dir / "star_mosaic.jpg"
    canvas.save(out_path, format="JPEG", quality=90, optimize=True)
    return f"/uploads/{album_id}/star_mosaic.jpg"
