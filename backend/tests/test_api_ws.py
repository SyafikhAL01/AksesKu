import asyncio
import base64
import contextlib

import pytest
from fastapi.testclient import TestClient

from app.core import auth as auth_mod
from app.core.config import settings
from app.core.session_limit import SessionLimiter
from app.main import app
from app.services import diarization, whisper_stt, yolo_detector


@pytest.fixture(autouse=True)
def _no_model_downloads(monkeypatch):
    monkeypatch.setattr(yolo_detector, "load", lambda: None)
    monkeypatch.setattr(whisper_stt, "load", lambda: None)
    monkeypatch.setattr(diarization, "load", lambda: None)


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
            assert det["sentence"] == "Ada kursi di kiri, jauh, sekitar 4 meter."
            ws.send_json({"type": "stop"})


def test_ws_tunanetra_image_unclear_notice(monkeypatch):
    monkeypatch.setattr(settings, "allowed_origins", "https://aksesku.vercel.app")
    monkeypatch.setattr(yolo_detector, "is_ready", lambda: True)
    monkeypatch.setattr(
        yolo_detector,
        "detect",
        lambda jpeg, conf=0.25: [
            {"label": "chair", "confidence": 0.30, "box": (10.0, 10.0, 100.0, 100.0)},
            {"label": "bottle", "confidence": 0.35, "box": (200.0, 10.0, 240.0, 100.0)},
        ],
    )

    from app.ws import tunanetra as tn_mod

    async def fake_verify(token: str) -> str:
        return "user-123"

    async def fake_create(user_id: str, mode: str) -> str:
        return "sess-unclear"

    async def fake_end(transcript_id: str) -> None:
        return None

    monkeypatch.setattr(tn_mod, "verify_token", fake_verify)
    monkeypatch.setattr(tn_mod.db, "create_transcript", fake_create)
    monkeypatch.setattr(tn_mod.db, "end_transcript", fake_end)

    with TestClient(app) as client, client.websocket_connect(
        "/ws/tunanetra", headers={"origin": "https://aksesku.vercel.app"}
    ) as ws:
        ws.send_json({"type": "auth", "token": "valid"})
        ws.send_json({"type": "start", "mode": "tunanetra", "settings": {"confidence_threshold": 0.5}})
        assert ws.receive_json()["type"] == "ready"
        ws.send_json(
            {"type": "frame", "seq": 1, "w": 640, "h": 480, "data": base64.b64encode(b"x").decode()}
        )
        notice = ws.receive_json()
        assert notice == {"type": "notice", "code": "image_unclear", "message": "Gambar kurang jelas."}
        ws.send_json({"type": "stop"})


def test_ws_tunarungu_speaker_diarization(monkeypatch):
    from app.services import diarization
    from app.ws import tunarungu as tr_mod

    monkeypatch.setattr(settings, "allowed_origins", "https://aksesku.vercel.app")
    monkeypatch.setattr(whisper_stt, "is_ready", lambda: True)
    texts = iter(["Halo semua", "Kita mulai kuliah"])
    monkeypatch.setattr(whisper_stt, "transcribe_pcm16", lambda pcm, sr=16000: next(texts))

    embs = iter([[1.0, 0.0], [0.0, 1.0]])
    monkeypatch.setattr(diarization, "extract_embedding", lambda pcm, sr=16000: next(embs))

    async def fake_verify(token: str) -> str:
        return "user-123"

    async def fake_create(user_id: str, mode: str) -> str:
        return "sess-tr"

    async def fake_add_line(*args, **kwargs) -> str:
        return "line-1"

    async def fake_end(transcript_id: str) -> None:
        return None

    monkeypatch.setattr(tr_mod, "verify_token", fake_verify)
    monkeypatch.setattr(tr_mod.db, "create_transcript", fake_create)
    monkeypatch.setattr(tr_mod.db, "add_transcript_line", fake_add_line)
    monkeypatch.setattr(tr_mod.db, "end_transcript", fake_end)

    pcm = base64.b64encode(b"\x00\x10" * 16000).decode()  # 1 detik PCM16 dengan sinyal aktif
    with TestClient(app) as client, client.websocket_connect(
        "/ws/tunarungu", headers={"origin": "https://aksesku.vercel.app"}
    ) as ws:
        ws.send_json({"type": "auth", "token": "valid"})
        ws.send_json({"type": "start", "mode": "tunarungu", "settings": {"chunk_seconds": 3, "sample_rate": 16000}})
        assert ws.receive_json()["type"] == "ready"
        ws.send_json({"type": "audio", "seq": 1, "sample_rate": 16000, "data": pcm})
        t1 = ws.receive_json()
        assert t1["speaker_label"] == "Pembicara 1"
        ws.send_json({"type": "audio", "seq": 2, "sample_rate": 16000, "data": pcm})
        t2 = ws.receive_json()
        assert t2["speaker_label"] == "Pembicara 2"
        ws.send_json({"type": "stop"})


def test_ws_tunarungu_hybrid_speech_text(monkeypatch):
    from app.ws import tunarungu as tr_mod

    monkeypatch.setattr(settings, "allowed_origins", "https://aksesku.vercel.app")
    monkeypatch.setattr(whisper_stt, "is_ready", lambda: True)

    async def fake_verify(token: str) -> str:
        return "user-123"

    async def fake_create(user_id: str, mode: str) -> str:
        return "sess-hybrid"

    async def fake_add_line(*args, **kwargs) -> str:
        return "line-1"

    async def fake_end(transcript_id: str) -> None:
        return None

    monkeypatch.setattr(tr_mod, "verify_token", fake_verify)
    monkeypatch.setattr(tr_mod.db, "create_transcript", fake_create)
    monkeypatch.setattr(tr_mod.db, "add_transcript_line", fake_add_line)
    monkeypatch.setattr(tr_mod.db, "end_transcript", fake_end)

    with TestClient(app) as client, client.websocket_connect(
        "/ws/tunarungu", headers={"origin": "https://aksesku.vercel.app"}
    ) as ws:
        ws.send_json({"type": "auth", "token": "valid"})
        ws.send_json({"type": "start", "mode": "tunarungu", "settings": {"chunk_seconds": 2, "sample_rate": 16000}})
        assert ws.receive_json()["type"] == "ready"
        ws.send_json({"type": "speech_text", "text": "Halo bro gimana kabarnya"})
        res = ws.receive_json()
        assert res["type"] == "transcript"
        assert res["text"] == "Halo bro gimana kabarnya"
        assert res["speaker_label"] == "Pembicara 1"
        ws.send_json({"type": "stop"})


def test_speakers_enroll_api(monkeypatch):
    from app.api import speakers as sp_mod

    monkeypatch.setattr(diarization, "is_ready", lambda: True)
    monkeypatch.setattr(diarization, "extract_embedding", lambda pcm, sr=16000: [0.1, 0.2, 0.3])

    async def fake_verify(token: str) -> str:
        return "user-123"

    async def fake_add_speaker(owner_id: str, name: str, consent_at: str, voiceprint_bytes: bytes) -> str:
        assert sp_mod.unpack_embedding(voiceprint_bytes) != []
        return "sp-uuid-1"

    monkeypatch.setattr(sp_mod, "verify_token", fake_verify)
    monkeypatch.setattr(sp_mod.db, "add_speaker", fake_add_speaker)

    audio_12s = base64.b64encode(b"\x00\x00" * (16000 * 12)).decode()
    with TestClient(app) as client:
        res = client.post(
            "/api/speakers/enroll",
            headers={"Authorization": "Bearer valid"},
            json={
                "name": "Pak Bambang",
                "consent_at": "2026-12-12T10:00:00Z",
                "sample_rate": 16000,
                "audio": audio_12s,
            },
        )
        assert res.status_code == 201
        assert res.json() == {"id": "sp-uuid-1", "name": "Pak Bambang"}

        # Durasi kurang dari 10 detik ditolak (400)
        short = base64.b64encode(b"\x00\x00" * (16000 * 3)).decode()
        res_bad = client.post(
            "/api/speakers/enroll",
            headers={"Authorization": "Bearer valid"},
            json={
                "name": "Pak Bambang",
                "consent_at": "2026-12-12T10:00:00Z",
                "sample_rate": 16000,
                "audio": short,
            },
        )
        assert res_bad.status_code == 400


def test_recovery_create_and_claim(monkeypatch):
    from app.api import recovery as rec_mod

    monkeypatch.setattr(settings, "recovery_pepper", "test-pepper-secret")
    stored: dict[str, str] = {}

    async def fake_verify(token: str) -> str:
        return "old-user" if token == "tok-old" else "new-user"

    async def fake_save(user_id: str, code_hash: str) -> None:
        stored[code_hash] = user_id

    async def fake_find(code_hash: str) -> str | None:
        return stored.get(code_hash)

    claimed: list[tuple[str, str]] = []

    async def fake_claim(old_id: str, new_id: str) -> None:
        claimed.append((old_id, new_id))
        for k, v in list(stored.items()):
            if v == old_id:
                del stored[k]

    async def fake_delete_auth(user_id: str) -> None:
        return None

    monkeypatch.setattr(rec_mod, "verify_token", fake_verify)
    monkeypatch.setattr(rec_mod.db, "save_recovery_code", fake_save)
    monkeypatch.setattr(rec_mod.db, "find_recovery_owner", fake_find)
    monkeypatch.setattr(rec_mod.db, "claim_recovery", fake_claim)
    monkeypatch.setattr(rec_mod.db, "delete_auth_user", fake_delete_auth)

    with TestClient(app) as client:
        res_create = client.post("/api/recovery/create", headers={"Authorization": "Bearer tok-old"})
        assert res_create.status_code == 201
        code = res_create.json()["code"]
        assert len(code) == 14  # XXXX-XXXX-XXXX

        res_claim = client.post(
            "/api/recovery/claim",
            headers={"Authorization": "Bearer tok-new"},
            json={"code": code},
        )
        assert res_claim.status_code == 200
        assert claimed == [("old-user", "new-user")]

        # Sekali pakai: klaim kedua harus 404
        res_again = client.post(
            "/api/recovery/claim",
            headers={"Authorization": "Bearer tok-new"},
            json={"code": code},
        )
        assert res_again.status_code == 404
