"""
User Preferences API endpoints
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from db.session import get_db
from auth.api.dependencies import get_current_user
from auth.services.user_collection import (
    update_preferences,
    get_user_preferences
)


router = APIRouter(prefix="/preferences", tags=["Preferences"])


class PreferencesUpdate(BaseModel):
    languages: Optional[List[str]] = None
    categories: Optional[List[str]] = None
    theme: Optional[str] = None
    notification_settings: Optional[Dict[str, Any]] = None


@router.get("")
async def get_preferences(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get user preferences"""
    try:
        preferences = await get_user_preferences(db, str(current_user["id"]))
        
        return {
            "success": True,
            "preferences": preferences
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching preferences: {str(e)}"
        )


@router.post("")
async def update_user_preferences(
    data: PreferencesUpdate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Update user preferences"""
    try:
        # Get current preferences
        current_prefs = await get_user_preferences(db, str(current_user["id"]))
        
        # Merge with new data
        updated_prefs = {**current_prefs}
        
        if data.languages is not None:
            updated_prefs["languages"] = data.languages
        if data.categories is not None:
            updated_prefs["categories"] = data.categories
        if data.theme is not None:
            updated_prefs["theme"] = data.theme
        if data.notification_settings is not None:
            updated_prefs["notification_settings"] = data.notification_settings
        
        # Update in database
        result = await update_preferences(
            db,
            str(current_user["id"]),
            updated_prefs
        )
        
        return {
            "success": True,
            "message": "Preferences updated successfully",
            "preferences": updated_prefs
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error updating preferences: {str(e)}"
        )
