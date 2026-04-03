import asyncio
import logging
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorClient
from db.connection import get_database_url

logger = logging.getLogger(__name__)

async def video_fetcher_job():
    """
    Background job to fetch videos from all YouTube channels
    Runs every 30 minutes
    """
    job_start = datetime.now()
    logger.info(f"🎥 [VIDEO JOB START] {job_start.strftime('%Y-%m-%d %H:%M:%S')}")
    
    try:
        # Connect to database
        client = AsyncIOMotorClient(get_database_url())
        db = client.get_default_database()
        
        # Import here to avoid circular imports
        from video.services.youtube_fetcher import fetch_all_channels
        
        # Fetch videos from all channels
        logger.info("Fetching videos from all YouTube channels...")
        result = await fetch_all_channels(db)
        
        # Log results
        logger.info(f"✅ Videos fetched successfully!")
        logger.info(f"   - Channels processed: {result.get('channels_processed', 0)}")
        logger.info(f"   - New videos added: {result.get('new_videos', 0)}")
        logger.info(f"   - Duplicates skipped: {result.get('duplicates', 0)}")
        if result.get('errors', 0) > 0:
            logger.warning(f"   - Errors: {result.get('errors', 0)}")
        
        # Close database connection
        client.close()
        
        job_end = datetime.now()
        duration = (job_end - job_start).total_seconds()
        logger.info(f"🎥 [VIDEO JOB END] Duration: {duration:.2f}s")
        logger.info("⏰ Next video fetch in 30 minutes")
        
    except Exception as e:
        logger.error(f"❌ [VIDEO JOB ERROR] {str(e)}", exc_info=True)
        # Job will retry after 30 minutes anyway
