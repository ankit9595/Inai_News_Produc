from fastapi import APIRouter, Depends, Query, HTTPException
from firebase_admin import messaging
from datetime import datetime
from typing import Optional
from db.session import get_database
from auth.api.dependencies import get_current_user
from news.crud.notification_crud import (
    get_user_notifications,
    delete_notification,
    mark_notification_read
)


import logging
logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/user")
async def get_notifications(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """
    Get composite notifications: System Alerts + Latest News
    """
    try:
        user_id = current_user.get("user_id")
        # Get user's language preference from profile, default to Gujarati (4)
        
        language_id = 4 # Default Gujarati
        try:
            # Try to get language from user profile
            user_profile = await db.users.find_one({"id": user_id})
            if user_profile and "language" in user_profile:
                 try:
                     language_id = int(str(user_profile["language"]))
                 except:
                     pass
        except Exception as e:
            logger.error(f"Error fetching user profile for language: {e}")

        # 1. Get System Notifications (Directly addressed to user)
        system_notifications = []
        try:
            # Ensure user_id is handled correctly (int vs str)
            system_notifications = await get_user_notifications(db, user_id)
        except Exception as e:
            logger.error(f"Error fetching system notifications: {e}")
        
        # 2. Get Latest News as Notifications
        news_notifications = []
        try:
            lang_map = {
                1: "news_en", 2: "news_hi", 3: "news_mr", 4: "news_gu", 5: "news_gu"
            }
            collection_name = lang_map.get(language_id, "news_gu")
            
            # Check if collection exists to avoid errors
            cols = await db.list_collection_names()
            if collection_name in cols:
                latest_news_cursor = db[collection_name].find(
                    {},
                    {"title": 1, "image": 1, "published_at": 1, "source": 1, "_id": 1}
                ).sort("published_at", -1).limit(10)
                
                async for news in latest_news_cursor:
                    try:
                        news_id = str(news["_id"])
                        news_notifications.append({
                            "id": news_id, # Use news ID as notif ID for frontend keys
                            "type": "news",
                            "title": news.get("title", "No Title"),
                            "body": news.get("source", "Latest News"), # Show source as body
                            "image": news.get("image", ""),
                            "created_at": news.get("published_at"),
                            "is_read": False,
                            "data": {"news_id": news_id},
                            "link": f"/news-detail?id={news_id}"
                        })
                    except Exception as inner_e:
                        logger.error(f"Error parsing news item: {inner_e}")
                        continue
        except Exception as e:
            logger.error(f"Error fetching latest news: {e}")

        # 3. Merge and Sort
        all_notifications = system_notifications + news_notifications
        
        # Sort helper
        def get_date(item):
            dt = item.get("created_at")
            if dt is None:
                return datetime.min
            if isinstance(dt, str):
                try:
                    return datetime.fromisoformat(dt.replace('Z', '+00:00'))
                except:
                    return datetime.min
            if isinstance(dt, datetime):
                return dt
            return datetime.min

        try:
            all_notifications.sort(key=get_date, reverse=True)
        except Exception as e:
            logger.error(f"Error sorting notifications: {e}")

        return {
            "success": True,
            "notifications": all_notifications,
            "total": len(all_notifications)
        }
    except Exception as e:
        import traceback
        logger = logging.getLogger(__name__)
        logger.error(f"Error fetching notifications: {str(e)}\n{traceback.format_exc()}")
        # Return empty list instead of 500 if possible, or raise
        return {
            "success": False,
            "notifications": [],
            "total": 0,
            "error": str(e)
        }


@router.delete("/{notification_id}")
async def delete_user_notification(
    notification_id: int,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """
    Delete a specific notification for the authenticated user
    """
    try:
        user_id = current_user.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="User ID not found")
        
        deleted = await delete_notification(db, notification_id, user_id)
        
        if not deleted:
            raise HTTPException(status_code=404, detail="Notification not found")
        
        return {
            "success": True,
            "message": "Notification deleted successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error deleting notification: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/mark-read/{notification_id}")
async def mark_notification_as_read(
    notification_id: int,
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """
    Mark a notification as read for the authenticated user
    """
    try:
        user_id = current_user.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="User ID not found")
        
        updated = await mark_notification_read(db, notification_id, user_id)
        
        if not updated:
            raise HTTPException(status_code=404, detail="Notification not found")
        
        return {
            "success": True,
            "message": "Notification marked as read"
        }
    except HTTPException:
        raise
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error marking notification as read: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/send")
def send_notification(fcm_token: str, title: str, body: str):
    message = messaging.Message(
        notification=messaging.Notification(
            title=title,
            body=body
        ),
        token=fcm_token
    )

    response = messaging.send(message)

    return {
        "success": True,
        "message_id": response
    }

@router.get("/latest-news-check")
async def check_latest_news(
    last_checked: str = Query(..., description="ISO timestamp of last check"),
    language_id: int = Query(..., description="Language ID to filter news"),
    db = Depends(get_database)
):
    """
    Check if there's new news since last_checked timestamp
    Returns news data if new news exists for browser notifications
    """
    try:
        # Parse last_checked timestamp
        last_check_dt = datetime.fromisoformat(last_checked.replace('Z', '+00:00'))
        
        # Determine collection name based on language_id
        lang_map = {
            1: "news_en",
            2: "news_hi", 
            3: "news_mr",
            4: "news_gu",
            5: "news_gu"  # Default to Gujarati
        }
        collection_name = lang_map.get(language_id, "news_gu")
        
        # Query for news newer than last_checked, sorted by published_at descending
        latest_news = await db[collection_name].find_one(
            {"published_at": {"$gt": last_check_dt}},
            sort=[("published_at", -1)]
        )
        
        if latest_news:
            # Convert ObjectId to string for JSON serialization
            latest_news["_id"] = str(latest_news["_id"])
            
            return {
                "has_new": True,
                "news": {
                    "id": latest_news["_id"],
                    "title": latest_news.get("title", ""),
                    "image": latest_news.get("image", ""),
                    "channel": latest_news.get("source", ""),
                    "published_at": latest_news.get("published_at").isoformat() if latest_news.get("published_at") else None
                }
            }
        else:
            return {
                "has_new": False,
                "news": None
            }
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error checking latest news: {str(e)}")
        return {
            "has_new": False,
            "news": None,
            "error": str(e)
        }
