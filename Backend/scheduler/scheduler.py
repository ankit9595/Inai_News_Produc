from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
import logging

logger = logging.getLogger(__name__)

# Global scheduler instance
scheduler = AsyncIOScheduler()

def start_scheduler():
    """
    Start the background scheduler
    """
    if not scheduler.running:
        scheduler.start()
        logger.info("🚀 Background Scheduler Started")
    else:
        logger.warning("Scheduler already running")

def shutdown_scheduler():
    """
    Gracefully shutdown the scheduler
    """
    if scheduler.running:
        scheduler.shutdown()
        logger.info("🛑 Background Scheduler Stopped")

def add_job(func, trigger, job_id, **kwargs):
    """
    Add a job to the scheduler
    
    Args:
        func: Job function to execute
        trigger: Trigger type (interval, cron, etc.)
        job_id: Unique job identifier
        **kwargs: Additional scheduler arguments
    """
    scheduler.add_job(
        func,
        trigger=trigger,
        id=job_id,
        replace_existing=True,
        **kwargs
    )
    logger.info(f"✅ Job '{job_id}' added to scheduler")
