from dataclasses import dataclass
from datetime import datetime
from typing import Optional

@dataclass
class News:
    id: int
    pub_date: Optional[datetime] = None
    fetch_date: Optional[datetime] = None
    channel_id: Optional[int] = None
    language_id: Optional[int] = None
    category_id: Optional[int] = None
    state_id: Optional[int] = None
    city_id: Optional[int] = None
    original_title: str = ""
    clean_title: Optional[str] = None
    original_description: Optional[str] = None
    ai_description: Optional[str] = None
    ai_short_description: Optional[str] = None
    images_url: Optional[str] = None
    news_link: Optional[str] = None
