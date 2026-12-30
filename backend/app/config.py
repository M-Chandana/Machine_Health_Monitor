import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")


def load_config():
    return {
        "SQLALCHEMY_DATABASE_URI": os.getenv(
            "DATABASE_URL", f"sqlite:///{(BACKEND_DIR / 'machine_health.db').as_posix()}"
        ),
        "JWT_SECRET_KEY": os.getenv("JWT_SECRET_KEY"),
        "JWT_ACCESS_TOKEN_EXPIRES": timedelta(
            minutes=int(os.getenv("ACCESS_TOKEN_MINUTES", "15"))
        ),
        "JWT_REFRESH_TOKEN_EXPIRES": timedelta(days=30),
        "SENSOR_API_KEY": os.getenv("SENSOR_API_KEY"),
        "PUSH_ENABLED": os.getenv("PUSH_ENABLED", "false").lower() == "true",
        "ESCALATE_AFTER": timedelta(minutes=float(os.getenv("ESCALATE_AFTER_MINUTES", "10"))),
        "UPLOAD_DIR": os.getenv("UPLOAD_DIR", str(BACKEND_DIR / "uploads")),
        "MAX_CONTENT_LENGTH": 6 * 1024 * 1024,
        "CORS_ORIGINS": os.getenv("CORS_ORIGINS", "http://localhost:8081").split(","),
    }


def require_secrets(config):
    missing = [k for k in ("JWT_SECRET_KEY", "SENSOR_API_KEY") if not config.get(k)]
    if missing:
        raise RuntimeError(
            f"Missing settings: {', '.join(missing)}. Copy .env.example to .env and fill them in."
        )
