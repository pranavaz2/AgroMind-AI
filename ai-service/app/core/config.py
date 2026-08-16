import json
import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()
_base_dir = Path(__file__).resolve().parent.parent.parent
if not os.getenv("DATABASE_URL") and (_base_dir / ".env").exists():
    load_dotenv(_base_dir / ".env")


def get_bool_env(name: str, default: bool) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def get_int_env(name: str, default: int) -> int:
    value = os.getenv(name)
    if value is None:
        return default
    try:
        return int(value)
    except ValueError:
        return default


def _resolve_path(env_name: str, default_rel_path: str) -> Path:
    val = os.getenv(env_name, default_rel_path)
    if not val:
        val = default_rel_path
    p = Path(val)
    if p.is_absolute():
        return p
    base_dir = Path(__file__).resolve().parent.parent.parent
    return base_dir / p


@dataclass(frozen=True)
class Settings:
    """Runtime settings loaded from environment variables."""

    app_name: str = os.getenv("APP_NAME", "AgroMind AI Prediction Service")
    app_env: str = os.getenv("APP_ENV", "development")
    api_prefix: str = os.getenv("API_PREFIX", "/api/v1")
    host: str = os.getenv("HOST", "0.0.0.0")
    port: int = get_int_env("PORT", 5000)
    cors_origins: str = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://localhost:8081,http://localhost:19006",
    )

    ai_model_path: Path = _resolve_path("AI_MODEL_PATH", "models/plant_disease_model.keras")
    ai_class_names_path: Path = _resolve_path("AI_CLASS_NAMES_PATH", "models/class_names.json")
    ai_model_metadata_path: Path = _resolve_path("AI_MODEL_METADATA_PATH", "models/model_metadata.json")
    ai_class_names: str = os.getenv(
        "AI_CLASS_NAMES",
        "Healthy,Early Blight,Late Blight,Leaf Spot,Rust",
    )
    image_size: int = get_int_env("IMAGE_SIZE", 224)
    max_image_bytes: int = get_int_env("MAX_IMAGE_BYTES", 8 * 1024 * 1024)
    top_k_predictions: int = get_int_env("TOP_K_PREDICTIONS", 5)
    enable_model_warmup: bool = get_bool_env("ENABLE_MODEL_WARMUP", True)
    enable_demo_fallback: bool = get_bool_env("ENABLE_DEMO_FALLBACK", False)

    # Database
    database_url: str = os.getenv("DATABASE_URL", "")

    # Auth
    jwt_secret: str = os.getenv("JWT_SECRET", "changeme")
    jwt_expires_in: str = os.getenv("JWT_EXPIRES_IN", "7d")

    # Cloudinary
    cloudinary_cloud_name: str = os.getenv("CLOUDINARY_CLOUD_NAME", "")
    cloudinary_api_key: str = os.getenv("CLOUDINARY_API_KEY", "")
    cloudinary_api_secret: str = os.getenv("CLOUDINARY_API_SECRET", "")

    # Gemini AI
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")

    # Custom AI Keys
    openai_api_key: str = os.getenv("OPENAI_API_KEY", "")
    groq_api_key: str = os.getenv("GROQ_API_KEY", "")

    # OpenWeatherMap
    openweather_api_key: str = os.getenv("OPENWEATHER_API_KEY", "")

    def __post_init__(self):
        if self.is_production and (
            not self.jwt_secret
            or self.jwt_secret == "changeme"
            or len(self.jwt_secret) < 32
        ):
            raise RuntimeError(
                "JWT_SECRET must be set to a strong secret in production."
            )
        print(f"[SETTINGS] Resolved AI_MODEL_PATH: {self.ai_model_path} (exists: {self.ai_model_path.exists()})", flush=True)
        print(f"[SETTINGS] Resolved AI_CLASS_NAMES_PATH: {self.ai_class_names_path} (exists: {self.ai_class_names_path.exists()})", flush=True)
        print(f"[SETTINGS] Resolved AI_MODEL_METADATA_PATH: {self.ai_model_metadata_path} (exists: {self.ai_model_metadata_path.exists()})", flush=True)

    @property
    def class_names(self) -> list[str]:
        if self.ai_class_names_path.exists():
            with self.ai_class_names_path.open("r", encoding="utf-8") as file:
                names = json.load(file)
            if isinstance(names, list) and all(isinstance(name, str) for name in names):
                return names
            if isinstance(names, list) and all(isinstance(item, dict) for item in names):
                labels = [
                    item.get("label") or item.get("raw_label") or item.get("class_name")
                    for item in names
                ]
                if all(isinstance(label, str) for label in labels):
                    return labels

        return [name.strip() for name in self.ai_class_names.split(",") if name.strip()]

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
