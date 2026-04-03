from __future__ import annotations
import logging
import os
import requests
from typing import Optional
from functools import lru_cache
from pathlib import Path
from fastapi import Depends, FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from chatbot.crud import conversation as conversation_crud
from chatbot.models import Base, NewsArticle
from chatbot.schemas.chat import ChatRequest, ChatResponse

logger = logging.getLogger(__name__)


class PublicChatResponse(BaseModel):
    title: str
    description: str
    image: Optional[str] = None
    source: Optional[str] = None
    url: Optional[str] = None


class NewsImportItem(BaseModel):
    language_id: int
    clean_title: str
    original_title: Optional[str] = None
    ai_description: Optional[str] = None
    ai_short_description: Optional[str] = None
    original_description: Optional[str] = None
    news_link: Optional[str] = None
    image_url: Optional[str] = None

@lru_cache(maxsize=1)
def _load_env_file() -> None:
    """Populate os.environ with values from the project-level .env file if present."""

    base = Path(__file__).resolve()
    candidates = [
        base.parents[1] / ".env",
        base.parents[2] / ".env",
    ]
    env_path = next((path for path in candidates if path.exists()), None)
    if env_path is None:
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


def get_serper_api_key() -> str:
    """Return the Serper API key strictly from env/.env (no hardcoded fallback)."""

    _load_env_file()
    return os.getenv("SERPER_API_KEY", "")


def get_serper_endpoint() -> str:
    """Return the Serper endpoint pulled from env/.env."""

    _load_env_file()
    return os.getenv("SERPER_ENDPOINT", "")


def get_db_search_url() -> str:
    """Return the internal DB search endpoint pulled from env/.env."""

    _load_env_file()
    return os.getenv("CHATBOT_DB_SEARCH_URL", "")


def get_local_news_search_url() -> str:
    """Return the local FastAPI /news/search endpoint pulled from env/.env."""

    _load_env_file()
    return os.getenv("CHATBOT_LOCAL_NEWS_SEARCH_URL", "http://127.0.0.1:8000/news/search")


def _get_sqlite_url() -> str:
    _load_env_file()
    configured = os.getenv("CHATBOT_SQLITE_URL", "").strip()
    if configured:
        return configured

    base = Path(__file__).resolve()
    db_path = (base.parents[2] / "chatbot.sqlite3").resolve()
    return f"sqlite:///{db_path.as_posix()}"


# engine = create_engine(_get_sqlite_url(), connect_args={"check_same_thread": False})
# SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
# Base.metadata.create_all(bind=engine)


def get_db() -> Session:
    """Disabled to prevent SQLite storage."""
    # db = SessionLocal()
    # try:
    #     yield db
    # finally:
    #     db.close()
    return None


app = FastAPI(title="INAI Chatbot API")

# Global Service instance to track 'already seen' URLs across API calls
_global_chatbot_service = None

def get_chatbot_service():
    global _global_chatbot_service
    if _global_chatbot_service is None:
        from chatbot.services.chatbot import ChatbotService
        _global_chatbot_service = ChatbotService(session_factory=None)
    return _global_chatbot_service

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://192.168.1.104:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health() -> dict:
    return {"status": "ok"}

@app.post("/chat", response_model=PublicChatResponse)
def chat(payload: ChatRequest) -> PublicChatResponse:
    service = get_chatbot_service()
    response: Optional[ChatResponse] = service.handle_request(payload)
    if response is None:
        logger.info("Chat result: source=%s url=%s", "system", None)
        return PublicChatResponse(
            title="No result",
            description="No reliable result is available for this query right now.",
            image=None,
        )
    return PublicChatResponse(
        title=response.title,
        description=response.description,
        image=response.image,
        source=response.source,
        url=response.url,
    )


@app.get("/get-news", response_model=PublicChatResponse)
def get_news(
    q: str = Query(..., min_length=1),
    lang: str = Query("en", max_length=10)
) -> PublicChatResponse:
    """GET version of the chatbot search with stateful repetition check."""
    service = get_chatbot_service()
    payload = ChatRequest(query=q, language=lang)
    response: Optional[ChatResponse] = service.handle_request(payload)
    
    if response is None:
        return PublicChatResponse(
            title="No news found",
            description="We couldn't find any fresh news for your query right now.",
            image=None
        )
    
    return PublicChatResponse(
        title=response.title,
        description=response.description,
        image=response.image,
        source=response.source,
        url=response.url,
    )


@app.get("/news/search")
def news_search(
    q: str = Query(..., min_length=1),
    language_id: int = Query(..., ge=1, le=14),
    category_id: Optional[str] = Query(None),  # ✅ Make optional
    limit: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
) -> list[dict]:
    remote_url = get_local_news_search_url()
    try:
        params = {"q": q, "language_id": language_id, "limit": limit}
        if category_id:  # ✅ Only add if provided
            params["category_id"] = category_id
            
        resp = requests.get(
            remote_url,
            params=params,
            timeout=10
        )
        if resp.status_code == 200:
            data = resp.json()
            # If the remote server returns a dict with 'results', extract it to match our list[dict] return type
            if isinstance(data, dict) and "results" in data:
                data = data["results"]
            
            logger.info(f"Proxy found {len(data) if isinstance(data, list) else 'non-list'} items")
            return data if isinstance(data, list) else []
        else:
            logger.error(f"Remote server returned status {resp.status_code}: {resp.text}")
    except Exception as e:
        logger.error(f"Error proxying news search to {remote_url}: {e}")
    
    return []


@app.post("/news/import")
def news_import(
    items: list[NewsImportItem],
    truncate: bool = Query(False),
    db: Session = Depends(get_db),
) -> dict:
    """Disabled to prevent SQLite storage."""
    # if truncate:
    #     db.query(NewsArticle).delete()
    #     db.commit()

    # rows = [
    #     NewsArticle(
    #         language_id=item.language_id,
    #         clean_title=item.clean_title,
    #         original_title=item.original_title,
    #         ai_description=item.ai_description,
    #         ai_short_description=item.ai_short_description,
    #         original_description=item.original_description,
    #         news_link=item.news_link,
    #         image_url=item.image_url,
    #     )
    #     for item in items
    # ]
    # db.add_all(rows)
    # db.commit()
    return {"inserted": 0, "status": "persistence disabled"}



