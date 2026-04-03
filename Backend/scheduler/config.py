# Scheduler Configuration

# Job intervals in minutes
VIDEO_FETCH_INTERVAL = 30  # 30 minutes
NEWS_SCRAPE_INTERVAL = 10  # 10 minutes

# Job execution settings
MAX_INSTANCES = 5  # Allow more instances to prevent stalling if one hangs
COALESCE = True    # If missed, run once when available
MISFIRE_GRACE_TIME = 3600  # 1 hour grace period
