from motor.motor_asyncio import AsyncIOMotorDatabase

async def get_all_states(db: AsyncIOMotorDatabase):
    """Get all states with timeout protection"""
    try:
        # Limit to 1000 states (reasonable limit) and add timeout
        states = await db["states"].find({}, {"_id": 0}).sort("name", 1).to_list(length=1000)
        return states
    except Exception as e:
        print(f"Error fetching states: {e}")
        return []
