from pydantic import BaseModel

class StateResponse(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True
