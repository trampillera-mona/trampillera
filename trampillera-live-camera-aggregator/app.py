"""TRAMPILLERA MEDIA live camera snapshot aggregator.

Only explicitly allow-listed HTTPS image endpoints are fetched. This service is intended for public sources whose operators permit automated retrieval.
"""
from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import time
from contextlib import asynccontextmanager, suppress
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response, status
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator

LOGGER = logging.getLogger("trampillera.camera_aggregator")
MYT = ZoneInfo("Asia/Kuala_Lumpur")
CAMERA_ID = re.compile(r"^[a-z0-9][a-z0-9_-]{1,39}$")
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 4 * 1024 * 1024
MAX_CAMERAS = 100
DEFAULT_POLL_SECONDS = 30
STALE_AFTER_SECONDS = 180
FRONTEND = Path(__file__).parent / "frontend"


def parse_allowed_hosts(raw: str | None = None) -> set[str]:
    value = os.getenv("CAMERA_ALLOWED_HOSTS", "") if raw is None else raw
    return {host.strip().lower() for host in value.split(",") if host.strip()}


def load_camera_config(raw: str | None = None, allowed_hosts: set[str] | None = None) -> list[dict[str, str]]:
    value = os.getenv("CAMERA_SOURCES_JSON", "[]") if raw is None else raw
    hosts = parse_allowed_hosts() if allowed_hosts is None else allowed_hosts
    try:
        rows = json.loads(value)
    except json.JSONDecodeError as exc:
        raise RuntimeError("CAMERA_SOURCES_JSON must contain valid JSON") from exc
    if not isinstance(rows, list) or len(rows) > MAX_CAMERAS:
        raise RuntimeError(f"Camera configuration must be a list of at most {MAX_CAMERAS} sources")
    result: list[dict[str, str]] = []
    seen: set[str] = set()
    for row in rows:
        if not isinstance(row, dict):
            raise RuntimeError("Each camera source must be an object")
        camera_id = str(row.get("id", "")).strip().lower()
        name = str(row.get("name", "")).strip()
        district = str(row.get("district", "Malaysia")).strip()
        source = str(row.get("source", "Authorised public source")).strip()
        url = str(row.get("url", "")).strip()
        parsed = urlparse(url)
        host = (parsed.hostname or "").lower()
        if not CAMERA_ID.fullmatch(camera_id) or camera_id in seen:
            raise RuntimeError(f"Invalid or duplicate camera ID: {camera_id!r}")
        if parsed.scheme != "https" or not host or parsed.username or parsed.password:
            raise RuntimeError(f"Camera {camera_id}: source URL must be HTTPS without embedded credentials")
        if host not in hosts:
            raise RuntimeError(f"Camera {camera_id}: hostname is not in CAMERA_ALLOWED_HOSTS")
        if not name or len(name) > 120 or len(district) > 80 or len(source) > 120:
            raise RuntimeError(f"Camera {camera_id}: invalid display metadata")
        seen.add(camera_id)
        result.append({"id": camera_id, "name": name, "district": district, "source": source, "url": url})
    return result


class CameraCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    id: str = Field(min_length=2, max_length=40, pattern=r"^[a-zA-Z0-9][a-zA-Z0-9_-]+$")
    name: str = Field(min_length=1, max_length=120)
    district: str = Field(default="Malaysia", max_length=80)
    source: str = Field(default="Authorised public source", max_length=120)
    url: HttpUrl

    @field_validator("url")
    @classmethod
    def require_https(cls, value: HttpUrl) -> HttpUrl:
        if value.scheme != "https" or value.username or value.password:
            raise ValueError("Camera URLs must use HTTPS and must not contain credentials")
        return value


class CameraCache:
    def __init__(self) -> None:
        self.entries: dict[str, dict[str, Any]] = {}
        self.lock = asyncio.Lock()

    async def update(self, camera: dict[str, str], payload: bytes, content_type: str, now: float) -> None:
        async with self.lock:
            previous = self.entries.get(camera["id"], {})
            changed = previous.get("data") != payload
            self.entries[camera["id"]] = {
                **{key: camera[key] for key in ("id", "name", "district", "source")},
                "data": payload,
                "content_type": content_type,
                "updated_ts": now if changed else previous.get("updated_ts", now),
                "last_checked_ts": now,
                "status": "FRESH" if changed else "UNCHANGED",
                "error": None,
            }

    async def fail(self, camera: dict[str, str], message: str, now: float) -> None:
        async with self.lock:
            previous = self.entries.get(camera["id"], {})
            self.entries[camera["id"]] = {
                **{key: camera[key] for key in ("id", "name", "district", "source")},
                **{key: previous[key] for key in ("data", "content_type", "updated_ts") if key in previous},
                "last_checked_ts": now,
                "status": "OFFLINE",
                "error": message[:160],
            }

    async def public_list(self, cameras: list[dict[str, str]], now: float) -> list[dict[str, Any]]:
        async with self.lock:
            result = []
            for camera in cameras:
                entry = self.entries.get(camera["id"], {})
                updated = entry.get("updated_ts")
                age = int(now - updated) if updated else -1
                state = entry.get("status", "PENDING")
                if updated and age > STALE_AFTER_SECONDS:
                    state = "STALE"
                result.append({
                    **{key: camera[key] for key in ("id", "name", "district", "source")},
                    "status": state,
                    "updated_myt": datetime.fromtimestamp(updated, MYT).strftime("%H:%M:%S · %d %b %Y MYT") if updated else None,
                    "age_sec": age,
                    "error": entry.get("error"),
                    "snapshot_url": f"/api/snapshot/{camera['id']}" if entry.get("data") else None,
                })
            return result


async def fetch_frame(client: httpx.AsyncClient, camera: dict[str, str], cache: CameraCache, now_fn=time.time) -> None:
    try:
        async with client.stream("GET", camera["url"], follow_redirects=False) as response:
            response.raise_for_status()
            content_type = response.headers.get("content-type", "").split(";", 1)[0].strip().lower()
            if content_type not in ALLOWED_TYPES:
                raise ValueError("Source did not return an approved image content type")
            declared = response.headers.get("content-length")
            if declared and int(declared) > MAX_IMAGE_BYTES:
                raise ValueError("Image exceeds the 4 MiB size limit")
            chunks = bytearray()
            async for chunk in response.aiter_bytes():
                chunks.extend(chunk)
                if len(chunks) > MAX_IMAGE_BYTES:
                    raise ValueError("Image exceeds the 4 MiB size limit")
            if not chunks:
                raise ValueError("Source returned an empty image")
            await cache.update(camera, bytes(chunks), content_type, now_fn())
    except (httpx.HTTPError, ValueError, OSError) as exc:
        await cache.fail(camera, str(exc) or type(exc).__name__, now_fn())


async def poll_loop(cameras: list[dict[str, str]], cache: CameraCache, interval: int) -> None:
    limits = httpx.Limits(max_connections=10, max_keepalive_connections=5)
    timeout = httpx.Timeout(8.0, connect=4.0)
    semaphore = asyncio.Semaphore(5)
    async with httpx.AsyncClient(timeout=timeout, limits=limits, headers={"User-Agent": "TRAMPILLERA-MEDIA-Camera-Aggregator/1.0"}) as client:
        while True:
            async def bounded(camera: dict[str, str]) -> None:
                async with semaphore:
                    await fetch_frame(client, camera, cache)
            await asyncio.gather(*(bounded(camera) for camera in cameras))
            await asyncio.sleep(interval)


def create_app(*, cameras: list[dict[str, str]] | None = None, admin_token: str | None = None, poll_interval: int | None = None, start_poller: bool = True, allowed_hosts: set[str] | None = None) -> FastAPI:
    allowed_hosts = parse_allowed_hosts() if allowed_hosts is None else {host.lower() for host in allowed_hosts}
    configured = load_camera_config(allowed_hosts=allowed_hosts) if cameras is None else cameras
    token = os.getenv("CAMERA_ADMIN_TOKEN") if admin_token is None else admin_token
    interval = max(10, min(300, poll_interval or int(os.getenv("CAMERA_POLL_INTERVAL", DEFAULT_POLL_SECONDS))))
    cache = CameraCache()
    task: asyncio.Task | None = None

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        nonlocal task
        if start_poller and configured:
            task = asyncio.create_task(poll_loop(configured, cache, interval))
        yield
        if task:
            task.cancel()
            with suppress(asyncio.CancelledError):
                await task

    app = FastAPI(title="TRAMPILLERA MEDIA — Camera Aggregator", version="1.0.0", lifespan=lifespan)
    app.state.cameras = configured
    app.state.cache = cache
    app.state.admin_token = token
    app.state.started_at = time.time()
    app.mount("/assets", StaticFiles(directory=FRONTEND), name="assets")

    async def require_admin(authorization: str | None = Header(default=None)) -> None:
        if not token:
            raise HTTPException(status_code=503, detail="Camera administration is disabled: CAMERA_ADMIN_TOKEN is not configured")
        if authorization != f"Bearer {token}":
            raise HTTPException(status_code=401, detail="A valid administrator token is required")

    @app.get("/", include_in_schema=False)
    async def home() -> FileResponse:
        return FileResponse(FRONTEND / "index.html")

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok", "service": "camera-aggregator"}

    @app.get("/api/cameras")
    async def list_cameras(request: Request) -> dict[str, Any]:
        now = time.time()
        return {
            "service": "TRAMPILLERA MEDIA — MALAYSIA LIVE CAMERA NETWORK",
            "server_time_myt": datetime.fromtimestamp(now, MYT).strftime("%H:%M:%S · %d %b %Y"),
            "poll_interval_sec": interval,
            "count": len(configured),
            "capacity": MAX_CAMERAS,
            "cameras": await cache.public_list(configured, now),
        }

    @app.get("/api/snapshot/{camera_id}")
    async def get_snapshot(camera_id: str) -> Response:
        async with cache.lock:
            entry = cache.entries.get(camera_id)
            if not entry or not entry.get("data"):
                raise HTTPException(status_code=404, detail="No cached image is available for this source")
            return Response(entry["data"], media_type=entry["content_type"], headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})

    @app.post("/api/cameras", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
    async def add_camera(payload: CameraCreate) -> dict[str, str]:
        camera = payload.model_dump(mode="json")
        camera["url"] = str(payload.url)
        host = (urlparse(camera["url"]).hostname or "").lower()
        if host not in allowed_hosts:
            raise HTTPException(status_code=422, detail="Camera hostname is not in CAMERA_ALLOWED_HOSTS")
        if any(existing["id"] == camera["id"].lower() for existing in configured):
            raise HTTPException(status_code=409, detail="Camera ID already exists")
        if len(configured) >= MAX_CAMERAS:
            raise HTTPException(status_code=409, detail="Camera capacity reached")
        camera["id"] = camera["id"].lower()
        configured.append(camera)
        return {"status": "added", "id": camera["id"], "note": "The source will be polled on the next collection cycle."}

    return app


app = create_app()
