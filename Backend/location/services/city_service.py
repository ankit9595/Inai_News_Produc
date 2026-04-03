from motor.motor_asyncio import AsyncIOMotorDatabase

async def get_cities_by_state(db: AsyncIOMotorDatabase, state_id: int):
    return await db["cities"].find(
        {"state_id": int(state_id)},
        {"_id": 0, "id": 1, "name": 1, "state_id": 1},
    ).sort("name", 1).to_list(length=None)
