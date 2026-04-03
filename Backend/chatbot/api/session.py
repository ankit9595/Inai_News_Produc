"""
Session Management API Endpoints
Search history અને session management માટે

Features:
- Clear search history
- Get session statistics
- Get search history
"""

from fastapi import APIRouter, Depends, Header, HTTPException
from typing import Optional
import logging

from chatbot.services.result_rotation import ResultRotationService
from core.config import settings
from pymongo import MongoClient

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/session", tags=["chatbot-session"])

def get_mongo_client():
    """Get MongoDB client instance"""
    from pymongo import MongoClient
    return MongoClient(settings.MONGO_URL)[settings.MONGO_DB_NAME]

def get_current_user_from_token():
    """Placeholder for authentication - integrate with your auth system"""
    # TODO: Integrate with your existing auth system
    # from auth.dependencies import get_current_user
    # return get_current_user
    return {"id": "test_user"}  # Remove this in production

@router.delete("/clear")
async def clear_search_history(
    x_session_id: Optional[str] = Header(None, alias="X-Session-ID")
):
    """
    Session history clear કરે
    (Frontend માં "Clear History" button માટે)
    
    Example:
    ```
    DELETE /api/chatbot/session/clear
    Headers: X-Session-ID: abc123
    ```
    """
    if not x_session_id:
        raise HTTPException(
            status_code=400,
            detail="Session ID required in X-Session-ID header"
        )
    
    # Get user ID (integrate with your auth)
    user_id = "test_user"  # TODO: Get from authentication
    
    try:
        mongo_client = get_mongo_client()
        rotation_service = ResultRotationService(mongo_client)
        
        deleted_count = await rotation_service.clear_session_history(
            user_id=user_id,
            session_id=x_session_id
        )
        
        return {
            "success": True,
            "message": "Search history cleared successfully",
            "recordsDeleted": deleted_count
        }
    except Exception as e:
        logger.error(f"Error clearing session history: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to clear history: {str(e)}"
        )

@router.get("/stats")
async def get_session_statistics(
    x_session_id: Optional[str] = Header(None, alias="X-Session-ID")
):
    """
    Session statistics આપે
    
    Example Response:
    ```json
    {
      "totalQueries": 5,
      "totalSearches": 12,
      "totalResultsShown": 48
    }
    ```
    """
    if not x_session_id:
        raise HTTPException(
            status_code=400,
            detail="Session ID required in X-Session-ID header"
        )
    
    user_id = "test_user"  # TODO: Get from authentication
    
    try:
        mongo_client = get_mongo_client()
        rotation_service = ResultRotationService(mongo_client)
        
        stats = await rotation_service.get_session_stats(
            user_id=user_id,
            session_id=x_session_id
        )
        
        return stats
    except Exception as e:
        logger.error(f"Error getting session stats: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get stats: {str(e)}"
        )

@router.get("/history")
async def get_search_history(
    x_session_id: Optional[str] = Header(None, alias="X-Session-ID"),
    limit: int = 20
):
    """
    User ના recent searches આપે
    
    Args:
        limit: Maximum number of history items (default: 20)
    
    Example Response:
    ```json
    {
      "searches": [
        {
          "query": "surat news",
          "language": "gu",
          "searchCount": 3,
          "lastSearched": "2026-02-06T10:30:00Z",
          "resultsShown": 9
        }
      ]
    }
    ```
    """
    if not x_session_id:
        raise HTTPException(
            status_code=400,
            detail="Session ID required in X-Session-ID header"
        )
    
    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=400,
            detail="Limit must be between 1 and 100"
        )
    
    user_id = "test_user"  # TODO: Get from authentication
    
    try:
        mongo_client = get_mongo_client()
        rotation_service = ResultRotationService(mongo_client)
        
        history = await rotation_service.get_search_history(
            user_id=user_id,
            session_id=x_session_id,
            limit=limit
        )
        
        return {"searches": history}
    except Exception as e:
        logger.error(f"Error getting search history: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get history: {str(e)}"
        )

@router.get("/articles")
async def get_full_article_history(
    x_session_id: Optional[str] = Header(None, alias="X-Session-ID"),
    query: Optional[str] = None,
    limit: int = 50
):
    """
    User ના saved articles full details સાથે આપે
    (Title, Description, Image, Link, Category, etc.)
    
    Args:
        query: Optional - filter by specific query
        limit: Maximum articles to return (default: 50, max: 100)
    
    Example Response:
    ```json
    {
      "articles": [
        {
          "id": "abc123",
          "title": "Surat માં નવી સુવિધા શરૂ",
          "description": "સુરત શહેરમાં...",
          "image": "https://example.com/image.jpg",
          "link": "https://example.com/news/123",
          "category": "local_city",
          "publishedAt": "2026-02-06T10:00:00Z",
          "shownAt": "2026-02-06T10:30:00Z",
          "query": "surat news",
          "language": "gu"
        }
      ],
      "total": 1
    }
    ```
    """
    if not x_session_id:
        raise HTTPException(
            status_code=400,
            detail="Session ID required in X-Session-ID header"
        )
    
    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=400,
            detail="Limit must be between 1 and 100"
        )
    
    user_id = "test_user"  # TODO: Get from authentication
    
    try:
        mongo_client = get_mongo_client()
        rotation_service = ResultRotationService(mongo_client)
        
        articles = await rotation_service.get_full_article_history(
            user_id=user_id,
            session_id=x_session_id,
            query=query,
            limit=limit
        )
        
        return {
            "articles": articles,
            "total": len(articles)
        }
    except Exception as e:
        logger.error(f"Error getting article history: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get articles: {str(e)}"
        )
