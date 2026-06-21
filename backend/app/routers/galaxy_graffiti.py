import asyncio
import json
import uuid

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.auth_utils import decode_access_token
from app.database import SessionLocal
from app.galaxy_graffiti import galaxy_graffiti_manager
from app.models import User

router = APIRouter(tags=["galaxy-graffiti"])


async def _expiry_loop() -> None:
    while True:
        await asyncio.sleep(5)
        expired = galaxy_graffiti_manager._prune_expired()
        if expired:
            await galaxy_graffiti_manager.broadcast_expired(expired)


_expiry_task: asyncio.Task | None = None


def _ensure_expiry_task() -> None:
    global _expiry_task
    if _expiry_task is None or _expiry_task.done():
        _expiry_task = asyncio.create_task(_expiry_loop())


def _nickname_from_token(token: str | None) -> str:
    if not token:
        return "访客"
    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")
        if not user_id:
            return "访客"
    except ValueError:
        return "访客"

    db: Session = SessionLocal()
    try:
        user = db.get(User, uuid.UUID(str(user_id)))
        if not user:
            return "访客"
        return (user.nickname or user.username or user.email or "访客")[:24]
    finally:
        db.close()


@router.websocket("/ws/galaxy/graffiti")
async def galaxy_graffiti(websocket: WebSocket):
    _ensure_expiry_task()

    token = websocket.query_params.get("token")
    nickname = _nickname_from_token(token)
    client_id = str(uuid.uuid4())
    await galaxy_graffiti_manager.connect(client_id, websocket, nickname)

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue
            if msg.get("type") == "draw_trail":
                points = msg.get("points") or []
                await galaxy_graffiti_manager.add_trail(client_id, points)
    except WebSocketDisconnect:
        pass
    finally:
        await galaxy_graffiti_manager.disconnect(client_id)
