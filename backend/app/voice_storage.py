"""Voice message file storage — local uploads with R2-compatible key layout."""

from __future__ import annotations

from pathlib import Path

from app.config import settings

UPLOAD_ROOT = Path(__file__).resolve().parents[1] / settings.upload_dir
MAX_VOICE_BYTES = 2 * 1024 * 1024  # ~30s webm/opus
ALLOWED_EXTENSIONS = {".webm", ".ogg", ".mp4", ".m4a", ".wav"}


def ensure_voice_dir(album_id: str) -> Path:
    voice_dir = UPLOAD_ROOT / album_id / "voice"
    voice_dir.mkdir(parents=True, exist_ok=True)
    return voice_dir


def build_voice_key(album_id: str, message_id: str, ext: str) -> str:
    return f"voice/{album_id}/{message_id}{ext}"


def save_voice_file(album_id: str, message_id: str, content: bytes, ext: str) -> str:
    if len(content) > MAX_VOICE_BYTES:
        raise ValueError("语音文件过大")
    if ext not in ALLOWED_EXTENSIONS:
        ext = ".webm"

    voice_dir = ensure_voice_dir(album_id)
    filename = f"{message_id}{ext}"
    (voice_dir / filename).write_bytes(content)
    return f"/uploads/{album_id}/voice/{filename}"


def delete_voice_file(audio_url: str) -> None:
    if not audio_url.startswith("/uploads/"):
        return
    rel = audio_url.removeprefix("/uploads/")
    path = UPLOAD_ROOT / rel
    if path.is_file():
        path.unlink(missing_ok=True)
