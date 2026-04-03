from fastapi import APIRouter, Depends, status

from db.session import get_db
from auth.schemas.auth import LoginRequest
from auth.services.auth import login_user

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login", status_code=status.HTTP_200_OK)
async def login(data: LoginRequest, db = Depends(get_db)):
    result = await login_user(db, data)

    return {
        "message": "Login successful",
        "access_token": result["access_token"],
        "refresh_token": result["refresh_token"],
        "token_type": "bearer"
    }
