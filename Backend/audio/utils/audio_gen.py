import asyncio
import uuid
from typing import Iterable, List

import edge_tts


import logging
import os
import tempfile

logger = logging.getLogger(__name__)

# Use project-local static cache directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEMP_DIR = os.path.join(BASE_DIR, "audio", "static", "audio_cache")
os.makedirs(TEMP_DIR, exist_ok=True)

async def synthesize_edge(text: str, voice: str) -> str:
    filename = f"temp_{uuid.uuid4().hex}.mp3"
    temp_mp3 = os.path.join(TEMP_DIR, filename)
    
    for attempt in range(3):
        try:
            communicate = edge_tts.Communicate(text, voice)
            await communicate.save(temp_mp3)
            
            # Verify file was actually created and has content
            if not os.path.exists(temp_mp3) or os.path.getsize(temp_mp3) == 0:
                raise Exception("Generated file is missing or empty")
                
            return temp_mp3
        except Exception as e:
            if attempt == 2:
                logger.error(f"❌ EdgeTTS Final Failure: {e}")
                raise e
            logger.warning(f"⚠️ EdgeTTS Attempt {attempt+1} failed: {e}. Retrying...")
            await asyncio.sleep(2)

async def stream_edge_tts(text: str, voice: str) -> Iterable[bytes]:
    """
    Streams audio chunks from edge-tts directly.
    Handles cancellation to prevent resource leaks.
    """
    if not text or not text.strip():
        logger.warning("TTS Warning: Empty text provided, skipping stream.")
        return

    try:
        communicate = edge_tts.Communicate(text, voice)
        chunk_count = 0
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                yield chunk["data"]
                chunk_count += 1
                
                # Yield control every 5 chunks to allow API requests
                if chunk_count % 5 == 0:
                    await asyncio.sleep(0)
    except asyncio.CancelledError:
        logger.warning("TTS Streaming cancelled by client.")
        raise
    except edge_tts.exceptions.NoAudioReceived:
        logger.warning(f"TTS No Audio Received for text: {text[:20]}...")
        # Just return, don't crash connection
        return
    except Exception as e:
        logger.error(f"TTS Streaming Error: {e}")
        # Dont re-raise to keep connection alive if possible, or re-raise if critical
        pass
        raise

# Global Lock to prevent concurrent API requests
GLOBAL_TTS_LOCK = asyncio.Lock()

async def synthesize_chunks(
    text_chunks: Iterable[str],
    voice: str,
    max_concurrency: int = 2,
) -> List[str]:
    """Synthesize a batch of text chunks with optional concurrency control."""
    chunks = list(text_chunks)
    if not chunks:
        return []

    processed_files = []
    
    # \u2705 NEW: Process in smaller batches instead of one-by-one
    # ✅ NEW: Process in smaller batches instead of one-by-one
    batch_size = max_concurrency
    
    for batch_start in range(0, len(chunks), batch_size):
        batch_end = min(batch_start + batch_size, len(chunks))
        batch = chunks[batch_start:batch_end]
        
        logger.info(f"[TTS] Processing batch {batch_start//batch_size + 1} ({len(batch)} chunks)")
        
        # ✅ Process batch in parallel
        async with GLOBAL_TTS_LOCK:
            try:
                tasks = [synthesize_edge(chunk, voice) for chunk in batch]
                batch_files = await asyncio.gather(*tasks, return_exceptions=True)
                
                # Check for exceptions
                for idx, result in enumerate(batch_files):
                    if isinstance(result, Exception):
                        logger.error(f"\u274c TTS Chunk {batch_start + idx + 1} failed: {result}")
                        raise result
                    processed_files.append(result)
                    
            except Exception as e:
                logger.error(f"\u274c Batch processing failed: {e}")
                raise e
            
            # Small delay between batches to avoid rate limits
            if batch_end < len(chunks):
                await asyncio.sleep(0.5)
        
    return processed_files



def concatenate_mp3(mp3_files: list) -> str:
    """
    Concatenate MP3 files by appending bytes.
    This is faster and doesn't require FFmpeg/pydub.
    """
    final_mp3 = os.path.join(TEMP_DIR, f"final_{uuid.uuid4().hex}.mp3")
    try:
        with open(final_mp3, 'wb') as outfile:
            for mp3_path in mp3_files:
                with open(mp3_path, 'rb') as infile:
                    outfile.write(infile.read())
        return final_mp3
    except Exception as e:
        # Cleanup if failed
        if os.path.exists(final_mp3):
            os.remove(final_mp3)
        raise e