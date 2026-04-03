from dataclasses import dataclass
from datetime import datetime
from typing import Optional


@dataclass
class Notification:
    id: int
    title: str
    body: str
    user_id: int
    created_at: Optional[datetime] = None
