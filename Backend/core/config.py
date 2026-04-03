"""
Application Configuration Settings
Loads all environment variables from .env file
"""

from pydantic_settings import BaseSettings
from typing import Optional
import os

class Settings(BaseSettings):
    """
    Application settings loaded from environment variables
    """
    
    # ============================================
    # CORS CONFIGURATION
    # ============================================
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173"
    
    # ============================================
    # MONGODB CONFIGURATION
    # ============================================
    MONGODB_USERNAME: str
    MONGODB_PASSWORD: str
    MONGODB_CLUSTER: str
    MONGODB_DATABASE: str = "ghar_nu_admin"
    MONGODB_URI: str
    
    # Alternative names for MongoDB (for compatibility)
    @property
    def MONGO_URL(self) -> str:
        return self.MONGODB_URI
    
    @property
    def MONGO_DB_NAME(self) -> str:
        return self.MONGODB_DATABASE
    
    # ============================================
    # API CONFIGURATION
    # ============================================
    API_TITLE: str = "InaiNews RSS API"
    API_VERSION: str = "1.0.0"
    API_DESCRIPTION: str = "Production API for fetching RSS links by category and language"
    
    # ============================================
    # JWT & AUTHENTICATION
    # ============================================
    SECRET_KEY: str = "SUPER_SECRET_KEY_CHANGE_THIS"
    ALGORITHM: str = "HS256"
    JWT_SECRET: str = "SUPER_SECRET_KEY_CHANGE_THIS"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # ============================================
    # GOOGLE OAUTH
    # ============================================
    GOOGLE_CLIENT_ID: str = ""
    
    # ============================================
    # AI / LLM CONFIGURATION (Groq)
    # ============================================
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "openai/gpt-oss-120b"
    LLM_BASE_URL: str = "https://api.groq.com/openai/v1"
    
    # ============================================
    # WEATHER API
    # ============================================
    weather_api_key: str = ""
    WEATHER_API_KEY: Optional[str] = None
    
    @property
    def WEATHER_KEY(self) -> str:
        """Fallback for weather API key"""
        return self.WEATHER_API_KEY or self.weather_api_key
    
    # ============================================
    # YOUTUBE API
    # ============================================
    YOUTUBE_API_KEYS: str = ""
    
    # ============================================
    # SERVER CONFIGURATION
    # ============================================
    SERVER_HOST: str = "0.0.0.0"
    SERVER_PORT: int = 8000
    RSS_FETCH_INTERVAL_MINUTES: int = 3
    
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    
    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "allow"  # Allow extra fields from .env

# ============================================
# CREATE SETTINGS INSTANCE
# ============================================
settings = Settings()

# ============================================
# EXPORT COMMONLY USED SETTINGS
# ============================================
SECRET_KEY = settings.SECRET_KEY
ALGORITHM = settings.ALGORITHM
JWT_SECRET = settings.JWT_SECRET
JWT_ALGORITHM = settings.JWT_ALGORITHM
ACCESS_TOKEN_EXPIRE_MINUTES = settings.ACCESS_TOKEN_EXPIRE_MINUTES
REFRESH_TOKEN_EXPIRE_DAYS = settings.REFRESH_TOKEN_EXPIRE_DAYS

# MongoDB
MONGO_URL = settings.MONGO_URL
MONGO_DB_NAME = settings.MONGO_DB_NAME

# Server
API_HOST = settings.API_HOST
API_PORT = settings.API_PORT