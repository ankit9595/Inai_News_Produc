import asyncio
from typing import Dict
from video.services.youtube_fetcher import YouTubeFetcher
from video.utils.api_key_manager import api_key_manager
from db.database import get_database

class VideoService:
    @staticmethod
    async def trigger_video_fetch():
        """
        Triggers the full video fetching pipeline:
        1. Check if API keys are available
        2. Fetch channels from MongoDB
        3. Fetch latest videos from YouTube for each channel
        4. Categorize into Video (>60s) and Veeds (<=60s)
        5. Store in MongoDB
        6. Clean up inactive channels/videos
        """
        print("🎬 Starting Video Fetch Pipeline...")
        
        # 1. Check API keys availability
        if api_key_manager.get_total_keys() == 0:
            print("⚠️ Skipping Video Fetch: No YouTube API keys configured in .env (YOUTUBE_API_KEYS)")
            return {"success": False, "error": "No API keys configured"}

        try:
            db = get_database()
            fetcher = YouTubeFetcher(mongo_db=db)
            
            # 2. Fetch new videos
            result = await fetcher.fetch_all_mongodb_channels(max_results_per_channel=20)
            print(f"✅ Video Fetch Complete: {result}")
            
            # 3. Sync status of existing videos (IsActive check)
            print("🔄 Syncing video statuses...")
            await fetcher.sync_all_videos_status()
            print("✅ Video Status Sync Complete.")
            
            return result
        except Exception as e:
            print(f"❌ Error in Video Fetch Pipeline: {e}")
            return {"success": False, "error": str(e)}
