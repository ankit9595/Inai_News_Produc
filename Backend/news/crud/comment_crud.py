from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase
from db.session import get_next_id

async def create_comment(db: AsyncIOMotorDatabase, news_id: str | int, user_name: str, user_comment: str):
    comment_id = await get_next_id("comments")
    doc = {
        "id": comment_id,
        "news_id": news_id,
        "user_name": user_name,
        "user_comment": user_comment,
        "created_at": datetime.utcnow(),
    }
    await db["comments"].insert_one(doc)
    return doc

async def get_comments_by_news_id(db: AsyncIOMotorDatabase, news_id: str | int):
    # Try finding by string or int ID to be safe
    cursor = db["comments"].find({
        "$or": [
            {"news_id": news_id},
            {"news_id": int(news_id) if str(news_id).isdigit() else news_id},
            {"news_id": str(news_id)}
        ]
    }).sort("created_at", -1)
    
    comments = []
    async for doc in cursor:
        # Compatibility for old comments (map comment_date -> created_at)
        if "created_at" not in doc and "comment_date" in doc:
            doc["created_at"] = doc["comment_date"]
            
        comments.append(doc)
    return comments
