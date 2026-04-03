from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from news.services.news_service import NewsService
import logging

logger = logging.getLogger(__name__)

class NewsScheduler:
    _scheduler = None

    @classmethod
    def start(cls):
        """
        Start the News Scheduler.
        Runs the news fetch job every 30 minutes.
        """
        if cls._scheduler:
            logger.warning("News Scheduler is already running.")
            return

        cls._scheduler = AsyncIOScheduler()
        
        # Schedule news fetch every 30 minutes
        cls._scheduler.add_job(
            NewsService.trigger_full_fetch,
            trigger=IntervalTrigger(minutes=30),
            id="news_fetch_job",
            replace_existing=True
        )

        # Trigger IMMEDIATE fetch on startup so user sees action right away
        cls._scheduler.add_job(
            NewsService.trigger_full_fetch,
            trigger='date',
            id="news_fetch_startup"
        )
        
        cls._scheduler.start()
        logger.info("✅ News Scheduler started (Interval: 30 minutes)")
        
        # Optional: Run immediately on startup? 
        # Calling the function directly might block startup.
        # Adding a 'date' trigger for 'now' is better.
        # cls._scheduler.add_job(NewsService.trigger_full_fetch, 'date') 
        # But let's stick to interval for now.

    @classmethod
    def stop(cls):
        """
        Stop the News Scheduler.
        """
        if cls._scheduler and cls._scheduler.running:
            cls._scheduler.shutdown()
            cls._scheduler = None
            logger.info("🛑 News Scheduler stopped")
