from __future__ import annotations

import logging
import os
import re
from contextlib import contextmanager
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from difflib import SequenceMatcher
from typing import Callable, Dict, Optional, Set, Tuple

from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup
from requests import Response
import asyncio
from sqlalchemy.orm import Session

from chatbot.api import chat as chat_api
from chatbot.crud import conversation as conversation_crud
from chatbot.schemas.chat import ChatRequest, ChatResponse
from chatbot.utils import language as lang_utils, nlp, dictionary as search_dict
from chatbot.utils.locations import CATEGORY_KEYWORDS, CITY_KEYWORDS, STATE_KEYWORDS
from chatbot.utils.language_detector import process_query_with_language_detection  # ✅ NEW
from pymongo import MongoClient
from core.config import settings


# Console dependencies removed for production
sr = None

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = (
    "You are INAI News Chatbot.\n\n"
    "Goal:\n"
    "- Return ONE best news-style response to the user's query using available sources.\n"
    "- If no reliable result is available, say so clearly.\n\n"
    "Hard rules:\n"
    "- Do not invent facts, URLs, or sources.\n"
    "- Prefer the newest, most relevant item.\n"
    "- Keep the description clean, readable, and 30–120 words when possible.\n"
    "- Remove noise like 'Read more at'.\n"
    "- End descriptions with proper punctuation.\n"
)

@dataclass(slots=True)
class ChatbotConfig:
    """Runtime configuration required by the chatbot service."""

    serper_api_key: str = field(default_factory=chat_api.get_serper_api_key)
    serper_endpoint: str = field(default_factory=chat_api.get_serper_endpoint)
    db_search_url: Optional[str] = field(default_factory=chat_api.get_db_search_url)
    local_news_search_url: str = field(default_factory=chat_api.get_local_news_search_url)

    request_timeout: int = 10
    serper_timeout: int = 8
    scrape_timeout: int = 8
    per_query_variations: int = 5
    time_sensitive_ttl_hours: int = 6
    general_news_ttl_hours: int = 48

    description_min_words: int = 10
    description_max_words: int = 2000


class ChatbotService:
    """High-level orchestrator that answers a textual query with curated news."""

    _GLOBAL_USED_URLS_BY_TOPIC: Dict[str, Set[str]] = {}
    _GLOBAL_USED_URLS_ALL: Set[str] = set()
    _GLOBAL_USED_DESCRIPTIONS_BY_TOPIC: Dict[str, Set[str]] = {}

    def __init__(
        self,
        config: ChatbotConfig | None = None,
        session_factory: Callable[[], Session] | None = None,
    ) -> None:
        self.config = config or ChatbotConfig()
        self._session_factory = session_factory
        self._used_urls = ChatbotService._GLOBAL_USED_URLS_BY_TOPIC
        self._used_urls_all = ChatbotService._GLOBAL_USED_URLS_ALL
        self._used_descriptions = ChatbotService._GLOBAL_USED_DESCRIPTIONS_BY_TOPIC
        self._debug_last_candidates: list[dict] = []
        self._debug_events: list[str] = []
        self._last_topic: Optional[str] = None
        self._image_ext_whitelist = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
        self._image_host_blocklist = {
            "youtube",
            "ytimg",
            "facebook",
            "fbcdn",
            "play-lh",
            "googleusercontent",
            "gstatic",
        }
        self._noise_patterns = [
            re.compile(r"cloudflare ray id:[^\n]+", re.IGNORECASE),
            re.compile(r"your ip:[^\n]+", re.IGNORECASE),
            re.compile(r"performance & security by cloudflare", re.IGNORECASE),
            re.compile(r"please include what you were doing when this page came up[^\n]*", re.IGNORECASE),
            re.compile(r"click to reveal[^\n]*", re.IGNORECASE),
        ]
        
        # Initialize MongoDB Client (Synchronous)
        try:
             logger.info(f"DEBUG: Initializing Mongo with URL: {settings.MONGO_URL[:15]}...")
             self._mongo_client = MongoClient(settings.MONGO_URL)
             self._mongo_db = self._mongo_client[settings.MONGO_DB_NAME]
             logger.info("DEBUG: Mongo Client Initialized Successfully")
             
             # ✅ Initialize Result Rotation Service
             try:
                 from chatbot.services.result_rotation import ResultRotationService
                 self._rotation_service = ResultRotationService(self._mongo_db)
                 logger.info("✅ Result Rotation Service Initialized")
             except Exception as e:
                 logger.warning(f"Result Rotation Service init failed: {e}")
                 self._rotation_service = None
        except Exception as e:
             logger.error(f"DEBUG: Failed to connect to Mongo: {e}")
             self._mongo_client = None
             self._mongo_db = None
             self._rotation_service = None


    # ------------------------------------------------------------------ #
    # Public API
    # ------------------------------------------------------------------ #
    def handle_request(self, payload: ChatRequest) -> ChatResponse:
        """Return the best possible response for the supplied payload."""
        logger.info(f"--- Chatbot Request: query='{payload.query}', lang='{payload.language}' ---")

        self._debug_last_candidates = []
        self._debug_events = []

        raw_user_query = (payload.query or "").strip()
        
        # ✅ NEW: Detect explicit language override and clean query
        cleaned_query, explicit_lang_override = process_query_with_language_detection(raw_user_query)
        if explicit_lang_override:
            logger.info(f"🗣️ Detected explicit language: {explicit_lang_override}")
            # Use cleaned query for further processing
            normalized_user_query = self._normalize_user_query(cleaned_query)
        else:
            normalized_user_query = self._normalize_user_query(raw_user_query)

        # ✅ CONTINUATION LOGIC: Check if user wants "more" or "other" news (Result Rotation)
        session_id = getattr(payload, 'session_id', None)
        user_id = getattr(payload, 'user_id', None)
        
        if self._is_continuation_query(normalized_user_query) and self._rotation_service and session_id and user_id:
            try:
                # Run async history fetch in sync context
                loop = asyncio.get_event_loop()
                history = loop.run_until_complete(
                    self._rotation_service.get_search_history(user_id, session_id, limit=1)
                )
                
                if history:
                    last_search = history[0]
                    previous_query = last_search.get("query")
                    # Only reuse if the previous query wasn't itself a continuation
                    if previous_query and not self._is_continuation_query(previous_query):
                        logger.info(f"🔄 Continuation detected: '{raw_user_query}' -> Re-using '{previous_query}'")
                        # Override the query to be the previous one
                        normalized_user_query = self._normalize_user_query(previous_query)
                        # We don't overwrite raw_user_query to preserve the original user intent in logs/logic if needed,
                        # but for search purposes, normalized_user_query is key.
            except Exception as e:
                logger.warning(f"Continuation check failed: {e}")


        preferred_language = (getattr(payload, "language", None) or "").strip().lower()
        inferred_language = lang_utils.detect_language(normalized_user_query)
        inferred_script = lang_utils.detect_script_style(normalized_user_query)

        profile = lang_utils.analyze_text(normalized_user_query)
        
        # Normalize payload language (handle "Gujarati" -> "gu")
        raw_payload_lang = getattr(payload, "language", None)
        if raw_payload_lang:
            # Check if it's a name instead of code
            for code, name in lang_utils.SUPPORTED_LANGUAGES.items():
                if raw_payload_lang.lower() == name.lower():
                    raw_payload_lang = code
                    break
        
        # Check if the user explicitly asked for a specific language
        hinted_language = self._requested_language_hint(normalized_user_query)
        explicit_language = ""
        if (getattr(payload, "language", None) in lang_utils.SUPPORTED_LANGUAGES):
            explicit_language = payload.language
        elif hinted_language:
            explicit_language = hinted_language
            
        is_explicit_lang = (explicit_language != "" and explicit_language != lang_utils.DEFAULT_LANGUAGE)
        
        style = getattr(self, "_style_response", None)
        normalized_query = lang_utils.normalize_text(normalized_user_query)

        lower_query = normalized_user_query.lower()
        if "system prompt" in lower_query or "systemprompt" in lower_query:
            response = ChatResponse(
                title="System prompt",
                image=None,
                description=SYSTEM_PROMPT,
                source="system",
                url=None,
            )
            return style(response, profile) if callable(style) else response

        # --- LANGUAGE PRIORITY LOGIC ---
        # 1. explicit_override: User typed "in english", "gujarati ma", etc.
        # ✅ Use the new language detector's result
        override_lang = explicit_lang_override or lang_utils.detect_explicit_language_override(normalized_user_query)

        # 2. explicit_profile: User's selected language from profile (passed in payload)
        profile_lang = raw_payload_lang
        if profile_lang not in lang_utils.SUPPORTED_LANGUAGES:
            profile_lang = None

        # 3. Determine Final Target Language
        if override_lang:
            target_language = override_lang
            is_explicit_lang = True
            logger.info(f"🗣️ Language Decision: OVERRIDE to '{target_language}' (explicit request)")
        elif profile_lang and profile_lang != "en" :
            target_language = profile_lang
            is_explicit_lang = True
            logger.info(f"🗣️ Language Decision: PROFILE to '{target_language}'")
        elif inferred_language and inferred_language != "en":
            # If no override and no profile, trust the detected language
            target_language = inferred_language
            is_explicit_lang = True
            logger.info(f"🗣️ Language Decision: INFERRED to '{target_language}'")
        else:
            target_language = "en"
            is_explicit_lang = False
            logger.info(f"🗣️ Language Decision: DEFAULT to 'en'")
            
        # Update profile for styling if needed
        profile = lang_utils.TextProfile(language=target_language, script=profile.script)
        # -------------------------------

        # -------------------------------

        intent = self._classify_intent(normalized_query, raw_text=normalized_user_query)
        if intent == "greeting":
            response = self._build_greeting_response()
            return style(response, profile) if callable(style) else response

        if intent == "goodbye":
            response = self._build_goodbye_response()
            return style(response, profile) if callable(style) else response

        if intent == "meta":
            response = self._build_meta_response(profile.language)
            return style(response, profile) if callable(style) else response

        raw_query = normalized_user_query
        prepared_query, topic = self._interpret_query(normalized_query or normalized_user_query)

        is_repeat_topic = topic == self._last_topic
        self._last_topic = topic

        inferred_category = self._infer_category(normalized_query or normalized_user_query)

        db_query_source = raw_query or prepared_query
        db_query_cleaned = re.sub(
            r"\b(latest|breaking|headlines?|updates?|today|news)\b",
            " ",
            (db_query_source or ""),
            flags=re.IGNORECASE,
        )
        db_query_cleaned = re.sub(r"\s+", " ", db_query_cleaned).strip()
        db_query = db_query_cleaned or topic or db_query_source

        time_sensitive = self._is_time_sensitive(normalized_query)
        contains_location = getattr(self, "_contains_explicit_location", None)
        bypass_relevance = not (contains_location(topic) if callable(contains_location) else False)

        ttl_hours = (
            self.config.time_sensitive_ttl_hours
            if time_sensitive
            else self.config.general_news_ttl_hours
        )

        if self.config.db_search_url or self.config.local_news_search_url or self._session_factory:
            self._debug_events.append("Cache: skipped (DB-first)")
        elif not is_repeat_topic:
            cached = self._lookup_cached_conversation(
                topic,
                profile.language,
                ttl_hours=ttl_hours,
            )

            if cached:
                return style(cached, profile) if callable(style) else cached
        else:
            self._debug_events.append("Cache: skipped (repeat topic; fetching a different URL)")

        # 1. DATABASE SEARCH (Mandatory Start)
        # \u2705 Extract session parameters from payload
        session_id = getattr(payload, 'session_id', None)
        user_id = getattr(payload, 'user_id', None)
        
        remote: Optional[ChatResponse] = self._search_remote_index(
            db_query,
            topic=topic,
            language=target_language,
            category=inferred_category,
            time_sensitive=time_sensitive,
            enforce_relevance=not bypass_relevance,
            ttl_hours=ttl_hours,
            session_id=session_id,  # \u2705 Pass session for result rotation
            user_id=user_id,         # \u2705 Pass user for result rotation
        )

        # 1.1 DATABASE SEARCH Fallback: Broad topic search
        if not remote and topic and topic != db_query:
            self._debug_events.append(f"Remote DB: Broader search with topic='{topic}'")
            remote = self._search_remote_index(
                topic,
                topic=topic,
                language=target_language,
                category=inferred_category,
                time_sensitive=time_sensitive,
                enforce_relevance=not bypass_relevance,
                ttl_hours=ttl_hours,
            )

        # 1.2 DATABASE SEARCH Fallback: Just the keyword "news" for the topic
        if not remote and topic and topic != "news":
             self._debug_events.append(f"Remote DB: News search for topic='{topic}'")
             remote = self._search_remote_index(
                 f"{topic} news",
                 topic=topic,
                 language=target_language,
                 category=inferred_category,
                 time_sensitive=time_sensitive,
                 enforce_relevance=not bypass_relevance,
                 ttl_hours=ttl_hours,
             )

        if remote:
            self._persist_conversation(topic, target_language, remote)
            if remote.url:
                self._used_urls_all.add(remote.url)
                self._used_urls.setdefault(topic, set()).add(remote.url)
            
            # If from DB and no specific language asked, return original. 
            # Otherwise, apply styling/translation (if 'style' is implemented).
            if callable(style):
                return style(remote, profile, is_explicit_lang=is_explicit_lang, is_database=True)
            return remote

        # 2. SERPER SEARCH (Database Fallback)
        serper_query = raw_query or prepared_query
        self._debug_events.append("Serper: DB exhausted; starting Serper news search")
        serper: Optional[ChatResponse] = self._search_serper(
            serper_query,
            topic=topic,
            time_sensitive=time_sensitive,
            ttl_hours=ttl_hours,
            language=target_language,
        )

        if not serper:
            self._debug_events.append("Serper: news empty; trying Serper web search")
            serper = self._search_serper_web(
                serper_query,
                topic=topic,
                language=target_language,
            )

        if serper:
            self._persist_conversation(topic, target_language, serper)
            if serper.url:
                self._used_urls_all.add(serper.url)
                self._used_urls.setdefault(topic, set()).add(serper.url)
                
                # ✅ NEW: Register with Rotation Service (Ensures history is saved for "Show More")
                if self._rotation_service and session_id and user_id:
                    try:
                        loop = asyncio.get_event_loop()
                        # Use normalized_user_query as the key (it might have been restored from history)
                        loop.run_until_complete(
                            self._rotation_service.mark_results_shown(
                                user_id=user_id,
                                session_id=session_id,
                                query=normalized_user_query, 
                                language=target_language,
                                result_ids=[serper.url] if serper.url else []
                            )
                        )
                    except Exception as e:
                        logger.warning(f"Failed to log Serper result to rotation: {e}")
            
            if callable(style):
                return style(serper, profile, is_explicit_lang=is_explicit_lang, is_database=False)
            return serper

        return None

    def _lookup_cached_conversation(self, topic: str, language: str, *, ttl_hours: int) -> Optional[ChatResponse]:
        if not self._session_factory:
            return None

        with self._db_session() as session:
            if session is None:
                return None

            record = conversation_crud.get_latest_conversation(session, query=topic, language=language)
            if not record:
                return None

            if not self._is_timestamp_fresh(record.created_at, ttl_hours, allow_missing=False):
                return None

            title = self._normalize_title(f"Update for {topic}", topic)
            description = self._ensure_terminal_punctuation(
                self._remove_repeated_phrases(self._dedupe_sentences(self._strip_noise(record.reply)))
            )

            if not description:
                return None

            return ChatResponse(
                title=title,
                description=description,
                source="cache",
                url=None,
                image=None,
            )

    def _search_mongo_index(
        self,
        query_groups: list[list[str]],
        language: str,
        session_id: Optional[str] = None,  # ✅ NEW
        user_id: Optional[str] = None,      # ✅ NEW
        query_text: Optional[str] = None,   # ✅ NEW (for tracking)
    ) -> Optional[ChatResponse]:
        """
        Search MongoDB directly using PyMongo (Synchronous).
        """
        if self._mongo_db is None or not query_groups:
            logger.info("DEBUG: Mongo DB is None or Query Groups Empty")
            return None
            
        collection_name = f"news_{language}"
        # logger.info(f"DEBUG: Searching Mongo Collection: {collection_name}")
        collection = self._mongo_db[collection_name]
        
        # Build Query: AND across groups, OR within group
        and_clauses = []
        for group in query_groups:
             or_clauses = []
             for term in group:
                 # Regex match case-insensitive
                 regex = {"$regex": term, "$options": "i"}
                 or_clauses.append({"title": regex})
                 or_clauses.append({"description": regex})
                 or_clauses.append({"original_title": regex})
                 or_clauses.append({"clean_title": regex})
             if or_clauses:
                 and_clauses.append({"$or": or_clauses})
        
        if not and_clauses:
            logger.info("DEBUG: No AND clauses generated")
            return None
            
        final_query = {"$and": and_clauses}
        
        # ✅ Result Rotation: Exclude previously shown results
        excluded_ids = []
        if self._rotation_service and session_id and user_id and query_text:
            try:
                import asyncio
                # Run async function in sync context
                loop = asyncio.get_event_loop()
                excluded_ids = loop.run_until_complete(
                    self._rotation_service.get_excluded_result_ids(
                        user_id=user_id,
                        session_id=session_id,
                        query=query_text,
                        language=language
                    )
                )
                if excluded_ids:
                    logger.info(f"🔄 Excluding {len(excluded_ids)} previously shown results")
                    # Convert string IDs to ObjectId if needed
                    from bson import ObjectId
                    obj_ids = []
                    for eid in excluded_ids:
                        try:
                            if ObjectId.is_valid(eid):
                                obj_ids.append(ObjectId(eid))
                            else:
                                obj_ids.append(eid)
                        except:
                            pass
                    if obj_ids:
                        final_query["_id"] = {"$nin": obj_ids}
            except Exception as e:
                logger.warning(f"Result rotation check failed: {e}")
        # logger.info(f"DEBUG: Executing Mongo Query: {final_query}")
        
        try:
            # Sort by publishedAt desc
            doc = collection.find_one(final_query, sort=[("publishedAt", -1)])
            if doc:
                # logger.info("DEBUG: Mongo Document Found!")
                
                # \u2705 Mark this result as shown
                news_id = str(doc.get("_id", ""))
                if self._rotation_service and session_id and user_id and query_text and news_id:
                    try:
                        import asyncio
                        loop = asyncio.get_event_loop()
                        loop.run_until_complete(
                            self._rotation_service.mark_results_shown(
                                user_id=user_id,
                                session_id=session_id,
                                query=query_text,
                                language=language,
                                result_ids=[news_id]
                            )
                        )
                        logger.info(f"\u2705 Marked result {news_id} as shown")
                    except Exception as e:
                        logger.warning(f"Failed to mark result as shown: {e}")

                # Convert to ChatResponse
                title = doc.get("title") or doc.get("clean_title") or "News Match"
                desc = doc.get("description") or doc.get("fullContent") or ""
                # Truncate description intelligently (Increased limit to show full content)
                if len(desc) > 1500:
                    desc = desc[:1500] + "..."
                
                # Check for images
                images = doc.get("images", [])
                image = images[0] if images and isinstance(images, list) else None
                
                return ChatResponse(
                    title=title,
                    description=desc,
                    source=f"database",
                    url=doc.get("sourceLink"),
                    image=image
                )
        except Exception as e:
            logger.error(f"Mongo Search Error: {e}")
            self._debug_events.append(f"Mongo Error: {e}")
            
        return None

    def _search_remote_index(
        self,
        prepared_query: str,
        *,
        topic: str,
        language: str,
        category: Optional[str] = None,
        time_sensitive: bool,
        enforce_relevance: bool = True,
        ttl_hours: int,
        session_id: Optional[str] = None,  # ✅ For result rotation
        user_id: Optional[str] = None,      # ✅ For result rotation
    ) -> Optional[ChatResponse]:
        language_id = self._language_code_to_id(language)
        
        # --- 1. PREPARE EXPANSION GROUPS (For Smart Search) ---
        db_search_query = prepared_query
        query_groups = []
        
        if language == "gu":
            # Clean Gujlish (remove "mane", "aap" etc.)
            db_search_query = self._clean_gujlish_query(prepared_query)
        
        # Tokenize & Expand (Surat -> [Surat, સુરત])
        tokens = db_search_query.split()
        for token in tokens:
            expanded = search_dict.expand_term(token)
            if expanded:
                query_groups.append(expanded)
        
        # --- 2. TRY MONGO FIRST (Authoritative Data Source) ---
        if query_groups:
            logger.info(f"DEBUG: Attempting Mongo Search for {query_groups} in '{language}'")
            mongo_result = self._search_mongo_index(
                query_groups, 
                language,
                session_id=session_id,  # \u2705 Result rotation
                user_id=user_id,        # \u2705 Result rotation  
                query_text=prepared_query  # \u2705 For tracking
            )
            if mongo_result:
                self._debug_events.append("Mongo: Match found!")
                return mongo_result
                
            # FALLBACK: If language was NOT Gujarati, but no result found, try Gujarati
            if language != "gu":
                 logger.info(f"DEBUG: Primary lang '{language}' failed. Trying fallback to 'gu'")
                 mongo_result_fallback = self._search_mongo_index(query_groups, "gu")
                 if mongo_result_fallback:
                     self._debug_events.append("Mongo: Fallback to Gujarati success!")
                     return mongo_result_fallback

        # --- 3. FALLBACK TO SQL (If enabled) ---
        if self._session_factory and language_id is not None:
            try:
                with self._db_session() as session:
                    if session is None:
                        return None
                    
                    if language == "gu":
                        self._debug_events.append(f"Database: SQL Smart search for {query_groups}")
                        rows = conversation_crud.search_news_smart(
                            session,
                            query_groups=query_groups,
                            language_id=language_id,
                            limit=20,
                        )
                    else:
                        # Standard search for Non-Gujarati
                        self._debug_events.append("Database: attempting local SQL search")
                        rows = conversation_crud.search_news(
                            session,
                            q=db_search_query,
                            language_id=language_id,
                            limit=20,
                        )
            except Exception as exc:
                logger.debug("Local DB search failed: %s", exc)
                self._debug_events.append("Database: connection/search failed")
                self._debug_events.append(f"Database: error={exc}")
                return None

            if not rows:
                self._debug_events.append("Local SQLite: no results")
            else:
                row = rows[0]
                raw_title = (row.clean_title or row.original_title or f"Update for {topic}").strip()
                title = self._normalize_title(raw_title, topic)

                ai_desc = (row.ai_description or row.ai_short_description or "").strip()
                if ai_desc:
                    description = self._ensure_terminal_punctuation(
                        self._remove_repeated_phrases(
                            self._dedupe_sentences(self._strip_noise(self._remove_ellipsis(ai_desc)))
                        )
                    )
                else:
                    description = ""

                desc_source = (ai_desc or row.original_description or "").strip()
                if not desc_source:
                    desc_source = raw_title or topic

                if not description:
                    description = self._normalize_description(
                        desc_source,
                        title=title,
                        topic=topic,
                        backup_text=desc_source,
                        min_words=self.config.description_min_words,
                        max_words=self.config.description_max_words,
                        enforce_minimum=True,
                    )
                if not description:
                    self._debug_events.append("Database: no results")
                    return None

                if enforce_relevance and not self._is_relevant(topic, title, description):
                    self._debug_events.append("Database: no results")
                    return None

                self._debug_events.append("Database: result found")
                return ChatResponse(
                    title=title,
                    description=description,
                    source="database",
                    url=row.news_link,
                    image=self._sanitize_image(row.image_url),
                )

        url = self.config.db_search_url
        if not url and self.config.local_news_search_url:
            url = self.config.local_news_search_url
        if not url:
            self._debug_events.append("Database: not configured; skipping")
            return None

        params: dict = {"q": prepared_query}
        if language_id is not None:
            params["language_id"] = language_id
        
        # Ensure category is passed correctly to remote API
        if category:
            params["category_id"] = category

        self._debug_events.append(f"Database: Search q='{prepared_query}' at {url}")
        try:
            response = requests.request(
                "GET",
                url,
                params=params,
                data="",
                headers={
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                timeout=5, # Shorter timeout for faster failover to fallback
            )
            if response is not None and response.status_code >= 400:
                body_preview = (response.text or "")[:300]
                self._debug_events.append(
                    f"Database: HTTP {response.status_code}; body={body_preview}"
                )
            data = self._safe_json(response)
        except (requests.exceptions.ConnectTimeout, requests.exceptions.ReadTimeout):
            self._debug_events.append("Database: Timeout reached (server slow/unreachable)")
            return None
        except Exception as exc:
            logger.debug("Remote DB search failed: %s", exc)
            self._debug_events.append(f"Database: Connection failed ({exc})")
            return None

        news_items: Optional[list] = None
        if isinstance(data, list):
            news_items = data
        elif isinstance(data, dict):
            candidate = data.get("news")
            if isinstance(candidate, list) and candidate:
                news_items = candidate
            if news_items is None:
                for key in ("results", "articles", "items"):
                    candidate = data.get(key)
                    if isinstance(candidate, list) and candidate:
                        news_items = candidate
                        break
            if news_items is None:
                nested = data.get("data")
                if isinstance(nested, dict):
                    for key in ("news", "results", "articles", "items"):
                        candidate = nested.get(key)
                        if isinstance(candidate, list) and candidate:
                            news_items = candidate
                            break

        if not isinstance(news_items, list) or not news_items:
            self._debug_events.append(f"Remote DB: API returned success but 0 results for q={prepared_query}")
            return None

        self._debug_events.append(f"Remote DB: Found {len(news_items)} results")

        for row in news_items:
            if not isinstance(row, dict):
                continue

            raw_title = (
                row.get("title")
                or row.get("clean_title")
                or row.get("original_title")
                or f"Update for {topic}"
            )
            title = self._normalize_title(raw_title, topic)

            # Strict language enforcement: If user asked for a specific language (e.g. Gujarati),
            # and the database result is in a different language (e.g. Hindi), skip it.
            if language and language != "en":
                detected_lang = lang_utils.detect_language(title)
                if detected_lang != language:
                    self._debug_events.append(f"Database: skipping result in '{detected_lang}' (wanted '{language}')")
                    continue

            ai_desc = (row.get("ai_description") or row.get("ai_short_description") or "").strip()
            if ai_desc:
                description = self._ensure_terminal_punctuation(
                    self._remove_repeated_phrases(
                        self._dedupe_sentences(self._strip_noise(self._remove_ellipsis(ai_desc)))
                    )
                )
            else:
                description = ""

            desc_source = (
                ai_desc
                or row.get("fullContent")
                or row.get("original_description")
                or row.get("description")
                or row.get("summary")
                or row.get("content")
                or ""
            ).strip()
            if not desc_source:
                desc_source = row.get("title") or topic

            # Use the full content for database results.
            # We clean only basic noise and URLs, preserving newlines and all text.
            raw_desc = desc_source.strip()
            
            # Basic cleaning without removing sentences or de-duplicating
            description = self._strip_noise(self._remove_ellipsis(raw_desc))
            # Just fix excessive whitespace but keep newlines
            description = re.sub(r"[ \t]+", " ", description)
            description = self._ensure_terminal_punctuation(description)

            # Check description language as well for strict consistency
            if language and language != "en" and description:
                desc_lang = lang_utils.detect_language(description)
                if desc_lang != language:
                    self._debug_events.append(f"Database: skipping result with description in '{desc_lang}' (wanted '{language}')")
                    continue

            if not description:
                continue

            # if enforce_relevance and not self._is_relevant(topic, title, description):
            #     continue

            url_value = (
                row.get("sourceLink")
                or row.get("news_link")
                or row.get("url")
                or row.get("link")
                or row.get("newsUrl")
                or row.get("news_url")
            )
            if url_value and url_value in self._used_urls_all:
                continue

            # Extract first image from the 'images' list if available
            row_images = row.get("images")
            image_url = None
            if isinstance(row_images, list) and row_images:
                image_url = row_images[0]
            elif isinstance(row_images, str):
                image_url = row_images

            self._debug_events.append("Database: result found")
            return ChatResponse(
                title=title,
                description=description,
                source="database",
                url=url_value,
                image=self._sanitize_image(image_url),
            )

        self._debug_events.append("Database: no results")
        return None

    def _language_code_to_id(self, language: str) -> Optional[int]:
        code = (language or "").strip().lower()
        if not code:
            return None

        mapping: Dict[str, int] = {
            "en": 1,
            "gu": 2,
            "hi": 3,
            "mr": 4,
            "bn": 5,
            "ta": 6,
            "te": 7,
            "kn": 8,
            "ml": 9,
            "pa": 10,
            "ur": 11,
            "or": 12,
            "as": 13,
            "ne": 14,
        }
        return mapping.get(code)

    def _normalize_user_query(self, text: str) -> str:
        if not text:
            return ""

        cleaned = re.sub(r"\s+", " ", text).strip()
        cleaned = re.sub(r"([a-z])([A-Z])", r"\1 \2", cleaned)
        cleaned = re.sub(r"\b([A-Z]{2,6})([A-Z][a-z])", r"\1 \2", cleaned)
        cleaned = re.sub(r"\b([A-Z]{2,6})([a-z]{2,})\b", r"\1 \2", cleaned)
        cleaned = re.sub(r"([A-Za-z])([0-9])", r"\1 \2", cleaned)
        cleaned = re.sub(r"([0-9])([A-Za-z])", r"\1 \2", cleaned)

        cleaned = self._spell_fix_common_tokens(cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned

    def _spell_fix_common_tokens(self, text: str) -> str:
        if not text:
            return ""

        direct_map = {
            "poliatcs": "politics",
            "polictics": "politics",
            "politcs": "politics",
            "idian": "indian",
            "gujrat": "gujarat",
            "letest": "latest",
            "lates": "latest",
            "englsh": "english",
            "englis": "english",
            "gujrati": "gujarati",
            "gujat": "gujarati",
        }

        pieces = re.split(r"(\W+)", text)
        fixed: list[str] = []
        for piece in pieces:
            if not piece or re.fullmatch(r"\W+", piece):
                fixed.append(piece)
                continue
            lower = piece.lower()
            fixed.append(direct_map.get(lower, piece))
        return "".join(fixed)

    def _clean_gujlish_query(self, text: str) -> str:
        if not text:
            return ""
        
        # Filler words in Gujlish/Hinglish to remove for better search quality
        fillers = {
            "mane", "tame", "aap", "ne", "su", "che", "bro", "bhai", "nathi", "joye", 
            "joie", "apne", "ap", "dene", "kari", "ma", "na", "ni", "no", "nu", "mare",
            "joyye", "joye", "levana", "batavo", "bta", "batao", "plz", "pls"
        }
        
        words = text.lower().split()
        cleaned_words = [w for w in words if w not in fillers]
        
        return " ".join(cleaned_words).strip()

    def _ensure_news_query(self, query: str) -> str:
        cleaned = re.sub(r"\s+", " ", (query or "").strip())
        if not cleaned:
            return "news"
        lowered = cleaned.lower()
        if re.search(r"\b(news|breaking|headlines|updates|latest)\b", lowered):
            return cleaned
        return f"{cleaned} news"

    def _passes_url_type_filter(self, url: str) -> bool:
        parsed = urlparse(url)
        path = (parsed.path or "").lower()
        if not path or path == "/":
            return False
        reject_tokens = (
            "/live/",
            "as-it-happened",
            "gaming-it-out",
            "opinion",
            "analysis",
            "/home",
        )
        if any(tok in path for tok in reject_tokens):
            return False
        if re.fullmatch(r"/(politics|world|business|sports|news)(/)?", path):
            return False
        return True

    def _passes_headline_reality_check(self, title: str) -> bool:
        lowered = (title or "").strip().lower()
        if not lowered:
            return False
        if "gaming it out" in lowered:
            return False
        if lowered.endswith("?"):
            if re.search(r"\b(why|what if|is .* serious|could|might)\b", lowered):
                return False
        if re.search(r"\b(opinion|analysis|explainer|editorial)\b", lowered):
            return False
        return True

    def _strip_serper_noise(self, text: str) -> str:
        cleaned = self._strip_noise(text)
        if not cleaned:
            return ""
        cleaned = re.sub(r"\b(sign up|subscribe|newsletter)\b.*", " ", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\b(from the [a-z\s]{2,40} desk)\b", " ", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned

    def _clean_serper_description(self, text: str, *, language: str) -> str:
        cleaned = (text or "").strip()
        if not cleaned:
            return ""

        cleaned = re.sub(r"[\t\r\n]+", " ", cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        cleaned = re.sub(
            r"\s+([\u0300-\u036F\u093C-\u094D\u0981-\u09CD\u0A3C-\u0A4D\u0A81-\u0ACD\u0B3C-\u0B4D\u0B81-\u0BCD\u0C3C-\u0C4D\u0C81-\u0CCD\u0D3B-\u0D4D\u0D81-\u0DCD])",
            r"\1",
            cleaned,
        )

        def _collapse_acronym(match: re.Match) -> str:
            return "".join(match.group(0).split())

        cleaned = re.sub(r"\b(?:[A-Z]\s+){1,8}[A-Z]\b", _collapse_acronym, cleaned)

        if language == "gu":
            cleaned = re.sub(r"([\u0A80-\u0AFF])([A-Za-z0-9])", r"\1 \2", cleaned)
            cleaned = re.sub(r"([A-Za-z0-9])([\u0A80-\u0AFF])", r"\1 \2", cleaned)
            cleaned = re.sub(r"થયો(?=[\u0A80-\u0AFF])", "થયો ", cleaned)
            cleaned = re.sub(r"થઈ(?=[\u0A80-\u0AFF])", "થઈ ", cleaned)

        cleaned = re.sub(r"\s+([,.;:!?])", r"\1", cleaned)
        cleaned = re.sub(r"([,.;:!?])(\S)", r"\1 \2", cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned

    def _looks_like_joined_words(self, text: Optional[str], *, language: str) -> bool:
        candidate = (text or "").strip()
        if not candidate:
            return False
        if language == "gu":
            if re.search(r"[\u0A80-\u0AFF]{18,}", candidate):
                return True
            if len(candidate) >= 140 and candidate.count(" ") < 6:
                return True
        if len(candidate) >= 180 and candidate.count(" ") < 6:
            return True
        return False

    def _passes_word_hard_rule(self, description: str) -> bool:
        words = (description or "").split()
        return 25 <= len(words) <= 320

    def _search_serper(
        self,
        prepared_query: str,
        *,
        topic: str,
        time_sensitive: bool,
        ttl_hours: int,
        language: str,
    ) -> Optional[ChatResponse]:
        if not self.config.serper_api_key or not self.config.serper_endpoint:
            return None

        india_intent = self._is_india_intent(prepared_query)
        movie_intent = self._is_movie_intent(prepared_query)

        headers = {
            "X-API-KEY": self.config.serper_api_key,
            "Content-Type": "application/json",
        }
        
        # Enhance query with language-specific keywords for better Serper results
        base_query = self._ensure_news_query(prepared_query)
        serper_query = base_query
        
        indic_languages = ["gu", "hi", "ta", "te", "kn", "ml", "bn", "mr", "pa", "or", "as", "ur", "ne"]
        
        if language and language != "en":
            # Map of language codes to their native names/keywords to help Serper search
            lang_keywords = {
                "gu": "gujarati સમાચાર",
                "hi": "hindi समाचार",
                "ta": "tamil செய்தி",
                "te": "telugu వార్తలు",
                "kn": "kannada ಸುದ್ದಿ",
                "ml": "malayalam വാർത്ത",
                "bn": "bengali খবর",
                "mr": "marathi बातम्या",
                "pa": "punjabi ਖਬਰ",
                "ur": "urdu خبریں",
            }
            
            # For Gujarati, clean the Gujlish fillers to get the core topic
            if language == "gu":
                serper_query = self._clean_gujlish_query(serper_query)
                
            extra = lang_keywords.get(language, language)
            if extra.lower() not in serper_query.lower():
                serper_query = f"{serper_query} {extra}"

        payload: dict = {"q": serper_query, "num": 10}
        
        if language and language != "en":
            payload["hl"] = language
            if language in indic_languages:
                payload["gl"] = "in"
        elif india_intent:
            payload["gl"] = "in"

        try:
            response = requests.post(
                self.config.serper_endpoint,
                json=payload,
                headers=headers,
                timeout=self.config.serper_timeout,
            )
            response.raise_for_status()
            data = response.json() if response is not None else {}
        except Exception as exc:
            logger.debug("Serper request failed: %s", exc)
            return None

        news_items = data.get("news") or []
        if not isinstance(news_items, list) or not news_items:
            return None

        for item in news_items:
            if not isinstance(item, dict):
                continue
            url = item.get("link")
            if not url or not self._passes_url_type_filter(url) or url in self._used_urls_all:
                continue

            published_at = self._parse_datetime(item.get("date") or item.get("datePublished"))
            if not self._is_timestamp_fresh(published_at, ttl_hours, allow_missing=True):
                continue
            confirmed_recent = published_at is not None

            title = self._normalize_title(item.get("title") or f"Updates for {topic}", topic)
            if not self._passes_headline_reality_check(title):
                continue

            # Strict language enforcement for non-English requests
            if language and language != "en":
                if lang_utils.detect_language(title) != language:
                    continue

            snippet = item.get("snippet") or item.get("description") or item.get("title") or ""
            snippet_text = self._strip_noise(self._remove_ellipsis(snippet))

            soup: Optional[BeautifulSoup] = None
            summary_text = self._clean_serper_description(self._strip_serper_noise(snippet_text), language=language)
            if not summary_text or len(summary_text.split()) < 35:
                summary_text, soup, _ = self._summarize_article(topic, url, title)
                summary_text = self._clean_serper_description(summary_text or "", language=language)

            if self._looks_like_joined_words(summary_text, language=language):
                summary_text = self._clean_serper_description(self._strip_serper_noise(snippet_text), language=language)
            if not summary_text:
                continue

            if movie_intent and not self._passes_movie_intent(title, summary_text):
                continue
            if india_intent and not self._passes_india_intent(title, summary_text):
                continue

            description = self._normalize_description(
                summary_text,
                title=title,
                topic=topic,
                backup_text=summary_text,
                min_words=30,
                max_words=2000,
                enforce_minimum=False,
            )
            if not description or not self._passes_word_hard_rule(description):
                continue

            description = self._clean_serper_description(description, language=language)
            if self._looks_like_joined_words(description, language=language):
                description = self._clean_serper_description(self._strip_serper_noise(snippet_text), language=language)

            # Strict language enforcement for non-English requests
            if language and language != "en":
                if lang_utils.detect_language(description) != language:
                    continue

            description = self._apply_time_guardrails(
                description,
                topic=topic,
                confirmed_recent=confirmed_recent,
                time_sensitive=time_sensitive,
            )

            return ChatResponse(
                title=title,
                description=description,
                source="serper",
                url=url,
                image=self._resolve_image(item.get("imageUrl") or item.get("image") or None, url, soup),
            )

        return None

    def _search_serper_web(
        self,
        prepared_query: str,
        *,
        topic: str,
        language: str,
    ) -> Optional[ChatResponse]:
        if not self.config.serper_api_key or not self.config.serper_endpoint:
            return None

        endpoint = self.config.serper_endpoint
        if endpoint.rstrip("/").endswith("/news"):
            endpoint = endpoint.rstrip("/")[:-5] + "/search"
        elif not endpoint.rstrip("/").endswith("/search"):
            endpoint = endpoint.rstrip("/") + "/search"

        india_intent = self._is_india_intent(prepared_query)
        movie_intent = self._is_movie_intent(prepared_query)

        headers = {
            "X-API-KEY": self.config.serper_api_key,
            "Content-Type": "application/json",
        }
        
        # Enhance web search query with language keywords
        base_query = self._ensure_news_query(prepared_query)
        serper_query = base_query
        indic_languages = ["gu", "hi", "ta", "te", "kn", "ml", "bn", "mr", "pa", "or", "as", "ur", "ne"]

        if language and language != "en":
            lang_keywords = {
                "gu": "gujarati",
                "hi": "hindi",
                "ta": "tamil",
                "te": "telugu",
                "kn": "kannada",
                "ml": "malayalam",
                "bn": "bengali",
                "mr": "marathi",
                "pa": "punjabi",
                "ur": "urdu",
            }
            
            # For Gujarati, clean the Gujlish fillers to get the core topic
            if language == "gu":
                serper_query = self._clean_gujlish_query(serper_query)
                
            extra = lang_keywords.get(language, language)
            if extra.lower() not in serper_query.lower():
                serper_query = f"{serper_query} {extra}"

        payload: dict = {"q": serper_query, "num": 10}
        
        if language and language != "en":
            payload["hl"] = language
            if language in indic_languages:
                payload["gl"] = "in"
        elif india_intent:
            payload["gl"] = "in"

        try:
            response = requests.post(
                endpoint,
                json=payload,
                headers=headers,
                timeout=self.config.serper_timeout,
            )
            response.raise_for_status()
            data = response.json() if response is not None else {}
        except Exception as exc:
            logger.debug("Serper request failed: %s", exc)
            return None

        organic = data.get("organic") or []
        if not isinstance(organic, list) or not organic:
            return None

        for item in organic:
            if not isinstance(item, dict):
                continue
            url = item.get("link")
            if not url or not self._passes_url_type_filter(url) or url in self._used_urls_all:
                continue

            raw_title = item.get("title") or prepared_query
            title = self._normalize_title(raw_title, topic)
            if not self._passes_headline_reality_check(title):
                continue
            
            # Strict language enforcement for non-English requests
            if language and language != "en":
                if lang_utils.detect_language(title) != language:
                    continue

            snippet = item.get("snippet") or item.get("description") or ""
            snippet_text = self._strip_noise(self._remove_ellipsis(snippet))

            soup: Optional[BeautifulSoup] = None
            summary_text = self._clean_serper_description(self._strip_serper_noise(snippet_text), language=language)
            if not summary_text or len(summary_text.split()) < 35:
                summary_text, soup, _ = self._summarize_article(topic, url, title)
                summary_text = self._clean_serper_description(summary_text or "", language=language)

            if self._looks_like_joined_words(summary_text, language=language):
                summary_text = self._clean_serper_description(self._strip_serper_noise(snippet_text), language=language)
            if not summary_text:
                continue

            if movie_intent and not self._passes_movie_intent(title, summary_text):
                continue
            if india_intent and not self._passes_india_intent(title, summary_text):
                continue

            description = self._normalize_description(
                summary_text,
                title=title,
                topic=topic,
                backup_text=summary_text,
                min_words=10,
                max_words=2000,
                enforce_minimum=False,
            )
            if not description or not self._passes_word_hard_rule(description):
                continue

            description = self._clean_serper_description(description, language=language)
            if self._looks_like_joined_words(description, language=language):
                description = self._clean_serper_description(self._strip_serper_noise(snippet_text), language=language)

            # Strict language enforcement for non-English requests
            if language and language != "en":
                if lang_utils.detect_language(description) != language:
                    continue

            return ChatResponse(
                title=title,
                description=description,
                source="serper",
                url=url,
                image=self._resolve_image(item.get("imageUrl") or item.get("image") or None, url, soup),
            )

        return None

    def _is_movie_intent(self, query: str) -> bool:
        lowered = (query or "").lower()
        return bool(re.search(r"\b(movie|film|cinema|trailer|teaser|cast|release|box office)\b", lowered))

    def _passes_movie_intent(self, title: str, text: str) -> bool:
        hay = f"{title} {text}".lower()
        if re.search(r"\b(dies?|dead|obituary|composer|actor|actress|singer|politician)\b", hay):
            return False
        return bool(re.search(r"\b(movie|film|trailer|teaser|release|cast|director|box office|cinema)\b", hay))

    def _is_india_intent(self, query: str) -> bool:
        lowered = (query or "").lower()
        return bool(re.search(r"\b(india|indian)\b", lowered))

    def _passes_india_intent(self, title: str, text: str) -> bool:
        hay = f"{title} {text}".lower()
        if re.search(r"\b(india|indian)\b", hay):
            return True
        if re.search(r"\bnew delhi\b", hay):
            return True
        if re.search(r"\b(delhi|mumbai|bombay|bengaluru|bangalore|kolkata|chennai|hyderabad|pune|ahmedabad)\b", hay):
            return True
        if re.search(r"\b(modi|bjp|congress|lok sabha|rajya sabha)\b", hay):
            return True
        return False

    def _requested_language_hint(self, text: Optional[str]) -> Optional[str]:
        if not text:
            return None

        patterns: Dict[str, tuple[str, ...]] = {
            "gu": (r"\bgujarati\b", r"\bgujrati\b", r"ગુજરાતી"),
            "hi": (r"\bhindi\b", r"हिंदी"),
            "ur": (r"\burdu\b", r"اردو"),
            "ta": (r"\btamil\b", r"தமிழ"),
            "te": (r"\btelugu\b", r"తెలుగు"),
            "kn": (r"\bkannada\b", r"ಕನ್ನಡ"),
            "ml": (r"\bmalayalam\b", r"മലയാള"),
            "bn": (r"\bbengali\b", r"বাংলা"),
            "mr": (r"\bmarathi\b", r"मराठी"),
            "pa": (r"\bpunjabi\b", r"ਪੰਜਾਬੀ"),
            "or": (r"\bodia\b", r"ଓଡ଼ିଆ"),
            "as": (r"\bassamese\b", r"অসমীয়া"),
            "ne": (r"\bnepali\b", r"नेपाली"),
        }

        for code, pats in patterns.items():
            for pat in pats:
                if re.search(pat, text, flags=re.IGNORECASE):
                    return code
        return None


    def _detect_location(self, text: str) -> Optional[tuple[str, str]]:
        normalized = re.sub(r"\s+", " ", (text or "").strip().lower())
        if not normalized:
            return None


        for key, name in CITY_KEYWORDS.items():
            if key and re.search(rf"\b{re.escape(key)}\b", normalized):
                return name, "city"


        for key, name in STATE_KEYWORDS.items():
            if key and re.search(rf"\b{re.escape(key)}\b", normalized):
                return name, "state"


        tokens = [tok for tok in re.split(r"\W+", normalized) if tok]
        if not tokens:
            return None


        candidates: list[str] = []
        candidates.extend(tokens)
        candidates.extend([" ".join(tokens[i : i + 2]) for i in range(len(tokens) - 1)])
        candidates.extend([" ".join(tokens[i : i + 3]) for i in range(len(tokens) - 2)])


        best_key: Optional[str] = None
        best_score = 0.0
        for cand in candidates:
            if len(cand) < 4:
                continue
            for key in CITY_KEYWORDS.keys():
                if not key or abs(len(key) - len(cand)) > 3:
                    continue
                score = SequenceMatcher(None, cand, key).ratio()
                if score > best_score:
                    best_score = score
                    best_key = key
            for key in STATE_KEYWORDS.keys():
                if not key or abs(len(key) - len(cand)) > 3:
                    continue
                score = SequenceMatcher(None, cand, key).ratio()
                if score > best_score:
                    best_score = score
                    best_key = key


        if best_key and best_score >= 0.88:
            if best_key in CITY_KEYWORDS:
                return CITY_KEYWORDS[best_key], "city"
            if best_key in STATE_KEYWORDS:
                return STATE_KEYWORDS[best_key], "state"


        return None


    def _interpret_query(self, raw_query: str) -> tuple[str, str]:
        cleaned = (raw_query or "").strip()
        cleaned = re.sub(r"[\r\n\t]+", " ", cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned)
        lowered = cleaned.lower()


        detected = self._detect_location(lowered)
        if detected:
            location_name, _ = detected
            topic = location_name.lower()
            return raw_query, topic


        normalized = re.sub(r"[^a-z0-9\s]", " ", lowered)
        normalized = re.sub(r"\s+", " ", normalized).strip()
        if not normalized:
            return raw_query, "news"


        if re.search(r"\b(news|latest|breaking|headlines?|updates?|today)\b", normalized):
            return cleaned, normalized


        return raw_query, normalized


    def _is_continuation_query(self, text: str) -> bool:
        """Check if the query implies 'show me more' or 'next result'."""
        if not text:
            return False
            
        cleaned = text.lower().strip()
        
        # Direct matches
        triggers = {
            "more", "other", "next", "another", "different",
            "biju", "bija", "kaink biju", "haji", "vadhare", # Gujarati
            "aur", "dusra", "agla", # Hindi
            "give me more", "show more", "next news", "other news"
        }
        
        if cleaned in triggers:
            return True
            
        # Regex for phrases like "more news", "give me more news"
        # Support optional "give me" prefix, but ensure we don't match "more news about X"
        if re.fullmatch(r"^(give\s+me\s+|show\s+(me\s+)?)?(more|other|next|another|different)(\s+(news|updates?|samachar|khabar))?$", cleaned):
            return True
            
        return False


    def _infer_category(self, text: Optional[str]) -> Optional[str]:
        if not text:
            return None


        normalized = (text or "").lower()
        tokens = {tok for tok in re.split(r"\W+", normalized) if tok}
        if not tokens:
            return None


        best: Optional[str] = None
        best_hits = 0
        for cat, keywords in CATEGORY_KEYWORDS.items():
            hits = sum(1 for kw in keywords if kw in tokens or kw in normalized)
            if hits > best_hits:
                best = cat
                best_hits = hits


        return best if best_hits > 0 else None


    def _summarize_article(
        self,
        topic: str,
        url: str,
        title: str,
    ) -> tuple[Optional[str], Optional[BeautifulSoup], Optional[str]]:
        article, soup = self._scrape_text(url)
        if not article or len(article.strip()) < 100:
            return None, soup, article


        summary = nlp.summarize_text(article, min_words=80, max_words=180)
        if not summary:
            trimmed = " ".join(article.split()[:50])
            summary = trimmed.strip()


        if not summary:
            return None, soup, article

        return self._ensure_unique_summary(topic, summary), soup, article

    def _scrape_text(self, url: str) -> tuple[Optional[str], Optional[BeautifulSoup]]:
        try:
            resp = requests.get(url, timeout=self.config.scrape_timeout)
            if resp.status_code >= 400:
                return None, None
            html = resp.text
        except Exception as exc:  # pragma: no cover - defensive
            logger.debug("Scraping failed for %s: %s", url, exc)
            return None, None

        soup = BeautifulSoup(html, "html.parser")
        for tag in soup(["script", "style", "nav", "footer", "header"]):
            tag.decompose()

        return " ".join(p.get_text(" ", strip=True) for p in soup.find_all("p")), soup

    def _ensure_unique_summary(self, topic: str, summary: str) -> str:
        used_desc = self._used_descriptions.setdefault(topic, set())
        attempts = 0

        result = summary
        while result in used_desc and attempts < self.config.per_query_variations:
            result = nlp.rephrase(result)
            attempts += 1

        used_desc.add(result)
        return result

    def _resolve_image(
        self,
        candidate: Optional[str],
        article_url: Optional[str],
        soup: Optional[BeautifulSoup] = None,
    ) -> Optional[str]:
        image = self._sanitize_image(candidate)
        if image:
            return image

        derived = self._extract_image_from_html(soup)
        if derived:
            return derived

        if article_url:
            _, fresh_soup = self._scrape_text(article_url)
            derived = self._extract_image_from_html(fresh_soup)
            if derived:
                return derived

        return None

    def _extract_image_from_html(self, soup: Optional[BeautifulSoup]) -> Optional[str]:
        if not soup:
            return None

        meta_keys = [
            "og:image",
            "og:image:secure_url",
            "twitter:image",
            "twitter:image:src",
        ]

        for attr in ("property", "name"):
            for key in meta_keys:
                tag = soup.find("meta", attrs={attr: key})
                if not tag:
                    continue
                src = tag.get("content") or tag.get("value")
                sanitized = self._sanitize_image(src)
                if sanitized:
                    return sanitized

        return None

    def _sanitize_image(self, url: Optional[str]) -> Optional[str]:
        """Return a usable news image URL or None when irrelevant."""


        if not url:
            return None


        parsed = urlparse(url)
        if parsed.scheme not in {"http", "https"}:
            return None


        host = parsed.netloc.lower()
        if any(bad in host for bad in self._image_host_blocklist):
            return None


        path = parsed.path.lower()
        if not path or not any(path.endswith(ext) for ext in self._image_ext_whitelist):
            return None


        return url

    def _normalize_title(self, title: str, topic: str) -> str:
        cleaned = self._remove_ellipsis(title).strip()
        if not cleaned:
            cleaned = f"Updates for {topic}"

        # No word limit for titles as per user request
        return cleaned

    def _normalize_description(
        self,
        text: str,
        *,
        title: str,
        topic: str,
        backup_text: Optional[str] = None,
        min_words: int = 30,
        max_words: int = 50,
        enforce_minimum: bool = True,
    ) -> str:
        cleaned = self._dedupe_sentences(self._strip_noise(self._remove_ellipsis(text)))
        cleaned = self._remove_repeated_phrases(cleaned)

        backup_source = self._strip_noise(self._remove_ellipsis(backup_text or ""))
        backup_source = self._remove_repeated_phrases(self._dedupe_sentences(backup_source))

        merged = cleaned
        if enforce_minimum and len(merged.split()) < min_words and backup_source:
            merged = self._remove_repeated_phrases(self._dedupe_sentences(f"{merged} {backup_source}".strip()))

        words = merged.split()
        if enforce_minimum and len(words) < min_words:
            fallback = self._dedupe_sentences(backup_source) or cleaned or title or topic
            words = fallback.split()

        base_text = self._remove_repeated_phrases(self._dedupe_sentences(" ".join(words).strip()))
        result = self._finalize_description(
            base_text,
            backup_text=backup_source,
            title=title,
            topic=topic,
            min_words=min_words,
            max_words=max_words,
            enforce_minimum=enforce_minimum,
        )

        return result or self._dedupe_sentences(backup_source) or cleaned or title or topic

    def _remove_ellipsis(self, text: Optional[str]) -> str:
        if not text:
            return ""

        cleaned = text.replace("...", " ").replace("…", " ")
        while "  " in cleaned:
            cleaned = cleaned.replace("  ", " ")

        return cleaned.strip()

    def _dedupe_sentences(self, text: str) -> str:
        if not text:
            return ""

        normalized = re.sub(r"\s+", " ", text).strip()
        if not normalized:
            return ""

        parts = re.split(r"(?<=[.!?])\s+|\s*[;|]\s+", normalized)
        seen: set[str] = set()
        kept: list[str] = []

        for part in parts:
            candidate = part.strip()
            if not candidate:
                continue

            key = re.sub(r"[^a-z0-9\s]", "", candidate.lower()).strip()
            key = re.sub(r"\s+", " ", key)
            if not key or key in seen:
                continue

            seen.add(key)
            kept.append(candidate)

        rebuilt = ". ".join(kept).strip()
        rebuilt = rebuilt.replace("..", ".")
        return rebuilt

    def _split_sentences(self, text: str) -> list[str]:
        normalized = re.sub(r"\s+", " ", (text or "")).strip()
        if not normalized:
            return []

        parts = re.split(r"(?<=[.!?])\s+", normalized)
        return [part.strip() for part in parts if part and part.strip()]

    def _break_long_commas(self, text: str) -> str:
        normalized = re.sub(r"\s+", " ", (text or "")).strip()
        if not normalized:
            return ""

        if re.search(r"[.!?]", normalized):
            return normalized

        tokens = normalized.split()
        if len(tokens) < 28 or "," not in normalized:
            return normalized

        clauses = [clause.strip(" ,") for clause in normalized.split(",") if clause.strip(" ,")]
        if len(clauses) < 2:
            return normalized

        kept: list[str] = []
        for clause in clauses:
            if not clause:
                continue
            kept.append(clause)
            if len(kept) >= 3:
                break

        return ". ".join(kept).strip()

    def _ensure_terminal_punctuation(self, text: str) -> str:
        cleaned = (text or "").strip()
        if not cleaned:
            return ""
        if cleaned[-1] in ".!?":
            return cleaned
        return cleaned + "."

    def _finalize_description(
        self,
        text: str,
        *,
        backup_text: str,
        title: str,
        topic: str,
        min_words: int,
        max_words: int,
        enforce_minimum: bool,
    ) -> str:
        primary = self._remove_repeated_phrases(self._dedupe_sentences(text))
        primary = self._break_long_commas(primary)
        sentences = self._split_sentences(primary)

        selected: list[str] = []
        total_words = 0

        for sentence in sentences:
            sent_words = len(sentence.split())
            if not selected and sent_words > max_words:
                clipped = " ".join(sentence.split()[:max_words]).strip()
                return self._ensure_terminal_punctuation(self._remove_repeated_phrases(clipped))


            if total_words + sent_words <= max_words:
                selected.append(sentence)
                total_words += sent_words
            else:
                break

        if not selected:
            clipped = " ".join(primary.split()[:max_words]).strip()
            return self._ensure_terminal_punctuation(self._remove_repeated_phrases(clipped))


        if enforce_minimum and total_words < min_words and backup_text:
            more = self._remove_repeated_phrases(self._dedupe_sentences(backup_text))
            for sentence in self._split_sentences(more):
                sent_words = len(sentence.split())
                if total_words + sent_words <= max_words:
                    selected.append(sentence)
                    total_words += sent_words
                    if total_words >= min_words:
                        break

        result = " ".join(selected).strip()

        if enforce_minimum and len(result.split()) < min_words:
            padding = self._remove_repeated_phrases(
                self._dedupe_sentences(f"{backup_text} {title} {topic}".strip())
            )
            pad_words = padding.split()
            if pad_words:
                result_words = result.split()
                idx = 0
                while len(result_words) < min_words and len(result_words) < max_words and idx < len(pad_words):
                    result_words.append(pad_words[idx])
                    idx += 1
                result = " ".join(result_words).strip()

        result = self._remove_repeated_phrases(self._dedupe_sentences(result))
        return self._ensure_terminal_punctuation(result)

    def _style_response(
        self, 
        response: ChatResponse, 
        profile: lang_utils.TextProfile, 
        is_explicit_lang: bool = False, 
        is_database: bool = False
    ) -> ChatResponse:
        """Apply language logic and styling to the response."""
        
        # If result is from database and user didn't STRICTLY ask for a language,
        # return the original (even if it's Gujarati and query was English).
        if is_database and not is_explicit_lang:
            # For database, we skip the normal summary limits
            return response

        # For normal results (Serper/AI), we keep the word limits logic
        return response

    def _remove_repeated_phrases(self, text: str) -> str:
        if not text:
            return ""

        tokens = text.split()
        lowered = [re.sub(r"[^a-z0-9]", "", tok.lower()) for tok in tokens]

        def find_repeat(window: int) -> Optional[int]:
            if window <= 0 or len(lowered) < window * 2:
                return None
            for i in range(0, len(lowered) - window * 2 + 1):
                a = lowered[i : i + window]
                b = lowered[i + window : i + window * 2]
                if a and a == b:
                    return i
            return None

        for window in (22, 18, 14, 10, 8):
            idx = find_repeat(window)
            if idx is None:
                continue
            kept = tokens[: idx + window]
            tail = tokens[idx + window * 2 :]
            rebuilt = " ".join(kept + tail).strip()
            return rebuilt

        return text.strip()

    def _strip_noise(self, text: str) -> str:
        if not text:
            return ""

        cleaned = text
        for pattern in self._noise_patterns:
            cleaned = pattern.sub(" ", cleaned)

        # Remove common boilerplate and useless phrases from different languages
        boilerplate_patterns = [
            r"https?://\S+",
            r"\bread more at:\b.*",
            r"\bread more\b.*",
            r"\b(?:published|updated|posted|created)\s+(?:on|at)\b.*",
            r"\b(?:source|credits|image credit|byline|courtesy):\b.*",
            r"\b(?:share|tags|categories|related posts):\b.*",
            r"\b(?:cloudflare|ray id|ip address)\b",
            r"\bsubscribe to\b.*",
            r"\bwritten by\b.*",
            r"\|.*$", 
            r"\bcopyright\b.*",
            r"\ball rights reserved\b.*"
        ]
        
        for pat in boilerplate_patterns:
            cleaned = re.sub(pat, " ", cleaned, flags=re.IGNORECASE)
            
        cleaned = re.sub(r"\s+", " ", cleaned)
        return cleaned.strip()

    def _is_relevant(self, topic: str, title: str, description: str) -> bool:
        """Ensure returned items mention the interpreted topic keywords."""

        topic_tokens = {token for token in topic.lower().split() if len(token) > 2}
        if not topic_tokens:
            return True

        haystack = f"{title} {description}".lower()
        return any(token in haystack for token in topic_tokens)

    def _contains_explicit_location(self, topic: Optional[str]) -> bool:
        if not topic:
            return False

        normalized = topic.strip().lower()
        if not normalized:
            return False

        if re.search(r"\b(?:in|near|at)\s+[a-z][a-z\s\-]{2,}\b", normalized):
            return True

        if normalized in CITY_KEYWORDS or normalized in STATE_KEYWORDS:
            return True

        for key in CITY_KEYWORDS.keys():
            if key and re.search(rf"\b{re.escape(key)}\b", normalized):
                return True

        for key in STATE_KEYWORDS.keys():
            if key and re.search(rf"\b{re.escape(key)}\b", normalized):
                return True

        return False

    def _persist_conversation(self, topic: str, language: str, response: ChatResponse) -> None:
        """Disabled to prevent SQLite storage."""
        return

    def _safe_json(self, response: Response) -> dict:
        response.raise_for_status()
        try:
            data = response.json()
        except ValueError as exc:
            body_preview = (response.text or "")[:500]
            raise ValueError(f"Unexpected response format: {body_preview}") from exc

        if isinstance(data, dict):
            return data

        if isinstance(data, list):
            return {"news": data}

        raise ValueError(f"Unexpected response type: {type(data).__name__}")

    @contextmanager
    def _db_session(self):
        if not self._session_factory:
            yield None
            return

        session = self._session_factory()
        try:
            yield session
        finally:
            session.close()

    def _parse_datetime(self, value) -> Optional[datetime]:
        if value is None:
            return None

        if isinstance(value, datetime):
            return value if value.tzinfo else value.replace(tzinfo=timezone.utc)

        if isinstance(value, (int, float)):
            try:
                return datetime.fromtimestamp(value, tz=timezone.utc)
            except (OSError, OverflowError, ValueError):
                return None

        if isinstance(value, str):
            text = value.strip()
            if not text:
                return None

            iso_text = text
            if iso_text.endswith("Z"):
                iso_text = iso_text[:-1] + "+00:00"

            for candidate in (iso_text, text):
                try:
                    parsed = datetime.fromisoformat(candidate)
                    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)
                except ValueError:
                    continue
        return None

    def _is_timestamp_fresh(
        self,
        value,
        ttl_hours: int,
        *,
        allow_missing: bool,
    ) -> bool:
        if value is None:
            return allow_missing


        parsed = value
        if not isinstance(parsed, datetime):
            parsed = self._parse_datetime(parsed)
            if parsed is None:
                return allow_missing


        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        now = datetime.now(timezone.utc)
        age = now - parsed
        return age <= timedelta(hours=ttl_hours)


    def _is_time_sensitive(self, raw_query: Optional[str]) -> bool:
        if not raw_query:
            return False

        normalized = raw_query.lower()
        detected_language = lang_utils.detect_language(raw_query)

        keywords_by_lang = {
            "en": {"today","latest","now","recent","breaking","just now","current","currently","update","updates","this hour","this minute",},
            "gu": {"આજે", "તાજા", "હમણાં", "હાલ", "બ્રેકિંગ", "અપડેટ"},
            "hi": {"आज", "ताज़ा", "अभी", "हाल", "ब्रेकिंग", "अपडेट"},
            "ta": {"இன்று", "சமீபத்திய", "இப்போது", "பிரேக்கிங்", "புதுப்பிப்பு"},
            "te": {"ఈరోజు", "తాజా", "ఇప్పుడు", "బ్రేకింగ్", "నవీకరణ"},
            "kn": {"ಇಂದು", "ತಾಜಾ", "ಈಗ", "ಬ್ರೇಕಿಂಗ್", "ನವೀಕರಣ"},
            "ml": {"ഇന്ന്", "പുതിയത്", "ഇപ്പോൾ", "ബ്രേക്കിംഗ്", "പുതുക്കൽ"},
            "bn": {"আজ", "সর্বশেষ", "এখন", "ব্রেকিং", "আপডেট"},
            "mr": {"आज", "ताज्या", "आत्ता", "ब्रेकिंग", "अपडेट"},
            "pa": {"ਅੱਜ", "ਤਾਜ਼ਾ", "ਹੁਣ", "ਬ੍ਰੇਕਿੰਗ", "ਅੱਪਡੇਟ"},
            "or": {"ଆଜି", "ତାଜା", "ଏବେ", "ବ୍ରେକିଂ", "ଅପଡେଟ"},
            "as": {"আজি", "সৰ্বশেষ", "এতিয়া", "ব্ৰেকিং", "আপডেট"},
            "ur": {"آج", "تازہ", "ابھی", "بریکنگ", "اپڈیٹ"},
            "ne": {"आज", "ताजा", "अहिले", "ब्रेकिङ", "अपडेट"},
        }

        keywords = keywords_by_lang.get(detected_language) or keywords_by_lang["en"]
        return any(kw.lower() in normalized for kw in keywords)

    def _apply_time_guardrails(
        self,
        description: str,
        *,
        topic: str,
        confirmed_recent: bool,
        time_sensitive: bool,
    ) -> str:
        return description.strip()

    def _classify_intent(
        self,
        normalized_text: Optional[str],
        *,
        raw_text: Optional[str] = None,
    ) -> str:
        """Classify a query into greeting, goodbye, meta/system, or news mode."""

        candidates = (normalized_text, raw_text)

        lower = (raw_text or normalized_text or "").lower()
        identity_markers = (
            "who are you","who r you","what are you","your name","what is your name","whats your name","tell me about you","introduce yourself",
            "tame kon","tame kon chho","tame kon cho","tamaru naam","naam shu","name shu","તમે કોણ","તમે કોણ છો","તમે કોણ ચો","તમારું નામ","તમારું નામ શું","તમારું નામ શું છે",
            "aap kaun","aap kon","tum kaun","aapka naam","aap ka naam","aapka name","आप कौन","आप कौन हैं","आपका नाम","आपका नाम क्या है","तुम कौन हो",
            "neenga yaar","unga peyar","நீங்கள் யார்","உங்கள் பெயர்","உங்கள் பெயர் என்ன",
            "meeru evaru","nee peru","mee peru","nuvvu evaru","మీరు ఎవరు","నీవు ఎవరు","మీ పేరు","నీ పేరు","మీ పేరు ఏమిటి","ನೀವು ಯಾರು","ನಿನ್ನ ಹೆಸರು","ನಿಮ್ಮ ಹೆಸರು","ನಿಮ್ಮ ಹೆಸರು ಏನು",
            "ningu yaaru","nimma hesaru","ninna hesaru","നിങ്ങൾ ആരാണ്","നിങ്ങൾ ആരാ","നിന്റെ പേര്","നിങ്ങളുടെ പേര്","നിങ്ങളുടെ പേര് എന്താണ്",
            "ningal aara","ningal aaranu","ninte peru","ningalude peru","আপনি কে","আপনি কে?","তুমি কে","তোমার নাম","আপনার নাম","আপনার নাম কি",
            "apni ke","tomar naam","aapnar naam","तुम्ही कोण","तुम्ही कोण आहात","तुझे नाव","तुमचे नाव","तुमचं नाव काय",
            "tumhi kon","tumhi kon ahat","tumcha naav","ਤੁਸੀਂ ਕੌਣ","ਤੁਸੀਂ ਕੌਣ ਹੋ","ਤੁਹਾਡਾ ਨਾਮ","ਤੁਹਾਡਾ ਨਾਮ ਕੀ ਹੈ",
            "tusi kaun","tusi kaun ho","tuhada naam","ଆପଣ କିଏ","ତୁମେ କିଏ","ଆପଣଙ୍କ ନାମ","ଆପଣଙ୍କ ନାମ କଣ",
            "apana kie","tume kie","apana nka naam","আপুনি কোন","আপুনি কোন?","আপুনি কোন হয়","আপোনাৰ নাম","আপোনাৰ নাম কি",
            "apuni kon","aponar naam","تُو کون ہے","تم کون ہو","آپ کون ہیں","تمہارا نام","آپ کا نام",
            "aap kon hain","tum kon ho","tumhara naam","तपाईं को हुनुहुन्छ","तिमी को हौ","तपाईंको नाम","तपाईंको नाम के हो",
            "tapai ko hunuhunchha","timi ko hau","tapai ko naam"
        )

        if any(marker in lower for marker in identity_markers):
            return "meta"

        if any(lang_utils.is_greeting(text) for text in candidates):
            return "greeting"

        if any(lang_utils.is_goodbye(text) for text in candidates):
            return "goodbye"

        if any(lang_utils.is_meta_question(text) for text in candidates):
            return "meta"

        detected_language = lang_utils.detect_language(raw_text or normalized_text)
        base_news_markers = (
            "news",
            "latest",
            "today",
            "breaking",
            "update",
            "updates",
            "headline",
            "headlines",
            "top news",
        )
        news_markers_by_lang = {
            "gu": ("સમાચાર", "ખબર", "તાજા", "આજે", "બ્રેકિંગ", "અપડેટ", "હેડલાઇન"),
            "hi": ("समाचार", "खबर", "ताज़ा", "आज", "ब्रेकिंग", "अपडेट", "हेडलाइन्स", "सुर्खियां"),
            "ta": ("செய்தி", "செய்திகள்", "இன்று", "சமீபத்திய", "பிரேக்கிங்", "புதுப்பிப்பு"),
            "te": ("వార్త", "వార్తలు", "ఈరోజు", "తాజా", "బ్రేకింగ్", "నవీకరణ"),
            "kn": ("ಸುದ್ದಿ", "ಸುದ್ದಿಗಳು", "ಇಂದು", "ತಾಜಾ", "ಬ್ರೇಕಿಂಗ್", "ನವೀಕರಣ"),
            "ml": ("വാർത്ത", "വാർത്തകൾ", "ഇന്ന്", "പുതിയത്", "ബ്രേക്കിംഗ്", "അപ്‌ഡേറ്റ്"),
            "bn": ("খবর", "সংবাদ", "আজ", "সর্বশেষ", "ব্রেকিং", "আপডেট"),
            "mr": ("बातम्या", "समाचार", "आज", "ताज्या", "ब्रेकिंग", "अपडेट", "मुख्य बातमी"),
            "pa": ("ਖ਼ਬਰ", "ਖ਼ਬਰਾਂ", "ਖਬਰ", "ਖਬਰਾਂ", "ਅੱਜ", "ਤਾਜ਼ਾ", "ਬ੍ਰੇਕਿੰਗ", "ਅੱਪਡੇਟ"),
            "or": ("ଖବର", "ସମ୍ବାଦ", "ଆଜି", "ତାଜା", "ବ୍ରେକିଂ", "ଅପଡେଟ"),
            "as": ("খবৰ", "সংবাদ", "আজি", "সৰ্বশেষ", "ব্ৰেকিং", "আপডেট"),
            "ur": ("خبر", "خبریں", "آج", "تازہ", "بریکنگ", "اپڈیٹ"),
            "ne": ("समाचार", "खबर", "आज", "ताजा", "ब्रेकिङ", "अपडेट"),
        }

        news_markers = base_news_markers + news_markers_by_lang.get(detected_language, ())

        news_markers_lower = [m.lower() for m in news_markers]
        common_news_topics = {
            "politics",
            "sports",
            "business",
            "economy",
            "market",
            "crime",
            "technology",
            "tech",
            "health",
            "education",
            "weather",
        }
        general_markers = (
            "tv",
            "show",
            "episode",
            "season",
            "movie",
            "film",
            "cast",
            "actor",
            "actress",
            "watch",
            "stream",
            "song",
            "lyrics",
            "serial",
            "series",
        )
        if any(marker in lower for marker in general_markers):
            return "general"

        tokens = [tok for tok in re.split(r"\W+", lower) if tok]
        if not any(marker in lower for marker in news_markers_lower):
            if any(tok in common_news_topics for tok in tokens):
                return "news"
            if len(tokens) >= 3:
                return "general"

        return "news"

    def _build_greeting_response(self) -> ChatResponse:
        """Return a structured greeting without hitting external sources."""

        description = (
            "Hi there! 😊 I’m right here if you’d like to dive into today’s headlines or any "
            "story that caught your attention."
        )
        return ChatResponse(
            title="Warm greetings",
            image=None,
            description=description,
            source="system",
            url=None,
        )

    def _build_goodbye_response(self) -> ChatResponse:
        """Send users off politely without hitting external sources."""

        description = (
            "Goodbye! 👋 Drop back in anytime you want a fresh briefing or a quick news recap."
        )
        return ChatResponse(
            title="Until next time",
            image=None,
            description=description,
            source="system",
            url=None,
        )

    def _build_meta_response(self, language: str) -> ChatResponse:
        """Explain chatbot purpose when user asks meta/system questions."""

        code = (language or "").strip().lower()
        if code == "gu":
            title = "Inai News વિશે"
            description = "હું Inai News છું — ન્યૂઝ ચેટબોટ. હું તમને પૂછેલા વિષય પર તાજા અને વિશ્વસનીય સમાચારનો સાર આપું છું."
        elif code == "hi":
            title = "Inai News के बारे में"
            description = "मैं Inai News हूँ — एक न्यूज़ चैटबॉट। मैं आपके पूछे गए विषय पर ताज़ा और विश्वसनीय समाचारों का सार देता हूँ।"
        elif code == "ta":
            title = "Inai News பற்றி"
            description = "நான் Inai News — ஒரு செய்தி சாட்பாட். நீங்கள் கேட்கும் தலைப்பில் புதியவும் நம்பகமானவும் செய்திகளின் சுருக்கத்தை வழங்குகிறேன்."
        elif code == "te":
            title = "Inai News గురించి"
            description = "నేను Inai News — ఒక న్యూస్ చాట్‌బాట్. మీరు అడిగిన విషయంపై తాజా మరియు నమ్మదగిన వార్తల సారాంశాన్ని అందిస్తాను."
        elif code == "kn":
            title = "Inai News ಬಗ್ಗೆ"
            description = "ನಾನು Inai News — ಒಂದು ನ್ಯೂಸ್ ಚಾಟ್‌ಬಾಟ್. ನೀವು ಕೇಳುವ ವಿಷಯದ ಬಗ್ಗೆ ಹೊಸದು ಮತ್ತು ನಂಬಿಕಾರ್ಹ ಸುದ್ದಿಗಳ ಸಾರಾಂಶವನ್ನು ನೀಡುತ್ತೇನೆ."
        elif code == "ml":
            title = "Inai Newsനെ കുറിച്ച്"
            description = "ഞാൻ Inai News — ഒരു ന്യൂസ് ചാറ്റ്ബോട്ട്. നിങ്ങൾ ചോദിക്കുന്ന വിഷയത്തെക്കുറിച്ച് പുതിയതും വിശ്വാസ്യതയുള്ളതുമായ വാർത്തകളുടെ സംഗ്രഹം നൽകുന്നു."
        elif code == "bn":
            title = "Inai News সম্পর্কে"
            description = "আমি Inai News — একটি নিউজ চ্যাটবট। আপনি যে বিষয়ে জানতে চান, সেই বিষয়ে সাম্প্রতিক ও নির্ভরযোগ্য খবরের সংক্ষিপ্তসার দিই।"
        elif code == "mr":
            title = "Inai News बद्दल"
            description = "मी Inai News आहे — एक न्यूज चॅटबॉट. तुम्ही विचारलेल्या विषयावर ताज्या आणि विश्वासार्ह बातम्यांचा सारांश देतो."
        elif code == "pa":
            title = "Inai News ਬਾਰੇ"
            description = "ਮੈਂ Inai News ਹਾਂ — ਇੱਕ ਨਿਊਜ਼ ਚੈਟਬੋਟ। ਤੁਸੀਂ ਪੁੱਛੇ ਵਿਸ਼ੇ ਉੱਤੇ ਤਾਜ਼ਾ ਤੇ ਭਰੋਸੇਯੋਗ ਖਬਰਾਂ ਦਾ ਸਾਰ ਦਿੰਦਾ ਹਾਂ।"
        elif code == "or":
            title = "Inai News ବିଷୟରେ"
            description = "ମୁଁ Inai News — ଏକ ନ୍ୟୁଜ୍ ଚ୍ୟାଟବୋଟ୍। ଆପଣ ପଚାରିଥିବା ବିଷୟ ଉପରେ ନୂତନ ଏବଂ ଭରସାଯୋଗ୍ୟ ଖବରର ସାରାଂଶ ଦେଉଛି।"
        elif code == "as":
            title = "Inai News বিষয়ে"
            description = "মই Inai News — এটা নিউজ চেটবট। আপুনি সোধা বিষয়ত নতুন আৰু বিশ্বাসযোগ্য খবৰৰ সাৰাংশ দিওঁ।"
        elif code == "ur":
            title = "Inai News کے بارے میں"
            description = "میں Inai News ہوں — ایک نیوز چیٹ بوٹ۔ میں آپ کے پوچھے گئے موضوع پر تازہ اور قابلِ اعتماد خبروں کا خلاصہ پیش کرتا ہوں۔"
        elif code == "ne":
            title = "Inai News बारे"
            description = "म Inai News हुँ — एउटा न्यूज च्याटबट। तपाईंले सोधेको विषयमा नयाँ र विश्वसनीय समाचारको सारांश दिन्छु।"
        else:
            title = "About Inai News"
            description = "I’m Inai News — a news chatbot. I share concise, reliable updates for the topics you ask about."
        return ChatResponse(
            title=title,
            image=None,
            description=description,
            source="system",
            url=None,
        )# End of ChatbotService

if __name__ == "__main__":
    import uvicorn
    # Start the production server - this will stay running and show only API logs
    uvicorn.run("chatbot.api.chat:app", host="0.0.0.0", port=8000, reload=True)
