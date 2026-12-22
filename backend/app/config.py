from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    MONGODB_URL: str
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    GOOGLE_CLIENT_ID: str
    GOOGLE_CLIENT_SECRET: str
    GOOGLE_REDIRECT_URI: str

    GEMINI_API_KEY: str
    SARVAM_API_KEY: Optional[str] = None

    FRONTEND_URL: str
    SENTRY_DSN: Optional[str] = None

    class Config:
        env_file = ".env"

settings = Settings()