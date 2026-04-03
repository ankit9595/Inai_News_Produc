from pydantic import BaseModel

class GoogleLoginSchema(BaseModel):
    token: str
