from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

class UserProfileResponse(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    mobile_number: Optional[str] = None
    language_name: Optional[str] = None
    state_name: Optional[str] = None
    city_name: Optional[str] = None
    user_image: Optional[str] = None
    is_active: bool = True
    is_admin: bool = False
    google_id: Optional[str] = None
    fcm_token: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    last_login: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    mobile_number: Optional[str] = None
    state_name: Optional[str] = Field(default=None, alias="state")
    city_name: Optional[str] = Field(default=None, alias="city")
    language_name: Optional[str] = Field(default=None, alias="language")
    user_image: Optional[str] = None
    fcm_token: Optional[str] = None
    
    class Config:
        populate_by_name = True  # Allows both alias and field name