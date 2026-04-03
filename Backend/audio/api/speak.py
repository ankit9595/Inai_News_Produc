import logging
import asyncio
from fastapi import APIRouter, HTTPException, Request

from bson import ObjectId
from ..config import SUPPORTED_LANGUAGES
from ..services.tts import generate_audio
from ..utils.text import clean_text, detect_language
from db.session import get_database

router = APIRouter(prefix="/tts", tags=["tts"])
logger = logging.getLogger(__name__)


@router.get("/stream")
async def stream_audio_get(
    request: Request,
    text: str,
    lang: str = "en",
    voice: str = None
):
    """
    Streaming TTS endpoint for GET requests (Browser default).
    Limits: 500 chars.
    """
    from ..utils.rate_limit import tts_rate_limiter
    from ..utils.audio_gen import stream_edge_tts
    from fastapi.responses import StreamingResponse

    # Rate Limit
    await tts_rate_limiter.check(request)

    # Validation
    if len(text) > 500:
        raise HTTPException(status_code=400, detail="GET request text limit exceeded (500 chars). Use POST for longer text.")
    
    if not lang in SUPPORTED_LANGUAGES:
         # Fallback or error? Let's use default if missing, or error. 
         # User feedback implies "Strict" but let's be nice with default
         if not lang: lang = "en"

    # Determine Voice
    if not voice:
        from ..config import FEMALE_VOICES
        voice = FEMALE_VOICES.get(lang, "en-US-AriaNeural")

    logger.info(f"[TTS] Streaming (GET): TextLen={len(text)} Lang={lang}")

    return StreamingResponse(
        stream_edge_tts(text, voice),
        media_type="audio/mpeg",
        headers={
            "Cache-Control": "no-store",
            "Content-Disposition": "inline; filename=tts.mp3"
        }
    )

@router.post("")
@router.post("/stream")
async def text_to_speech(request: Request):
    """
    Streaming TTS endpoint for POST requests (App/SDK).
    Limits: 5000 chars.
    """
    from ..utils.rate_limit import tts_rate_limiter
    from ..utils.audio_gen import stream_edge_tts
    from fastapi.responses import StreamingResponse

    # Rate Limit
    await tts_rate_limiter.check(request)

    data = await request.json()
    
    # Text Extraction Logic (Reusable)
    news_id = data.get("newsId") or "unknown"
    
    raw_title = data.get("title") or ""
    raw_content = data.get("text") or data.get("fullContent") or ""
    
    # Simple clean
    text = f"{raw_title}. {raw_content}" if raw_title and raw_content else raw_title or raw_content
    text = clean_text(text)
    
    # Support both key names
    lang = data.get("lang") or data.get("languageCode") or "en"

    if not text:
         raise HTTPException(status_code=400, detail="No text provided")

    # Length Limit
    if len(text) > 5000:
        raise HTTPException(status_code=400, detail="POST request text limit exceeded (5000 chars).")

    # Determine Voice
    from ..config import FEMALE_VOICES, SUPPORTED_LANGUAGES
    
    # Debug logging
    logger.info(f"[TTS DEBUG] Received lang={lang}, text_preview={text[:100]}...")
    logger.info(f"[TTS DEBUG] Available voices: {list(FEMALE_VOICES.keys())}")
    
    # Validate language and get voice
    if lang not in FEMALE_VOICES:
        logger.warning(f"[TTS] Language '{lang}' not found in FEMALE_VOICES, using 'en' fallback")
        lang = "en"
    
    voice = FEMALE_VOICES.get(lang, "en-US-AriaNeural")
    logger.info(f"[TTS] Streaming (POST): TextLen={len(text)} Lang={lang} Voice={voice}")

    return StreamingResponse(
        stream_edge_tts(text, voice),
        media_type="audio/mpeg",
        headers={
            "Cache-Control": "no-store",
            "Content-Disposition": "inline; filename=tts.mp3"
        }
    )