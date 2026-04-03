from pydantic import BaseModel, Field, HttpUrl
from typing import Optional, List, Any
from datetime import datetime


class VideoBase(BaseModel):
    """Base schema for Video"""
    language_id: Any = Field(..., description="Language ID")
    channel_name: str = Field(..., min_length=1, max_length=255, description="Channel name")
    channel_logo: Optional[str] = Field(None, description="Channel logo URL")
    content: Optional[str] = Field(None, description="Video title/description")
    video_url: str = Field(..., description="YouTube video URL")
    published_at: Optional[datetime] = Field(None, description="Video publication date")
    status: str = Field("active", description="Video status (active, deleted, private, unavailable)")
    last_checked_at: Optional[datetime] = Field(None, description="Last checked timestamp")


class VideoCreate(VideoBase):
    """Schema for creating a new video"""
    pass


class VideoResponse(VideoBase):
    """Schema for video response"""
    id: Any
    fetched_at: datetime
    type: str = "video"
    icon: str = "https://cdn-icons-png.flaticon.com/512/2965/2965250.png"

    class Config:
        from_attributes = True


class VideoListResponse(BaseModel):
    """Schema for list of videos"""
    total: int
    videos: List[VideoResponse]

    class Config:
        from_attributes = True
