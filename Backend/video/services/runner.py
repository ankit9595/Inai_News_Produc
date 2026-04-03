import threading
import time
from datetime import datetime, timedelta
from db.session import SessionLocal, init_db
from video.services.youtube_fetcher import YouTubeFetcher

# Configuration
FETCH_INTERVAL_MINUTES = 30
VIDEOS_PER_CHANNEL = 50

# Global flag to stop background thread
STOP_EVENT = threading.Event()

def fetch_cycle(cycle_num: int):
    """Run one fetch cycle"""
    current_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"\n🔄 CYCLE #{cycle_num} STARTING AT {current_time}")

    db = SessionLocal()
    try:
        fetcher = YouTubeFetcher(db)
        print(f"🎬 Checking latest {VIDEOS_PER_CHANNEL} videos...")
        result = fetcher.fetch_all_channels(max_results_per_channel=VIDEOS_PER_CHANNEL)
        
        print(f"✅ CYCLE #{cycle_num} COMPLETE!")
        print(f"📹 Videos added (>60s): {result['videos_added']}")
        print(f"🎬 Vids added (≤60s): {result['vids_added']}")
        print(f"⏭️  Skipped (duplicates): {result['skipped']}")
        
    except Exception as e:
        print(f"❌ Error in cycle #{cycle_num}: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

def run_background_fetcher():
    """Background thread function"""
    print("🚀 Background Fetcher Started (Thread)")
    
    # Wait a few seconds for server to start fully
    time.sleep(5)
    
    cycle_count = 1
    while not STOP_EVENT.is_set():
        fetch_cycle(cycle_count)
        cycle_count += 1
        
        # Wait for next cycle
        next_run = datetime.now() + timedelta(minutes=FETCH_INTERVAL_MINUTES)
        print(f"💤 Sleeping until {next_run.strftime('%H:%M:%S')}...")
        
        # Wait loop with Countdown
        wait_seconds = FETCH_INTERVAL_MINUTES * 60
        for i in range(wait_seconds, 0, -1):
            if STOP_EVENT.is_set():
                break
            
            mins, secs = divmod(i, 60)
            print(f"\r⏳ Next fetch in: {mins:02d}:{secs:02d}   ", end="", flush=True)
            time.sleep(1)
        print() # Clear line after wait

def start_background_task():
    """Start the background thread"""
    print("⏳ Starting Background Fetcher Thread...")
    fetcher_thread = threading.Thread(target=run_background_fetcher, daemon=True)
    fetcher_thread.start()
    return fetcher_thread

def stop_background_task(thread):
    """Stop the background thread"""
    print("\n🛑 Stopping Background Fetcher...")
    STOP_EVENT.set()
    if thread:
        thread.join(timeout=5)
    print("👋 Background Task Stopped")
