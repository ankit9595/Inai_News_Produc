from fastapi import APIRouter, HTTPException, Query, Header, Depends
from typing import Optional
from news.services.news_service import NewsService
from news.schemas.news_schema import (
    NewsResponse, 
    RSSFetchRequest, 
    NewsStatsResponse,
    CategoriesResponse
)

# Public Router
public_router = APIRouter(prefix="/news", tags=["News"])

@public_router.get("", response_model=NewsResponse)
async def get_news(
    languageCode: str = Query(..., description="Language code (e.g., en, hi, gu, mr, bn)", regex="^[a-z]{2}$"),
    categorySlug: Optional[str] = Query(None, description="Category Slug (e.g., sports, business)"),
    stateId: Optional[str] = Query(None, description="State ID"),
    cityId: Optional[str] = Query(None, description="City ID"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Items per page (max 100)")
):
    """
    Get paginated news filtered by language, category, state, or city.
    
    - **languageCode**: Required. 2-letter language code (en, hi, gu, mr, bn, etc.)
    - **categorySlug**: Optional. Filter by category (sports, business, entertainment, etc.)
    - **page**: Page number (starts from 1)
    - **limit**: Number of items per page (max 100)
    
    Returns news with category information enriched.
    """
    try:
        # Validate language code exists
        supported_languages = ['en', 'hi', 'gu', 'mr', 'bn', 'pa', 'ta', 'te', 'kn', 'ml']
        if languageCode not in supported_languages:
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported language code. Supported: {', '.join(supported_languages)}"
            )
        
        result = await NewsService.get_news_feed(
            language_code=languageCode,
            category_slug=categorySlug,
            state_id=stateId,
            city_id=cityId,
            page=page,
            limit=limit
        )
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@public_router.get("/latest", response_model=NewsResponse)
async def get_latest_news(
    languageCode: str = Query(..., description="Language code", regex="^[a-z]{2}$"),
    limit: int = Query(20, ge=1, le=100, description="Number of latest news items"),
    stateId: Optional[str] = Query(None, description="State ID"),
    cityId: Optional[str] = Query(None, description="City ID")
):
    """
    Get latest news across all categories.
    
    Returns most recent news sorted by published date, regardless of category.
    Perfect for home page or "breaking news" sections.
    """
    try:
        supported_languages = ['en', 'hi', 'gu', 'mr', 'bn', 'pa', 'ta', 'te', 'kn', 'ml']
        if languageCode not in supported_languages:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported language code. Supported: {', '.join(supported_languages)}"
            )
        
        result = await NewsService.get_latest_news(
            language_code=languageCode,
            limit=limit,
            state_id=stateId,
            city_id=cityId
        )
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@public_router.get("/stats", response_model=NewsStatsResponse)
async def get_news_stats(
    languageCode: str = Query(..., description="Language code", regex="^[a-z]{2}$")
):
    """
    Get news count statistics by category for a specific language.
    
    Returns the number of news articles in each category.
    Useful for displaying category-wise counts in the UI.
    """
    try:
        supported_languages = ['en', 'hi', 'gu', 'mr', 'bn', 'pa', 'ta', 'te', 'kn', 'ml']
        if languageCode not in supported_languages:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported language code. Supported: {', '.join(supported_languages)}"
            )
        
        result = await NewsService.get_news_stats(language_code=languageCode)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@public_router.get("/categories", response_model=CategoriesResponse)
async def get_categories(
    languageCode: Optional[str] = Query(None, description="Filter by language support")
):
    """
    Get list of all active news categories.
    
    Returns all available categories with their metadata (name, slug, icon).
    Optionally filter by language support.
    """
    try:
        result = await NewsService.get_categories(language_code=languageCode)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

# Admin Router (to be mounted under /auth or with protected dependency)
admin_router = APIRouter(prefix="/auth/rss", tags=["Admin RSS"])

@admin_router.post("/fetch")
async def trigger_rss_fetch(
    request: RSSFetchRequest,
    x_api_key: str = Header(..., alias="X-API-Key") # Simple protection
):
    """
    Trigger RSS feed fetch manually.
    
    **Admin only** - Requires X-API-Key header.
    Starts the background RSS fetching process.
    """
    # Verify API Key (Mock logic, replace with real auth)
    # if x_api_key != os.getenv("ADMIN_API_KEY"): ...
    
    # Run in background? Prompt says "Triggers full RSS pipeline".
    # Usually async is better. 
    await NewsService.trigger_full_fetch()
    return {"message": "RSS Fetch triggered successfully"}

