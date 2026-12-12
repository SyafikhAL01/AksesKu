"""backend/app/core/session_limit.py (EN-03)"""
import asyncio

from app.core.config import settings


class SessionLimiter:
    def __init__(self, max_sessions: int) -> None:
        self.max_sessions = max_sessions
        self.active = 0
        self._lock = asyncio.Lock()

    async def acquire(self) -> bool:
        async with self._lock:
            if self.active >= self.max_sessions:
                return False
            self.active += 1
            return True

    async def release(self) -> None:
        async with self._lock:
            self.active = max(0, self.active - 1)


limiter = SessionLimiter(settings.max_sessions)
