"""backend/app/api/recovery.py -- Kode pemulihan akun (PL-07, PRD 6.5)."""
import contextlib
import hashlib
import hmac
import re
import secrets
import time
from collections import defaultdict

from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel

from app.core.auth import AuthError, verify_token
from app.core.config import settings
from app.core.supabase_client import db

router = APIRouter()

# Huruf besar dan angka tanpa karakter mirip (I, O, 0, 1)
ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
CODE_PATTERN = re.compile(r"^[A-HJ-NP-Z2-9]{12}$")
RATE_LIMIT_MAX = 5
RATE_LIMIT_WINDOW_S = 60.0

_attempts: dict[str, list[float]] = defaultdict(list)


class ClaimRequest(BaseModel):
    code: str


def normalize_code(raw: str) -> str:
    return raw.upper().replace("-", "").replace(" ", "").strip()


def generate_code() -> str:
    raw = "".join(secrets.choice(ALPHABET) for _ in range(12))
    return f"{raw[:4]}-{raw[4:8]}-{raw[8:12]}"


def hash_code(normalized: str, pepper: str) -> str:
    return hmac.new(pepper.encode("utf-8"), normalized.encode("utf-8"), hashlib.sha256).hexdigest()


def _check_rate_limit(key: str) -> None:
    now = time.monotonic()
    recent = [t for t in _attempts[key] if now - t < RATE_LIMIT_WINDOW_S]
    if len(recent) >= RATE_LIMIT_MAX:
        raise HTTPException(status_code=429, detail="Terlalu banyak percobaan. Coba lagi sebentar.")
    recent.append(now)
    _attempts[key] = recent


def _require_pepper() -> str:
    if not settings.recovery_pepper:
        raise HTTPException(status_code=503, detail="Fitur kode pemulihan belum dikonfigurasi.")
    return settings.recovery_pepper


async def _require_user(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Token tidak ditemukan")
    token = authorization.split(" ", 1)[1].strip()
    try:
        return await verify_token(token)
    except AuthError as exc:
        raise HTTPException(status_code=401, detail="Sesi tidak valid") from exc


@router.post("/api/recovery/create", status_code=201)
async def create_recovery_code(authorization: str | None = Header(default=None)) -> dict:
    user_id = await _require_user(authorization)
    pepper = _require_pepper()
    code = generate_code()
    code_hash = hash_code(normalize_code(code), pepper)
    await db.save_recovery_code(user_id, code_hash)
    return {"code": code}


@router.post("/api/recovery/claim")
async def claim_recovery_code(
    body: ClaimRequest,
    request: Request,
    authorization: str | None = Header(default=None),
) -> dict:
    new_user_id = await _require_user(authorization)
    client_ip = request.client.host if request.client else "unknown"
    _check_rate_limit(f"user:{new_user_id}")
    _check_rate_limit(f"ip:{client_ip}")

    pepper = _require_pepper()
    normalized = normalize_code(body.code)
    if not CODE_PATTERN.match(normalized):
        raise HTTPException(status_code=400, detail="Format kode pemulihan tidak valid.")

    code_hash = hash_code(normalized, pepper)
    old_user_id = await db.find_recovery_owner(code_hash)
    if not old_user_id or old_user_id == new_user_id:
        raise HTTPException(status_code=404, detail="Kode tidak ditemukan atau sudah dipakai.")

    await db.claim_recovery(old_user_id, new_user_id)
    with contextlib.suppress(Exception):
        await db.delete_auth_user(old_user_id)
    return {"status": "ok", "message": "Akun dipulihkan."}
