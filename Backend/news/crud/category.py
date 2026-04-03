from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId

def _to_category_response(doc: dict) -> dict:
    return {
        "id": str(doc.get("_id")),
        "name": doc.get("name"),
        "is_active": bool(doc.get("isActive", doc.get("is_active", True))),
    }

async def get_all_categories(db: AsyncIOMotorDatabase):
    docs = await db["categories"].find().sort("name", 1).to_list(length=None)
    return [_to_category_response(d) for d in docs]

async def toggle_category(db: AsyncIOMotorDatabase, category_id: str):
    if not ObjectId.is_valid(category_id):
        return None

    oid = ObjectId(category_id)
    category = await db["categories"].find_one({"_id": oid})
    if not category:
        return None

    new_value = not bool(category.get("isActive", category.get("is_active", True)))
    await db["categories"].update_one(
        {"_id": oid},
        {"$set": {"isActive": new_value}},
    )
    category["isActive"] = new_value
    return _to_category_response(category)
