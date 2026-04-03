"""
API endpoints for RSS links
Controller layer: Handles HTTP requests and delegates to Service layer
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
from auth.services.rss_service import RSSService
from auth.models.schemas import RSSLinkResponse, CategoryListResponse

router = APIRouter(prefix="/api/rss", tags=["RSS Links"])

@router.get("/links/category/{category_name}", response_model=RSSLinkResponse)
async def get_rss_links_by_category(
    category_name: str,
    language: Optional[str] = Query(None, description="Language code (e.g., 'en', 'gu', 'hi')")
):
    """
    Get all RSS links for a specific category
    
    - **category_name**: Name of the category (e.g., "Sports", "Politics")
    - **language**: Optional language code filter
    """
    try:
        response = await RSSService.get_links_by_category(category_name, language)
        
        if not response.links:
            raise HTTPException(
                status_code=404, 
                detail=f"No RSS links found for category: {category_name}"
            )
        
        return response
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.get("/links/language/{language_code}", response_model=RSSLinkResponse)
async def get_rss_links_by_language(
    language_code: str,
    category: Optional[str] = Query(None, description="Category name filter")
):
    """
    Get all RSS links for a specific language
    
    - **language_code**: Language code (e.g., 'en', 'gu', 'hi')
    - **category**: Optional category name filter
    """
    try:
        response = await RSSService.get_links_by_language(language_code, category)
        
        if not response.links:
            raise HTTPException(
                status_code=404, 
                detail=f"No RSS links found for language: {language_code}"
            )
        
        return response
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.get("/categories", response_model=CategoryListResponse)
async def get_all_categories():
    """
    Get all available categories
    """
    try:
        result = await RSSService.get_all_categories()
        
        # Convert ObjectId to string is usually handled in lower layers, 
        # but one final check for response model compatibility
        for category in result["categories"]:
            if "_id" in category:
                category["_id"] = str(category["_id"])
        
        return CategoryListResponse(
            categories=result["categories"],
            total=result["total"]
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.get("/languages")
async def get_all_languages():
    """
    Get all available languages
    """
    try:
        result = await RSSService.get_all_languages()
        
        # Convert ObjectId to string
        for language in result["languages"]:
            if "_id" in language:
                language["_id"] = str(language["_id"])
        
        return {
            "languages": result["languages"],
            "total": result["total"]
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.get("/health")
async def health_check():
    """
    Health check endpoint
    """
    return {
        "status": "healthy",
        "service": "RSS Links API",
        "version": "1.0.0",
        "architecture": "MVC"
    }
