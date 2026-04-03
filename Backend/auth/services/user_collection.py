"""
User Collection Management Service
Auto-creates and manages user-specific MongoDB collections
"""

from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import Optional, Dict, Any, List
from datetime import datetime
from bson import ObjectId


async def get_collection_name(db: AsyncIOMotorDatabase, user_id: str) -> str:
    """
    Get the collection name for a user based on their user_id
    """
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise ValueError(f"User {user_id} not found")
    
    # Use email as collection name (sanitized)
    email = user.get("email", "")
    # Replace special characters with underscores
    safe_name = email.replace("@", "_").replace(".", "_")
    return f"user_{safe_name}"


async def create_user_collection(db: AsyncIOMotorDatabase, user_id: str) -> str:
    """
    Creates a MongoDB collection for the user if it doesn't exist
    Collection name format: user_{sanitized_email}
    
    Returns collection name
    """
    collection_name = await get_collection_name(db, user_id)
    
    # Check if collection already exists
    existing_collections = await db.list_collection_names()
    
    if collection_name not in existing_collections:
        # Create collection with initial document
        await db[collection_name].insert_one({
            "user_id": user_id,
            "bookmarks": [],
            "preferences": {
                "languages": [],
                "categories": [],
                "theme": "light"
            },
            "reading_history": [],
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        })
        print(f"✅ Created collection: {collection_name}")
    else:
        print(f"📂 Collection already exists: {collection_name}")
    
    return collection_name


async def get_user_collection(db: AsyncIOMotorDatabase, user_id: str):
    """
    Get the user's personal collection
    """
    collection_name = await get_collection_name(db, user_id)
    return db[collection_name]


async def add_bookmark(
    db: AsyncIOMotorDatabase, 
    user_id: str, 
    item_id: str,
    item_type: str,  # 'news', 'video', or 'veed'
    title: str = ""
) -> Dict[str, Any]:
    """
    Add a bookmark to user collection
    """
    collection_name = await get_collection_name(db, user_id)
    
    bookmark = {
        "item_id": item_id,
        "item_type": item_type,
        "title": title,
        "bookmarked_at": datetime.utcnow()
    }
    
    result = await db[collection_name].update_one(
        {"user_id": user_id},
        {
            "$push": {"bookmarks": bookmark},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return {"success": True, "bookmark": bookmark}


async def remove_bookmark(
    db: AsyncIOMotorDatabase,
    user_id: str,
    item_id: str
) -> Dict[str, Any]:
    """
    Remove bookmark from user collection
    """
    collection_name = await get_collection_name(db, user_id)
    
    result = await db[collection_name].update_one(
        {"user_id": user_id},
        {
            "$pull": {"bookmarks": {"item_id": item_id}},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return {"success": True, "removed": result.modified_count > 0}


async def get_user_bookmarks(
    db: AsyncIOMotorDatabase,
    user_id: str,
    item_type: Optional[str] = None
) -> List[Dict[str, Any]]:
    """
    Get all bookmarks for a user, optionally filtered by type
    """
    collection_name = await get_collection_name(db, user_id)
    
    user_data = await db[collection_name].find_one({"user_id": user_id})
    
    if not user_data:
        return []
    
    bookmarks = user_data.get("bookmarks", [])
    
    # Filter by type if specified
    if item_type:
        bookmarks = [b for b in bookmarks if b.get("item_type") == item_type]
    
    return bookmarks


async def update_preferences(
    db: AsyncIOMotorDatabase,
    user_id: str,
    preferences: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Update user preferences
    """
    collection_name = await get_collection_name(db, user_id)
    
    result = await db[collection_name].update_one(
        {"user_id": user_id},
        {
            "$set": {
                "preferences": preferences,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    return {"success": True, "preferences": preferences}


async def get_user_preferences(
    db: AsyncIOMotorDatabase,
    user_id: str
) -> Dict[str, Any]:
    """
    Get user preferences
    """
    collection_name = await get_collection_name(db, user_id)
    
    user_data = await db[collection_name].find_one({"user_id": user_id})
    
    if not user_data:
        return {}
    
    return user_data.get("preferences", {})


async def add_to_reading_history(
    db: AsyncIOMotorDatabase,
    user_id: str,
    item_id: str,
    item_type: str
) -> Dict[str, Any]:
    """
    Add item to reading history
    """
    collection_name = await get_collection_name(db, user_id)
    
    history_item = {
        "item_id": item_id,
        "item_type": item_type,
        "read_at": datetime.utcnow()
    }
    
    result = await db[collection_name].update_one(
        {"user_id": user_id},
        {
            "$push": {"reading_history": history_item},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return {"success": True}
