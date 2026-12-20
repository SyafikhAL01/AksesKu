"""backend/app/services/whisper_stt.py -- Transkripsi ucapan lokal dengan faster-whisper (lazy import)."""
from typing import Any

from app.core.config import settings

_model: Any = None

# Frasa halusinasi Whisper yang umum muncul saat hening (PRD 18.6)
HALLUCINATION_PHRASES = {
    "terima kasih",
    "terima kasih telah menonton",
    "terima kasih sudah menonton",
    "sampai jumpa",
    "sampai jumpa lagi",
    "sampai jumpa di bawah",
    "sampai jumpa di video selanjutnya",
    "selamat tinggal",
    "jangan lupa subscribe",
    "subscribe",
    "halo",
}


def load() -> None:
    global _model
    import os

    from faster_whisper import WhisperModel

    _model = WhisperModel(
        settings.whisper_model,
        device="cpu",
        compute_type="int8",
        cpu_threads=max(4, os.cpu_count() or 4),
    )


def is_ready() -> bool:
    return _model is not None


def transcribe_pcm16(pcm16_bytes: bytes, sample_rate: int = 16000) -> str:
    """Mengubah audio PCM 16-bit signed little-endian mono menjadi teks bahasa Indonesia."""
    import numpy as np

    if _model is None or not pcm16_bytes:
        return ""

    audio_i16 = np.frombuffer(pcm16_bytes, dtype="<i2")
    audio_f32 = audio_i16.astype(np.float32) / 32768.0
    if audio_f32.size == 0:
        return ""
    # Abaikan potongan hening/noise latar agar Whisper tidak berhalusinasi
    rms = float(np.sqrt(np.mean(audio_f32 * audio_f32)))
    if rms < 0.008:
        return ""

    segments, _ = _model.transcribe(
        audio_f32,
        language="id",
        beam_size=1,
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 250, "speech_pad_ms": 100},
        condition_on_previous_text=False,
    )

    parts: list[str] = []
    for seg in segments:
        if getattr(seg, "no_speech_prob", 0.0) > 0.45:
            continue
        if getattr(seg, "avg_logprob", 0.0) < -1.0:
            continue
        text = seg.text.strip()
        if not text:
            continue
        normalized = text.lower().strip(" .,!?;:")
        if normalized in HALLUCINATION_PHRASES:
            continue
        parts.append(text)
    return " ".join(parts).strip()
