from typing import Optional, List, Any
from datetime import datetime
from bson import ObjectId
from ..schemas.video import VideoCreate
from ..utils.video_validator import validate_youtube_video, is_youtube_url
import logging

logger = logging.getLogger(__name__)


class VideoCRUD:
    """CRUD operations for Video model using MongoDB"""

    @staticmethod
    async def create(db, video: VideoCreate) -> dict:
        """Create a new video entry with validation"""
        video_dict = video.dict()
        video_dict['fetched_at'] = datetime.utcnow()
        video_dict['last_checked_at'] = datetime.utcnow()
        
        # Validate YouTube videos before storing
        video_url = video_dict.get('video_url', '')
        if is_youtube_url(video_url):
            try:
                validation = await validate_youtube_video(video_url)
                
                if not validation['is_valid']:
                    # DON'T store broken videos - skip them entirely
                    logger.warning(f"🚫 Skipping broken video ({validation['reason']}): {video_url[:50]}...")
                    return None  # Return None to indicate video was not stored
                
                # Video is valid, proceed with storage
                video_dict['status'] = 'active'
                logger.info(f"✅ Storing active video: {video_url[:50]}...")
                
            except Exception as e:
                logger.error(f"❌ Validation error for {video_url[:50]}: {e}")
                # Skip videos that fail validation
                return None
        else:
            # Non-YouTube videos default to active
            video_dict['status'] = getattr(video, 'status', 'active')
        
        result = await db.videos.insert_one(video_dict)
        video_dict['id'] = str(result.inserted_id)
        return video_dict

    @staticmethod
    async def get_by_id(db, video_id: Any) -> Optional[dict]:
        """Get video by ID"""
        try:
            if isinstance(video_id, str):
                video_id = ObjectId(video_id)
            video = await db.videos.find_one({"_id": video_id})
            if video:
                video['id'] = str(video['_id'])
                return video
        except Exception:
            pass
        return None

    @staticmethod
    async def get_by_url(db, video_url: str) -> Optional[dict]:
        """Get video by URL to check if it already exists"""
        video = await db.videos.find_one({"video_url": video_url})
        if video:
            video['id'] = str(video['_id'])
            return video
        return None

    @staticmethod
    async def exists_by_url(db, video_url: str) -> bool:
        """Check if video exists by URL"""
        count = await db.videos.count_documents({"video_url": video_url})
        return count > 0

    @staticmethod
    async def update_status(db, video_id: Any, status: str) -> bool:
        """Update video status"""
        try:
            if isinstance(video_id, str):
                video_id = ObjectId(video_id)
            result = await db.videos.update_one(
                {"_id": video_id},
                {"$set": {"status": status, "last_checked_at": datetime.utcnow()}}
            )
            return result.modified_count > 0
        except Exception:
            return False

    @staticmethod
    async def get_all(db, skip: int = 0, limit: int = 100, last_published_at: Optional[datetime] = None, last_id: Optional[Any] = None) -> List[dict]:
        """Get all videos with pagination, ordered by published_at desc"""
        query = {"status": "active"}
        
        if last_published_at is not None and last_id is not None:
            try:
                if isinstance(last_id, str):
                    last_id = ObjectId(last_id)
                query = {
                    "$and": [
                        {"status": "active"},
                        {"$or": [
                            {"published_at": {"$lt": last_published_at}},
                            {"$and": [
                                {"published_at": {"$eq": last_published_at}},
                                {"_id": {"$lt": last_id}}
                            ]}
                        ]}
                    ]
                }
            except Exception:
                pass
        
        cursor = db.videos.find(query).sort([("published_at", -1), ("_id", -1)])
        
        if last_published_at is None or last_id is None:
            cursor = cursor.skip(skip)
            
        videos_list = await cursor.limit(limit).to_list(length=limit)
        for v in videos_list:
            v['id'] = str(v['_id'])
        return videos_list

    @staticmethod
    async def get_by_language(db, language_id: Any, skip: int = 0, limit: int = 100, last_published_at: Optional[datetime] = None, last_id: Optional[Any] = None) -> List[dict]:
        """Get videos by language ID (Handles int/string type mismatch in DB)"""
        
        # Prepare language ID filter to handle both types
        try:
            # We want to match EITHER the int version OR string version
            # Because DB documents seem to have Int32, but input might be "5" (string)
            ids_to_match = []
            ids_to_match.append(language_id) # original
            try:
                ids_to_match.append(int(language_id)) # integer version
            except:
                pass
            try:
                ids_to_match.append(str(language_id)) # string version
            except:
                pass
            
            # Use $in to match any variation
            lang_filter = {"language_id": {"$in": list(set(ids_to_match))}}
        except:
             lang_filter = {"language_id": language_id}

        base_query = {
            "$and": [
                lang_filter,
                {"status": "active"}  # Filter only active videos
            ]
        }
        
        query = base_query

        if last_published_at is not None and last_id is not None:
            try:
                if isinstance(last_id, str):
                    last_id = ObjectId(last_id)
                
                # Combine base query with pagination logic
                query = {
                    "$and": [
                        base_query,
                        {"$or": [
                            {"published_at": {"$lt": last_published_at}},
                            {"$and": [
                                {"published_at": {"$eq": last_published_at}},
                                {"_id": {"$lt": last_id}}
                            ]}
                        ]}
                    ]
                }
            except Exception:
                pass
        
        # DEBUG: Print query to logs
        print(f"DEBUG VIDEO QUERY: {query}")
        
        cursor = db.videos.find(query).sort([("published_at", -1), ("_id", -1)])
        
        if last_published_at is None or last_id is None:
            cursor = cursor.skip(skip)
            
        videos_list = await cursor.limit(limit).to_list(length=limit)
        for v in videos_list:
            v['id'] = str(v['_id'])
        return videos_list

    @staticmethod
    async def count_all(db) -> int:
        """Count total videos"""
        return await db.videos.count_documents({})

    @staticmethod
    async def count_by_language(db, language_id: int) -> int:
        """Count videos by language"""
        try:
             ids_to_match = [language_id]
             try: ids_to_match.append(int(language_id))
             except: pass
             try: ids_to_match.append(str(language_id))
             except: pass
             return await db.videos.count_documents({"language_id": {"$in": list(set(ids_to_match))}})
        except:
             return await db.videos.count_documents({"language_id": language_id})

    @staticmethod
    async def delete(db, video_id: Any) -> bool:
        """Delete a video"""
        try:
            if isinstance(video_id, str):
                video_id = ObjectId(video_id)
            result = await db.videos.delete_one({"_id": video_id})
            return result.deleted_count > 0
        except Exception:
            return False

    @staticmethod
    async def update_status(db, video_id: Any, status: str) -> bool:
        """Update video status and last_checked_at"""
        try:
            if isinstance(video_id, str):
                video_id = ObjectId(video_id)
            result = await db.videos.update_one(
                {"_id": video_id},
                {"$set": {"status": status, "last_checked_at": datetime.utcnow()}}
            )
            return result.modified_count > 0
        except Exception:
            return False

    @staticmethod
    async def exists_by_url(db, video_url: str) -> bool:
        """Check if video exists by URL"""
        return await db.videos.find_one({"video_url": video_url}) is not None
