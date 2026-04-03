from pydantic import BaseModel

class CategoryResponse(BaseModel):
    id: str
    name: str
    is_active: bool

    class Config:
        from_attributes = True
