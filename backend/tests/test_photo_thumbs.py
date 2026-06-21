from pathlib import Path

from app.photo_thumbs import thumb_url_for, generate_thumbnail, THUMB_SUFFIX


def test_thumb_url_for_missing_file():
    assert thumb_url_for("/uploads/album/photo.jpg") is None


def test_thumb_url_for_existing_file(tmp_path):
    rel = Path("album-id") / "photo.jpg"
    thumb_rel = Path("album-id") / f"photo{THUMB_SUFFIX}.jpg"
    (tmp_path / rel.parent).mkdir(parents=True)
    (tmp_path / thumb_rel).write_bytes(b"fake")

    from app import photo_thumbs

    original_root = photo_thumbs.UPLOAD_ROOT
    photo_thumbs.UPLOAD_ROOT = tmp_path
    try:
        url = thumb_url_for(f"/uploads/{rel.as_posix()}")
        assert url == f"/uploads/{thumb_rel.as_posix()}"
    finally:
        photo_thumbs.UPLOAD_ROOT = original_root


def test_generate_thumbnail_creates_jpeg(tmp_path):
    from PIL import Image

    source = tmp_path / "photo.png"
    Image.new("RGB", (800, 600), color=(120, 80, 200)).save(source)

    thumb = generate_thumbnail(source, max_px=200)
    assert thumb is not None
    assert thumb.name == f"photo{THUMB_SUFFIX}.jpg"
    assert thumb.is_file()

    with Image.open(thumb) as img:
        assert max(img.size) <= 200
