"""backend/app/core/supabase_client.py -- Pembungkus akses Supabase service_role (lazy import)."""
import asyncio
from typing import Any

from app.core.config import settings

_client: Any = None


def _get_client() -> Any:
    global _client
    if _client is None:
        from supabase import create_client

        _client = create_client(settings.supabase_url, settings.supabase_service_role_key)
    return _client


class SupabaseDatabase:
    async def get_user_id_by_token(self, token: str) -> str:
        def _query() -> str:
            res = _get_client().auth.get_user(token)
            user = getattr(res, "user", None)
            if user is None or not getattr(user, "id", None):
                raise ValueError("Token tidak valid")
            return str(user.id)

        return await asyncio.to_thread(_query)

    async def create_transcript(self, user_id: str, mode: str) -> str:
        def _insert() -> str:
            res = (
                _get_client()
                .table("transcripts")
                .insert({"user_id": user_id, "mode": mode})
                .execute()
            )
            return str(res.data[0]["id"])

        return await asyncio.to_thread(_insert)

    async def add_detection_log(
        self,
        transcript_id: str,
        sentence: str,
        objects: list[dict],
        has_danger: bool = False,
    ) -> str:
        def _insert() -> str:
            res = (
                _get_client()
                .table("detection_logs")
                .insert(
                    {
                        "transcript_id": transcript_id,
                        "sentence": sentence,
                        "objects": objects,
                        "is_danger": has_danger,
                    }
                )
                .execute()
            )
            return str(res.data[0]["id"])

        return await asyncio.to_thread(_insert)

    async def add_transcript_line(
        self,
        transcript_id: str,
        speaker_label: str,
        text: str,
        offset_ms: int,
        speaker_id: str | None = None,
        is_user_called: bool = False,
    ) -> str:
        def _insert() -> str:
            res = (
                _get_client()
                .table("transcript_lines")
                .insert(
                    {
                        "transcript_id": transcript_id,
                        "speaker_id": speaker_id,
                        "speaker_label": speaker_label,
                        "text": text,
                        "offset_ms": max(0, offset_ms),
                        "is_user_called": is_user_called,
                    }
                )
                .execute()
            )
            return str(res.data[0]["id"])

        return await asyncio.to_thread(_insert)

    async def end_transcript(self, transcript_id: str) -> None:
        def _update() -> None:
            from datetime import UTC, datetime

            now_iso = datetime.now(UTC).isoformat()
            _get_client().table("transcripts").update({"ended_at": now_iso}).eq("id", transcript_id).execute()

        await asyncio.to_thread(_update)


db = SupabaseDatabase()
