from typing import Any
from pydantic import BaseModel

class UpdateLocationRequest(BaseModel):
    state_id: Any
    city_id: Any
