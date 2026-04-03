from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from .language import Base


class Video(Base):
    """
    Video model to store videos with duration > 30 seconds
    """
    __tablename__ = "videos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    fetched_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    published_at = Column(DateTime, nullable=True, index=True)
    language_id = Column(Integer, ForeignKey("languages.id", ondelete="CASCADE"), nullable=False, index=True)
    channel_name = Column(String(255), nullable=False)
    channel_logo = Column(Text, nullable=True)
    content = Column(Text, nullable=True)  # Video title/description
    video_url = Column(Text, nullable=False, unique=True)
    status = Column(String(50), default="active", nullable=False) # active, deleted, private, unavailable
    last_checked_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationship
    language = relationship("Language", back_populates="videos")

    def __repr__(self):
        return f"<Video(id={self.id}, channel='{self.channel_name}', language_id={self.language_id})>"
