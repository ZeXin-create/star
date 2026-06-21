"""In-memory star-trail graffiti room for the galaxy page."""

from __future__ import annotations

import asyncio
import json
import time
from dataclasses import dataclass, field
from typing import Any
from uuid import uuid4

from fastapi import WebSocket

TRAIL_TTL_S = 30.0


@dataclass
class GraffitiPoint:
    x: float
    y: float
    z: float


@dataclass
class GraffitiTrail:
    trail_id: str
    client_id: str
    nickname: str
    points: list[GraffitiPoint]
    created_at: float = field(default_factory=time.time)

    def is_expired(self, now: float | None = None) -> bool:
        ts = now if now is not None else time.time()
        return ts - self.created_at > TRAIL_TTL_S


class GalaxyGraffitiManager:
    def __init__(self) -> None:
        self._clients: dict[str, WebSocket] = {}
        self._nicknames: dict[str, str] = {}
        self._trails: dict[str, GraffitiTrail] = {}
        self._lock = asyncio.Lock()

    def _prune_expired(self) -> list[str]:
        now = time.time()
        expired = [tid for tid, t in self._trails.items() if t.is_expired(now)]
        for tid in expired:
            self._trails.pop(tid, None)
        return expired

    def _trail_payload(self, trail: GraffitiTrail) -> dict[str, Any]:
        return {
            "trail_id": trail.trail_id,
            "client_id": trail.client_id,
            "nickname": trail.nickname,
            "points": [{"x": p.x, "y": p.y, "z": p.z} for p in trail.points],
            "created_at": trail.created_at,
        }

    def _active_trails_payload(self) -> list[dict[str, Any]]:
        self._prune_expired()
        return [self._trail_payload(t) for t in self._trails.values()]

    async def connect(self, client_id: str, websocket: WebSocket, nickname: str) -> None:
        await websocket.accept()
        async with self._lock:
            self._clients[client_id] = websocket
            self._nicknames[client_id] = nickname
        await websocket.send_text(
            json.dumps(
                {
                    "type": "snapshot",
                    "trails": self._active_trails_payload(),
                    "client_id": client_id,
                }
            )
        )

    async def disconnect(self, client_id: str) -> None:
        async with self._lock:
            self._clients.pop(client_id, None)
            self._nicknames.pop(client_id, None)

    async def add_trail(
        self,
        client_id: str,
        points: list[dict[str, float]],
    ) -> GraffitiTrail | None:
        if len(points) < 2:
            return None

        async with self._lock:
            nickname = self._nicknames.get(client_id, "访客")
            trail = GraffitiTrail(
                trail_id=str(uuid4()),
                client_id=client_id,
                nickname=nickname,
                points=[
                    GraffitiPoint(
                        x=float(p.get("x", 0)),
                        y=float(p.get("y", 0)),
                        z=float(p.get("z", 0)),
                    )
                    for p in points
                ],
            )
            self._trails[trail.trail_id] = trail
            self._prune_expired()
        await self._broadcast(
            {"type": "trail_added", "trail": self._trail_payload(trail)}
        )
        return trail

    async def broadcast_expired(self, trail_ids: list[str]) -> None:
        if not trail_ids:
            return
        await self._broadcast({"type": "trails_expired", "trail_ids": trail_ids})

    async def _broadcast(self, payload: dict[str, Any]) -> None:
        message = json.dumps(payload)
        dead: list[str] = []
        for cid, ws in list(self._clients.items()):
            try:
                await ws.send_text(message)
            except Exception:
                dead.append(cid)
        for cid in dead:
            self._clients.pop(cid, None)
            self._nicknames.pop(cid, None)


galaxy_graffiti_manager = GalaxyGraffitiManager()
