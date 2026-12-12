"""backend/app/api/health.py"""
from fastapi import APIRouter

from app.core.session_limit import limiter
from app.services import whisper_stt, yolo_detector

router = APIRouter()


@router.get("/health")
async def health() -> dict:
    ready = yolo_detector.is_ready() and whisper_stt.is_ready()
    return {
        "status": "ready" if ready else "loading",
        "active_sessions": limiter.active,
        "max_sessions": limiter.max_sessions,
    }
