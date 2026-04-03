import asyncio
import logging
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorClient
from db.connection import get_database_url

logger = logging.getLogger(__name__)

async def news_scraper_job():
    """
    Background job to scrape news from all RSS feeds
    Runs every 10 minutes
    """
    job_start = datetime.now()
    logger.info(f"📰 [NEWS JOB START] {job_start.strftime('%Y-%m-%d %H:%M:%S')}")
    
    try:
        # Connect to database
        client = AsyncIOMotorClient(get_database_url())
        db = client.get_default_database()
        
        # Import here to avoid circular imports
        from news.services.rss_scraper import scrape_all_rss_feeds
        
        # Scrape all RSS feeds
        logger.info("Scraping news from all RSS feeds...")
        result = await scrape_all_rss_feeds(db)
        
        # Log results
        logger.info(f"✅ News scraped successfully!")
        logger.info(f"   - RSS feeds processed: {result.get('feeds_processed', 0)}")
        logger.info(f"   - New articles: {result.get('new_articles', 0)}")
        logger.info(f"   - Updated articles: {result.get('updated_articles', 0)}")
        if result.get('failed_feeds', 0) > 0:
            logger.warning(f"   - Failed feeds: {result.get('failed_feeds', 0)}")
        
        # Close database connection
        client.close()
        
        job_end = datetime.now()
        duration = (job_end - job_start).total_seconds()
        logger.info(f"📰 [NEWS JOB END] Duration: {duration:.2f}s")
        logger.info("⏰ Next news scrape in 10 minutes")
        
    except Exception as e:
        logger.error(f"❌ [NEWS JOB ERROR] {str(e)}", exc_info=True)
        # Job will retry after 10 minutes anyway
