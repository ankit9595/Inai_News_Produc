from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from auth.crud.user import get_user_by_email, create_user
from auth.utils.password import hash_password, verify_password
from core.security import create_access_token, create_refresh_token


# =========================
# SIGNUP
# =========================
async def signup_user(db: AsyncIOMotorDatabase, data):
    if data.password != data.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Passwords do not match"
        )

    existing_user = await get_user_by_email(db, data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    user = await create_user(db, {
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "password": hash_password(data.password),
        "is_active": True,
        "token_version": 1,
    })

    # ✅ CREATE USER'S PERSONAL COLLECTION
    from auth.services.user_collection import create_user_collection
    try:
        collection_name = await create_user_collection(db, str(user["id"]))
        print(f"✅ User collection created: {collection_name}")
    except Exception as e:
        print(f"⚠️ Error creating user collection: {e}")
        # Don't fail signup if collection creation fails

    access_token = create_access_token(
        data={
            "sub": str(user["id"]),
            "token_version": user.get("token_version", 1),
        }
    )

    refresh_token = create_refresh_token({"sub": str(user["id"])})

    return {
        "access_token": access_token,
        "refresh_token": refresh_token
    }


# =========================
# LOGIN
# =========================
async def login_user(db: AsyncIOMotorDatabase, data):
    user = await get_user_by_email(db, data.email)

    if not user or not verify_password(data.password, user.get("password", "")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid email or password"
        )

    if not user.get("is_active", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account inactive"
        )

    access_token = create_access_token(
        data={
            "sub": str(user["id"]),
            "token_version": user.get("token_version", 1),
        }
    )

    refresh_token = create_refresh_token({"sub": str(user["id"])})

    return {
        "access_token": access_token,
        "refresh_token": refresh_token
    }