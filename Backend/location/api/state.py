# from fastapi import APIRouter, Depends
# from sqlalchemy.orm import Session

# from db.session import get_db
# from auth.api.dependencies import get_current_user
# from location.models.state import State

# router = APIRouter(prefix="/states", tags=["State"])

# @router.get("/")
# def get_states(
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     return db.query(State).order_by(State.name).all()


from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase
from db.session import get_db
from location.services.state_service import get_all_states

router = APIRouter()

@router.get("/states")
async def get_states(db: AsyncIOMotorDatabase = Depends(get_db)):
    return await get_all_states(db)
