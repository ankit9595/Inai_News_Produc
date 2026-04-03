from dataclasses import dataclass
from datetime import datetime

@dataclass
class Category:
    id: int
    name: str
    is_active: bool = True
    created_at: datetime | None = None
