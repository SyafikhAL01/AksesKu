"""backend/app/core/auth.py -- Verifikasi token Supabase dengan cache memori 60 detik (PRD 12.1)."""
import time

from app.core.supabase_client import db

TOKEN_CACHE_TTL_S = 60.0


class AuthError(Exception):
    pass


_token_cache: dict[str, tuple[str, float]] = {}


def clear_token_cache() -> None:
    _token_cache.clear()


async def verify_token(token: str) -> str:
    if not token:
        raise AuthError("Token kosong")
    now = time.monotonic()
    cached = _token_cache.get(token)
    if cached is not None and cached[1] > now:
        return cached[0]

    try:
        user_id = await db.get_user_id_by_token(token)
    except Exception as exc:
        _token_cache.pop(token, None)
        raise AuthError("Sesi tidak valid") from exc

    _token_cache[token] = (user_id, now + TOKEN_CACHE_TTL_S)
    return user_id
