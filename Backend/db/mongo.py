from motor.motor_asyncio import AsyncIOMotorClient
from core.config import settings
import ssl

class MongoDB:
    client: AsyncIOMotorClient = None
    db = None

mongo = MongoDB()

import certifi

async def connect_to_mongo():
    # .env માં જે parameters છે તે જ ડાયરેક્ટ વાપરીએ
    mongo.client = AsyncIOMotorClient(settings.MONGO_URL)
    mongo.db = mongo.client[settings.MONGO_DB_NAME]
    print(f"✅ Attempting connection to: {settings.MONGO_DB_NAME}")

async def close_mongo_connection():
    mongo.client.close()
    print("❌ MongoDB disconnected")
