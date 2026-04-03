"""
Unified Scheduler Manager for INAI News Backend
Coordinates parallel execution of News and Video processing with smart timing
"""

import asyncio
import logging
import os
from datetime import datetime
from typing import Optional
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from video.services.video_validation_task import validate_and_cleanup_videos
from db.session import get_database

logger = logging.getLogger(__name__)


class UnifiedScheduler:
    """
    Central scheduler that manages both News and Video processing.
    
    Features:
    - News processing: Runs every 10 minutes
    - Video processing: Runs every 30 minutes  
    - Parallel execution: Both can run simultaneously
    - Smart coordination: Tracks completion times and manages resources
    """
    
    _scheduler: Optional[AsyncIOScheduler] = None
    _last_video_start: Optional[datetime] = None
    _last_validation_start: Optional[datetime] = None
    _news_running = False
    _video_running = False
    _validation_running = False
    _last_news_duration: float = 0
    _last_video_duration: float = 0
    _last_validation_duration: float = 0
    
    @classmethod
    async def _run_news_fetch(cls):
        """
        Wrapper for news fetch with timing and error tracking
        """
        if cls._news_running:
            logger.warning("⚠️ News fetch already running, skipping this cycle")
            return
            
        cls._news_running = True
        cls._last_news_start = datetime.now()
        start_time = asyncio.get_event_loop().time()
        
        try:
            logger.info("News fetch started...")
            from news.services.news_service import NewsService
            await NewsService.trigger_full_fetch()
            
        except Exception as e:
            logger.error(f"Error in news fetch: {e}")
            import traceback
            traceback.print_exc()
        finally:
            end_time = asyncio.get_event_loop().time()
            cls._last_news_duration = end_time - start_time
            cls._news_running = False
            logger.info(f"News fetch completed in {cls._last_news_duration:.2f}s")
    
    @classmethod
    async def _run_video_fetch(cls):
        """
        Wrapper for video fetch with timing and error tracking
        """
        if cls._video_running:
            logger.warning("Video fetch already running, skipping this cycle")
            return
            
        cls._video_running = True
        cls._last_video_start = datetime.now()
        start_time = asyncio.get_event_loop().time()
        
        try:
            logger.info("Video fetch started...")
            logger.info("Getting database connection...")
            from db.session import get_database
            from video.services.youtube_fetcher import YouTubeFetcher
            
            mongo_db = get_database()
            if mongo_db is None:
                logger.error("Database connection is None! Cannot proceed with video fetch")
                return
            
            logger.info("Database connected, initializing YouTubeFetcher...")
            fetcher = YouTubeFetcher(mongo_db=mongo_db)
            
            logger.info("Calling fetch_all_mongodb_channels...")
            result = await fetcher.fetch_all_mongodb_channels(max_results_per_channel=50)
            
            logger.info(f"Video fetch results: {result}")
            logger.info(f"   Videos Added: {result.get('videos_added', 0)}")
            logger.info(f"   Veeds Added: {result.get('vids_added', 0)}")
            logger.info(f"   Success: {result.get('success', False)}")
            
        except Exception as e:
            logger.error(f"Error in video fetch: {e}")
            import traceback
            traceback.print_exc()
        finally:
            end_time = asyncio.get_event_loop().time()
            cls._last_video_duration = end_time - start_time
            cls._video_running = False
            logger.info(f"Video fetch completed in {cls._last_video_duration:.2f}s")

    @classmethod
    async def _run_video_validation(cls):
        """
        Wrapper for video validation with timing and error tracking
        """
        if cls._validation_running:
            logger.warning("Video validation already running, skipping this cycle")
            return

        cls._validation_running = True
        cls._last_validation_start = datetime.now()
        start_time = asyncio.get_event_loop().time()

        try:
            logger.info("Video validation started...")
            db = get_database()
            if db is not None:
                await validate_and_cleanup_videos(db)
            else:
                logger.error("Database connection failed for video validation")

        except Exception as e:
            logger.error(f"Error in video validation: {e}")
            import traceback
            traceback.print_exc()
        finally:
            end_time = asyncio.get_event_loop().time()
            cls._last_validation_duration = end_time - start_time
            cls._validation_running = False
            logger.info(f"Video validation completed in {cls._last_validation_duration:.2f}s")
    
    @classmethod
    def start(cls):
        """
        Start the unified scheduler with proper intervals:
        - News: Every 10 minutes
        - Videos: Every 30 minutes
        Both run immediately on startup and then at regular intervals
        """
        if cls._scheduler:
            logger.warning("Unified Scheduler is already running")
            return
        
        cls._scheduler = AsyncIOScheduler()
        
        # Schedule news fetch every 10 minutes
        cls._scheduler.add_job(
            cls._run_news_fetch,
            trigger=IntervalTrigger(minutes=10),
            id="unified_news_fetch",
            replace_existing=True,
            max_instances=1  # Prevent overlapping runs
        )
        
        # Schedule video fetch every 30 minutes
        cls._scheduler.add_job(
            cls._run_video_fetch,
            trigger=IntervalTrigger(minutes=30),
            id="unified_video_fetch",
            replace_existing=True,
            max_instances=1  # Prevent overlapping runs
        )

        # VALIDATION DISABLED - Uncomment to enable
        # Schedule video validation every 6 hours (changed from 12 hrs for better coverage)
        # cls._scheduler.add_job(
        #     cls._run_video_validation,
        #     trigger=IntervalTrigger(hours=6),
        #     id="unified_video_validation",
        #     replace_existing=True,
        #     max_instances=1
        # )
        
        # Start the scheduler FIRST
        cls._scheduler.start()
        
        # Then trigger immediate startup fetches using asyncio
        import asyncio
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
        
        # NEWS FETCH - Controlled by environment variable
        enable_news_fetch_startup = os.getenv('ENABLE_NEWS_FETCH_STARTUP', 'false').lower() == 'true'
        
        if enable_news_fetch_startup:
            loop.create_task(cls._run_news_fetch())
            news_status = "Every 10 minutes (starting NOW)"
        else:
            news_status = "Every 10 minutes (delayed start - scheduler only)"
        
        # VIDEO FETCH - Controlled by environment variable
        enable_video_fetch = os.getenv('ENABLE_VIDEO_FETCH', 'false').lower() == 'true'
        
        if enable_video_fetch:
            async def delayed_video_fetch():
                await asyncio.sleep(5)  # Wait 5 seconds after news starts
                await cls._run_video_fetch()
            loop.create_task(delayed_video_fetch())
            video_status = "Every 30 minutes (starting in 5s)"
        else:
            video_status = "DISABLED (set ENABLE_VIDEO_FETCH=true to enable)"

        # VALIDATION - Controlled by environment variable
        enable_validation = os.getenv('ENABLE_VIDEO_VALIDATION', 'false').lower() == 'true'
        
        if enable_validation:
            async def delayed_validation():
                await asyncio.sleep(600) # Wait 10 minutes before first validation
                await cls._run_video_validation()
            loop.create_task(delayed_validation())
            validation_status = "Every 6 hours (starting in 10 min)"
        else:
            validation_status = "DISABLED (set ENABLE_VIDEO_VALIDATION=true to enable)"
        
        logger.info("=" * 60)
        logger.info("🚀 UNIFIED SCHEDULER STARTED")
        logger.info(f"📰 News: {news_status}")
        logger.info(f"🎥 Videos: {video_status}")
        logger.info(f"🧹 Validation: {validation_status}")
        logger.info("✅ All processes can run in parallel")
        logger.info("=" * 60)
    
    @classmethod
    def stop(cls):
        """
        Stop the unified scheduler gracefully
        """
        if cls._scheduler and cls._scheduler.running:
            cls._scheduler.shutdown(wait=True)
            cls._scheduler = None
            logger.info("🛑 Unified Scheduler stopped")
    
    @classmethod
    def get_status(cls) -> dict:
        """
        Get current status of both processes for monitoring
        """
        return {
            "scheduler_running": cls._scheduler is not None and cls._scheduler.running,
            "news": {
                "currently_running": cls._news_running,
                "last_start": cls._last_news_start.isoformat() if cls._last_news_start else None,
                "last_duration_seconds": round(cls._last_news_duration, 2),
                "interval_minutes": 10
            },
            "video": {
                "currently_running": cls._video_running,
                "last_start": cls._last_video_start.isoformat() if cls._last_video_start else None,
                "last_duration_seconds": round(cls._last_video_duration, 2),
                "interval_minutes": 30
            },
            "validation": {
                "currently_running": cls._validation_running,
                "last_start": cls._last_validation_start.isoformat() if cls._last_validation_start else None,
                "last_duration_seconds": round(cls._last_validation_duration, 2),
                "interval_hours": 6
            }
        }
