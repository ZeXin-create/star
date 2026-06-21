"""In-memory WebSocket presence rooms for collaborative album reading."""

from __future__ import annotations

import asyncio
import json
import time
from dataclasses import dataclass, field
from typing import Any
from uuid import UUID

from fastapi import WebSocket


@dataclass
class PresenceClient:
    websocket: WebSocket
    user_id: str
    nickname: str
    avatar_initial: str
    page_index: int = 0


@dataclass
class BgmState:
    src: str | None = None
    playing: bool = False
    current_time: float = 0.0
    leader_client_id: str | None = None
    leader_nickname: str | None = None
    updated_at: float = 0.0


@dataclass
class AlbumRoom:
    album_id: str
    clients: dict[str, PresenceClient] = field(default_factory=dict)
    bgm: BgmState = field(default_factory=BgmState)


class PresenceManager:
    def __init__(self) -> None:
        self._rooms: dict[str, AlbumRoom] = {}
        self._lock = asyncio.Lock()

    async def connect(
        self,
        album_id: str,
        client_id: str,
        websocket: WebSocket,
        user_id: str,
        nickname: str,
    ) -> None:
        await websocket.accept()
        async with self._lock:
            room = self._rooms.setdefault(album_id, AlbumRoom(album_id=album_id))
            room.clients[client_id] = PresenceClient(
                websocket=websocket,
                user_id=user_id,
                nickname=nickname,
                avatar_initial=(nickname or "?")[0].upper(),
            )
        await self._broadcast_peers(album_id, exclude_client_id=client_id)
        await self.send_bgm_state(album_id, client_id)

    async def disconnect(self, album_id: str, client_id: str) -> None:
        async with self._lock:
            room = self._rooms.get(album_id)
            if not room:
                return
            room.clients.pop(client_id, None)
            if not room.clients:
                self._rooms.pop(album_id, None)
                return
        await self._broadcast_peers(album_id)

    async def set_page(self, album_id: str, client_id: str, page_index: int) -> None:
        async with self._lock:
            room = self._rooms.get(album_id)
            if not room or client_id not in room.clients:
                return
            room.clients[client_id].page_index = page_index
        await self._broadcast_page(album_id, client_id, page_index)

    async def _broadcast_peers(self, album_id: str, exclude_client_id: str | None = None) -> None:
        room = self._rooms.get(album_id)
        if not room:
            return
        peers = [
            {
                "client_id": cid,
                "user_id": c.user_id,
                "nickname": c.nickname,
                "avatar_initial": c.avatar_initial,
                "page_index": c.page_index,
            }
            for cid, c in room.clients.items()
            if cid != exclude_client_id
        ]
        payload = json.dumps({"type": "peers", "peers": peers})
        dead: list[str] = []
        for cid, client in list(room.clients.items()):
            if cid == exclude_client_id:
                continue
            try:
                await client.websocket.send_text(payload)
            except Exception:
                dead.append(cid)
        for cid in dead:
            room.clients.pop(cid, None)

    async def _broadcast_page(
        self, album_id: str, source_client_id: str, page_index: int
    ) -> None:
        room = self._rooms.get(album_id)
        if not room:
            return
        source = room.clients.get(source_client_id)
        if not source:
            return
        payload = json.dumps(
            {
                "type": "page_change",
                "client_id": source_client_id,
                "user_id": source.user_id,
                "nickname": source.nickname,
                "avatar_initial": source.avatar_initial,
                "page_index": page_index,
            }
        )
        dead: list[str] = []
        for cid, client in list(room.clients.items()):
            if cid == source_client_id:
                continue
            try:
                await client.websocket.send_text(payload)
            except Exception:
                dead.append(cid)
        for cid in dead:
            room.clients.pop(cid, None)


    async def sync_bgm(
        self,
        album_id: str,
        client_id: str,
        src: str | None,
        playing: bool,
        current_time: float,
    ) -> None:
        async with self._lock:
            room = self._rooms.get(album_id)
            if not room or client_id not in room.clients:
                return
            leader = room.clients[client_id]
            room.bgm = BgmState(
                src=src,
                playing=playing,
                current_time=current_time,
                leader_client_id=client_id,
                leader_nickname=leader.nickname,
                updated_at=time.time(),
            )
        await self._broadcast_bgm(album_id, exclude_client_id=client_id)

    async def get_bgm_state(self, album_id: str) -> BgmState | None:
        room = self._rooms.get(album_id)
        if not room:
            return None
        return room.bgm

    async def send_bgm_state(self, album_id: str, client_id: str) -> None:
        room = self._rooms.get(album_id)
        if not room or client_id not in room.clients:
            return
        bgm = room.bgm
        if not bgm.src and not bgm.playing:
            return
        payload = json.dumps(
            {
                "type": "bgm_state",
                "client_id": bgm.leader_client_id,
                "nickname": bgm.leader_nickname,
                "src": bgm.src,
                "playing": bgm.playing,
                "current_time": bgm.current_time,
                "updated_at": bgm.updated_at,
            }
        )
        try:
            await room.clients[client_id].websocket.send_text(payload)
        except Exception:
            pass

    async def _broadcast_bgm(self, album_id: str, exclude_client_id: str | None = None) -> None:
        room = self._rooms.get(album_id)
        if not room:
            return
        bgm = room.bgm
        payload = json.dumps(
            {
                "type": "bgm_state",
                "client_id": bgm.leader_client_id,
                "nickname": bgm.leader_nickname,
                "src": bgm.src,
                "playing": bgm.playing,
                "current_time": bgm.current_time,
                "updated_at": bgm.updated_at,
            }
        )
        dead: list[str] = []
        for cid, client in list(room.clients.items()):
            if cid == exclude_client_id:
                continue
            try:
                await client.websocket.send_text(payload)
            except Exception:
                dead.append(cid)
        for cid in dead:
            room.clients.pop(cid, None)

    async def broadcast_voice_message(self, album_id: str, message: dict[str, Any]) -> None:
        room = self._rooms.get(album_id)
        if not room:
            return
        payload = json.dumps({"type": "voice_message", "message": message})
        dead: list[str] = []
        for cid, client in list(room.clients.items()):
            try:
                await client.websocket.send_text(payload)
            except Exception:
                dead.append(cid)
        for cid in dead:
            room.clients.pop(cid, None)


presence_manager = PresenceManager()
