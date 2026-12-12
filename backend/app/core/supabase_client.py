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
            from datetime import UTC, datetime, timedelta

            client = _get_client()
            # 1. Hapus sesi yang melewati batas hari retensi (cascade ke lines & logs)
            if settings.transcript_retention_days > 0:
                cutoff = (
                    datetime.now(UTC) - timedelta(days=settings.transcript_retention_days)
                ).isoformat()
                client.table("transcripts").delete().eq("user_id", user_id).lt("started_at", cutoff).execute()

            # 2. Batasi jumlah sesi tersimpan per pengguna agar database tidak membengkak
            if settings.max_transcripts_per_user > 0:
                existing = (
                    client.table("transcripts")
                    .select("id")
                    .eq("user_id", user_id)
                    .order("started_at", desc=True)
                    .execute()
                )
                rows = list(existing.data or [])
                keep = max(0, settings.max_transcripts_per_user - 1)
                if len(rows) > keep:
                    old_ids = [r["id"] for r in rows[keep:]]
                    client.table("transcripts").delete().in_("id", old_ids).execute()

            res = (
                client.table("transcripts")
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

    async def add_speaker(
        self,
        owner_id: str,
        name: str,
        consent_at: str,
        voiceprint_bytes: bytes,
    ) -> str:
        def _insert() -> str:
            res = (
                _get_client()
                .table("speakers")
                .insert(
                    {
                        "owner_id": owner_id,
                        "name": name,
                        "consent_at": consent_at,
                        "voiceprint": "\\x" + voiceprint_bytes.hex(),
                    }
                )
                .execute()
            )
            return str(res.data[0]["id"])

        return await asyncio.to_thread(_insert)

    async def list_speakers(self, owner_id: str) -> list[dict]:
        def _query() -> list[dict]:
            res = (
                _get_client()
                .table("speakers")
                .select("id, name, voiceprint")
                .eq("owner_id", owner_id)
                .execute()
            )
            return list(res.data or [])

        return await asyncio.to_thread(_query)

    async def get_display_name(self, user_id: str) -> str:
        def _query() -> str:
            res = (
                _get_client()
                .table("profiles")
                .select("display_name")
                .eq("id", user_id)
                .maybe_single()
                .execute()
            )
            if res.data and res.data.get("display_name"):
                return str(res.data["display_name"])
            return ""

        return await asyncio.to_thread(_query)

    async def save_recovery_code(self, user_id: str, code_hash: str) -> None:
        def _upsert() -> None:
            _get_client().table("recovery_codes").upsert(
                {"user_id": user_id, "code_hash": code_hash}
            ).execute()

        await asyncio.to_thread(_upsert)

    async def find_recovery_owner(self, code_hash: str) -> str | None:
        def _query() -> str | None:
            res = (
                _get_client()
                .table("recovery_codes")
                .select("user_id")
                .eq("code_hash", code_hash)
                .maybe_single()
                .execute()
            )
            if res.data and res.data.get("user_id"):
                return str(res.data["user_id"])
            return None

        return await asyncio.to_thread(_query)

    async def claim_recovery(self, old_user_id: str, new_user_id: str) -> None:
        def _rpc() -> None:
            _get_client().rpc(
                "claim_recovery",
                {"p_old": old_user_id, "p_new": new_user_id},
            ).execute()

        await asyncio.to_thread(_rpc)

    async def delete_auth_user(self, user_id: str) -> None:
        def _del() -> None:
            _get_client().auth.admin.delete_user(user_id)

        await asyncio.to_thread(_del)


db = SupabaseDatabase()
