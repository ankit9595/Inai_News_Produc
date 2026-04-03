from motor.motor_asyncio import AsyncIOMotorDatabase

async def search_news_service(
    db: AsyncIOMotorDatabase,
    keyword: str,
    language_id: int | None = None,
    category_id: int | None = None,
    state_id: int | None = None,
    city_id: int | None = None,
):
    regex = {"$regex": keyword, "$options": "i"}
    query: dict = {
        "$or": [
            {"original_title": regex},
            {"clean_title": regex},
            {"original_description": regex},
            {"ai_description": regex},
            {"ai_short_description": regex},
        ]
    }

    if language_id is not None:
        query["language_id"] = int(language_id)
    if category_id is not None:
        query["category_id"] = int(category_id)
    if state_id is not None:
        query["state_id"] = int(state_id)
    if city_id is not None:
        query["city_id"] = int(city_id)

    return await db["news"].find(query, {"_id": 0}).sort("pub_date", -1).to_list(length=None)
