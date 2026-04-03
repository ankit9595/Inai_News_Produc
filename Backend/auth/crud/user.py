from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase
from db.session import get_next_id

async def get_user_by_email(db: AsyncIOMotorDatabase, email: str):
    return await db["users"].find_one({"email": email})

async def create_user(db: AsyncIOMotorDatabase, user_data: dict):
    user_id = await get_next_id("users")
    doc = {
        "id": user_id,
        "first_name": user_data.get("first_name"),
        "last_name": user_data.get("last_name"),
        "email": user_data.get("email"),
        "password": user_data.get("password"),
        "is_active": bool(user_data.get("is_active", True)),
        "language_name": user_data.get("language_name"),
        "token_version": int(user_data.get("token_version", 1)),
        "user_image": user_data.get("user_image"),
        "state_id": user_data.get("state_id"),
        "city_id": user_data.get("city_id"),
        "state_name": user_data.get("state_name"),
        "city_name": user_data.get("city_name"),
        "created_at": datetime.utcnow(),
    }
    await db["users"].insert_one(doc)
    return doc

async def get_user_by_id(db: AsyncIOMotorDatabase, user_id: int):
    return await db["users"].find_one({"id": int(user_id)})

async def update_user_location(
    db: AsyncIOMotorDatabase,
    user_id: int,
    state_id: str | int,
    city_id: str | int,
    state_name: str,
    city_name: str,
):
    await db["users"].update_one(
        {"id": int(user_id)},
        {
            "$set": {
                "state_id": state_id, # Could be str (ObjectId) or int
                "city_id": city_id,
                "state_name": state_name,
                "city_name": city_name,
            }
        },
    )
    return await get_user_by_id(db, user_id)

async def update_user_language(
    db: AsyncIOMotorDatabase,
    user_id: int,
    language_name: str,
):
    await db["users"].update_one(
        {"id": int(user_id)},
        {"$set": {"language_name": language_name}},
    )
    return await get_user_by_id(db, user_id)

async def update_user_profile(
    db: AsyncIOMotorDatabase,
    user_id: int,
    update_data: dict,
):
    if not update_data:
        return await get_user_by_id(db, user_id)
    await db["users"].update_one(
        {"id": int(user_id)},
        {"$set": update_data},
    )
    return await get_user_by_id(db, user_id)