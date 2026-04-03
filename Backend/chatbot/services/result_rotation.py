"""
Result Rotation Service
એક જ query repeat કરવા પર different results આપે

Features:
- Session-based tracking of shown results
- Excludes previously shown news from search
- Auto-cleanup after 12 hours (TTL)
- Search history and statistics
"""

from datetime import datetime, timezone, timedelta
from typing import List, Optional
import logging
from pymongo import MongoClient

logger = logging.getLogger(__name__)

class ResultRotationService:
    """
    Manages result rotation to show different news on repeated queries
    """
    
    def __init__(self, mongo_client: MongoClient):
        """
        Initialize result rotation service
        
        Args:
            mongo_client: MongoDB client instance
        """
        self.db = mongo_client
        self.sessions = self.db["user_search_sessions"]
        
        # Ensure TTL index exists
        self._ensure_indexes()
    
    def _ensure_indexes(self):
        """Create required indexes if they don't exist"""
        try:
            # TTL index for automatic cleanup
            self.sessions.create_index(
                "expiresAt",
                expireAfterSeconds=0,
                name="ttl_index"
            )
            
            # Compound index for fast lookups
            self.sessions.create_index(
                [
                    ("userId", 1),
                    ("sessionId", 1),
                    ("normalizedQuery", 1),
                    ("language", 1)
                ],
                name="session_lookup_index"
            )
            logger.info("✅ Result rotation indexes created/verified")
        except Exception as e:
            logger.warning(f"Index creation warning: {e}")
    
    async def get_excluded_result_ids(
        self,
        user_id: str,
        session_id: str,
        query: str,
        language: str
    ) -> List[str]:
        """
        આ user એ આ query માટે પહેલાં જોયેલા results ના IDs આપે
        
        Args:
            user_id: User identifier
            session_id: Browser/device session ID
            query: Search query
            language: Language code
            
        Returns:
            List of news IDs to exclude from search
        """
        normalized_query = query.lower().strip()
        
        try:
            session = await self.sessions.find_one({
                "userId": user_id,
                "sessionId": session_id,
                "normalizedQuery": normalized_query,
                "language": language
            })
            
            if session:
                excluded = session.get("shownResults", [])
                logger.info(f"🔄 Excluding {len(excluded)} previously shown results for '{query}'")
                return excluded
            
            logger.info(f"🆕 First time search for '{query}' - no exclusions")
        except Exception as e:
            logger.error(f"Error fetching excluded results: {e}")
        
        return []
    
    async def mark_results_shown(
        self,
        user_id: str,
        session_id: str,
        query: str,
        language: str,
        result_ids: List[str],
        full_articles: Optional[List[dict]] = None  # ✅ NEW: Store complete article data
    ):
        """
        આ results બતાવ્યા છે તે mark કરે (next time skip કરવા માટે)
        
        Args:
            user_id: User identifier
            session_id: Browser/device session ID
            query: Search query
            language: Language code
            result_ids: List of news IDs that were shown
            full_articles: Complete article details (title, description, image, etc.)
        """
        if not result_ids:
            logger.debug("No results to mark as shown")
            return
        
        normalized_query = query.lower().strip()
        expires_at = datetime.now(timezone.utc) + timedelta(hours=12)
        
        try:
            # Prepare article storage with full details
            articles_to_store = []
            if full_articles:
                for article in full_articles:
                    articles_to_store.append({
                        "id": str(article.get("_id", article.get("id", ""))),
                        "title": article.get("title", ""),
                        "description": article.get("description", ""),
                        "image": article.get("image", ""),
                        "link": article.get("link", ""),
                        "category": article.get("category", ""),
                        "publishedAt": article.get("publishedAt", ""),
                        "shownAt": datetime.now(timezone.utc).isoformat()
                    })
            
            result = await self.sessions.update_one(
                {
                    "userId": user_id,
                    "sessionId": session_id,
                    "normalizedQuery": normalized_query,
                    "language": language
                },
                {
                    "$addToSet": {
                        "shownResults": {"$each": result_ids}  # Duplicate નહીં થાય
                    },
                    "$push": {
                        "fullArticles": {"$each": articles_to_store}  # ✅ Store complete articles
                    },
                    "$inc": {"searchCount": 1},  # Counter increment
                    "$set": {
                        "query": query,  # Original query
                        "lastSearched": datetime.now(timezone.utc),
                        "expiresAt": expires_at
                    }
                },
                upsert=True
            )
            
            logger.info(f"✅ Stored {len(result_ids)} full articles for '{query}' (with details)")
        except Exception as e:
            logger.error(f"Error marking results as shown: {e}")
    
    async def clear_session_history(
        self,
        user_id: str,
        session_id: str
    ):
        """
        Session history clear કરે (user "Clear History" button click કરે)
        
        Args:
            user_id: User identifier
            session_id: Browser/device session ID
        """
        try:
            result = await self.sessions.delete_many({
                "userId": user_id,
                "sessionId": session_id
            })
            
            logger.info(f"🗑️ Cleared {result.deleted_count} session records for user {user_id}")
            return result.deleted_count
        except Exception as e:
            logger.error(f"Error clearing session history: {e}")
            return 0
    
    async def get_session_stats(
        self,
        user_id: str,
        session_id: str
    ) -> dict:
        """
        Session statistics આપે (કેટલા searches, કેટલા results shown)
        
        Args:
            user_id: User identifier
            session_id: Browser/device session ID
            
        Returns:
            Dictionary with session statistics
        """
        try:
            pipeline = [
                {
                    "$match": {
                        "userId": user_id,
                        "sessionId": session_id
                    }
                },
                {
                    "$group": {
                        "_id": None,
                        "totalQueries": {"$sum": 1},
                        "totalSearches": {"$sum": "$searchCount"},
                        "totalResultsShown": {"$sum": {"$size": "$shownResults"}}
                    }
                }
            ]
            
            result = await self.sessions.aggregate(pipeline).to_list(1)
            
            if result:
                stats = result[0]
                del stats["_id"]
                return stats
        except Exception as e:
            logger.error(f"Error getting session stats: {e}")
        
        return {
            "totalQueries": 0,
            "totalSearches": 0,
            "totalResultsShown": 0
        }
    
    async def get_search_history(
        self,
        user_id: str,
        session_id: str,
        limit: int = 20
    ) -> List[dict]:
        """
        User ના recent searches આપે
        
        Args:
            user_id: User identifier
            session_id: Browser/device session ID
            limit: Maximum number of history items
            
        Returns:
            List of recent search records
        """
        try:
            history = await self.sessions.find({
                "userId": user_id,
                "sessionId": session_id
            }).sort([
                ("lastSearched", -1)
            ]).limit(limit).to_list(limit)
            
            # Format response
            formatted = []
            for item in history:
                formatted.append({
                    "query": item["query"],
                    "language": item["language"],
                    "searchCount": item.get("searchCount", 0),
                    "lastSearched": item["lastSearched"].isoformat(),
                    "resultsShown": len(item.get("shownResults", []))
                })
            
            return formatted
        except Exception as e:
            logger.error(f"Error getting search history: {e}")
            return []
    
    async def get_full_article_history(
        self,
        user_id: str,
        session_id: str,
        query: Optional[str] = None,
        limit: int = 50
    ) -> List[dict]:
        """
        User ના saved articles complete details સાથે આપે
        
        Args:
            user_id: User identifier
            session_id: Browser/device session ID
            query: Optional - specific query filter
            limit: Maximum articles to return
            
        Returns:
            List of complete article objects with all details
        """
        try:
            match_filter = {
                "userId": user_id,
                "sessionId": session_id
            }
            
            if query:
                match_filter["normalizedQuery"] = query.lower().strip()
            
            # Get all matching sessions with full articles
            sessions = await self.sessions.find(match_filter).sort([
                ("lastSearched", -1)
            ]).limit(20).to_list(20)
            
            # Flatten all articles from all matching sessions
            all_articles = []
            for session in sessions:
                articles = session.get("fullArticles", [])
                for article in articles:
                    article["query"] = session["query"]  # Add which query showed this
                    article["language"] = session["language"]
                    all_articles.append(article)
            
            # Sort by when shown (most recent first) and limit
            all_articles.sort(key=lambda x: x.get("shownAt", ""), reverse=True)
            
            return all_articles[:limit]
        except Exception as e:
            logger.error(f"Error getting full article history: {e}")
            return []
