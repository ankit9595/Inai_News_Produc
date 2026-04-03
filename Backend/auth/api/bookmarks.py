"""
Bookmark API endpoints for user personalization
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List

from db.session import get_db
from auth.api.dependencies import get_current_user
from auth.services.user_collection import (
    add_bookmark,
    remove_bookmark,
    get_user_bookmarks
)


router = APIRouter(prefix="/bookmarks", tags=["Bookmarks"])


class BookmarkCreate(BaseModel):
    item_id: str
    item_type: str  # 'news', 'video', 'veed'
    title: Optional[str] = ""


class BookmarkResponse(BaseModel):
    success: bool
    message: str


@router.post("", response_model=BookmarkResponse)
async def create_bookmark(
    data: BookmarkCreate,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Add a bookmark for the current user"""
    try:
        result = await add_bookmark(
            db,
            str(current_user["id"]),
            data.item_id,
            data.item_type,
            data.title
        )
        return BookmarkResponse(
            success=True,
            message="Bookmark added successfully"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error adding bookmark: {str(e)}"
        )


@router.delete("/{item_id}", response_model=BookmarkResponse)
async def delete_bookmark(
    item_id: str,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Remove a bookmark"""
    try:
        result = await remove_bookmark(db, str(current_user["id"]), item_id)
        
        if result["removed"]:
            return BookmarkResponse(
                success=True,
                message="Bookmark removed successfully"
            )
        else:
            return BookmarkResponse(
                success=False,
                message="Bookmark not found"
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error removing bookmark: {str(e)}"
        )


@router.get("")
async def list_bookmarks(
    item_type: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get all bookmarks for the current user, optionally filtered by type"""
    try:
        bookmarks = await get_user_bookmarks(
            db,
            str(current_user["id"]),
            item_type
        )
        
        return {
            "success": True,
            "count": len(bookmarks),
            "bookmarks": bookmarks
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching bookmarks: {str(e)}"
        )


@router.get("/news")
async def list_news_bookmarks(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get news bookmarks only"""
    try:
        bookmarks = await get_user_bookmarks(db, str(current_user["id"]), "news")
        return {
            "success": True,
            "count": len(bookmarks),
            "bookmarks": bookmarks
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching news bookmarks: {str(e)}"
        )


@router.get("/videos")
async def list_video_bookmarks(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get video bookmarks only"""
    try:
        bookmarks = await get_user_bookmarks(db, str(current_user["id"]), "video")
        return {
            "success": True,
            "count": len(bookmarks),
            "bookmarks": bookmarks
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching video bookmarks: {str(e)}"
        )


@router.get("/veeds")
async def list_veed_bookmarks(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_db)
):
    """Get veed (short video) bookmarks only"""
    try:
        bookmarks = await get_user_bookmarks(db, str(current_user["id"]), "veed")
        return {
            "success": True,
            "count": len(bookmarks),
            "bookmarks": bookmarks
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching veed bookmarks: {str(e)}"
        )
