"""
InaiNews Backend API
Main FastAPI Application Entry Point
"""

from dotenv import load_dotenv
load_dotenv()  # Load .env first
# Trigger reload v2

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging
import asyncio
import os
from fastapi.staticfiles import StaticFiles

# ============================================
# CORE CONFIGURATION
# ============================================
from core.config import settings

# ============================================
# DATABASE CONNECTION
# ============================================
from db.session import connect_to_mongo, close_mongo_connection, get_database

# ============================================
# AUTH ROUTERS
# ============================================
from auth.api.signup import router as signup_router
from auth.api.login import router as login_router
from auth.api.profile import router as profile_router
from auth.api.logout import router as logout_router
from auth.api.change_password import router as change_password_router
from auth.api.set_language import router as set_language_router
from auth.api.google_login import router as google_router
from auth.api.bookmarks import router as bookmarks_router
from auth.api.preferences import router as preferences_router
from auth.api.languages import router as languages_router

# ============================================
# NEWS ROUTERS
# ============================================
from news.api.news import router as news_router
from news.api.comments import router as comments_router
from news.api.notification import router as notification_router

from news.api.news_search import router as news_search_router
from news.api.news_suggestions import router as news_suggestions_router
from news.api.category import router as category_router

# ============================================
# LOCATION ROUTERS
# ============================================
from location.api.state import router as state_router
from location.api.city import router as city_router
from location.api.weather import router as weather_router

# ============================================
# VIDEO ROUTERS
# ============================================
from video.api.videos import router as videos_router
from video.api.veeds import router as veeds_router
from video.api.channels import router as channels_router

# ============================================
# AUDIO ROUTERS
# ============================================
from audio.api.speak import router as audio_speak_router
from audio.api.languages import router as audio_languages_router
from audio.utils.cleanup import cleanup_old_files

# ============================================
# CHATBOT ROUTERS
# ============================================
from chatbot.api.chat import app as chatbot_app
from chatbot.api.session import router as chatbot_session_router

# ============================================
# LOGGING CONFIGURATION
# ============================================
class SuppressOptionsFilter(logging.Filter):
    """Filter to suppress OPTIONS requests from uvicorn access logs"""
    def filter(self, record):
        # Suppress if log message contains 'OPTIONS'
        return 'OPTIONS' not in record.getMessage()

# Root logger: ERROR level ensures silent background tasks (no log file, no console spam)
logging.basicConfig(
    level=logging.ERROR, 
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# API Access logs: INFO level, console only (clean API request logs)
console_handler = logging.StreamHandler()
console_handler.setLevel(logging.INFO)
console_handler.setFormatter(logging.Formatter('%(message)s'))  # Clean format, no timestamps
console_handler.addFilter(SuppressOptionsFilter())

# Only attach console handler to uvicorn access logger
uvicorn_access = logging.getLogger("uvicorn.access")
uvicorn_access.setLevel(logging.INFO)
uvicorn_access.addHandler(console_handler)
uvicorn_access.addFilter(SuppressOptionsFilter())
uvicorn_access.propagate = False # Prevent double logging

# ============================================
# LIFESPAN CONTEXT MANAGER (Startup/Shutdown)
# ============================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager
    Handles startup and shutdown events with unified scheduler
    """
    # ======================
    # STARTUP
    # ======================
    logger.info("Starting InaiNews API...")
    await connect_to_mongo()
    
    # Start Unified Scheduler (News + Videos)
    from core.unified_scheduler import UnifiedScheduler
    UnifiedScheduler.start()
    
    # ======================
    # AUDIO BACKEND SETUP
    # ======================
    base_dir = os.path.dirname(os.path.abspath(__file__))
    audio_static_dir = os.path.join(base_dir, "audio", "static")
    audio_cache_dir = os.path.join(audio_static_dir, "audio_cache")
    os.makedirs(audio_cache_dir, exist_ok=True)
    
    # Set state for audio service
    app.state.AUDIO_FOLDER = audio_cache_dir
    app.state.STATIC_FOLDER = audio_static_dir
    app.state.AUDIO_FOLDER = audio_cache_dir
    app.state.STATIC_FOLDER = audio_static_dir
    app.state.logger = logger
    
    # One-time cleanup of legacy temp files in root (fixing previous clutter)
    try:
        import glob
        legacy_files = glob.glob(os.path.join(base_dir, "temp_*.mp3")) + glob.glob(os.path.join(base_dir, "final_*.mp3"))
        deleted_count = 0
        for f in legacy_files:
            try:
                os.remove(f)
                deleted_count += 1
            except Exception:
                pass
        if deleted_count > 0:
            logger.info(f"Cleaned up {deleted_count} legacy temp audio files from root.")
    except Exception as e:
        logger.error(f"Error during legacy cleanup: {e}")
    
    # Cleanup Task
    async def _audio_cleanup_loop():
        while True:
            try:
                # TTL 3 minutes (180s), check every 1 minute
                cleanup_old_files(audio_cache_dir, 180)
            except Exception as exc:
                logger.error(f"Audio cleanup error: {exc}")
            await asyncio.sleep(60)

    audio_cleanup_task = asyncio.create_task(_audio_cleanup_loop())
    


    logger.info("Application ready to serve requests")
    
    yield
    
    # ======================
    # SHUTDOWN
    # ======================
    logger.info("Shutting down InaiNews API...")
    
    # Stop Audio Cleanup
    if audio_cleanup_task:
        audio_cleanup_task.cancel()
        try:
            await audio_cleanup_task
        except asyncio.CancelledError:
            pass

    UnifiedScheduler.stop()
    await close_mongo_connection()
    logger.info("Shutdown complete")

# ============================================
# CREATE FASTAPI APPLICATION
# ============================================
app = FastAPI(
    title="InaiNews API",
    description="Production API for InaiNews - News, Authentication, and Location Services",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# ============================================
# CORS MIDDLEWARE CONFIGURATION
# ============================================
# Parse CORS origins from environment variable
cors_origins = settings.CORS_ORIGINS.split(",") if hasattr(settings, 'CORS_ORIGINS') else [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
    "http://192.168.1.97:3000",
    "http://192.168.1.97:5173",
    "http://192.168.1.97:8000",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,  # Use from .env
    allow_credentials=True,
    allow_methods=["*"],  # Allow all HTTP methods
    allow_headers=["*"],  # Allow all headers
    expose_headers=["*"]
)

# ============================================
# CUSTOM MIDDLEWARE TO FILTER OPTIONS LOGS
# ============================================
@app.middleware("http")
async def filter_options_logging(request, call_next):
    """
    Suppress logging for OPTIONS requests (CORS preflight)
    to keep logs clean and focused on actual API calls
    """
    # Process the request
    response = await call_next(request)
    
    # Uvicorn logs are handled by uvicorn itself, but we can suppress
    # our application-level logging for OPTIONS
    if request.method == "OPTIONS":
        # Silently pass through without additional logging
        pass
    
    return response

# Audio Static Mount
# We mount it early so it's available
# Path: backend/audio/static -> /audio/static
base_dir = os.path.dirname(os.path.abspath(__file__))
audio_static_dir = os.path.join(base_dir, "audio", "static")
os.makedirs(audio_static_dir, exist_ok=True)
app.mount("/audio/static", StaticFiles(directory=audio_static_dir), name="audio_static")

# ============================================
# INCLUDE ROUTERS
# ============================================

# AUTH ROUTES
app.include_router(signup_router, tags=["Authentication"])
app.include_router(login_router, tags=["Authentication"])
app.include_router(logout_router, tags=["Authentication"])
app.include_router(change_password_router, tags=["Authentication"])
app.include_router(google_router, tags=["Authentication"])
app.include_router(profile_router, tags=["Profile"])
app.include_router(bookmarks_router, tags=["Bookmarks"])
app.include_router(preferences_router, tags=["Preferences"])
app.include_router(languages_router, tags=["Languages"])
app.include_router(set_language_router, prefix="/users", tags=["Users"])

# NEWS ROUTES
app.include_router(news_router, prefix="/news", tags=["News"])
app.include_router(comments_router, prefix="/comments", tags=["Comments"])
app.include_router(category_router, prefix="/categories", tags=["Categories"])
app.include_router(news_search_router, prefix="/news", tags=["Search"])
app.include_router(news_suggestions_router, prefix="/news", tags=["Suggestions"])

# NOTIFICATION ROUTES   
app.include_router(notification_router, prefix="/notifications", tags=["Notifications"])


# LOCATION ROUTES
app.include_router(state_router, tags=["Location - States"])
app.include_router(city_router, tags=["Location - Cities"])
app.include_router(weather_router, prefix="/weather", tags=["Weather"])

# VIDEO ROUTES
app.include_router(videos_router, tags=["Videos - Long Form"])
app.include_router(veeds_router, tags=["Veeds - Shorts/Reels"])
app.include_router(channels_router, prefix="/api", tags=["Channels - Management"])

# AUDIO ROUTES
app.include_router(audio_speak_router, prefix="/api/audio", tags=["Audio Services"])
app.include_router(audio_languages_router, prefix="/api/audio", tags=["Audio Services"])

# CHATBOT ROUTES
app.mount("/chatbot", chatbot_app)
app.include_router(chatbot_session_router, prefix="/api/chatbot", tags=["Chatbot - Session"])

# ============================================
# ROOT & HEALTH ENDPOINTS
# ============================================


@app.get("/", tags=["System"])
async def root():
    """
    Root endpoint - API status
    """
    return {
        "message": "InaiNews API is running",
        "status": "online",
        "version": "1.0.0",
        "docs": "/api/docs"
    }

@app.get("/health", tags=["System"])
async def health_check():
    """
    Health check endpoint
    """
    return {
        "status": "healthy",
        "database": "connected"
    }

@app.get("/scheduler/status", tags=["System"])
async def scheduler_status():
    """
    Get status of unified scheduler (News + Videos)
    """
    from core.unified_scheduler import UnifiedScheduler
    return UnifiedScheduler.get_status()


# ============================================
# DATABASE INFO ENDPOINTS
# ============================================

@app.get("/db/collections", tags=["System"])
async def check_collections():
    """
    Check all MongoDB collections
    """
    db = get_database()
    collections = await db.list_collection_names()
    
    return {
        "database": settings.MONGO_DB_NAME,
        "total_collections": len(collections),
        "collections": collections
    }

@app.get("/db/info", tags=["System"])
async def database_info():
    """
    Get detailed MongoDB database information
    """
    db = get_database()
    collections = await db.list_collection_names()
    
    # Get users collection info
    users_count = 0
    users_indexes = []
    
    if "users" in collections:
        users_collection = db["users"]
        users_count = await users_collection.count_documents({})
        users_indexes = await users_collection.list_indexes().to_list(None)
    
    return {
        "database_name": settings.MONGO_DB_NAME,
        "total_collections": len(collections),
        "all_collections": collections,
        "users_collection": {
            "exists": "users" in collections,
            "document_count": users_count,
            "indexes": [idx.get("name") for idx in users_indexes] if users_indexes else []
        }
    }

# ============================================
# APPLICATION INFO
# ============================================

@app.get("/info", tags=["System"])
async def app_info():
    """
    Application configuration information
    """
    return {
        "app_name": "InaiNews API",
        "version": "1.0.0",
        "environment": "production",
        "database": {
            "type": "MongoDB",
            "name": settings.MONGO_DB_NAME
        },
        "features": {
            "authentication": True,
            "news": True,
            "location": True,
            "weather": True,
            "notifications": True
        }
    }

# ============================================
# ERROR HANDLERS (Optional)
# ============================================

from fastapi import Request
from fastapi.responses import JSONResponse

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """
    Global exception handler
    """
    logger.error(f"Global error: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "message": "Internal server error",
            "detail": str(exc)
        }
    )

# ============================================
# RUN APPLICATION (for development)
# ============================================

if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=True,  # Auto-reload during development
        log_level="info"
    )
