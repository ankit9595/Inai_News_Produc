from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, HttpUrl

class CategoryLinkDB(BaseModel):
    """
    Represents a category link document in MongoDB (category_links collection).
    """
    id: str = Field(alias="_id")
    categoryId: str
    categoryName: str
    categorySlug: str
    languageCode: str
    stateId: Optional[str] = None
    cityId: Optional[str] = None
    link: str
    isActive: bool
    createdAt: datetime
    updatedAt: datetime

    class Config:
        populate_by_name = True

class NewsArticleDB(BaseModel):
    """
    Represents a stored news article in dynamic collections (news_{lang}).
    """
    languageCode: str
    categoryId: str
    stateId: Optional[str] = None
    cityId: Optional[str] = None
    title: str
    description: str
    fullContent: str
    images: List[str] = []
    sourceLink: str
    publishedAt: datetime
    isAIEnhanced: bool = False
    createdAt: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
