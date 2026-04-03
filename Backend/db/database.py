"""
Database configuration and connection management for MongoDB
"""
import os
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.server_api import ServerApi
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

class MongoDB:
    client: AsyncIOMotorClient = None
    db = None

# MongoDB connection instance
mongodb = MongoDB()

async def connect_to_mongo():
    """Connect to MongoDB Atlas"""
    try:
        mongo_uri = os.getenv("MONGODB_URI") or os.getenv("MONGODB_URL")
        if not mongo_uri:
            raise ValueError("MONGODB_URI or MONGODB_URL not found in environment variables")

        mongodb.client = AsyncIOMotorClient(
            mongo_uri,
            server_api=ServerApi('1'),
            minPoolSize=10,
            maxPoolSize=100,
            uuidRepresentation="standard"
        )
        db_name = os.getenv("MONGODB_DATABASE") or os.getenv("DB_NAME", "ghar_nu_admin")
        mongodb.db = mongodb.client[db_name]
        
        # Test the connection
        await mongodb.client.admin.command('ping')
        print("✅ Successfully connected to MongoDB Atlas!")
        
    except Exception as e:
        print(f"❌ Error connecting to MongoDB: {e}")
        raise

async def close_mongo_connection():
    """Close MongoDB connection"""
    if mongodb.client:
        mongodb.client.close()
        print("🔌 MongoDB connection closed")

def get_database():
    """Get database instance"""
    return mongodb.db
