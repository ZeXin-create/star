import math
import random
import uuid
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.album_access import get_accessible_album
from app.database import get_db
from app.deps import get_current_user
from app.models import Album, User, VoiceMessage
from app.presence import presence_manager
from app.schemas import VoiceMessageListResponse, VoiceMessageOut
from app.voice_storage import ALLOWED_EXTENSIONS, save_voice_file

router = APIRouter(tags=["voice-messages"])

MAX_DURATION_SECONDS = 30.0


def _require_partner_album(album: Album) -> None:
    if not album.partner_user_id:
        raise HTTPException(status_code=403, detail="绑定伴侣后可使用语音留言")


def _message_out(message: VoiceMessage, user: User, db: Session) -> VoiceMessageOut:
    sender = db.get(User, message.sender_user_id)
    sender_nickname = None
    if sender:
        sender_nickname = sender.nickname or sender.email or sender.username

    return VoiceMessageOut(
        id=message.id,
        album_id=message.album_id,
        sender_user_id=message.sender_user_id,
        sender_nickname=sender_nickname,
        audio_url=message.audio_url,
        duration_seconds=float(message.duration_seconds),
        orbit_angle=float(message.orbit_angle),
        is_mine=message.sender_user_id == user.id,
        listened_at=message.listened_at,
        created_at=message.created_at,
    )


def _serialize_message(message: VoiceMessage, user: User, db: Session) -> dict:
    out = _message_out(message, user, db)
    return out.model_dump(mode="json")


@router.get("/api/albums/{album_id}/voice-messages")
def list_voice_messages(
    album_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    _require_partner_album(album)

    messages = (
        db.query(VoiceMessage)
        .filter(VoiceMessage.album_id == album_id)
        .order_by(VoiceMessage.created_at.desc())
        .limit(50)
        .all()
    )
    return VoiceMessageListResponse(
        messages=[_message_out(m, user, db) for m in messages],
    )


@router.post("/api/albums/{album_id}/voice-messages", status_code=201)
async def upload_voice_message(
    album_id: UUID,
    file: UploadFile = File(...),
    duration_seconds: float = Form(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    _require_partner_album(album)

    if duration_seconds <= 0 or duration_seconds > MAX_DURATION_SECONDS:
        raise HTTPException(
            status_code=400,
            detail=f"语音时长须在 1–{int(MAX_DURATION_SECONDS)} 秒之间",
        )

    ext = Path(file.filename or "voice.webm").suffix.lower() or ".webm"
    if ext not in ALLOWED_EXTENSIONS:
        ext = ".webm"

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="录音为空")

    message_id = uuid.uuid4()
    try:
        audio_url = save_voice_file(str(album_id), str(message_id), content, ext)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    message = VoiceMessage(
        id=message_id,
        album_id=album.id,
        sender_user_id=user.id,
        audio_url=audio_url,
        duration_seconds=round(min(duration_seconds, MAX_DURATION_SECONDS), 2),
        orbit_angle=round(random.uniform(0, 2 * math.pi), 5),
    )
    db.add(message)
    db.commit()
    db.refresh(message)

    payload = _serialize_message(message, user, db)
    await presence_manager.broadcast_voice_message(str(album_id), payload)

    return {"message": payload}


@router.post("/api/albums/{album_id}/voice-messages/{message_id}/listen")
def mark_voice_listened(
    album_id: UUID,
    message_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    _require_partner_album(album)

    message = db.get(VoiceMessage, message_id)
    if not message or message.album_id != album_id:
        raise HTTPException(status_code=404, detail="留言不存在")

    if message.sender_user_id == user.id:
        return {"message": _message_out(message, user, db)}

    if message.listened_at is None:
        from datetime import datetime

        message.listened_at = datetime.utcnow()
        db.commit()
        db.refresh(message)

    return {"message": _message_out(message, user, db)}


@router.delete("/api/albums/{album_id}/voice-messages/{message_id}")
def delete_voice_message(
    album_id: UUID,
    message_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    album = get_accessible_album(album_id, user, db)
    _require_partner_album(album)

    message = db.get(VoiceMessage, message_id)
    if not message or message.album_id != album_id:
        raise HTTPException(status_code=404, detail="留言不存在")

    if message.sender_user_id != user.id:
        raise HTTPException(status_code=403, detail="只能删除自己的留言")

    from app.voice_storage import delete_voice_file

    delete_voice_file(message.audio_url)
    db.delete(message)
    db.commit()
    return {"success": True}
