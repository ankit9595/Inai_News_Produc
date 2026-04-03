import os
import sys
import asyncio
from typing import List, Dict, Optional, Tuple, Any
from datetime import datetime, timedelta
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
import isodate
import requests
import time
from bson import ObjectId

from db.session import get_database
from video.crud.video import VideoCRUD
from video.crud.veeds import VidsCRUD
from video.crud.language import LanguageCRUD
from video.schemas.video import VideoCreate
from video.schemas.veeds import VidsCreate
from video.utils.api_key_manager import api_key_manager
from concurrent.futures import ThreadPoolExecutor, as_completed


class YouTubeFetcher:
    """
    Service to fetch videos from YouTube channels and store them in database
    Automatically categorizes videos based on duration (>60s = Videos, <=60s = Vids)
    """

    def __init__(self, mongo_db: Any = None):
        self.mongo_db = mongo_db if mongo_db is not None else get_database()
        self.youtube = None
        self._build_youtube_client()

    def _build_youtube_client(self):
        """Build YouTube API client with current API key"""
        try:
            import httplib2
            # Create a custom Http object to disable SSL validation
            http = httplib2.Http()
            http.disable_ssl_certificate_validation = True
            
            api_key = api_key_manager.get_current_key()
            self.youtube = build('youtube', 'v3', developerKey=api_key, http=http)
        except Exception as e:
            print(f"❌ Error building YouTube client: {e}")
            raise

    async def _handle_quota_error(self) -> bool:
        """
        Handle quota exceeded error by rotating API key
        Returns True if successfully rotated, False if no more keys available
        """
        try:
            new_key = api_key_manager.rotate_key()
            self._build_youtube_client()
            print(f"Successfully rotated to new API key")
            return True
        except Exception as e:
            print(f"Failed to rotate API key: {e}")
            return False

    def _parse_duration(self, duration_str: str) -> int:
        """
        Parse ISO 8601 duration string to seconds
        Example: PT1H2M10S = 3730 seconds
        """
        try:
            duration = isodate.parse_duration(duration_str)
            return int(duration.total_seconds())
        except Exception as e:
            print(f"Error parsing duration {duration_str}: {e}")
            return 0

    def _parse_datetime(self, dt_str: str) -> datetime:
        """Parse YouTube API datetime string"""
        try:
            return datetime.strptime(dt_str, "%Y-%m-%dT%H:%M:%SZ")
        except:
            return datetime.utcnow()

    async def _execute_request(self, request):
        """Execute blocking Google API request in thread pool with timeout handling"""
        loop = asyncio.get_event_loop()
        try:
            return await loop.run_in_executor(None, request.execute)
        except Exception as e:
            # Re-raise to be handled by caller
            raise e

    async def _get_channel_videos(self, channel_id: str, max_results: int = 10) -> List[Dict]:
        """
        Fetch latest videos with Retry Logic (3 attempts)
        """
        import socket
        # Set default socket timeout to 60 seconds for this operation
        socket.setdefaulttimeout(60)

        # Try up to 15 times to handle quota rotation or persistent network issues
        for attempt in range(15):
            try:
                # 1. Get Channel Details
                req = self.youtube.channels().list(
                    part='contentDetails,status',
                    id=channel_id
                )
                channel_response = await self._execute_request(req)

                if not channel_response.get('items'):
                    print(f"Channel {channel_id} not found or inactive. Deleting from database.")
                    # DELETE CHANNEL LOGIC
                    await self.mongo_db.channels.delete_one({"channel_id": channel_id})
                    return []

                uploads_playlist_id = channel_response['items'][0]['contentDetails']['relatedPlaylists']['uploads']

                # 2. Get Playlist Items
                req = self.youtube.playlistItems().list(
                    part='snippet',
                    playlistId=uploads_playlist_id,
                    maxResults=max_results
                )
                playlist_response = await self._execute_request(req)

                video_ids = [item['snippet']['resourceId']['videoId'] for item in playlist_response.get('items', [])]

                if not video_ids:
                    return []

                # 3. Get Video Details (to get duration and real published date)
                req = self.youtube.videos().list(
                    part='id,snippet,contentDetails',
                    id=','.join(video_ids)
                )
                videos_response = await self._execute_request(req)

                return videos_response.get('items', [])

            except HttpError as e:
                # e.resp is an object, accessing .status might be safe, but robust handling needed
                status_code = getattr(e, 'resp', {}).status if hasattr(e, 'resp') else 500
                if status_code in [403, 429]: # Quota or Rate Limit
                    print(f"Quota error on attempt {attempt+1}")
                    if not await self._handle_quota_error():
                        break
                else:
                    print(f"YouTube API Error: {e}")
                    break
            except Exception as e:
                error_msg = str(e)
                # Retry on timeout, Request-sent, or SSL errors - common with httplib2/proxies
                if "timed out" in error_msg or "Request-sent" in error_msg or "SSL" in error_msg:
                    print(f"⚠️ Network/SSL error fetching channel {channel_id} (Attempt {attempt+1}): {error_msg}. Retrying...")
                    await asyncio.sleep(2) 
                    continue
                
                print(f"Unexpected error fetching channel videos: {e}")
                break
        
        return []

    async def check_videos_availability(self, video_ids: List[str]) -> Dict[str, str]:
        """Check availability of multiple videos via YouTube API"""
        if not video_ids:
            return {}

        try:
            results = {}
            # Process in chunks of 50 (API limit)
            for i in range(0, len(video_ids), 50):
                chunk = video_ids[i:i+50]
                req = self.youtube.videos().list(
                    part='id,status',
                    id=','.join(chunk)
                )
                response = await self._execute_request(req)
                
                found_ids = {item['id']: item for item in response.get('items', [])}
                
                for vid in chunk:
                    if vid in found_ids:
                        item = found_ids[vid]
                        upload_status = item.get('status', {}).get('uploadStatus')
                        privacy_status = item.get('status', {}).get('privacyStatus')
                        
                        if upload_status == 'processed' and privacy_status == 'public':
                            results[vid] = 'active'
                        else:
                            results[vid] = 'inactive'
                    else:
                        results[vid] = 'deleted'
            return results
        except Exception as e:
            print(f"Error checking video availability: {e}")
            return {vid: 'active' for vid in video_ids}

    async def sync_all_videos_status(self):
        """Update status of stored videos by checking YouTube API"""
        print(f"Starting status sync for all videos...")
        
        # Process Videos
        videos = await VideoCRUD.get_all(self.mongo_db, limit=1000)
        video_ids = [v['video_url'].split('v=')[-1] for v in videos if 'v=' in v.get('video_url', '')]
        if video_ids:
            results = await self.check_videos_availability(video_ids)
            for v in videos:
                vid = v['video_url'].split('v=')[-1]
                if vid in results:
                    if results[vid] == 'active':
                        # Still active, maybe update last_checked_at
                        await VideoCRUD.update_status(self.mongo_db, v['id'], 'active')
                    else:
                        # Not active anymore (deleted/private/unavailable)
                        print(f"Deleting inactive video: {v['video_url']} (Status: {results[vid]})")
                        await self.mongo_db.videos.delete_one({"_id": ObjectId(v['id'])})
        
        # Process Veeds
        veeds = await VidsCRUD.get_all(self.mongo_db, limit=1000)
        veeds_ids = [v['video_url'].split('v=')[-1] for v in veeds if 'v=' in v.get('video_url', '')]
        if veeds_ids:
            results = await self.check_videos_availability(veeds_ids)
            for v in veeds:
                vid = v['video_url'].split('v=')[-1]
                if vid in results:
                    if results[vid] == 'active':
                        await VidsCRUD.update_status(self.mongo_db, v['id'], 'active')
                    else:
                        print(f"Deleting inactive veed: {v['video_url']} (Status: {results[vid]})")
                        await self.mongo_db.veeds.delete_one({"_id": ObjectId(v['id'])})
                
        print(f"Finished status sync.")

    async def _process_video(self, video_data: Dict, channel_info: Dict, language_id: str) -> Tuple[Optional[str], int]:
        """Process a single video and store it"""
        try:
            video_id = video_data['id']
            snippet = video_data['snippet']
            content_details = video_data['contentDetails']

            # Get title - try different fields
            title = snippet.get('title', snippet.get('localized', {}).get('title', ''))
            
            duration_seconds = self._parse_duration(content_details.get('duration', 'PT0S'))
            published_at = self._parse_datetime(snippet.get('publishedAt'))

            if duration_seconds == 0:
                return None, 0
            
            video_url = f"https://www.youtube.com/watch?v={video_id}"

            # Check duplicates
            if await VideoCRUD.exists_by_url(self.mongo_db, video_url) or \
               await VidsCRUD.exists_by_url(self.mongo_db, video_url):
                return None, duration_seconds

            video_create_data = {
                "language_id": language_id,
                "channel_name": channel_info['display_name'],
                "channel_logo": channel_info.get('logo_url'),
                "content": title,  # Use extracted title
                "video_url": video_url,
                "published_at": published_at
            }

            if duration_seconds > 60:
                await VideoCRUD.create(self.mongo_db, VideoCreate(**video_create_data))
                # print(f"  Video: {title[:50]}... ({duration_seconds}s)")
            else:
                await VidsCRUD.create(self.mongo_db, VidsCreate(**video_create_data))
                # print(f"  Veed: {title[:50]}... ({duration_seconds}s)")
            
            return video_url, duration_seconds

        except Exception as e:
            print(f"Error processing video: {e}")
            import traceback
            traceback.print_exc()
            return None, 0

    async def fetch_channel_videos(self, channel_info: Dict, max_results: int = 10) -> Dict[str, any]:
        """Fetch videos for a single channel"""
        channel_name = channel_info.get('display_name', 'Unknown')
        lang_code = channel_info.get('language', 'en').lower()
        
        # print(f"Fetching: {channel_name} (Lang: {lang_code})")

        # Map language from the languages collection
        language = await LanguageCRUD.get_by_code(self.mongo_db, lang_code)
        
        # Fallback if code not found, try by name or default to English
        if not language:
            language = await LanguageCRUD.get_by_name(self.mongo_db, 'English')
            
        if not language:
            # Absolute fallback
            language = {"id": "unknown", "name": "English"}

        videos_data = await self._get_channel_videos(channel_info['channel_id'], max_results)
        
        videos_count = 0
        vids_count = 0
        skipped = 0

        for v_data in videos_data:
            # Use language ID (int) instead of name (str)
            # Default to 1 (English) if ID is missing
            lang_id = language.get('id', 1)
            # Ensure it is an integer
            if not isinstance(lang_id, int):
                 try:
                     lang_id = int(lang_id)
                 except:
                     lang_id = 1
                     
            url, duration = await self._process_video(v_data, channel_info, lang_id)
            if url:
                if duration > 60: videos_count += 1
                else: vids_count += 1
            else:
                skipped += 1


        # Print summary for this channel
        if videos_count > 0 or vids_count > 0:
            # print(f"  {channel_name}: Videos={videos_count}, Veeds={vids_count}, Skipped={skipped}")
            pass  # ✅ Prevent empty block error
        
        return {
            "success": True,
            "channel": channel_info['display_name'],
            "videos_added": videos_count,
            "vids_added": vids_count,
            "skipped": skipped
        }

    async def fetch_all_mongodb_channels(self, max_results_per_channel: int = 10) -> Dict[str, any]:
        """Fetch videos from all channels in MongoDB"""
        print(f"fetch_all_mongodb_channels called with max_results={max_results_per_channel}")
        print(f"Database object: {self.mongo_db}")
        
        try:
            print("Querying channels collection...")
            channels_cursor = self.mongo_db.channels.find({})
            channels_list = await channels_cursor.to_list(length=1000)
            print(f"Query completed, found {len(channels_list)} channels")
        except Exception as e:
            print(f"Error fetching channels: {e}")
            import traceback
            traceback.print_exc()
            return {"success": False, "error": str(e)}

        if not channels_list:
            print("No channels found in database!")
            print("Tip: Add channels to the 'channels' collection in MongoDB")
            return {"success": False, "error": "No channels found"}

        print(f"Starting fetch for {len(channels_list)} channels...")
        
        print(f"Executing fetch for {len(channels_list)} channels sequentially to ensure stability...")
        
        results = []
        total_v = 0
        total_s = 0
        errors = 0

        for ch in channels_list:
            try:
                # Sequential execution to avoid thread-safety issues with httplib2 in self.youtube
                res = await self.fetch_channel_videos(ch, max_results_per_channel)
                results.append(res)
                if res.get('success'):
                    total_v += res.get('videos_added', 0)
                    total_s += res.get('vids_added', 0)
                    
                # Yield control to event loop - allows API requests to be processed
                await asyncio.sleep(0.05)  # 50ms delay after each channel
            except Exception as e:
                print(f"Error fetching channel {ch.get('display_name', 'Unknown')}: {e}")
                errors += 1
        
        print(f"\n{'='*60}")
        print(f"VIDEO FETCH COMPLETE")    
        print(f"Total Videos Added: {total_v}")
        print(f"Total Veeds Added: {total_s}")
        print(f"Errors: {errors}")
        print(f"{'='*60}\n")
        
        return {
            "success": True,
            "videos_added": total_v,
            "vids_added": total_s
        }

