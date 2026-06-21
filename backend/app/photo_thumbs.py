from pathlib import Path

from app.config import settings

THUMB_SUFFIX = "_thumb"
THUMB_MAX_PX = 400

UPLOAD_ROOT = Path(__file__).resolve().parents[1] / settings.upload_dir


def thumb_url_for(display_url: str) -> str | None:
    """Return thumb URL when a `_thumb` file exists beside the original upload."""
    if not display_url.startswith("/uploads/"):
        return None

    rel = display_url.removeprefix("/uploads/")
    path = Path(rel)
    if path.stem.endswith(THUMB_SUFFIX):
        return None

    thumb_rel = path.parent / f"{path.stem}{THUMB_SUFFIX}.jpg"
    thumb_path = UPLOAD_ROOT / thumb_rel
    if thumb_path.is_file():
        return f"/uploads/{thumb_rel.as_posix()}"
    return None


def generate_thumbnail(source: Path, max_px: int = THUMB_MAX_PX) -> Path | None:
    from PIL import Image

    try:
        with Image.open(source) as img:
            img = img.convert("RGB")
            img.thumbnail((max_px, max_px), Image.Resampling.LANCZOS)
            thumb_path = source.parent / f"{source.stem}{THUMB_SUFFIX}.jpg"
            img.save(thumb_path, "JPEG", quality=82, optimize=True)
            return thumb_path
    except OSError:
        return None
