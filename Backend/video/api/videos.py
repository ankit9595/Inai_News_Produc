from typing import List, Optional, Any
from datetime import datetime
from fastapi import APIRouter, Depends, Query, HTTPException

from db.session import get_database
from video.crud.video import VideoCRUD
from video.crud.language import LanguageCRUD
from video.schemas.video import VideoResponse
from auth.api.dependencies import get_optional_current_user

router = APIRouter()

@router.get("/videos", response_model=List[VideoResponse])
async def get_videos(
    language: Optional[str] = Query(None, description="Filter by Language Name (e.g. 'gujarati')"),
    language_id: Optional[Any] = Query(None, description="Filter by Language ID"),
    skip: int = Query(0, ge=0, description="Pagination offset (Used if cursor is not provided)"),
    limit: int = Query(19, ge=1, le=100, description="Items per page"),
    last_published_at: Optional[datetime] = Query(None, description="Cursor: Last video published_at for infinite scroll"),
    last_id: Optional[Any] = Query(None, description="Cursor: Last video ID for infinite scroll"),
    db = Depends(get_database),
    current_user = Depends(get_optional_current_user)
):
    """
    Get Long Form Videos (Pagination: 50)
    - Optional: Filter by 'language' Name OR 'language_id'
    - Auto-filters by user's preferred language if authenticated
    """
    try:
        target_language_id = None
        
        # ===== DEBUG LOGGING =====
        print(f"\n{'='*70}")
        print(f"🎬 VIDEO API CALLED")
        print(f"{'='*70}")
        print(f"📥 Received parameters:")
        print(f"   language_id: {language_id}")
        print(f"   language: {language}")
        print(f"   current_user: {current_user.get('email') if current_user else 'None (not authenticated)'}")
        # ===== END DEBUG =====
        
        # Priority 1: Explicit language_id parameter
        if language_id:
            target_language_id = language_id
            print(f"✅ Priority 1: Using explicit language_id = {target_language_id}")
        # Priority 2: Explicit language name parameter
        elif language:
            formatted_lang = language.strip().lower()
            raw_lang = await db.languages.find_one(
                {"name": {"$regex": f"^{formatted_lang}$", "$options": "i"}}
            )
            if raw_lang:
                target_language_id = raw_lang.get("id") or raw_lang.get("_id")
                print(f"✅ Priority 2: Converted language '{language}' → ID {target_language_id}")
            else:
                print(f"⚠️  Priority 2: Language '{language}' NOT FOUND in database!")
        # Priority 3: User's preferred language from profile
        elif current_user:
            user_lang = current_user.get("language_name")
            print(f"🔍 Priority 3: Checking user profile language: {user_lang}")
            if user_lang:
                raw_lang = await db.languages.find_one(
                    {"name": {"$regex": f"^{user_lang}$", "$options": "i"}}
                )
                if raw_lang:
                    target_language_id = raw_lang.get("id") or raw_lang.get("_id")
                    print(f"✅ Priority 3: Using user language '{user_lang}' → ID {target_language_id}")
                else:
                    print(f"⚠️  Priority 3: User language '{user_lang}' NOT FOUND!")
            else:
                print(f"⚠️  Priority 3: User has NO language preference set!")
        else:
            print(f"ℹ️  No authentication, no language filter specified")
        
        print(f"\n🎯 FINAL FILTER: language_id = {target_language_id if target_language_id else 'None (ALL videos)'}")
        print(f"{'='*70}\n")
        
        # Fetch videos with or without language filter
        if target_language_id:
            videos = await VideoCRUD.get_by_language(
                db, 
                language_id=target_language_id, 
                skip=skip, 
                limit=limit,
                last_published_at=last_published_at,
                last_id=last_id
            )
        else:
            # Default: Get All Videos (no language filter)
            videos = await VideoCRUD.get_all(
                db, 
                skip=skip, 
                limit=limit, 
                last_published_at=last_published_at, 
                last_id=last_id
            )
        
        print(f"📊 Returning {len(videos)} videos")
        return videos
    except Exception as e:
        import traceback
        import logging
        logger = logging.getLogger(__name__)
        error_msg = f"Error fetching videos: {str(e)}"
        logger.error(f"{error_msg}\n{traceback.format_exc()}")
        print(f"❌ {error_msg}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=str(e))
