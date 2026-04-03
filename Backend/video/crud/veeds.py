from typing import Optional, List, Any
from datetime import datetime
from bson import ObjectId
from ..schemas.veeds import VidsCreate
from ..utils.video_validator import validate_youtube_video, is_youtube_url
import logging

logger = logging.getLogger(__name__)


class VidsCRUD:
    """CRUD operations for Vids model using MongoDB"""

    @staticmethod
    async def fetch_likes_metadata(db, veeds_list: List[dict], user_id: Optional[str] = None):
        """
        Enrich veeds list with like_count and is_liked status
        Optimized to avoid N+1 queries using aggregation
        """
        if not veeds_list:
            return veeds_list

        veed_ids = [v['_id'] for v in veeds_list]
        veed_ids_str = [str(v['_id']) for v in veeds_list]

        # 1. Get Like Counts
        # Group by veed_id and count
        pipeline = [
            {"$match": {"veed_id": {"$in": veed_ids_str}}},
            {"$group": {"_id": "$veed_id", "count": {"$sum": 1}}}
        ]
        
        like_counts_map = {}
        try:
            cursor = db.veed_likes.aggregate(pipeline)
            async for doc in cursor:
                like_counts_map[doc['_id']] = doc['count']
        except Exception as e:
            logger.error(f"Error fetching like counts: {e}")

        # 2. Get User Like Status (if user logged in)
        user_liked_set = set()
        if user_id:
            try:
                user_likes = await db.veed_likes.find({
                    "user_id": str(user_id),
                    "veed_id": {"$in": veed_ids_str}
                }).to_list(None)
                user_liked_set = {like['veed_id'] for like in user_likes}
            except Exception as e:
                logger.error(f"Error fetching user likes: {e}")

        # 3. Merge Data
        for veed in veeds_list:
            v_id = str(veed['_id'])
            veed['like_count'] = like_counts_map.get(v_id, 0)
            veed['is_liked'] = v_id in user_liked_set

        return veeds_list

    @staticmethod
    async def toggle_like(db, veed_id: str, user_id: str) -> dict:
        """Toggle like status for a veed"""
        v_id = str(veed_id)
        u_id = str(user_id)
        
        existing_like = await db.veed_likes.find_one({"veed_id": v_id, "user_id": u_id})
        
        if existing_like:
            # Unlike
            await db.veed_likes.delete_one({"_id": existing_like['_id']})
            is_liked = False
        else:
            # Like
            await db.veed_likes.insert_one({
                "veed_id": v_id,
                "user_id": u_id,
                "created_at": datetime.utcnow()
            })
            is_liked = True
            
        # Get new count
        count = await db.veed_likes.count_documents({"veed_id": v_id})
        
        return {
            "is_liked": is_liked,
            "like_count": count
        }

    @staticmethod
    async def create(db, vids: VidsCreate) -> dict:
        """Create a new vids entry with validation"""
        vids_dict = vids.dict()
        vids_dict['fetched_at'] = datetime.utcnow()
        vids_dict['last_checked_at'] = datetime.utcnow()
        
        # Validate YouTube videos before storing
        video_url = vids_dict.get('video_url', '')
        if is_youtube_url(video_url):
            try:
                validation = await validate_youtube_video(video_url)
                
                if not validation['is_valid']:
                    # DON'T store broken veeds - skip them entirely
                    logger.warning(f"🚫 Skipping broken veed ({validation['reason']}): {video_url[:50]}...")
                    return None  # Return None to indicate veed was not stored
                
                # Veed is valid, proceed with storage
                vids_dict['status'] = 'active'
                logger.info(f"✅ Storing active veed: {video_url[:50]}...")
                
            except Exception as e:
                logger.error(f"❌ Validation error for {video_url[:50]}: {e}")
                # Skip veeds that fail validation
                return None
        else:
            # Non-YouTube videos default to active
            vids_dict['status'] = getattr(vids, 'status', 'active')
        
        result = await db.veeds.insert_one(vids_dict)
        vids_dict['id'] = str(result.inserted_id)
        return vids_dict

    @staticmethod
    async def get_by_id(db, vids_id: Any) -> Optional[dict]:
        """Get vids by ID"""
        try:
            if isinstance(vids_id, str):
                vids_id = ObjectId(vids_id)
            vids = await db.veeds.find_one({"_id": vids_id})
            if vids:
                vids['id'] = str(vids['_id'])
                return vids
        except Exception:
            pass
        return None

    @staticmethod
    async def get_by_url(db, video_url: str) -> Optional[dict]:
        """Get vids by URL to check if it already exists"""
        vids = await db.veeds.find_one({"video_url": video_url})
        if vids:
            vids['id'] = str(vids['_id'])
            return vids
        return None

    @staticmethod
    async def exists_by_url(db, video_url: str) -> bool:
        """Check if video exists by URL"""
        count = await db.veeds.count_documents({"video_url": video_url})
        return count > 0

    @staticmethod
    async def update_status(db, vids_id: Any, status: str) -> bool:
        """Update vids status"""
        try:
            if isinstance(vids_id, str):
                vids_id = ObjectId(vids_id)
            result = await db.veeds.update_one(
                {"_id": vids_id},
                {"$set": {"status": status, "last_checked_at": datetime.utcnow()}}
            )
            return result.modified_count > 0
        except Exception:
            return False

    @staticmethod
    async def get_all(db, skip: int = 0, limit: int = 100, last_published_at: Optional[datetime] = None, last_id: Optional[Any] = None, current_user_id: Optional[str] = None) -> List[dict]:
        """Get all vids with pagination, ordered by published_at desc"""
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
        
        cursor = db.veeds.find(query).sort([("published_at", -1), ("_id", -1)])
        
        if last_published_at is None or last_id is None:
            cursor = cursor.skip(skip)

        vids_list = await cursor.limit(limit).to_list(length=limit)
        
        # Enrich with likes
        await VidsCRUD.fetch_likes_metadata(db, vids_list, current_user_id)
        
        for v in vids_list:
            v['id'] = str(v['_id'])
        return vids_list

    @staticmethod
    async def get_by_language(db, language_id: Any, skip: int = 0, limit: int = 100, last_published_at: Optional[datetime] = None, last_id: Optional[Any] = None, current_user_id: Optional[str] = None) -> List[dict]:
        """Get vids by language ID"""
        # Support both String and Integer IDs from DB
        try:
            target_ids = list(set([language_id, str(language_id)]))
            if str(language_id).isdigit():
                target_ids.append(int(language_id))
            target_ids = list(set(target_ids))
        except:
            target_ids = [language_id]

        lang_filter = {"language_id": {"$in": target_ids}}
        base_query = {
            "$and": [
                lang_filter,
                {"status": "active"}
            ]
        }
        query = base_query

        if last_published_at is not None and last_id is not None:
            try:
                if isinstance(last_id, str):
                    last_id = ObjectId(last_id)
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
        
        cursor = db.veeds.find(query).sort([("published_at", -1), ("_id", -1)])
        
        if last_published_at is None or last_id is None:
            cursor = cursor.skip(skip)

        vids_list = await cursor.limit(limit).to_list(length=limit)
        
        # Enrich with likes
        await VidsCRUD.fetch_likes_metadata(db, vids_list, current_user_id)
        
        for v in vids_list:
            v['id'] = str(v['_id'])
        return vids_list

    @staticmethod
    async def count_all(db) -> int:
        """Count total vids"""
        return await db.veeds.count_documents({})

    @staticmethod
    async def count_by_language(db, language_id: Any) -> int:
        """Count vids by language"""
        try:
            target_ids = [language_id, str(language_id)]
            if str(language_id).isdigit():
                target_ids.append(int(language_id))
        except:
            target_ids = [language_id]
        return await db.veeds.count_documents({"language_id": {"$in": target_ids}})

    @staticmethod
    async def delete(db, vids_id: Any) -> bool:
        """Delete a vids entry"""
        try:
            if isinstance(vids_id, str):
                vids_id = ObjectId(vids_id)
            result = await db.veeds.delete_one({"_id": vids_id})
            return result.deleted_count > 0
        except Exception:
            return False

    @staticmethod
    async def update_status(db, vids_id: Any, status: str) -> bool:
        """Update vids status and last_checked_at"""
        try:
            if isinstance(vids_id, str):
                vids_id = ObjectId(vids_id)
            result = await db.veeds.update_one(
                {"_id": vids_id},
                {"$set": {"status": status, "last_checked_at": datetime.utcnow()}}
            )
            return result.modified_count > 0
        except Exception:
            return False

    @staticmethod
    async def exists_by_url(db, video_url: str) -> bool:
        """Check if vids exists by URL"""
        return await db.veeds.find_one({"video_url": video_url}) is not None
