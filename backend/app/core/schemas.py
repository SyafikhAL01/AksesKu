"""backend/app/core/schemas.py -- Model Pydantic untuk kontrak pesan WebSocket (PRD 11.2)."""
from typing import Literal

from pydantic import BaseModel, Field

Mode = Literal["tunanetra", "tunarungu"]
Position = Literal["kiri", "tengah", "kanan"]
Distance = Literal["dekat", "sedang", "jauh"]
NoticeCode = Literal["image_unclear", "low_light", "blurry", "covered", "no_text"]
ErrorCode = Literal[
    "auth_failed",
    "bad_message",
    "bad_state",
    "payload_too_large",
    "model_loading",
    "rate_limited",
    "internal",
]


class StartSettings(BaseModel):
    confidence_threshold: float | None = Field(default=None, ge=0.0, le=1.0)
    fps: int | None = Field(default=None, ge=1, le=10)
    chunk_seconds: int | None = Field(default=None, ge=1, le=10)
    sample_rate: Literal[16000] | None = None
    target_label: str | None = None


class AuthMessage(BaseModel):
    type: Literal["auth"]
    token: str = Field(min_length=1)


class StartMessage(BaseModel):
    type: Literal["start"]
    mode: Mode
    settings: StartSettings = Field(default_factory=StartSettings)


class FrameMessage(BaseModel):
    type: Literal["frame"]
    seq: int = Field(ge=0)
    w: int = Field(gt=0)
    h: int = Field(gt=0)
    data: str = Field(min_length=1)


class AudioMessage(BaseModel):
    type: Literal["audio"]
    seq: int = Field(ge=0)
    sample_rate: Literal[16000]
    data: str = Field(min_length=1)


class SpeechTextMessage(BaseModel):
    type: Literal["speech_text"]
    text: str = Field(min_length=1)


class CommandMessage(BaseModel):
    type: Literal["command"]
    name: Literal["ocr", "summary"]


class PingMessage(BaseModel):
    type: Literal["ping"]


class StopMessage(BaseModel):
    type: Literal["stop"]


class DetectedItem(BaseModel):
    label: str
    confidence: float
    position: Position
    distance: Distance
    danger: bool
