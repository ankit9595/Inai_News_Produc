from motor.motor_asyncio import AsyncIOMotorDatabase

async def get_news_by_language(
    db: AsyncIOMotorDatabase,
    language_id: int,
    category_id: int | None = None
):
    query: dict = {"language_id": int(language_id)}
    if category_id is not None:
        query["category_id"] = int(category_id)
    return await db["news"].find(query, {"_id": 0}).sort("pub_date", -1).to_list(length=None)
