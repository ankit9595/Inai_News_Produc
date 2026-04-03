from fastapi import APIRouter, Depends, Query

from db.session import get_db
from auth.api.dependencies import get_current_user
from motor.motor_asyncio import AsyncIOMotorDatabase
from auth.crud.user import update_user_language

router = APIRouter()

@router.post("/set-language")
async def set_language(
    language: str = Query(...),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user = Depends(get_current_user)
):
    await update_user_language(db, int(current_user.id), language)

    return {
        "message": "Language saved",
        "language_name": language
    }
