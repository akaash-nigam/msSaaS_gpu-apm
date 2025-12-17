"""
Application Configuration
Handles environment-based settings for database, Redis, and other services
"""

import os
from typing import Optional
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings with environment variable support"""

    # Application
    app_name: str = "GPU Cluster Manager"
    environment: str = os.getenv("ENVIRONMENT", "development")
    debug: bool = os.getenv("DEBUG", "True").lower() == "true"

    # Database Configuration
    database_url: str = os.getenv(
        "DATABASE_URL",
        "sqlite:///./gpu_cluster.db"
    )
    database_pool_size: int = int(os.getenv("DATABASE_POOL_SIZE", "20"))
    database_max_overflow: int = int(os.getenv("DATABASE_MAX_OVERFLOW", "0"))
    database_pool_pre_ping: bool = os.getenv("DATABASE_POOL_PRE_PING", "True").lower() == "true"
    database_echo: bool = os.getenv("DATABASE_ECHO", "False").lower() == "true"

    # Redis Configuration
    redis_url: str = os.getenv("REDIS_URL", "redis://localhost:6379")
    redis_enabled: bool = os.getenv("REDIS_ENABLED", "False").lower() == "true"
    redis_cache_ttl: int = int(os.getenv("REDIS_CACHE_TTL", "300"))  # 5 minutes

    # Rate Limiting
    rate_limit_enabled: bool = os.getenv("RATE_LIMIT_ENABLED", "True").lower() == "true"
    rate_limit_per_minute: int = int(os.getenv("RATE_LIMIT_PER_MINUTE", "100"))

    # JWT Configuration
    secret_key: str = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
    algorithm: str = os.getenv("ALGORITHM", "HS256")
    access_token_expire_minutes: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

    # CORS
    allowed_origins: list = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
    ]

    # Server
    host: str = os.getenv("HOST", "0.0.0.0")
    port: int = int(os.getenv("PORT", "5001"))
    reload: bool = os.getenv("RELOAD", "True").lower() == "true"
    workers: int = int(os.getenv("WORKERS", "1"))

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    """
    Returns cached settings instance
    Using lru_cache ensures settings are loaded once and reused
    """
    return Settings()


# Convenience function to check if using PostgreSQL
def is_postgresql() -> bool:
    """Check if using PostgreSQL database"""
    settings = get_settings()
    return settings.database_url.startswith("postgresql")


# Convenience function to check if using SQLite
def is_sqlite() -> bool:
    """Check if using SQLite database"""
    settings = get_settings()
    return settings.database_url.startswith("sqlite")


# Database connection arguments based on database type
def get_database_connect_args() -> dict:
    """Get connection arguments based on database type"""
    if is_sqlite():
        return {"check_same_thread": False}
    return {}


# Export settings instance
settings = get_settings()
