from fastapi import APIRouter, Depends, status

from db.session import get_db
from auth.schemas.auth import SignupRequest
from auth.services.auth import signup_user

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/signup", status_code=status.HTTP_201_CREATED)
async def signup(data: SignupRequest, db = Depends(get_db)):
    result = await signup_user(db, data)

    return {
        "message": "Signup successful",
        "access_token": result["access_token"],
        "refresh_token": result["refresh_token"],
        "token_type": "bearer"
    }
