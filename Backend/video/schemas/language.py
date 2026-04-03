from pydantic import BaseModel, Field
from typing import Optional, Any


class LanguageBase(BaseModel):
    """Base schema for Language"""
    language_name: str = Field(..., min_length=1, max_length=100, description="Language name")


class LanguageCreate(LanguageBase):
    """Schema for creating a new language"""
    pass


class LanguageResponse(LanguageBase):
    """Schema for language response"""
    id: Any

    class Config:
        from_attributes = True
        from_attributes = True
 