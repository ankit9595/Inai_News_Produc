from __future__ import annotations
from typing import Iterable, Optional
import re

from sqlalchemy import or_
from sqlalchemy.orm import Session
from chatbot.models.conversation import Conversation, NewsArticle

def create_conversation(
    db: Session,
    *,
    query: str,
    reply: str,
    language: str = "en",
) -> Conversation:
    """Persist a conversation exchange for future reuse."""

    record = Conversation(query=query, reply=reply, language=language)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def get_latest_conversation(
    db: Session,
    *,
    query: str,
    language: Optional[str] = None,
) -> Optional[Conversation]:
    """Fetch the most recent reply for the exact query (and optional language)."""

    q = db.query(Conversation).filter(Conversation.query == query)
    if language:
        q = q.filter(Conversation.language == language)

    return q.order_by(Conversation.created_at.desc()).first()


def list_recent_conversations(db: Session, *, limit: int = 10) -> Iterable[Conversation]:
    """Return a small slice of recent interactions for analytics/debugging."""

    limit = max(1, min(limit, 50))
    return (
        db.query(Conversation)
        .order_by(Conversation.created_at.desc())
        .limit(limit)
        .all()
    )


def search_news(
    db: Session,
    *,
    q: str,
    language_id: int,
    limit: int = 20,
) -> list[NewsArticle]:
    text = (q or "").strip()
    if not text:
        return []

    tokens = [tok for tok in re.split(r"\W+", text.lower()) if tok]
    tokens = [tok for tok in re.split(r"\W+", text.lower()) if tok]
    
    # Filter out very short tokens and common noise words that dilute results
    noise_words = {"the", "and", "is", "in", "at", "on", "of", "to", "for", "news", "update", "updates", "latest", "breaking"}
    tokens = [t for t in tokens if len(t) >= 4 and t not in noise_words]
    
    # Fallback: if all tokens were filtered (e.g. query was just "news" or "latest news"),
    # allow "news" but it likely won't be specific.
    if not tokens:
        tokens = [tok for tok in re.split(r"\W+", text.lower()) if tok and len(tok) >= 3]
    
    if not tokens:
        return []

    query = db.query(NewsArticle).filter(NewsArticle.language_id == language_id)

    clauses = []
    for tok in tokens[:8]:
        like = f"%{tok}%"
        clauses.append(
            (NewsArticle.clean_title.like(like))
            | (NewsArticle.original_title.like(like))
            | (NewsArticle.ai_description.like(like))
            | (NewsArticle.original_description.like(like))
        )

    if clauses:
        query = query.filter(or_(*clauses))

    limit = max(1, min(limit, 50))
    return query.order_by(NewsArticle.created_at.desc()).limit(limit).all()


def search_news_smart(
    db: Session,
    *,
    query_groups: list[list[str]],
    language_id: int,
    limit: int = 20,
) -> list[NewsArticle]:
    """
    Advanced search with (Group1 OR Group1_Var) AND (Group2 OR Group2_Var) logic.
    Used for cross-lingual accurate search (e.g. Surat=sarat OR surat AND Crime=crime OR guno).
    """
    if not query_groups:
        return []

    base_query = db.query(NewsArticle).filter(NewsArticle.language_id == language_id)

    # For each CONCEPT (Group), at least one term must match (AND logic across groups)
    for group in query_groups:
        if not group:
            continue
            
        group_clauses = []
        for term in group:
            # Skip very short terms in smart search to reduce noise
            if len(term) < 2:
                continue
                
            like = f"%{term}%"
            # Prioritize Title matches? For filtering it's the same, 
            # Ranking happens usually in application code or via specialized SQL, 
            # but simple filtering is a good start.
            group_clauses.append(NewsArticle.clean_title.like(like))
            group_clauses.append(NewsArticle.original_title.like(like))
            group_clauses.append(NewsArticle.ai_description.like(like))
            group_clauses.append(NewsArticle.original_description.like(like))
        
        if group_clauses:
            base_query = base_query.filter(or_(*group_clauses))

    limit = max(1, min(limit, 50))
    return base_query.order_by(NewsArticle.created_at.desc()).limit(limit).all()
