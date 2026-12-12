"""backend/app/ws/tunanetra.py -- Mode Tunanetra Sprint 1 (TN-01, TN-02, TN-03, TN-05, NF-03)."""
import asyncio
import base64
import contextlib
import json
import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from app.core.auth import AuthError, verify_token
from app.core.config import settings
from app.core.schemas import AuthMessage, FrameMessage, StartMessage
from app.core.session_limit import limiter
from app.core.supabase_client import db
from app.logic.kalimat_id import susun_kalimat
from app.logic.posisi_jarak import Box, jarak, posisi
from app.services import yolo_detector

log = logging.getLogger("aksesku.ws.tunanetra")
router = APIRouter()

MAX_FRAME_BYTES = 512 * 1024


class LatestFrameSlot:
    """Menyimpan hanya frame terbaru; frame lama yang belum diproses dibuang (NF-03)."""

    def __init__(self) -> None:
        self._frame: FrameMessage | None = None
        self._event = asyncio.Event()
        self._closed = False
        self.dropped = 0

    def put(self, frame: FrameMessage) -> None:
        if self._frame is not None:
            self.dropped += 1
        self._frame = frame
        self._event.set()

    def close(self) -> None:
        self._closed = True
        self._event.set()

    async def take(self) -> FrameMessage | None:
        while self._frame is None:
            if self._closed:
                return None
            self._event.clear()
            if self._frame is None and not self._closed:
                await self._event.wait()
        frame = self._frame
        self._frame = None
        return frame


async def kirim(ws: WebSocket, **pesan) -> None:
    await ws.send_text(json.dumps(pesan, ensure_ascii=False))


@router.websocket("/ws/tunanetra")
async def ws_tunanetra(ws: WebSocket) -> None:
    # 1. Origin (browser tidak menerapkan CORS pada WebSocket)
    if ws.headers.get("origin") not in settings.allowed_origins_list:
        await ws.accept()
        await ws.close(code=4403)
        return
    await ws.accept()

    # 2. Autentikasi: pesan pertama harus auth dalam 10 detik
    try:
        raw = await asyncio.wait_for(ws.receive_text(), timeout=10)
        auth_msg = AuthMessage.model_validate_json(raw)
        user_id = await verify_token(auth_msg.token)
    except TimeoutError:
        await ws.close(code=4408)
        return
    except (AuthError, ValidationError, json.JSONDecodeError):
        await kirim(ws, type="error", code="auth_failed", message="Sesi tidak valid, silakan daftar ulang.")
        await ws.close(code=4401)
        return

    if not yolo_detector.is_ready():
        await kirim(ws, type="error", code="model_loading", message="Server sedang menyiapkan model.")
        await ws.close(code=1013)
        return

    # 3. Batas sesi aktif (EN-03)
    if not await limiter.acquire():
        await kirim(ws, type="busy", message="Server sedang penuh, coba lagi sebentar.")
        await ws.close(code=1013)
        return

    session_id: str | None = None
    slot = LatestFrameSlot()
    try:
        # 4. Tunggu start
        raw_start = await ws.receive_text()
        try:
            start_msg = StartMessage.model_validate_json(raw_start)
        except ValidationError:
            start_msg = None
        if start_msg is None or start_msg.mode != "tunanetra":
            await kirim(ws, type="error", code="bad_state", message="Mulai dengan pesan start.")
            return

        conf = (
            start_msg.settings.confidence_threshold
            if start_msg.settings.confidence_threshold is not None
            else settings.conf_threshold
        )
        session_id = await db.create_transcript(user_id, mode="tunanetra")
        await kirim(ws, type="ready", session_id=session_id)

        async def reader() -> None:
            while True:
                raw_msg = await ws.receive_text()
                msg = json.loads(raw_msg)
                tipe = msg.get("type")
                if tipe == "stop":
                    slot.close()
                    break
                if tipe == "ping":
                    await kirim(ws, type="pong")
                    continue
                if tipe != "frame":
                    await kirim(ws, type="error", code="bad_message", message="Pesan tidak dikenal.")
                    continue
                try:
                    frame = FrameMessage.model_validate(msg)
                except ValidationError:
                    await kirim(ws, type="error", code="bad_message", message="Format frame tidak valid.")
                    continue
                if len(frame.data) * 3 // 4 > MAX_FRAME_BYTES:
                    await kirim(ws, type="error", code="payload_too_large", message="Gambar terlalu besar.")
                    continue
                slot.put(frame)

        async def worker() -> None:
            while True:
                frame = await slot.take()
                if frame is None:
                    break
                jpeg = base64.b64decode(frame.data)
                dets = await asyncio.to_thread(yolo_detector.detect, jpeg, conf)
                if not dets:
                    continue

                items = []
                for d in dets:
                    x1, y1, x2, y2 = d["box"]
                    b = Box(x1, y1, x2, y2)
                    pos = posisi(b, frame.w)
                    dist = jarak(b, frame.w, frame.h, settings.near_area_ratio, settings.mid_area_ratio)
                    items.append(
                        {
                            "label": d["label"],
                            "confidence": d["confidence"],
                            "position": pos,
                            "distance": dist,
                            "danger": False,  # TN-04 (prioritas bahaya) dijadwalkan di Sprint 2
                        }
                    )

                kalimat = susun_kalimat(items, settings.max_items_per_sentence)
                if not kalimat:
                    continue
                await kirim(
                    ws,
                    type="detections",
                    seq=frame.seq,
                    items=items[: settings.max_items_per_sentence],
                    sentence=kalimat,
                    speak=True,
                )
                await db.add_detection_log(
                    session_id,
                    kalimat,
                    items[: settings.max_items_per_sentence],
                    has_danger=False,
                )

        reader_task = asyncio.create_task(reader())
        worker_task = asyncio.create_task(worker())
        try:
            await asyncio.gather(reader_task, worker_task)
        finally:
            slot.close()
            for task in (reader_task, worker_task):
                if not task.done():
                    task.cancel()
    except WebSocketDisconnect:
        pass
    except Exception:
        log.exception("galat sesi tunanetra")
        with contextlib.suppress(Exception):
            await kirim(ws, type="error", code="internal", message="Terjadi gangguan pada server.")
    finally:
        await limiter.release()
        if session_id:
            await db.end_transcript(session_id)
