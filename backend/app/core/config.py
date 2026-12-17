import json
import os
import secrets
from pathlib import Path
from typing import List, Optional, Union
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_KNOWN_INSECURE_SECRET = "87a0dbdc3fb25db951259e863004d3ea2d38e21a221f7db1a1b181db89cf0415"


def _load_or_create_dev_secret() -> str:
    """Provide a persistent random dev secret without committing secrets to git."""
    env_secret = os.environ.get("SECRET_KEY", "").strip()
    if env_secret:
        return env_secret
    dev_file = Path(__file__).resolve().parents[2] / ".dev_secret"
    try:
        if dev_file.exists():
            val = dev_file.read_text(encoding="utf-8").strip()
            if len(val) >= 32:
                return val
        generated = secrets.token_urlsafe(48)
        dev_file.write_text(generated, encoding="utf-8")
        return generated
    except OSError:
        return secrets.token_urlsafe(48)


class Settings(BaseSettings):
    PROJECT_NAME: str = "Brotherhood School CMS"
    API_V1_STR: str = "/api"
    ENVIRONMENT: str = "development"
    ENABLE_DOCS: Optional[bool] = None

    # JWT authentication settings (never hardcoded; required in production)
    SECRET_KEY: str = ""
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ALGORITHM: str = "HS256"

    # Database: Defaults to local SQLite file in development; PostgreSQL strongly required in production
    DATABASE_URL: str = "sqlite:///./brotherhood_cms.db"

    # Initial Admin Bootstrap (must be supplied via env var; never hardcode default passwords)
    ADMIN_SEED_NAME: str = "Super Admin"
    ADMIN_SEED_USERNAME: str = "admin"
    ADMIN_SEED_EMAIL: str = "admin@brotherhoodschool.edu.in"
    ADMIN_SEED_PASSWORD: Optional[str] = None

    # Email Delivery & Admin Login Alerts
    LOGIN_ALERT_EMAIL: str = "info@brotherhoodschool.edu.in"
    EMAIL_FROM: Optional[str] = None
    RESEND_API_KEY: Optional[str] = None
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_USE_SSL: bool = False

    # Upload limits
    MAX_UPLOAD_SIZE_BYTES: int = 5 * 1024 * 1024  # 5 MB

    # Cloudinary / S3-Compatible Object Storage Config (Required on ephemeral hosts like Render Free Tier)
    CLOUDINARY_CLOUD_NAME: Optional[str] = None
    CLOUDINARY_API_KEY: Optional[str] = None
    CLOUDINARY_API_SECRET: Optional[str] = None
    AWS_ENDPOINT_URL_S3: Optional[str] = None
    AWS_ACCESS_KEY_ID: Optional[str] = None
    AWS_SECRET_ACCESS_KEY: Optional[str] = None
    AWS_REGION: Optional[str] = "ap-southeast-1"
    S3_BUCKET: Optional[str] = None

    @property
    def s3_enabled(self) -> bool:
        return bool(
            self.AWS_ENDPOINT_URL_S3
            and self.AWS_ACCESS_KEY_ID
            and self.AWS_SECRET_ACCESS_KEY
            and self.S3_BUCKET
        )

    # CORS Origins: strict explicit allowlist (comma-separated, JSON array, or list)
    FRONTEND_URL: Optional[str] = None
    CORS_ORIGIN_REGEX: Optional[str] = None
    BACKEND_CORS_ORIGINS: Union[str, List[str]] = [
        "http://localhost:8080",
        "http://localhost:8081",
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:8080",
        "http://127.0.0.1:8081",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]

    @field_validator("SECRET_KEY", mode="before")
    @classmethod
    def resolve_secret_key(cls, v: Optional[str]) -> str:
        val = (v or "").strip()
        if not val:
            return _load_or_create_dev_secret()
        return val

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() in {"production", "prod"}

    @property
    def docs_enabled(self) -> bool:
        if self.ENABLE_DOCS is not None:
            return self.ENABLE_DOCS
        return not self.is_production

    def validate_production_safety(self) -> None:
        if not self.is_production:
            return
        if not self.SECRET_KEY or len(self.SECRET_KEY) < 32 or self.SECRET_KEY == _KNOWN_INSECURE_SECRET:
            raise RuntimeError(
                "CRITICAL: A strong unique SECRET_KEY (>= 32 chars) must be configured via environment variable in production."
            )

    @property
    def ASYNC_DATABASE_URL(self) -> str:
        url = self.DATABASE_URL.strip()
        if url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql+asyncpg://", 1)
        elif url.startswith("postgresql://"):
            url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
        elif url.startswith("sqlite:///"):
            return url.replace("sqlite:///", "sqlite+aiosqlite:///", 1)
        elif url.startswith("sqlite://"):
            return url.replace("sqlite://", "sqlite+aiosqlite://", 1)

        # Normalize libpq query params (e.g. Neon's sslmode & channel_binding) for asyncpg
        if url.startswith("postgresql+asyncpg://"):
            parsed = urlparse(url)
            params = dict(parse_qsl(parsed.query, keep_blank_values=True))
            sslmode = params.pop("sslmode", None)
            params.pop("channel_binding", None)
            if sslmode and "ssl" not in params:
                if sslmode.lower() in {"require", "verify-ca", "verify-full"}:
                    params["ssl"] = "require"
                elif sslmode.lower() == "disable":
                    params["ssl"] = "disable"
            url = urlunparse(parsed._replace(query=urlencode(params)))
        return url

    @property
    def cors_origins(self) -> List[str]:
        origins: List[str] = []
        if isinstance(self.BACKEND_CORS_ORIGINS, list):
            origins = [o.strip().rstrip("/") for o in self.BACKEND_CORS_ORIGINS if o and o.strip() != "*"]
        elif isinstance(self.BACKEND_CORS_ORIGINS, str):
            v = self.BACKEND_CORS_ORIGINS.strip()
            if v.startswith("[") and v.endswith("]"):
                try:
                    parsed = json.loads(v)
                    if isinstance(parsed, list):
                        origins = [str(o).strip().rstrip("/") for o in parsed if str(o).strip() != "*"]
                except Exception:
                    origins = []
            else:
                origins = [i.strip().rstrip("/") for i in v.split(",") if i.strip() and i.strip() != "*"]

        if self.FRONTEND_URL:
            for item in self.FRONTEND_URL.split(","):
                cleaned = item.strip().rstrip("/")
                if cleaned and cleaned not in origins:
                    origins.append(cleaned)
        return origins

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
