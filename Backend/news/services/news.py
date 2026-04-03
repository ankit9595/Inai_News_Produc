from motor.motor_asyncio import AsyncIOMotorDatabase

async def fetch_news_by_language(
    db: AsyncIOMotorDatabase,
    language_id: int,
    category_id: int | None = None
):
    query: dict = {"language_id": int(language_id)}
    if category_id is not None:
        query["category_id"] = int(category_id)
    return await db["news"].find(query, {"_id": 0}).sort("pub_date", -1).to_list(length=None)

async def get_news_by_active_categories(db: AsyncIOMotorDatabase):
    active_categories = await db["categories"].find({"is_active": True}, {"_id": 0, "id": 1}).to_list(length=None)
    active_ids = [c.get("id") for c in active_categories if c.get("id") is not None]
    query: dict = {}
    if active_ids:
        query["category_id"] = {"$in": [int(x) for x in active_ids]}
    return await db["news"].find(query, {"_id": 0}).sort("pub_date", -1).to_list(length=None)
