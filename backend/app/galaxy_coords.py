import hashlib
import math
from datetime import datetime, timezone

SPHERE_RADIUS = 15.0


def deterministic_coords(entity_id: str) -> dict[str, float]:
    digest = hashlib.sha256(entity_id.encode()).digest()
    u = int.from_bytes(digest[0:4], "big") / 2**32
    v = int.from_bytes(digest[4:8], "big") / 2**32
    w = int.from_bytes(digest[8:12], "big") / 2**32
    theta = 2 * math.pi * u
    phi = math.acos(2 * v - 1)
    radius = SPHERE_RADIUS * (w ** (1 / 3))
    return {
        "x": radius * math.sin(phi) * math.cos(theta),
        "y": radius * math.sin(phi) * math.sin(theta),
        "z": radius * math.cos(phi),
    }


def activity_to_color(level: float) -> str:
    t = max(0.0, min(1.0, level))
    r = int(0x25 + (0xFB - 0x25) * t)
    g = int(0x63 + (0xBF - 0x63) * t)
    b = int(0xEB + (0x24 - 0xEB) * t)
    return f"#{r:02x}{g:02x}{b:02x}"


def compute_activity(photo_count: int, view_count: int, updated_at: datetime) -> float:
    now = datetime.now(timezone.utc)
    if updated_at.tzinfo is None:
        updated_at = updated_at.replace(tzinfo=timezone.utc)
    days = max(0, (now - updated_at).days)
    photo_score = min(photo_count / 50.0, 1.0) * 0.4
    view_score = min(view_count / 200.0, 1.0) * 0.3
    recency = max(0.0, 1.0 - days / 90.0) * 0.3
    return round(min(1.0, photo_score + view_score + recency), 4)
