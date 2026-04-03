from dataclasses import dataclass, field
from typing import Optional
from datetime import datetime


@dataclass
class User:
    # Primary
    id: int
    first_name: str
    last_name: str
    email: str
    password: str
    
    # Status Fields
    is_active: bool = True
    is_admin: bool = False
    
    # Personal Info
    mobile_number: Optional[str] = None
    user_image: Optional[str] = None
    
    # Language & Location
    language_name: Optional[str] = None
    state_name: Optional[str] = None
    city_name: Optional[str] = None
    state_id: Optional[int] = None
    city_id: Optional[int] = None
    
    # Auth Fields
    token_version: int = 1
    google_id: Optional[str] = None
    fcm_token: Optional[str] = None
    
    # Timestamps
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    last_login: Optional[datetime] = None