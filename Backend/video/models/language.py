from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
# from sqlalchemy.ext.declarative import declarative_base

from db.base import Base

# Base = declarative_base()


class Language(Base):
    """
    Language model to store different languages for video categorization
    """
    __tablename__ = "languages"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    language_name = Column(String(100), unique=True, nullable=False, index=True)
    
    # Relationships
    videos = relationship("Video", back_populates="language", cascade="all, delete-orphan")
    vids = relationship("Vids", back_populates="language", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Language(id={self.id}, name='{self.language_name}')>"

    def to_dict(self):
        return {
            "id": self.id,
            "language_name": self.language_name
        }

    @classmethod
    def from_dict(cls, data: dict):
        return cls(**{k: v for k, v in data.items() if k in cls.__table__.columns.keys()})
