from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase
from db.session import get_next_id


async def create_notification(db: AsyncIOMotorDatabase, title: str, body: str, user_id: int):
    notification_id = await get_next_id("notifications")
    doc = {
        "id": notification_id,
        "title": title,
        "body": body,
        "user_id": int(user_id),
        "created_at": datetime.utcnow(),
        "is_read": False
    }
    await db["notifications"].insert_one(doc)
    return doc


async def get_user_notifications(db: AsyncIOMotorDatabase, user_id: int):
    """
    Fetch all notifications for a specific user, sorted by newest first
    """
    cursor = db["notifications"].find(
        {"user_id": int(user_id)}
    ).sort("created_at", -1)
    
    notifications = await cursor.to_list(length=100)  # Limit to 100 notifications
    
    # Convert ObjectId to string for JSON serialization
    for notification in notifications:
        notification["_id"] = str(notification["_id"])
    
    return notifications


async def delete_notification(db: AsyncIOMotorDatabase, notification_id: int, user_id: int):
    """
    Delete a specific notification for a user
    """
    result = await db["notifications"].delete_one({
        "id": notification_id,
        "user_id": int(user_id)
    })
    return result.deleted_count > 0


async def mark_notification_read(db: AsyncIOMotorDatabase, notification_id: int, user_id: int):
    """
    Mark a notification as read
    """
    result = await db["notifications"].update_one(
        {"id": notification_id, "user_id": int(user_id)},
        {"$set": {"is_read": True}}
    )
    return result.modified_count > 0
