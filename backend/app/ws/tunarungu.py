"""backend/app/ws/tunarungu.py -- Mode Tunarungu Sprint 2 (TR-01, TR-02)."""
import asyncio
import base64
import contextlib
import json
import logging
import time

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from app.api.speakers import unpack_embedding
from app.core.auth import AuthError, verify_token
from app.core.config import settings
from app.core.schemas import AudioMessage, AuthMessage, SpeechTextMessage, StartMessage
from app.core.session_limit import limiter
from app.core.supabase_client import db
from app.logic.deteksi_nama import is_user_called
from app.logic.pelacak_pembicara import SessionSpeakerTracker
from app.services import diarization, whisper_stt

log = logging.getLogger("uvicorn.error")
router = APIRouter()

MAX_AUDIO_BYTES = 1024 * 1024  # 1 MB (PRD 11.3)
SAMPLE_WIDTH_BYTES = 2  # PCM 16-bit
SPEECH_RMS_MIN = 0.008
MAX_UTTERANCE_S = 6.0


def trim_overlap(prev_text: str, new_text: str) -> str:
    """Buang kata awal yang tumpang tindih dengan akhir potongan sebelumnya (ekor 0,5 detik)."""
    if not prev_text or not new_text:
        return new_text
    prev_words = prev_text.lower().split()
    new_words = new_text.split()
    new_lower = [w.lower() for w in new_words]
    max_k = min(len(prev_words), len(new_lower), 4)
    for k in range(max_k, 0, -1):
        if prev_words[-k:] == new_lower[:k]:
            return " ".join(new_words[k:]).strip()
    return new_text


async def kirim(ws: WebSocket, **pesan) -> None:
    await ws.send_text(json.dumps(pesan, ensure_ascii=False))


@router.websocket("/ws/tunarungu")
async def ws_tunarungu(ws: WebSocket) -> None:
    # 1. Origin
    if ws.headers.get("origin") not in settings.allowed_origins_list:
        await ws.accept()
        await ws.close(code=4403)
        return
    await ws.accept()

    # 2. Autentikasi dalam 10 detik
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

    if not whisper_stt.is_ready():
        await kirim(ws, type="error", code="model_loading", message="Server sedang menyiapkan model.")
        await ws.close(code=1013)
        return

    # 3. Batas sesi aktif (EN-03)
    if not await limiter.acquire():
        await kirim(ws, type="busy", message="Server sedang penuh, coba lagi sebentar.")
        await ws.close(code=1013)
        return

    session_id: str | None = None
    try:
        raw_start = await ws.receive_text()
        try:
            start_msg = StartMessage.model_validate_json(raw_start)
        except ValidationError:
            start_msg = None
        if start_msg is None or start_msg.mode != "tunarungu":
            await kirim(ws, type="error", code="bad_state", message="Mulai dengan pesan start.")
            return

        session_id = await db.create_transcript(user_id, mode="tunarungu")
        await kirim(ws, type="ready", session_id=session_id)

        # Muat voiceprint pembicara terdaftar (TR-05) & display_name (TR-06)
        display_name = ""
        with contextlib.suppress(Exception):
            display_name = await db.get_display_name(user_id)

        registered: list[tuple[str, str, list[float]]] = []
        with contextlib.suppress(Exception):
            rows = await db.list_speakers(user_id)
            for row in rows:
                emb_vec = unpack_embedding(row.get("voiceprint", b""))
                if emb_vec:
                    registered.append((str(row["id"]), str(row["name"]), emb_vec))

        log.info("tunarungu ready user=%s registered_speakers=%d", user_id, len(registered))

        tracker = SessionSpeakerTracker(
            cluster_threshold=settings.session_cluster_threshold,
            match_threshold=settings.speaker_match_threshold,
            min_segment_s=settings.min_segment_s,
            registered=registered,
        )
        speaker_win_len = int(settings.sample_rate * 6.0) * SAMPLE_WIDTH_BYTES
        max_utt_len = int(settings.sample_rate * MAX_UTTERANCE_S) * SAMPLE_WIDTH_BYTES
        utterance_buf = b""
        utterance_start_ms = 0
        speaker_buf = b""
        prev_text = ""
        elapsed_ms = 0
        seq_out = 0
        speech_seq = 0
        session_t0 = time.monotonic()
        client_stt_active = False
        last_speaker: tuple[str, str | None] = ("Pembicara 1", None)

        async def flush_utterance(buf: bytes, start_ms: int, end_ms: int) -> None:
            nonlocal prev_text, speaker_buf, seq_out, last_speaker
            if not buf:
                return
            dur_s = (len(buf) / SAMPLE_WIDTH_BYTES) / settings.sample_rate
            raw_text = await asyncio.to_thread(whisper_stt.transcribe_pcm16, buf, settings.sample_rate)
            clean_text = trim_overlap(prev_text, raw_text)
            if not clean_text:
                return
            prev_text = raw_text
            speaker_buf = (speaker_buf + buf)[-speaker_win_len:]

            emb = await asyncio.to_thread(diarization.extract_embedding, speaker_buf, settings.sample_rate)
            last_speaker = tracker.assign_with_id(emb, dur_s)
            speaker_label, speaker_id = last_speaker
            called = is_user_called(clean_text, display_name, settings.alert_keywords)
            log.info(
                "tunarungu speaker=%s sim=%.3f registered=%d text=%r",
                speaker_label,
                tracker.last_similarity,
                len(registered),
                clean_text,
            )
            seq_out += 1
            await kirim(
                ws,
                type="transcript",
                seq=seq_out,
                speaker_label=speaker_label,
                speaker_id=speaker_id,
                text=clean_text,
                start_ms=start_ms,
                end_ms=end_ms,
                user_called=called,
            )
            await db.add_transcript_line(
                transcript_id=session_id,
                speaker_label=speaker_label,
                text=clean_text,
                offset_ms=start_ms,
                speaker_id=speaker_id,
                is_user_called=called,
            )

        while True:
            raw_msg = await ws.receive_text()
            msg = json.loads(raw_msg)
            tipe = msg.get("type")
            if tipe == "stop":
                if utterance_buf and not client_stt_active:
                    await flush_utterance(utterance_buf, utterance_start_ms, elapsed_ms)
                    utterance_buf = b""
                break
            if tipe == "ping":
                await kirim(ws, type="pong")
                continue
            if tipe == "speech_text":
                try:
                    st_msg = SpeechTextMessage.model_validate(msg)
                except ValidationError:
                    continue
                clean_text = st_msg.text.strip()
                if not clean_text:
                    continue
                client_stt_active = True
                speech_seq += 1
                now_ms = max(0, int((time.monotonic() - session_t0) * 1000))
                if len(speaker_buf) > 0:
                    emb = await asyncio.to_thread(
                        diarization.extract_embedding, speaker_buf, settings.sample_rate
                    )
                    if emb is not None:
                        last_speaker = tracker.assign_with_id(emb, max(2.0, len(speaker_buf) / 32000))
                speaker_label, speaker_id = last_speaker
                called = is_user_called(clean_text, display_name, settings.alert_keywords)
                log.info(
                    "tunarungu(hybrid) speaker=%s sim=%.3f registered=%d",
                    speaker_label,
                    tracker.last_similarity,
                    len(registered),
                )
                await kirim(
                    ws,
                    type="transcript",
                    seq=speech_seq,
                    speaker_label=speaker_label,
                    speaker_id=speaker_id,
                    text=clean_text,
                    start_ms=now_ms,
                    end_ms=now_ms,
                    user_called=called,
                )
                await db.add_transcript_line(
                    transcript_id=session_id,
                    speaker_label=speaker_label,
                    text=clean_text,
                    offset_ms=now_ms,
                    speaker_id=speaker_id,
                    is_user_called=called,
                )
                continue
            if tipe != "audio":
                await kirim(ws, type="error", code="bad_message", message="Pesan tidak dikenal.")
                continue

            try:
                audio_msg = AudioMessage.model_validate(msg)
            except ValidationError:
                await kirim(ws, type="error", code="bad_message", message="Format audio tidak valid.")
                continue

            if len(audio_msg.data) * 3 // 4 > MAX_AUDIO_BYTES:
                await kirim(ws, type="error", code="payload_too_large", message="Potongan audio terlalu besar.")
                continue

            import numpy as np

            pcm_chunk = base64.b64decode(audio_msg.data)
            chunk_s = (len(pcm_chunk) / SAMPLE_WIDTH_BYTES) / audio_msg.sample_rate
            chunk_ms = int(chunk_s * 1000)
            start_ms = elapsed_ms
            end_ms = elapsed_ms + chunk_ms
            elapsed_ms = end_ms

            audio_f32 = np.frombuffer(pcm_chunk, dtype="<i2").astype(np.float32) / 32768.0
            rms = float(np.sqrt(np.mean(audio_f32 * audio_f32))) if audio_f32.size else 0.0

            if client_stt_active:
                if rms >= SPEECH_RMS_MIN:
                    speaker_buf = (speaker_buf + pcm_chunk)[-speaker_win_len:]
                del pcm_chunk
                continue

            # VAD Endpointing: kumpulkan ucapan utuh sampai jeda hening atau maks 6 detik
            if rms >= SPEECH_RMS_MIN:
                if not utterance_buf:
                    utterance_start_ms = start_ms
                utterance_buf += pcm_chunk
                del pcm_chunk
                if len(utterance_buf) >= max_utt_len or chunk_s >= 1.0:
                    buf = utterance_buf
                    utterance_buf = b""
                    await flush_utterance(buf, utterance_start_ms, end_ms)
            else:
                del pcm_chunk
                if utterance_buf:
                    buf = utterance_buf
                    utterance_buf = b""
                    await flush_utterance(buf, utterance_start_ms, start_ms)
    except WebSocketDisconnect:
        pass
    except Exception:
        log.exception("galat sesi tunarungu")
        with contextlib.suppress(Exception):
            await kirim(ws, type="error", code="internal", message="Terjadi gangguan pada server.")
    finally:
        await limiter.release()
        if session_id:
            await db.end_transcript(session_id)
