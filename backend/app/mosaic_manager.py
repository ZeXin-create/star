"""Realtime WebSocket rooms for album star-mosaic sessions."""

from __future__ import annotations

import asyncio
import json
from typing import Any
from uuid import UUID

from fastapi import WebSocket


class MosaicManager:
    def __init__(self) -> None:
        self._rooms: dict[str, dict[str, WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, album_id: UUID, client_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        key = str(album_id)
        async with self._lock:
            self._rooms.setdefault(key, {})[client_id] = websocket

    async def disconnect(self, album_id: UUID, client_id: str) -> None:
        key = str(album_id)
        async with self._lock:
            room = self._rooms.get(key)
            if not room:
                return
            room.pop(client_id, None)
            if not room:
                self._rooms.pop(key, None)

    async def send_snapshot(
        self,
        websocket: WebSocket,
        payload: dict[str, Any],
        client_id: str,
    ) -> None:
        await websocket.send_text(
            json.dumps({"type": "snapshot", "client_id": client_id, **payload})
        )

    async def broadcast_cell(
        self,
        album_id: UUID,
        cell: dict[str, Any],
        image_url: str | None,
    ) -> None:
        await self._broadcast(
            str(album_id),
            {
                "type": "cell_placed",
                "cell": cell,
                "image_url": image_url,
            },
        )

    async def _broadcast(self, room_key: str, payload: dict[str, Any]) -> None:
        message = json.dumps(payload)
        async with self._lock:
            room = dict(self._rooms.get(room_key, {}))
        dead: list[str] = []
        for cid, ws in room.items():
            try:
                await ws.send_text(message)
            except Exception:
                dead.append(cid)
        if dead:
            async with self._lock:
                r = self._rooms.get(room_key, {})
                for cid in dead:
                    r.pop(cid, None)


mosaic_manager = MosaicManager()
