import asyncio
import json
from unittest.mock import AsyncMock, MagicMock

import httpx
import pytest
from fastapi.testclient import TestClient

from app import CameraCache, create_app, fetch_frame, load_camera_config

HOSTS = {"images.example.org"}
CAMERAS = [{"id": "melaka-01", "name": "Melaka Example Camera", "district": "Melaka City", "source": "Authorised operator", "url": "https://images.example.org/camera.jpg"}]


def test_config_requires_allowlisted_https_host():
    with pytest.raises(RuntimeError, match="CAMERA_ALLOWED_HOSTS"):
        load_camera_config(json.dumps(CAMERAS), set())


def test_config_rejects_http_and_credentials():
    for url in ("http://images.example.org/camera.jpg", "https://user:pass@images.example.org/camera.jpg"):
        row = [{**CAMERAS[0], "url": url}]
        with pytest.raises(RuntimeError):
            load_camera_config(json.dumps(row), HOSTS)


def test_config_rejects_duplicate_ids():
    with pytest.raises(RuntimeError, match="duplicate"):
        load_camera_config(json.dumps(CAMERAS * 2), HOSTS)


def test_public_api_does_not_expose_upstream_url_and_admin_is_protected():
    app = create_app(cameras=CAMERAS.copy(), admin_token="test-secret", start_poller=False, allowed_hosts=HOSTS)
    with TestClient(app) as client:
        response = client.get("/api/cameras")
        assert response.status_code == 200
        assert response.json()["cameras"][0]["status"] == "PENDING"
        assert "url" not in response.json()["cameras"][0]
        payload = {**CAMERAS[0], "id": "melaka-02", "url": "https://images.example.org/new.jpg"}
        assert client.post("/api/cameras", json=payload).status_code == 401
        assert client.post("/api/cameras", json=payload, headers={"Authorization": "Bearer test-secret"}).status_code == 201


def test_admin_rejects_non_allowlisted_host():
    app = create_app(cameras=[], admin_token="test-secret", start_poller=False, allowed_hosts=HOSTS)
    with TestClient(app) as client:
        payload = {"id": "external-01", "name": "External", "url": "https://not-allowed.example/camera.jpg"}
        response = client.post("/api/cameras", json=payload, headers={"Authorization": "Bearer test-secret"})
        assert response.status_code == 422


def test_snapshot_returns_404_until_a_frame_exists():
    app = create_app(cameras=CAMERAS.copy(), start_poller=False)
    with TestClient(app) as client:
        assert client.get("/api/snapshot/melaka-01").status_code == 404


def test_identical_frame_is_unchanged_and_age_uses_last_change():
    async def run():
        cache = CameraCache()
        await cache.update(CAMERAS[0], b"frame-a", "image/jpeg", 100.0)
        await cache.update(CAMERAS[0], b"frame-a", "image/jpeg", 130.0)
        listing = await cache.public_list(CAMERAS, 140.0)
        assert listing[0]["status"] == "UNCHANGED"
        assert listing[0]["age_sec"] == 40
    asyncio.run(run())


def test_fetch_rejects_non_image_content_type():
    async def run():
        response = MagicMock()
        response.headers = {"content-type": "text/html"}
        response.raise_for_status = MagicMock()
        response.aiter_bytes = MagicMock(return_value=aiter([b"not an image"]))
        stream = AsyncMock()
        stream.__aenter__.return_value = response
        stream.__aexit__.return_value = False
        client = MagicMock()
        client.stream.return_value = stream
        cache = CameraCache()
        await fetch_frame(client, CAMERAS[0], cache, now_fn=lambda: 100.0)
        listing = await cache.public_list(CAMERAS, 100.0)
        assert listing[0]["status"] == "OFFLINE"
        assert "content type" in listing[0]["error"]
    asyncio.run(run())


async def aiter(items):
    for item in items:
        yield item


def test_stale_status_after_freshness_window():
    async def run():
        cache = CameraCache()
        await cache.update(CAMERAS[0], b"frame", "image/jpeg", 100.0)
        listing = await cache.public_list(CAMERAS, 281.0)
        assert listing[0]["status"] == "STALE"
        assert listing[0]["age_sec"] == 181
    asyncio.run(run())
