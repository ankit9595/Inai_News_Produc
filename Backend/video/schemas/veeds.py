from pydantic import BaseModel, Field, HttpUrl
from typing import Optional, List, Any
from datetime import datetime


class VidsBase(BaseModel):
    """Base schema for Vids"""
    language_id: Any = Field(..., description="Language ID")
    channel_name: str = Field(..., min_length=1, max_length=255, description="Channel name")
    channel_logo: Optional[str] = Field(None, description="Channel logo URL")
    content: Optional[str] = Field(None, description="Video title/description")
    video_url: str = Field(..., description="YouTube video URL")
    published_at: Optional[datetime] = Field(None, description="Video publication date")
    status: str = Field("active", description="Video status (active, deleted, private, unavailable)")
    last_checked_at: Optional[datetime] = Field(None, description="Last checked timestamp")


class VidsCreate(VidsBase):
    """Schema for creating a new vids entry"""
    pass


class VidsResponse(VidsBase):
    """Schema for vids response"""
    id: Any
    fetched_at: datetime
    type: str = "veeds"
    icon: str = "https://cdn-icons-png.flaticon.com/512/4504/4504629.png"
    like_count: int = 0
    is_liked: bool = False

    class Config:
        from_attributes = True


class VidsListResponse(BaseModel):
    """Schema for list of vids"""
    total: int
    vids: List[VidsResponse]

    class Config:
        from_attributes = True
