from typing import List, Optional, Any
from datetime import datetime
from fastapi import APIRouter, Depends, Query, HTTPException

from db.session import get_database
from video.crud.veeds import VidsCRUD
from video.crud.language import LanguageCRUD
from video.schemas.veeds import VidsResponse
from auth.api.dependencies import get_optional_current_user

router = APIRouter()

@router.get("/veeds", response_model=List[VidsResponse])
async def get_vids(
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
    Get Shorts/Reels (Vids) from MongoDB
    - Auto-filters by user's preferred language if authenticated
    """
    try:
        target_language_id = None
        
        # Priority 1: Explicit language_id parameter
        if language_id:
            target_language_id = language_id
        # Priority 2: Explicit language name parameter
        elif language:
            formatted_lang = language.strip().lower()
            raw_lang = await db.languages.find_one(
                {"name": {"$regex": f"^{formatted_lang}$", "$options": "i"}}
            )
            if raw_lang:
                target_language_id = raw_lang.get("id") or raw_lang.get("_id")
        # Priority 3: User's preferred language from profile
        elif current_user:
            user_lang = current_user.get("language_name")
            if user_lang:
                raw_lang = await db.languages.find_one(
                    {"name": {"$regex": f"^{user_lang}$", "$options": "i"}}
                )
                if raw_lang:
                    target_language_id = raw_lang.get("id") or raw_lang.get("_id")
        
        # Fetch veeds with or without language filter
        if target_language_id:
            return await VidsCRUD.get_by_language(
                db, 
                language_id=target_language_id, 
                skip=skip, 
                limit=limit,
                last_published_at=last_published_at,
                last_id=last_id,
                current_user_id=str(current_user["id"]) if current_user else None
            )
        else:
            # Default: Get All Veeds (no language filter)
            return await VidsCRUD.get_all(
                db, 
                skip=skip, 
                limit=limit, 
                last_published_at=last_published_at, 
                last_id=last_id,
                current_user_id=str(current_user["id"]) if current_user else None
            )
    except Exception as e:
        import traceback
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error fetching veeds: {str(e)}\n{traceback.format_exc()}")
        logger.error(f"Error fetching veeds: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/veeds/{veed_id}/like")
async def toggle_veed_like(
    veed_id: str,
    db = Depends(get_database),
    current_user = Depends(get_optional_current_user)
):
    """
    Toggle like status for a veed
    """
    if not current_user:
        raise HTTPException(status_code=401, detail="Authentication required")
        
    try:
        result = await VidsCRUD.toggle_like(db, veed_id, str(current_user["id"]))
        return result
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error toggling like for veed {veed_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to update like status")

@router.delete("/veeds/{veed_id}")
async def delete_broken_veed(
    veed_id: str,
    db = Depends(get_database),
    current_user = Depends(get_optional_current_user)
):
    """
    Delete a broken veed from the database
    Called when frontend detects a video error (unavailable, age-restricted, etc.)
    """
    try:
        # Delete the veed
        deleted = await VidsCRUD.delete(db, veed_id)
        
        if deleted:
            import logging
            logger = logging.getLogger(__name__)
            logger.info(f"🗑️ Deleted broken veed: {veed_id}")
            return {
                "success": True,
                "message": f"Veed {veed_id} deleted successfully",
                "veed_id": veed_id
            }
        else:
            raise HTTPException(status_code=404, detail=f"Veed {veed_id} not found")
            
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error deleting veed {veed_id}: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=str(e))
