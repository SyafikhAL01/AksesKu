"""backend/app/ws/tunanetra.py -- Mode Tunanetra Sprint 2 (TN-01..07, NF-03)."""
import asyncio
import base64
import contextlib
import json
import logging
import time

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from app.core.auth import AuthError, verify_token
from app.core.config import settings
from app.core.schemas import AuthMessage, FrameMessage, StartMessage
from app.core.session_limit import limiter
from app.core.supabase_client import db
from app.logic.filter_ulang import RepeatFilter
from app.logic.kalimat_id import (
    pesan_gambar_kurang_jelas,
    ringkas_sekitar,
    susun_kalimat,
)
from app.logic.posisi_jarak import Box, jarak, perkiraan_meter, posisi
from app.logic.prioritas_bahaya import is_danger, urutkan
from app.services import camera_quality, ocr, yolo_detector

log = logging.getLogger("aksesku.ws.tunanetra")
router = APIRouter()

MAX_FRAME_BYTES = 512 * 1024
YOLO_RAW_CONF = 0.25  # ambang rendah agar mayoritas meragukan (TN-07) dapat dihitung
SPEAK_COOLDOWN_S = 3.0  # jeda minimal antar-ucapan biasa agar tidak spam suara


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
        target_label = start_msg.settings.target_label
        session_id = await db.create_transcript(user_id, mode="tunanetra")
        await kirim(ws, type="ready", session_id=session_id)

        filtr = RepeatFilter(absent_s=settings.absent_s)
        last_unclear = -1e9
        last_speak = -1e9
        last_quality_check = -1e9
        last_quality_notice = -1e9
        last_jpeg: bytes | None = None
        last_items: list[dict] = []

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
                if tipe == "command":
                    cmd_name = msg.get("name")
                    if cmd_name == "ocr":
                        if not last_jpeg:
                            await kirim(ws, type="notice", code="no_text", message="Tidak ada tulisan terbaca.")
                        else:
                            text = await asyncio.to_thread(ocr.read_text, last_jpeg)
                            if text:
                                await kirim(ws, type="info", kind="ocr", text=text, speak=True)
                            else:
                                await kirim(ws, type="notice", code="no_text", message="Tidak ada tulisan terbaca.")
                        continue
                    if cmd_name == "summary":
                        summary_text = ringkas_sekitar(last_items)
                        await kirim(ws, type="info", kind="summary", text=summary_text, speak=True)
                        continue
                    if cmd_name == "money":
                        if not last_jpeg:
                            await kirim(ws, type="info", kind="money", text="Tidak yakin, arahkan kamera lebih dekat.", speak=True)
                        else:
                            money_text = await asyncio.to_thread(yolo_detector.detect_money, last_jpeg)
                            await kirim(ws, type="info", kind="money", text=money_text, speak=True)
                        continue
                    await kirim(ws, type="error", code="bad_message", message="Perintah tidak dikenal.")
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
            nonlocal last_unclear, last_speak, last_quality_check, last_quality_notice, last_jpeg, last_items
            while True:
                frame = await slot.take()
                if frame is None:
                    break
                jpeg = base64.b64decode(frame.data)
                last_jpeg = jpeg

                # TN-13: cek kualitas kamera maks 1x/detik, cooldown UNCLEAR_COOLDOWN_S
                now_q = time.monotonic()
                if now_q - last_quality_check >= 1.0:
                    last_quality_check = now_q
                    q_issue = await asyncio.to_thread(
                        camera_quality.check_quality,
                        jpeg,
                        settings.brightness_min,
                        settings.blur_var_min,
                        settings.covered_std_max,
                    )
                    if q_issue and now_q - last_quality_notice >= settings.unclear_cooldown_s:
                        last_quality_notice = now_q
                        await kirim(ws, type="notice", code=q_issue[0], message=q_issue[1])
                semua = await asyncio.to_thread(yolo_detector.detect, jpeg, min(YOLO_RAW_CONF, conf))
                dets = [d for d in semua if d["confidence"] >= conf]

                # TN-07: minimal 2 deteksi dan mayoritasnya meragukan -> "Gambar kurang jelas."
                ragu = len(semua) - len(dets)
                sekarang = time.monotonic()
                if (
                    len(semua) >= 2
                    and ragu > len(semua) / 2
                    and sekarang - last_unclear >= settings.unclear_cooldown_s
                ):
                    last_unclear = sekarang
                    await kirim(
                        ws,
                        type="notice",
                        code="image_unclear",
                        message=pesan_gambar_kurang_jelas(),
                    )

                if not dets:
                    # Fallback aman bila ada deteksi keyakinan rendah (0.28..conf) & masuk jangkauan <= 5 m
                    kandidat = [d for d in semua if d["confidence"] >= 0.28]
                    if len(kandidat) >= 1:
                        d0 = max(kandidat, key=lambda d: d["confidence"])
                        x1, y1, x2, y2 = d0["box"]
                        b0 = Box(x1, y1, x2, y2)
                        m0 = perkiraan_meter(b0, frame.w, frame.h)
                        if m0 is not None:
                            pos0 = posisi(b0, frame.w)
                            dist0 = jarak(b0, frame.w, frame.h, settings.near_area_ratio, settings.mid_area_ratio)
                            m_str = str(int(m0)) if float(m0).is_integer() else str(m0).replace(".", ",")
                            should_speak = sekarang - last_speak >= SPEAK_COOLDOWN_S
                            if should_speak:
                                last_speak = sekarang
                            await kirim(
                                ws,
                                type="detections",
                                seq=frame.seq,
                                items=[
                                    {
                                        "label": d0["label"],
                                        "confidence": d0["confidence"],
                                        "position": pos0,
                                        "distance": dist0,
                                        "meters": m0,
                                        "danger": False,
                                        "box": [x1 / frame.w, y1 / frame.h, x2 / frame.w, y2 / frame.h],
                                    }
                                ],
                                sentence=f"Ada objek di {pos0}, {dist0}, sekitar {m_str} meter.",
                                speak=should_speak,
                            )
                    else:
                        await kirim(ws, type="detections", seq=frame.seq, items=[], sentence="", speak=False)
                    continue

                items = []
                for d in dets:
                    x1, y1, x2, y2 = d["box"]
                    b = Box(x1, y1, x2, y2)
                    meters = perkiraan_meter(b, frame.w, frame.h)
                    # Cek masuk jangkauan <= 5 meter sebelum dibacakan
                    if meters is None:
                        continue
                    pos = posisi(b, frame.w)
                    dist = jarak(b, frame.w, frame.h, settings.near_area_ratio, settings.mid_area_ratio)
                    items.append(
                        {
                            "label": d["label"],
                            "confidence": d["confidence"],
                            "position": pos,
                            "distance": dist,
                            "meters": meters,
                            "danger": is_danger(d["label"], pos, dist),
                            "box": [x1 / frame.w, y1 / frame.h, x2 / frame.w, y2 / frame.h],
                        }
                    )
                if not items:
                    await kirim(ws, type="detections", seq=frame.seq, items=[], sentence="", speak=False)
                    continue

                # Simpan daftar terbaru untuk ringkasan sekitar (TN-11)
                ordered = urutkan(items)
                last_items = ordered

                # TN-09: bila target_label aktif, hanya objek target dan bahaya
                if target_label:
                    ordered = [i for i in ordered if i["label"] == target_label or i["danger"]]

                # TN-04 (urutkan bahaya dulu) lalu TN-06 (filter pengulangan)
                filtered = filtr.apply(ordered)
                terpilih = (filtered or ordered)[: settings.max_items_per_sentence]
                has_danger = any(i["danger"] for i in terpilih)
                should_speak = bool(filtered) and (has_danger or sekarang - last_speak >= SPEAK_COOLDOWN_S)

                kalimat = susun_kalimat(terpilih, settings.max_items_per_sentence)
                log_id: str | None = None
                if should_speak and kalimat:
                    last_speak = sekarang
                    log_id = await db.add_detection_log(
                        session_id,
                        kalimat,
                        terpilih,
                        has_danger=has_danger,
                    )

                await kirim(
                    ws,
                    type="detections",
                    seq=frame.seq,
                    items=ordered[:5],
                    sentence=kalimat,
                    speak=should_speak and bool(kalimat),
                    log_id=log_id,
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
