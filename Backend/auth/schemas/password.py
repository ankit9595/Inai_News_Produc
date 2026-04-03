from pydantic import BaseModel, Field, model_validator
from fastapi import HTTPException, status

class ChangePasswordRequest(BaseModel):
    old_password: str = Field(..., min_length=6)
    new_password: str = Field(..., min_length=6)
    confirm_password: str = Field(..., min_length=6)

    @model_validator(mode="after")
    def validate_confirm_password(self):
        if self.new_password != self.confirm_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Confirm password is incorrect"
            )
        return self
