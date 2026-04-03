from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field

class NewsDTO(BaseModel):
    """
    Data Transfer Object for News Article response.
    """
    id: str = Field(..., alias="_id")
    title: str
    description: str
    fullContent: str
    images: List[str]
    sourceLink: str
    publishedAt: datetime
    languageCode: str
    categoryId: Optional[str] = None
    categorySlug: Optional[str] = None
    categoryName: Optional[str] = None
    isAIEnhanced: bool
    stateId: Optional[str] = None
    cityId: Optional[str] = None

    class Config:
        populate_by_name = True

class NewsResponse(BaseModel):
    """
    Paginated response for news.
    """
    data: List[NewsDTO]
    total: int
    page: int
    limit: int
    hasMore: bool

class CategoryStatsDTO(BaseModel):
    """
    Category statistics with news count.
    """
    slug: str
    name: str
    count: int
    icon: Optional[str] = None

class NewsStatsResponse(BaseModel):
    """
    News statistics by category for a language.
    """
    languageCode: str
    categories: List[CategoryStatsDTO]
    total: int

class CategoryDTO(BaseModel):
    """
    Category information.
    """
    id: str = Field(..., alias="_id")
    name: str
    slug: str
    icon: Optional[str] = None
    supportedLanguages: Optional[List[str]] = None
    
    class Config:
        populate_by_name = True

class CategoriesResponse(BaseModel):
    """
    List of categories.
    """
    categories: List[CategoryDTO]
    total: int

class RSSFetchRequest(BaseModel):
    """
    Request model for triggering RSS fetch.
    """
    full_fetch: bool = False
    target_language: Optional[str] = None 
