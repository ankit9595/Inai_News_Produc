from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase

from db.session import get_db
from auth.schemas.location import UpdateLocationRequest

from auth.api.dependencies import get_current_user
from auth.crud.user import update_user_location, update_user_profile
from auth.schemas.user import UserUpdate


router = APIRouter(prefix="/profile", tags=["Profile"])


@router.get("/")
async def get_profile(current_user = Depends(get_current_user)):
    return {                                    
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "email": current_user.email,
        "language_name": current_user.language_name,
        "state": current_user.state_name,
        "city": current_user.city_name
    }
    
from bson import ObjectId

@router.put("/location")
async def save_user_location(
    payload: UpdateLocationRequest,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user = Depends(get_current_user)
):
    # Try filtering by ObjectId first, fallback to numeric id if needed
    # Try filtering by ObjectId first, fallback to numeric id if needed
    try:
        state_query = {"_id": ObjectId(str(payload.state_id))}
    except:
        # If not objectId, try numeric ID
        sid = payload.state_id
        state_query = {"id": int(sid)} if isinstance(sid, int) or (isinstance(sid, str) and sid.isdigit()) else {"id": sid}
        
    try:
        city_query = {"_id": ObjectId(str(payload.city_id))}
    except:
        cid = payload.city_id
        city_query = {"id": int(cid)} if isinstance(cid, int) or (isinstance(cid, str) and cid.isdigit()) else {"id": cid}

    state = await db["states"].find_one(state_query)
    city = await db["cities"].find_one(city_query)
    
    if not state or not city:
        raise HTTPException(status_code=400, detail="Invalid state or city")

    user = await update_user_location(
        db=db,
        user_id=int(current_user.id),
        state_id=str(payload.state_id),
        city_id=str(payload.city_id),
        state_name=str(state.get("name")),
        city_name=str(city.get("name")),
    )

    return {
        "message": "Location saved successfully",
        "state_name": user.get("state_name"),
        "city_name": user.get("city_name")
    }

@router.put("/update")
async def update_profile(
    payload: UserUpdate,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user = Depends(get_current_user)
):
    update_data = payload.model_dump(exclude_unset=True, by_alias=False)
    user = await update_user_profile(
        db=db,
        user_id=int(current_user.id),
        update_data=update_data,
    )

    return {
        "message": "Profile updated successfully",
        "data": {
            "first_name": user.get("first_name"),
            "last_name": user.get("last_name"),
            "email": user.get("email"),
            "state_name": user.get("state_name"),
            "city_name": user.get("city_name"),
            "language_name": user.get("language_name")
        }
    }