import feedparser
import httpx
from datetime import datetime
from email.utils import parsedate_to_datetime
import time
import asyncio
import logging

logger = logging.getLogger(__name__)

class RSSFetcher:
    # Browser-like headers to avoid blocking
    HEADERS = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml, application/atom+xml, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate',  # Removed br to avoid missing dependency issues
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
    }
    
    @staticmethod
    def parse_date(date_str):
        if not date_str:
            return datetime.utcnow()
        try:
            return parsedate_to_datetime(date_str)
        except:
            return datetime.utcnow()

    @staticmethod
    async def fetch_feed(url: str, max_retries: int = 3):
        """
        Fetches and parses an RSS feed with retry mechanism and proper headers.
        
        Args:
            url: RSS feed URL
            max_retries: Maximum retry attempts (default: 3)
        
        Returns:
            List of filtered entries or empty list on failure
        """
        for attempt in range(max_retries):
            try:
                # Create client with longer timeout and SSL verification disabled for problematic sites
                async with httpx.AsyncClient(
                    timeout=30.0,  # Increased from 10s to 30s
                    headers=RSSFetcher.HEADERS,
                    follow_redirects=True,
                    verify=False  # Disable SSL verification for sites with certificate issues
                ) as client:
                    logger.info(f"Fetching RSS (attempt {attempt + 1}/{max_retries}): {url}")
                    
                    response = await client.get(url)
                    response.raise_for_status()
                    
                    # Use content (bytes) instead of text to let feedparser handle encoding detection
                    content = response.content
                    
                    # Parse RSS/Atom feed
                    feed = feedparser.parse(content)
                    
                    # Check if feed parsed successfully
                    if feed.bozo and feed.bozo_exception:
                        logger.warning(f"Feed parsing warning for {url}: {feed.bozo_exception}")
                    
                    current_date = datetime.utcnow().date()
                    filtered_entries = []
                    
                    for entry in feed.entries:
                        try:
                            # Basic extraction
                            title = entry.get('title', '')
                            link = entry.get('link', '')
                            description = entry.get('description', '') or entry.get('summary', '')
                            published = RSSFetcher.parse_date(entry.get('published', entry.get('pubDate')))
                            
                            # Filter for today's news only
                            if published.date() != current_date:
                                continue

                            # Try to find images
                            images = []
                            if 'media_content' in entry:
                                images = [m['url'] for m in entry.media_content if 'url' in m]
                            elif 'media_thumbnail' in entry:
                                images = [m['url'] for m in entry.media_thumbnail if 'url' in m]
                            
                            # Also check for enclosures (common in RSS feeds)
                            if not images and hasattr(entry, 'enclosures'):
                                for enc in entry.enclosures:
                                    if 'image' in enc.get('type', ''):
                                        images.append(enc.get('href', ''))
                                        
                            filtered_entries.append({
                                "title": title,
                                "link": link,
                                "description": description,
                                "publishedAt": published,
                                "images": images
                            })
                        except Exception as entry_error:
                            logger.debug(f"Error parsing entry from {url}: {entry_error}")
                            continue
                    
                    logger.info(f"✅ Fetched {len(filtered_entries)} entries from {url}")
                    return filtered_entries
                    
            except httpx.TimeoutException as e:
                logger.warning(f"⏱️ Timeout (attempt {attempt + 1}/{max_retries}) for {url}: {str(e)}")
                if attempt < max_retries - 1:
                    await asyncio.sleep(2 ** attempt)  # Exponential backoff: 1s, 2s, 4s
                    continue
                else:
                    logger.error(f"❌ Timeout error after {max_retries} attempts for {url}")
                    return []
                    
            except httpx.HTTPStatusError as e:
                logger.error(f"❌ HTTP {e.response.status_code} error for {url}: {str(e)}")
                # Don't retry on 4xx errors (client errors)
                if 400 <= e.response.status_code < 500:
                    return []
                # Retry on 5xx errors (server errors)
                if attempt < max_retries - 1:
                    await asyncio.sleep(2 ** attempt)
                    continue
                return []
                
            except httpx.ConnectError as e:
                logger.error(f"❌ Connection error for {url}: {str(e)}")
                if attempt < max_retries - 1:
                    await asyncio.sleep(2 ** attempt)
                    continue
                return []
                
            except Exception as e:
                logger.error(f"❌ Unexpected error (attempt {attempt + 1}/{max_retries}) for {url}: {type(e).__name__}: {str(e)}")
                if attempt < max_retries - 1:
                    await asyncio.sleep(2 ** attempt)
                    continue
                return []
        
        # If all retries failed
        logger.error(f"❌ Failed to fetch {url} after {max_retries} attempts")
        return []
