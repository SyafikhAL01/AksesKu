"""backend/app/main.py"""
import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import health, recovery, speakers
from app.core.config import settings
from app.services import diarization, whisper_stt, yolo_detector
from app.ws import tunanetra, tunarungu


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Model dimuat sekali di thread terpisah; /health menjawab "loading" sampai selesai.
    yolo_task = asyncio.create_task(asyncio.to_thread(yolo_detector.load))
    whisper_task = asyncio.create_task(asyncio.to_thread(whisper_stt.load))
    diar_task = asyncio.create_task(asyncio.to_thread(diarization.load))
    yield
    for task in (yolo_task, whisper_task, diar_task):
        if not task.done():
            task.cancel()


app = FastAPI(title="AksesKu AI", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,  # hanya domain production Vercel
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(health.router)
app.include_router(speakers.router)
app.include_router(recovery.router)
app.include_router(tunanetra.router)
app.include_router(tunarungu.router)
