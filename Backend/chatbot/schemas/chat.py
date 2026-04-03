from __future__ import annotations
from typing import Optional
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    """Incoming payload expected by the chatbot API/service."""

    query: str = Field(..., min_length=1, description="Search keywords provided by the user.")
    language: str = Field(default="en", max_length=10, description="ISO language code.")
    session_id: Optional[str] = Field(default=None, description="Session ID for result rotation")
    user_id: Optional[str] = Field(default=None, description="User ID for personalization")


class ChatResponse(BaseModel):
    """Normalized structure returned by the chatbot."""

    title: str
    description: str
    source: str
    url: Optional[str] = None
    image: Optional[str] = None

    class Config:
        from_attributes = True
