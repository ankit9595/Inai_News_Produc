from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List
from db.session import get_db

router = APIRouter()

@router.get("/languages")
async def get_languages(db: AsyncIOMotorDatabase = Depends(get_db)):
    """
    Get all available languages
    """
    languages = await db["languages"].find({"isActive": True}, {"_id": 0}).to_list(length=None)
    return languages
