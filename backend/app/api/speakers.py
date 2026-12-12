"""backend/app/api/speakers.py -- Pendaftaran voiceprint pembicara (TR-04, PRD 11.4)."""
import asyncio
import base64
import struct

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from app.core.auth import AuthError, verify_token
from app.core.supabase_client import db
from app.services import diarization

router = APIRouter()

MIN_DURATION_S = 10.0
MAX_DURATION_S = 30.0
SAMPLE_WIDTH_BYTES = 2  # PCM 16-bit


class EnrollRequest(BaseModel):
    name: str
    consent_at: str
    sample_rate: int = 16000
    audio: str


def pack_embedding(emb: list[float]) -> bytes:
    return struct.pack(f"<{len(emb)}f", *emb)


def unpack_embedding(raw: bytes | str) -> list[float]:
    if isinstance(raw, str):
        cleaned = raw.removeprefix("\\x")
        data = bytes.fromhex(cleaned)
    else:
        data = raw
    if not data or len(data) % 4 != 0:
        return []
    count = len(data) // 4
    return list(struct.unpack(f"<{count}f", data))


@router.post("/api/speakers/enroll", status_code=201)
async def enroll_speaker(
    body: EnrollRequest,
    authorization: str | None = Header(default=None),
) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Token tidak ditemukan")
    token = authorization.split(" ", 1)[1].strip()
    try:
        owner_id = await verify_token(token)
    except AuthError as exc:
        raise HTTPException(status_code=401, detail="Sesi tidak valid") from exc

    name = body.name.strip()
    if not name or len(name) > 50:
        raise HTTPException(status_code=400, detail="Nama wajib 1 sampai 50 karakter")
    if not body.consent_at.strip():
        raise HTTPException(status_code=400, detail="Persetujuan pembicara wajib diisi")
    if body.sample_rate != 16000:
        raise HTTPException(status_code=400, detail="sample_rate harus 16000 Hz")

    try:
        pcm_bytes = base64.b64decode(body.audio, validate=True)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Format audio base64 tidak valid") from exc

    duration_s = (len(pcm_bytes) / SAMPLE_WIDTH_BYTES) / body.sample_rate
    if duration_s < MIN_DURATION_S or duration_s > MAX_DURATION_S:
        raise HTTPException(status_code=400, detail="Durasi sampel suara harus 10 sampai 30 detik")

    if not diarization.is_ready():
        raise HTTPException(status_code=503, detail="Model suara belum siap")

    emb = await asyncio.to_thread(diarization.extract_embedding, pcm_bytes, body.sample_rate)
    # Buang sampel audio mentah segera setelah embedding selesai (NF-11)
    del pcm_bytes

    if not emb:
        raise HTTPException(status_code=400, detail="Gagal mengekstrak ciri suara dari sampel")

    speaker_id = await db.add_speaker(
        owner_id=owner_id,
        name=name,
        consent_at=body.consent_at.strip(),
        voiceprint_bytes=pack_embedding(emb),
    )
    return {"id": speaker_id, "name": name}
