from apscheduler.triggers.interval import IntervalTrigger
from .scheduler import scheduler, add_job, start_scheduler, shutdown_scheduler
from .jobs.video_fetcher_job import video_fetcher_job
from .jobs.news_scraper_job import news_scraper_job
from .config import (
    VIDEO_FETCH_INTERVAL,
    NEWS_SCRAPE_INTERVAL,
    MAX_INSTANCES,
    COALESCE,
    MISFIRE_GRACE_TIME
)
import logging

logger = logging.getLogger(__name__)

def initialize_jobs():
    """
    Initialize all background jobs
    """
    logger.info("🔧 Initializing background jobs...")
    
    # Video Fetcher Job - Every 30 minutes
    add_job(
        func=video_fetcher_job,
        trigger=IntervalTrigger(minutes=VIDEO_FETCH_INTERVAL),
        job_id='video_fetcher',
        max_instances=MAX_INSTANCES,
        coalesce=COALESCE,
        misfire_grace_time=MISFIRE_GRACE_TIME
    )
    logger.info(f"✅ Video Fetcher Job: Every {VIDEO_FETCH_INTERVAL} minutes")
    
    # News Scraper Job - Every 10 minutes
    add_job(
        func=news_scraper_job,
        trigger=IntervalTrigger(minutes=NEWS_SCRAPE_INTERVAL),
        job_id='news_scraper',
        max_instances=MAX_INSTANCES,
        coalesce=COALESCE,
        misfire_grace_time=MISFIRE_GRACE_TIME
    )
    logger.info(f"✅ News Scraper Job: Every {NEWS_SCRAPE_INTERVAL} minutes")
    
    logger.info("🎉 All background jobs initialized!")

__all__ = [
    'scheduler',
    'start_scheduler',
    'shutdown_scheduler',
    'initialize_jobs'
]
