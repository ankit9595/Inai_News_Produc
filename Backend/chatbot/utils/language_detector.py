"""
Language Intent Detection from User Queries
Query માંથી language request શોધે અને clean કરે

Features:
- Detects explicit language requests (English, Gujarati, Hindi)
- Removes language keywords from query
- Supports Gujlish and native scripts
"""

import re
from typing import Optional, Tuple
import logging

logger = logging.getLogger(__name__)

# Language request patterns (English, Gujarati, Hindi માટે)
LANGUAGE_PATTERNS = {
    "en": [
        r"\b(in english|english ma|english maa)\b",
        r"\b(give me in english|show in english|i want english)\b",
        r"\benglish\s+(ma|maa|news|samachar)\b",
        r"\b(english ni news|english news)\b",
        r"\b(mare english)\b",
    ],
    "gu": [
        r"\b(gujarati ma|gujarati maa|ગુજરાતીમાં|ગુજરાતી માં)\b",
        r"\b(in gujarati|give me gujarati)\b",
        r"\b(ગુજરાતી\s+સમાચાર|ગુજરાતી સમાચાર)\b",
        r"\b(gujarati ni news)\b",
        r"\b(mare gujarati)\b",
    ],
    "hi": [
        r"\b(hindi ma|hindi maa|हिंदी में|हिन्दी में)\b",
        r"\b(in hindi|give me hindi)\b",
        r"\b(हिंदी\s+समाचार|हिन्दी समाचार)\b",
        r"\b(hindi ni news)\b",
        r"\b(mare hindi)\b",
    ]
}

def detect_explicit_language_request(query: str) -> Optional[str]:
    """
    Query માંથી explicit language request detect કરે
    
    Examples:
    - "મારે English માં news જોઈએ" -> "en"
    - "surat news gujarati ma joie" -> "gu"
    - "give me hindi news" -> "hi"
    - "surat latest news" -> None (no explicit request)
    
    Args:
        query: User's search query
        
    Returns:
        Language code (en/gu/hi) or None if no explicit request
    """
    if not query:
        return None
    
    query_lower = query.lower()
    
    for lang_code, patterns in LANGUAGE_PATTERNS.items():
        for pattern in patterns:
            if re.search(pattern, query_lower, re.IGNORECASE):
                logger.info(f"🗣️ Detected explicit language request: {lang_code}")
                return lang_code
    
    return None

def clean_language_keywords_from_query(query: str) -> str:
    """
    Language request keywords query માંથી remove કરે
    
    Examples:
    - "surat news in english" -> "surat news"
    - "મારે gujarati ma news joie" -> "news joie"
    
    Args:
        query: Original query with language keywords
        
    Returns:
        Cleaned query without language keywords
    """
    if not query:
        return ""
    
    # બધા language keywords
    keywords_to_remove = [
        # English
        "in english", "english ma", "english maa", "english news",
        "give me in english", "show in english", "i want english",
        "mare english", "english ni",
        
        # Gujarati  
        "in gujarati", "gujarati ma", "gujarati maa", "ગુજરાતીમાં", "ગુજરાતી માં",
        "ગુજરાતી સમાચાર", "gujarati news", "mare gujarati", "gujarati ni",
        
        # Hindi
        "in hindi", "hindi ma", "hindi maa", "हिंदी में", "हिन्दी में",
        "हिंदी समाचार", "हिन्दी समाचार", "hindi news", "mare hindi", "hindi ni"
    ]
    
    cleaned = query
    for keyword in keywords_to_remove:
        # Case-insensitive replacement
        cleaned = re.sub(
            r"\b" + re.escape(keyword) + r"\b",
            "",
            cleaned,
            flags=re.IGNORECASE
        )
    
    # Extra spaces clean કરવા
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    
    return cleaned

def process_query_with_language_detection(query: str) -> Tuple[str, Optional[str]]:
    """
    Query process કરે અને language detect કરે
    
    Args:
        query: Original user query
        
    Returns:
        Tuple of (cleaned_query, detected_language)
    
    Examples:
    >>> process_query_with_language_detection("surat news in english")
    ("surat news", "en")
    
    >>> process_query_with_language_detection("surat latest news")
    ("surat latest news", None)
    """
    detected_lang = detect_explicit_language_request(query)
    cleaned_query = clean_language_keywords_from_query(query)
    
    # જો cleaning પછી ખાલી થઈ જાય તો original query return કરો
    if not cleaned_query or cleaned_query.strip() == "":
        cleaned_query = query
    
    if detected_lang:
        logger.info(f"✅ Processed query: '{query}' -> '{cleaned_query}' [lang: {detected_lang}]")
    
    return cleaned_query, detected_lang
