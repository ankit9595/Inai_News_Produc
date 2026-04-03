from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase

from db.session import get_db
from auth.api.dependencies import get_current_user
from auth.schemas.password import ChangePasswordRequest
from auth.services.user import change_password_service

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/change-password")
async def change_password(
    data: ChangePasswordRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user = Depends(get_current_user)
):
    success, message = await change_password_service(
        db=db,
        user_id=int(current_user.id),
        old_password=data.old_password,
        new_password=data.new_password,
    )

    if not success:
        raise HTTPException(status_code=400, detail=message)

    return {"message": message}
