from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class NotificationCreate(BaseModel):
    title: str
    body: str
    user_id: int


class NotificationResponse(BaseModel):
    id: int
    title: str
    body: str
    user_id: int
    created_at: datetime
    is_read: bool = False

    class Config:
        from_attributes = True


class NotificationListResponse(BaseModel):
    notifications: list[NotificationResponse]
    total: int
