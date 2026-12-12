"""backend/app/core/config.py"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    supabase_url: str
    supabase_service_role_key: str
    hf_token: str | None = None
    recovery_pepper: str | None = None
    yolo_weights: str | None = None
    yolo_money_weights: str | None = None
    max_sessions: int = 3
    transcript_retention_days: int = 7
    max_transcripts_per_user: int = 20
    allowed_origins: str = ""

    conf_threshold: float = 0.5
    near_area_ratio: float = 0.20
    mid_area_ratio: float = 0.05
    absent_s: float = 3.0
    max_items_per_sentence: int = 3
    unclear_cooldown_s: float = 10.0
    chunk_seconds: int = 3
    sample_rate: int = 16000
    whisper_model: str = "base"
    speaker_match_threshold: float = 0.70
    session_cluster_threshold: float = 0.65
    min_segment_s: float = 0.8
    brightness_min: float = 40.0
    blur_var_min: float = 60.0
    covered_std_max: float = 8.0
    alert_keywords: tuple[str, ...] = ("awas", "darurat", "kebakaran", "bahaya", "tolong")

    @property
    def allowed_origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


settings = Settings()
