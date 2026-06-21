from datetime import datetime
from io import BytesIO

from PIL import Image


def extract_photo_exif(content: bytes) -> tuple[datetime | None, str | None]:
    try:
        img = Image.open(BytesIO(content))
        exif = img.getexif()
        if not exif:
            return None, None

        taken_at: datetime | None = None
        for tag_id in (36867, 306):  # DateTimeOriginal, DateTime
            raw = exif.get(tag_id)
            if not raw:
                continue
            try:
                taken_at = datetime.strptime(str(raw), "%Y:%m:%d %H:%M:%S")
                break
            except ValueError:
                continue

        make = exif.get(271)
        model = exif.get(272)
        camera = " ".join(p for p in (make, model) if p).strip() or None
        return taken_at, camera[:120] if camera else None
    except OSError:
        return None, None
