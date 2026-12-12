"""backend/app/services/diarization.py -- Pemisahan pembicara dengan pyannote.audio (lazy import)."""
from typing import Any

from app.core.config import settings

_embedding_inference: Any = None


def load() -> None:
    """Memuat model embedding pembicara pyannote menggunakan HF_TOKEN."""
    global _embedding_inference
    if not settings.hf_token:
        return
    from pyannote.audio import Inference, Model

    model = Model.from_pretrained("pyannote/wespeaker-voxceleb-resnet34-LM", token=settings.hf_token)
    _embedding_inference = Inference(model, window="whole")


def is_ready() -> bool:
    return _embedding_inference is not None


def extract_embedding(pcm16_bytes: bytes, sample_rate: int = 16000) -> list[float] | None:
    """Menghitung vektor embedding (voiceprint) dari potongan PCM16 mono tanpa menyimpan audio."""
    if _embedding_inference is None or not pcm16_bytes:
        return None
    import numpy as np
    import torch

    audio_i16 = np.frombuffer(pcm16_bytes, dtype="<i2")
    if audio_i16.size == 0:
        return None
    audio_f32 = audio_i16.astype(np.float32) / 32768.0
    # Buang hening agar ciri suara pada ucapan singkat tidak tercampur noise latar
    speech = audio_f32[np.abs(audio_f32) > 0.015]
    if speech.size >= int(sample_rate * 0.4):
        audio_f32 = speech
    waveform = torch.from_numpy(audio_f32).unsqueeze(0)
    emb = _embedding_inference({"waveform": waveform, "sample_rate": sample_rate})
    return [float(x) for x in emb.tolist()]
