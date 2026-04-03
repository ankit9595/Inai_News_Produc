# from fastapi import APIRouter, Depends, Query
# from sqlalchemy.orm import Session

# from db.session import get_db
# from auth.api.dependencies import get_current_user
# from location.models.city import City

# router = APIRouter(prefix="/cities", tags=["City"])

# @router.get("/")
# def get_cities(
#     state_id: int = Query(...),
from typing import List
from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase
from db.session import get_db
from location.services.city_service import get_cities_by_state
from location.schemas.city import CityResponse

router = APIRouter()

@router.get("/cities", response_model=List[CityResponse])
async def get_cities(state_id: int, db: AsyncIOMotorDatabase = Depends(get_db)):
    return await get_cities_by_state(db, state_id)
