from sqlalchemy import Column, DateTime, Integer, String, Text
from sqlalchemy.sql import func
from .base import Base

class Conversation(Base):
    __tablename__ = "chatbot_conversations"

    id = Column(Integer, primary_key=True, index=True)
    query = Column(Text, nullable=False)
    reply = Column(Text, nullable=False)
    language = Column(String(10), default="en")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class NewsArticle(Base):
    __tablename__ = "news_articles"

    id = Column(Integer, primary_key=True, index=True)
    language_id = Column(Integer, nullable=False, index=True)

    clean_title = Column(Text, nullable=False)
    original_title = Column(Text, nullable=True)

    ai_description = Column(Text, nullable=True)
    ai_short_description = Column(Text, nullable=True)
    original_description = Column(Text, nullable=True)

    news_link = Column(Text, nullable=True)
    image_url = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
