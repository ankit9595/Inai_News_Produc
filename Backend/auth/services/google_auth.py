from motor.motor_asyncio import AsyncIOMotorDatabase
from auth.crud.user import get_user_by_email, create_user

async def get_or_create_google_user(db: AsyncIOMotorDatabase, email: str, name: str, google_id: str):
    user = await get_user_by_email(db, email)
    if user:
        return user

    first_name = (name or "").split(" ")[0] if name else "Google"
    last_name = " ".join((name or "").split(" ")[1:]) if name and " " in name else "User"

    return await create_user(
        db,
        {
            "first_name": first_name,
            "last_name": last_name,
            "email": email,
            "password": "",
            "is_active": True,
            "token_version": 1,
            "google_id": google_id,
        },
    )
