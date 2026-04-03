"""
Channel Management API Routes
Provides endpoints to manage YouTube channels stored in MongoDB
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from db.session import get_database
from motor.motor_asyncio import AsyncIOMotorDatabase

router = APIRouter()


@router.get("/channels", tags=["Channels"])
async def get_all_channels(
    language: Optional[str] = Query(None, description="Filter by language code (e.g., 'en', 'hi', 'gu')"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=500, description="Maximum number of records to return"),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """
    Get all YouTube channels from MongoDB
    
    Returns channel information including:
    - channel_id: YouTube channel ID
    - display_name: Channel name
    - logo_url: Channel logo/thumbnail URL
    - language: Language code
    - banner_color: Optional banner color
    """
    try:
        # Build query filter
        query = {}
        if language:
            query["language"] = language.lower()
        
        # Fetch channels from MongoDB
        channels_cursor = db.channels.find(query).skip(skip).limit(limit)
        channels = await channels_cursor.to_list(length=limit)
        
        # Get total count
        total = await db.channels.count_documents(query)
        
        # Format response
        formatted_channels = []
        for channel in channels:
            formatted_channels.append({
                "id": str(channel.get("_id")),
                "channel_id": channel.get("channel_id"),
                "display_name": channel.get("display_name"),
                "handle": channel.get("handle"),
                "logo_url": channel.get("logo_url"),
                "language": channel.get("language"),
                "banner_color": channel.get("banner_color"),
                "order": channel.get("order", 0)
            })
        
        return {
            "success": True,
            "total": total,
            "count": len(formatted_channels),
            "skip": skip,
            "limit": limit,
            "channels": formatted_channels
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching channels: {str(e)}")


@router.get("/channels/{channel_id}", tags=["Channels"])
async def get_channel_by_id(
    channel_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """
    Get a specific channel by its YouTube channel ID
    """
    try:
        channel = await db.channels.find_one({"channel_id": channel_id})
        
        if not channel:
            raise HTTPException(status_code=404, detail=f"Channel with ID '{channel_id}' not found")
        
        return {
            "success": True,
            "channel": {
                "id": str(channel.get("_id")),
                "channel_id": channel.get("channel_id"),
                "display_name": channel.get("display_name"),
                "handle": channel.get("handle"),
                "logo_url": channel.get("logo_url"),
                "language": channel.get("language"),
                "banner_color": channel.get("banner_color"),
                "order": channel.get("order", 0)
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching channel: {str(e)}")


@router.get("/channels/language/{language_code}", tags=["Channels"])
async def get_channels_by_language(
    language_code: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """
    Get all channels for a specific language
    
    Examples:
    - /api/channels/language/en - Get all English channels
    - /api/channels/language/hi - Get all Hindi channels
    - /api/channels/language/gu - Get all Gujarati channels
    """
    try:
        channels_cursor = db.channels.find({"language": language_code.lower()})
        channels = await channels_cursor.to_list(length=1000)
        
        formatted_channels = []
        for channel in channels:
            formatted_channels.append({
                "id": str(channel.get("_id")),
                "channel_id": channel.get("channel_id"),
                "display_name": channel.get("display_name"),
                "handle": channel.get("handle"),
                "logo_url": channel.get("logo_url"),
                "language": channel.get("language"),
                "banner_color": channel.get("banner_color"),
                "order": channel.get("order", 0)
            })
        
        return {
            "success": True,
            "language": language_code,
            "count": len(formatted_channels),
            "channels": formatted_channels
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching channels: {str(e)}")


@router.get("/channels/stats", tags=["Channels"])
async def get_channel_stats(
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """
    Get statistics about channels in the database
    """
    try:
        # Total channels
        total_channels = await db.channels.count_documents({})
        
        # Count by language
        pipeline = [
            {"$group": {
                "_id": "$language",
                "count": {"$sum": 1}
            }},
            {"$sort": {"count": -1}}
        ]
        
        language_stats_cursor = db.channels.aggregate(pipeline)
        language_stats = await language_stats_cursor.to_list(length=100)
        
        # Format language stats
        by_language = {}
        for stat in language_stats:
            lang = stat.get("_id") or "unknown"
            by_language[lang] = stat.get("count", 0)
        
        return {
            "success": True,
            "total_channels": total_channels,
            "by_language": by_language
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching stats: {str(e)}")
