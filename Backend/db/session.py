# MongoDB Database Session
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from core.config import settings
from pymongo import ReturnDocument
from typing import Optional

class Database:
    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None

db = Database()

import certifi

async def connect_to_mongo() -> None:
    """Connect to MongoDB"""
    db.client = AsyncIOMotorClient(
        settings.MONGO_URL,
        tlsCAFile=certifi.where()
    )
    db.db = db.client[settings.MONGO_DB_NAME]
    print(f"✅ Connected to MongoDB: {settings.MONGO_DB_NAME}")

async def close_mongo_connection() -> None:
    """Close MongoDB connection"""
    if db.client:
        db.client.close()
        print("❌ Disconnected from MongoDB")

def get_database() -> AsyncIOMotorDatabase:
    """Get MongoDB database instance"""
    return db.db

async def get_db() -> AsyncIOMotorDatabase:
    return db.db

async def get_next_id(sequence_name: str) -> int:
    database = db.db
    result = await database["counters"].find_one_and_update(
        {"_id": sequence_name},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return int(result["seq"])
