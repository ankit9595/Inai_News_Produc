from pydantic import BaseModel
from datetime import datetime

class NewsResponse(BaseModel):
    id: int
    original_title: str
    clean_title: str | None
    ai_short_description: str | None
    images_url: str | None
    news_link: str | None
    language_id: int
    pub_date: datetime | None

    class Config:
        from_attributes = True
