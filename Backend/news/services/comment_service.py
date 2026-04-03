from motor.motor_asyncio import AsyncIOMotorDatabase
from news.crud.comment_crud import create_comment

async def add_comment_service(db: AsyncIOMotorDatabase, news_id: str | int, user_name: str, user_comment: str):
    return await create_comment(
        db=db,
        news_id=news_id,
        user_name=user_name,
        user_comment=user_comment
    )

async def get_comments_service(db: AsyncIOMotorDatabase, news_id: str | int):
    from news.crud.comment_crud import get_comments_by_news_id
    return await get_comments_by_news_id(db, news_id)
