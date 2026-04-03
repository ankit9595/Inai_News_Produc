"""
Video Validation Background Task
Runs periodic validation checks on all videos/veeds in database
Integrated with main FastAPI application
"""
import asyncio
from datetime import datetime
import logging
from video.utils.video_validator import validate_youtube_video, is_youtube_url

logger = logging.getLogger(__name__)


async def validate_and_cleanup_videos(db):
    """Validate all videos and remove broken ones"""
    
    logger.info("🔍 Starting automatic video validation...")
    
    total_deleted = 0
    total_checked = 0
    
    # 1. Fetch ALL videos and veeds first
    try:
        # Check videos collection - LATEST FIRST
        logger.info("📹 Fetching videos...")
        videos = await db.videos.find(
            {"video_url": {"$exists": True}}
        ).sort("fetched_at", -1).to_list(length=None)
        
        # Check veeds collection - LATEST FIRST
        logger.info("📱 Fetching veeds...")
        veeds = await db.veeds.find(
            {"video_url": {"$exists": True}}
        ).sort("fetched_at", -1).to_list(length=None)
        
        all_items = []
        for v in videos:
            all_items.append({"type": "video", "id": v.get("_id"), "url": v.get("video_url", "")})
        for v in veeds:
            all_items.append({"type": "veed", "id": v.get("_id"), "url": v.get("video_url", "")})
            
        logger.info(f"� Total items to validate: {len(all_items)}")
        
        # 2. Define worker for parallel execution
        semaphore = asyncio.Semaphore(2) # Validate only 2 videos at a time (reduced from 5)
        
        async def check_item(item):
            nonlocal total_deleted, total_checked
            
            url = item["url"]
            if not is_youtube_url(url):
                return
                
            async with semaphore:
                try:
                    # Validate
                    validation = await validate_youtube_video(url)
                    total_checked += 1
                    
                    if not validation['is_valid']:
                        # Delete broken item
                        collection = db.videos if item["type"] == "video" else db.veeds
                        await collection.delete_one({"_id": item["id"]})
                        logger.warning(f"🗑️  Deleted broken {item['type']} ({validation['reason']}): {url[:50]}")
                        total_deleted += 1
                        
                except Exception as e:
                    logger.error(f"⚠️  Validation error for {url}: {e}")

        # 3. Run in parallel with proper task handling
        # Process in chunks of 10 to avoid blocking API requests
        chunk_size = 10  # Small chunks for better API responsiveness
        for i in range(0, len(all_items), chunk_size):
            chunk_items = all_items[i:i + chunk_size]
            # Create tasks properly and await them
            chunk_tasks = [asyncio.create_task(check_item(item)) for item in chunk_items]
            await asyncio.gather(*chunk_tasks, return_exceptions=True)
            
            # Yield control to event loop after each chunk
            # Give 100ms for API requests to be processed
            await asyncio.sleep(0.1)
            
        logger.info(f"✅ Validation complete! Checked: {total_checked}, Deleted: {total_deleted}")
        
    except Exception as e:
        logger.error(f"❌ Video validation error: {e}")
    
    return total_checked, total_deleted


async def video_validation_loop(db):
    """Background task that runs video validation every 12 hours"""
    
    # Run immediately on startup
    logger.info("🔄 Running initial video validation...")
    await validate_and_cleanup_videos(db)
    
    # Then run every 12 hours
    while True:
        try:
            # Wait 12 hours (43200 seconds)
            await asyncio.sleep(43200)
            
            logger.info(f"⏰ Running scheduled video validation at {datetime.now()}")
            await validate_and_cleanup_videos(db)
            
        except asyncio.CancelledError:
            logger.info("Video validation task cancelled")
            break
        except Exception as e:
            logger.error(f"Error in video validation loop: {e}")
            # Wait a bit before retrying
            await asyncio.sleep(300)  # 5 minutes
