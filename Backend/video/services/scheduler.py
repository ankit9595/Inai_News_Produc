"""
Automatic Video Fetching Scheduler
Runs every 1 hour to fetch latest videos from all channels
"""
import os
import sys
from datetime import datetime
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
from sqlalchemy.orm import Session

# Add parent directory to path
# sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from db.mongodb import get_sync_database
from video.services.youtube_fetcher import YouTubeFetcher


class VideoScheduler:
    """
    Scheduler to automatically fetch videos every hour
    """
    
    def __init__(self):
        self.is_running = False
        import threading
        self.thread = None
        
    def fetch_videos_job(self):
        """
        Job that runs to fetch latest videos from MongoDB channels
        """
        print(f"\n{'='*60}")
        print(f"⏰ VIDEO FETCH STARTED (FROM MONGO CHANNELS)")
        print(f"🕐 Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"{'='*60}\n")
        
        mongo_db = get_sync_database()
        try:
            fetcher = YouTubeFetcher(mongo_db=mongo_db)
            
            # Fetch videos from all channels in MongoDB
            result = fetcher.fetch_all_mongodb_channels(max_results_per_channel=50)
            
            print(f"\n{'='*60}")
            print(f"✅ VIDEO FETCH COMPLETED")
            print(f"📹 Videos added: {result.get('videos_added', 0)}")
            print(f"📱 Vids (Veeds) added: {result.get('vids_added', 0)}")
            print(f"⏭️  Skipped (duplicates): {result.get('skipped', 0)}")
            print(f"{'='*60}\n")
            
        except Exception as e:
            print(f"\n❌ Error in scheduled fetch: {e}")
            import traceback
            traceback.print_exc()

    def _loop(self):
        """Internal loop function"""
        # Initial run immediate? No, typically wait or run once then wait.
        # User said "pasi faru sharu thay" (restart after done).
        # We assume start, run once, then wait.
        while self.is_running:
            # 1. Fetch new videos
            self.fetch_videos_job()
            
            # 2. Check existing videos availability (Status Sync)
            print("🔄 Running background status sync for existing videos...")
            mongo_db = get_sync_database()
            try:
                from video.services.youtube_fetcher import YouTubeFetcher
                fetcher = YouTubeFetcher(mongo_db=mongo_db)
                fetcher.sync_all_videos_status()
            except Exception as e:
                print(f"❌ Error in status sync job: {e}")

            if not self.is_running: break
            
            # 30 Minutes wait
            WAIT_SECONDS = 1800 
            print(f"⏳ Video Fetcher: Waiting {WAIT_SECONDS/60} minutes before next cycle...")
            import time
            time.sleep(WAIT_SECONDS)
    
    def start(self):
        """
        Start the video fetcher loop (Threaded)
        30 Minutes wait AFTER completion.
        """
        if self.is_running:
            print("⚠️ Video Scheduler is already running!")
            return
        
        self.is_running = True
        
        import threading
        # Run in a separate thread so it doesn't block main
        self.thread = threading.Thread(target=self._loop, daemon=True)
        self.thread.start()
        
        print(f"\n{'='*60}")
        print(f"✅ AUTOMATIC VIDEO FETCHING ENABLED")
        print(f"⏰ Schedule: Loop with 30 min wait after completion")
        print(f"📊 Fetches: Latest 50 videos per channel (ALL LATEST)")
        print(f"{'='*60}\n")
    
    def stop(self):
        """Stop the scheduler"""
        self.is_running = False
        print("\n🛑 Video Scheduler stopping...\n")
    
    def run_now(self):
        """
        Manually trigger a fetch immediately
        """
        # If running in loop, run_now might conflict. 
        # But user asks for this for testing.
        # We can just run it.
        print("\n🚀 Running manual fetch now...\n")
        import threading
        # Run in thread to not block
        threading.Thread(target=self.fetch_videos_job, daemon=True).start()


# Global scheduler instance
video_scheduler = VideoScheduler()
