from fastapi import APIRouter, Depends, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from db.session import get_db
from news.services.news_search_service import search_news_service


router = APIRouter(tags=["News"])

@router.get("/search")
async def search_news(
    q: str = Query(..., min_length=1, description="Search keyword"),
    language_id: int | None = Query(None),
    category_id: int | None = Query(None),
    state_id: int | None = Query(None),
    city_id: int | None = Query(None),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    return await search_news_service(
        db=db,
        keyword=q,
        language_id=language_id,
        category_id=category_id,
        state_id=state_id,
        city_id=city_id,
    )
