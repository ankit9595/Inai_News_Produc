from __future__ import annotations

from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class MongoBaseModel(BaseModel):
    model_config = ConfigDict(extra="allow", populate_by_name=True)

    id: Optional[str] = Field(default=None, alias="_id")


class Category(MongoBaseModel):
    name: Optional[str] = None
    isActive: Optional[bool] = None


class Language(MongoBaseModel):
    code: Optional[str] = None
    name: Optional[str] = None
    isActive: Optional[bool] = None


class CategoryLink(MongoBaseModel):
    categoryId: Optional[str] = None
    languageCode: Optional[str] = None
    url: Optional[str] = None
    isActive: Optional[bool] = None


class RSSLinkResponse(BaseModel):
    category: Optional[str] = None
    language: Optional[str] = None
    links: List[Dict[str, Any]]
    total: int


class CategoryListResponse(BaseModel):
    categories: List[Dict[str, Any]]
    total: int
