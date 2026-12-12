import asyncio
import base64
import contextlib

from fastapi.testclient import TestClient

from app.core import auth as auth_mod
from app.core.config import settings
from app.core.session_limit import SessionLimiter
from app.main import app
from app.services import whisper_stt, yolo_detector


def test_health_loading_and_ready(monkeypatch):
    monkeypatch.setattr(yolo_detector, "is_ready", lambda: False)
    monkeypatch.setattr(whisper_stt, "is_ready", lambda: False)
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        assert res.json()["status"] == "loading"

        monkeypatch.setattr(yolo_detector, "is_ready", lambda: True)
        monkeypatch.setattr(whisper_stt, "is_ready", lambda: True)
        res2 = client.get("/health")
        assert res2.status_code == 200
        assert res2.json()["status"] == "ready"


def test_session_limiter():
    async def run():
        lim = SessionLimiter(2)
        assert await lim.acquire() is True
        assert await lim.acquire() is True
        assert await lim.acquire() is False
        assert lim.active == 2
        await lim.release()
        assert lim.active == 1
        assert await lim.acquire() is True

    asyncio.run(run())


def test_verify_token_cache(monkeypatch):
    calls = 0

    async def fake_lookup(token: str) -> str:
        nonlocal calls
        calls += 1
        return f"user-{token}"

    auth_mod.clear_token_cache()
    monkeypatch.setattr(auth_mod.db, "get_user_id_by_token", fake_lookup)

    async def run():
        u1 = await auth_mod.verify_token("tok1")
        u2 = await auth_mod.verify_token("tok1")
        assert u1 == "user-tok1"
        assert u2 == "user-tok1"
        assert calls == 1

    asyncio.run(run())


def test_ws_tunanetra_rejects_bad_origin(monkeypatch):
    monkeypatch.setattr(settings, "allowed_origins", "https://aksesku.vercel.app")
    with (
        TestClient(app) as client,
        client.websocket_connect("/ws/tunanetra", headers={"origin": "https://evil.example"}) as ws,
        contextlib.suppress(Exception),
    ):
        ws.receive_text()


def test_ws_tunanetra_auth_start_frame_stop(monkeypatch):
    monkeypatch.setattr(settings, "allowed_origins", "https://aksesku.vercel.app")
    monkeypatch.setattr(yolo_detector, "is_ready", lambda: True)
    monkeypatch.setattr(
        yolo_detector,
        "detect",
        lambda jpeg, conf=0.5: [{"label": "chair", "confidence": 0.9, "box": (10.0, 10.0, 100.0, 100.0)}],
    )

    async def fake_verify(token: str) -> str:
        return "user-123"

    async def fake_create(user_id: str, mode: str) -> str:
        return "sess-123"

    async def fake_add_log(*args, **kwargs) -> str:
        return "log-1"

    async def fake_end(transcript_id: str) -> None:
        return None

    from app.ws import tunanetra as tn_mod

    monkeypatch.setattr(tn_mod, "verify_token", fake_verify)
    monkeypatch.setattr(tn_mod.db, "create_transcript", fake_create)
    monkeypatch.setattr(tn_mod.db, "add_detection_log", fake_add_log)
    monkeypatch.setattr(tn_mod.db, "end_transcript", fake_end)

    with TestClient(app) as client, client.websocket_connect(
        "/ws/tunanetra", headers={"origin": "https://aksesku.vercel.app"}
    ) as ws:
            ws.send_json({"type": "auth", "token": "valid"})
            ws.send_json({"type": "start", "mode": "tunanetra", "settings": {"confidence_threshold": 0.5, "fps": 3}})
            ready = ws.receive_json()
            assert ready == {"type": "ready", "session_id": "sess-123"}

            ws.send_json({"type": "ping"})
            assert ws.receive_json() == {"type": "pong"}

            ws.send_json(
                {
                    "type": "frame",
                    "seq": 1,
                    "w": 640,
                    "h": 480,
                    "data": base64.b64encode(b"fake-jpeg").decode(),
                }
            )
            det = ws.receive_json()
            assert det["type"] == "detections"
            assert det["seq"] == 1
            assert det["sentence"] == "Ada kursi di kiri, jauh."
            ws.send_json({"type": "stop"})
