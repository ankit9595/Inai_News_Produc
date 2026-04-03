"""
Video Validator Utility
Validates YouTube videos before storing in database
"""
import yt_dlp
import logging
import asyncio

logger = logging.getLogger(__name__)


async def validate_youtube_video(video_url: str) -> dict:
    """
    Validate if YouTube video is playable
    
    Args:
        video_url: YouTube video URL
        
    Returns:
        dict: {
            'is_valid': bool,
            'reason': str,  # 'available', 'age_restricted', 'unavailable', 'private', 'live_stream'
            'title': str (optional)
        }
    """
    try:
        ydl_opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': False,
            'skip_download': True,
            'no_check_certificate': True,
        }
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(video_url, download=False)
            
            if not info:
                return {
                    'is_valid': False,
                    'reason': 'unavailable',
                    'title': ''
                }
            
            # Check if video is a live stream
            if info.get('is_live') or info.get('was_live'):
                logger.info(f"Video is live stream: {video_url}")
                return {
                    'is_valid': False,
                    'reason': 'live_stream',
                    'title': info.get('title', '')
                }
            
            # Check age restriction
            if info.get('age_limit', 0) > 0:
                logger.info(f"Video is age-restricted: {video_url}")
                return {
                    'is_valid': False,
                    'reason': 'age_restricted',
                    'title': info.get('title', '')
                }
            
            # Check availability
            availability = info.get('availability', 'public')
            if availability not in ['public', 'unlisted']:
                logger.info(f"Video is not public: {video_url} (availability: {availability})")
                return {
                    'is_valid': False,
                    'reason': 'not_public',
                    'title': info.get('title', '')
                }
            
            # Video is valid
            logger.info(f"✅ Video is valid: {video_url}")
            return {
                'is_valid': True,
                'reason': 'available',
                'title': info.get('title', '')
            }
            
    except Exception as e:
        error_msg = str(e).lower()
        logger.error(f"Error validating video {video_url}: {error_msg}")
        
        # Parse error message to determine reason
        if 'private' in error_msg or 'members-only' in error_msg:
            return {
                'is_valid': False,
                'reason': 'private',
                'title': ''
            }
        elif 'unavailable' in error_msg or 'not available' in error_msg or 'removed' in error_msg:
            return {
                'is_valid': False,
                'reason': 'unavailable',
                'title': ''
            }
        elif 'age' in error_msg or 'restricted' in error_msg:
            return {
                'is_valid': False,
                'reason': 'age_restricted',
                'title': ''
            }
        elif 'copyright' in error_msg:
            return {
                'is_valid': False,
                'reason': 'copyright',
                'title': ''
            }
        else:
            return {
                'is_valid': False,
                'reason': 'error',
                'title': ''
            }


def is_youtube_url(url: str) -> bool:
    """Check if URL is a YouTube URL"""
    return 'youtube.com' in url or 'youtu.be' in url
