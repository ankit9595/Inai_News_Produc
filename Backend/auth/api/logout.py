from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from auth.api.dependencies import get_current_user
from db.session import get_db

router = APIRouter(prefix="/auth", tags=["Auth"])

# @router.post("/logout")
# def logout(current_user = Depends(get_current_user)):
#     return {"message": "Logout successful"}

# @router.post("/logout")
# def logout(
#     request: Request,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     # Increment token_version → invalidate all old tokens
#     current_user.token_version += 1
#     db.commit()

#     return {"message": "Logout successful"}

@router.post("/logout")
async def logout(
    current_user = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    # already logged out check
    token_version = int(current_user.get("token_version", 0))
    if token_version < 0:
        raise HTTPException(
            status_code=400,
            detail="Already logged out"
        )

    await db["users"].update_one(
        {"id": int(current_user.id)},
        {"$inc": {"token_version": 1}},
    )

    return {"message": "Logout successful"}