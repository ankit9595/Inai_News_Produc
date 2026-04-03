from dataclasses import dataclass
from datetime import datetime

@dataclass
class Comment:
    id: int
    user_name: str
    user_comment: str
    comment_date: datetime | None = None
