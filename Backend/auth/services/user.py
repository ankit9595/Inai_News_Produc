from motor.motor_asyncio import AsyncIOMotorDatabase
from auth.crud.user import (
    get_user_by_id,
    update_user_language,
)
from auth.utils.password import verify_password, hash_password


async def get_profile_service(db: AsyncIOMotorDatabase, user_id: int):
    return await get_user_by_id(db, user_id)


async def save_language_service(
    db: AsyncIOMotorDatabase,
    user_id: int,
    language_name: str
):
    return await update_user_language(db, user_id, language_name)


async def change_password_service(
    db: AsyncIOMotorDatabase,
    user_id: int,
    old_password: str,
    new_password: str
):
    user = await get_user_by_id(db, user_id)
    if not user:
        return False, "User not found"

    if not verify_password(old_password, user.get("password", "")):
        return False, "Old password incorrect"

    await db["users"].update_one(
        {"id": int(user_id)},
        {"$set": {"password": hash_password(new_password)}},
    )

    return True, "Password changed successfully"