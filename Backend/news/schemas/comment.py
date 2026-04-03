from pydantic import BaseModel
from datetime import datetime

class CommentCreate(BaseModel):
    news_id: str | int
    user_comment: str

class CommentResponse(BaseModel):
    id: int
    user_name: str
    user_comment: str
    created_at: datetime

    class Config:
        from_attributes = True
