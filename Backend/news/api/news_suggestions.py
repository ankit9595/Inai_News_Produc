from fastapi import APIRouter, Depends, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from db.session import get_db
from news.services.news_suggestion_service import get_news_suggestions_service

router = APIRouter(tags=["News"])

@router.get("/{news_id}/suggestions")
async def get_news_suggestions(
    news_id: str,
    limit: int = Query(6, le=50),
    language_id: int | None = Query(None),  # Optional language filter
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    # print(f"DEBUG: Suggestions endpoint hit. NewsID: {news_id}, LangID: {language_id}")
    return await get_news_suggestions_service(
        db=db,
        news_id=news_id,
        limit=limit,
        language_id=language_id
    )
