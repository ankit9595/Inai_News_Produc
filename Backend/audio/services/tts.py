import logging
import os
import shutil

from fastapi import Request

from ..config import FEMALE_VOICES
from ..services.cache import (
    get_cached_file,
    generate_cache_key,
    register_audio_file,
    resolve_cache_paths,
)
from ..utils.audio_gen import synthesize_chunks, concatenate_mp3
from ..utils.cleanup import cleanup_files
from ..utils.text import chunk_text

logger = logging.getLogger(__name__)



async def _generate_audio_core(text: str, lang: str, news_id: str, audio_folder: str, static_folder: str, cache_key: str):
    """Core audio generation logic independent of Request object"""
    # Create temp files list to ensure cleanup
    temp_files = []
    
    # Resolve paths manually here since we have direct folder paths
    # Replicating logic from resolve_cache_paths but using passed folders
    from ..services.cache import _sanitize_path_segment
    news_segment = _sanitize_path_segment(news_id, 'unknown')
    lang_segment = _sanitize_path_segment(lang, 'unknown')
    
    audio_dir = os.path.join(audio_folder, news_segment, lang_segment, cache_key)
    final_mp3_path = os.path.join(audio_dir, 'tts.mp3')
    
    # Ensure directory exists
    os.makedirs(audio_dir, exist_ok=True)
    
    # Check if already exists
    if os.path.exists(final_mp3_path):
        # Calculate relative path
        rel_path = os.path.relpath(final_mp3_path, static_folder).replace('\\', '/')
        return final_mp3_path, rel_path, True

    voice = FEMALE_VOICES.get(lang)
    if not voice:
        raise ValueError(f"Unsupported language: {lang}")

    try:
        chunks = chunk_text(text, max_chars=2000)
        mp3_files = await synthesize_chunks(
            chunks,
            voice,
            max_concurrency=min(4, len(chunks) or 1),
        )
        temp_files.extend(mp3_files)

        if not mp3_files:
            raise ValueError("No audio generated (chunks processed but output empty)")

        if len(mp3_files) > 1:
            final_mp3 = concatenate_mp3(mp3_files)
        else:
            final_mp3 = mp3_files[0]
            
        temp_files.append(final_mp3)

        if os.path.exists(final_mp3_path):
            try:
                os.remove(final_mp3_path)
            except Exception:
                pass
        
        # Debugging paths
        src_exists = os.path.exists(final_mp3)
        dst_dir_exists = os.path.exists(os.path.dirname(final_mp3_path))
        logger.info(f"Background Audio: SRC={final_mp3} (Exists={src_exists}) -> DST={final_mp3_path}")

        if not src_exists:
             logger.error(f"❌ Source file missing: {final_mp3}")
             raise FileNotFoundError(f"Source file {final_mp3} missing")
        
        # Ensure destination directory exists (Paranoid Check)
        dst_dir = os.path.dirname(final_mp3_path)
        if not os.path.exists(dst_dir):
            try:
                logger.warning(f"⚠️ Destination directory missing, recreating: {dst_dir}")
                os.makedirs(dst_dir, exist_ok=True)
            except Exception as mkdir_err:
                logger.error(f"❌ Failed to recreate directory {dst_dir}: {mkdir_err}")

        # Manual copy-delete with error handling
        try:
            logger.info(f"[TTS] Copying {final_mp3} to {final_mp3_path}")
            shutil.copyfile(final_mp3, final_mp3_path) # copyfile is more robust than copy2
            logger.info("[TTS] Copy successful")
            
            # Try to delete source, but don't fail if we can't
            try:
                os.remove(final_mp3)
            except Exception as e:
                logger.warning(f"⚠️ Could not delete temp file {final_mp3}: {e}")
                
        except Exception as copy_err:
            logger.error(f"❌ File Copy Failed: {copy_err}")
            # Try fallback: read/write manually
            try:
                with open(final_mp3, 'rb') as fsrc:
                    with open(final_mp3_path, 'wb') as fdst:
                        shutil.copyfileobj(fsrc, fdst)
            except Exception as fallback_err:
                 logger.error(f"❌ Fallback Copy Failed: {fallback_err}")
                 raise copy_err

        # Calculate relative path
        rel_path = os.path.relpath(final_mp3_path, static_folder).replace('\\', '/')
        return final_mp3_path, rel_path, False

    except Exception as e:
        import traceback
        logger.error(f"❌ TTS Core Error for lang {lang}: {str(e)}\n{traceback.format_exc()}")
        raise
    finally:
        cleanup_files(temp_files)

async def generate_audio(request: Request, text: str, lang: str, news_id: str = "unknown"):
    app = request.app
    cache_key = generate_cache_key(news_id, text, lang)
    
    # Check cache via URL first (fastest)
    cached_url = get_cached_file(request, news_id, lang, cache_key)
    if cached_url:
        return {"audio_url": cached_url, "cached": True}

    audio_folder = app.state.AUDIO_FOLDER
    static_folder = app.state.STATIC_FOLDER
    
    final_path, rel_path, is_cached = await _generate_audio_core(
        text, lang, news_id, audio_folder, static_folder, cache_key
    )
    
    # Register/Manifest (optional now as we check file existence)
    # register_audio_file(app, news_id, lang, os.path.basename(final_path))

    audio_url = request.url_for('audio_static', path=rel_path)
    return {"audio_url": audio_url, "cached": is_cached}

async def generate_audio_background(text: str, lang: str, news_id: str, audio_folder: str, static_folder: str):
    """
    Background task version that doesn't need Request object.
    Used by News Scheduler.
    """
    cache_key = generate_cache_key(news_id, text, lang)
    try:
        final_path, rel_path, is_cached = await _generate_audio_core(
            text, lang, news_id, audio_folder, static_folder, cache_key
        )
        logger.info(f"✅ Background Audio Generated: {news_id} ({lang})")
        return rel_path
    except Exception as e:
        logger.error(f"❌ Background Audio Failed: {news_id} ({lang}) - {e}")
        return None