# from fastapi import APIRouter, Depends, Query
# from sqlalchemy.orm import Session
from typing import Any
import re
from fastapi import APIRouter, Depends, HTTPException, Request, Query
from motor.motor_asyncio import AsyncIOMotorDatabase

from db.session import get_db
from auth.api.dependencies import get_current_user, get_optional_current_user
from news.crud.crud_news import NewsCRUD

router = APIRouter()


# ======================================================
# 🔹 GET NEWS (by USER SAVED LANGUAGE OR language_id)
# ======================================================
from bson import ObjectId

@router.get("/languages")
async def get_all_languages():
    """
    Get all available languages.
    """
    return await NewsCRUD.get_languages()

def serialize_doc(doc):
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    if isinstance(doc, dict):
        return {k: serialize_doc(v) for k, v in doc.items()}
    if isinstance(doc, ObjectId):
        return str(doc)
    return doc

@router.get("/")
async def get_news(
    request: Request,
    language_id: Any = Query(None),
    category_id: Any = Query(None),
    state: Any = Query(None),
    city: Any = Query(None),
    skip: int = Query(0),
    limit: int = Query(30),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user = Depends(get_optional_current_user)
):
    # print(f"DEBUG: get_news hit with language_id={language_id}, category_id={category_id}")
    """
    Get news articles with pagination and filtering.
    """
    lang_name = None
    lang_key = None
    
    # 1️⃣ Language Selection
    target_lang_query = None
    if language_id:
        try:
            if isinstance(language_id, str) and len(language_id) == 24:
                target_lang_query = {"_id": ObjectId(language_id)}
            else:
                target_lang_query = {"id": int(language_id)}
        except:
            target_lang_query = {"name": {"$regex": f"^{re.escape(str(language_id))}$", "$options": "i"}}
    elif current_user:
        user_lang = current_user.get("language_name")
        if user_lang:
            target_lang_query = {"name": {"$regex": f"^{re.escape(user_lang)}$", "$options": "i"}}

    if not target_lang_query:
        # Default to English if nothing found
        target_lang_query = {"id": 1}

    lang = await db["languages"].find_one(target_lang_query)
    if not lang and "name" not in target_lang_query:
         # One last try by name
         lang = await db["languages"].find_one({"name": {"$regex": f"^{re.escape(str(language_id))}$", "$options": "i"}})
    
    if not lang:
        raise HTTPException(status_code=404, detail="Language not found")
        
    lang_name = lang.get("name")
    lang_key = lang.get("key")
    collection_name = f"news_{lang_key}"

    # 2️⃣ Query Building
    query = {}
    
    # Category Filter
    # Top News (ID 1) usually means "show me everything" or "most important"
    actual_category_id = category_id or request.query_params.get("category_id")
    if actual_category_id and str(actual_category_id) != "1":
        try:
            cat_list = [
                'Top News', 'State', 'Local / City', 'Entertainment', 'India / National',
                'International', 'Originals / Technology', 'Business', 'Share Marketing',
                'IT & AI News', 'Career', 'Job', 'Sports', 'Cricket', 'Magazine',
                'History', 'Lifestyle', 'Health', 'Weather', 'Education', 'Politics',
                'Spiritual', 'Utility', 'Astrology', 'Festival', 'Crime', 'Agriculture', 'Celebrities'
            ]
            idx = int(actual_category_id) - 1
            if 0 <= idx < len(cat_list):
                cat_name = cat_list[idx]
                target_cat = await db["categories"].find_one({"name": cat_name})
                if target_cat:
                    cat_oid = target_cat["_id"]
                    # Match both string and ObjectId versions
                    query["categoryId"] = {"$in": [cat_oid, str(cat_oid)]}
        except Exception as e:
            # print(f"Category filter error: {e}")
            pass

    # Location Filters (Optional)
    state_val = state or request.query_params.get("state_id") or request.query_params.get("state")
    if state_val:
        # Try to resolve state name to ID if it's not a digit or ObjectId string
        if isinstance(state_val, str) and not state_val.isdigit() and len(state_val) != 24:
            state_doc = await db.states.find_one({"$or": [
                {"name": {"$regex": f"^{state_val}$", "$options": "i"}},
                {"state_name": {"$regex": f"^{state_val}$", "$options": "i"}}
            ]})
            if state_doc:
                state_val = str(state_doc["_id"])

        query["stateId"] = {"$in": [state_val, str(state_val)]}
        if str(state_val).isdigit():
            query["stateId"]["$in"].append(int(state_val))
        try:
            if isinstance(state_val, str) and len(state_val) == 24:
                query["stateId"]["$in"].append(ObjectId(state_val))
        except:
            pass

    city_val = city or request.query_params.get("city_id") or request.query_params.get("city")
    if city_val:
        city_found = False
        is_actually_state = False
        final_state_id_from_city = None

        # Try to resolve city name to ID if it's not a digit or ObjectId string
        if isinstance(city_val, str) and not city_val.isdigit() and len(city_val) != 24:
            city_doc = await db.cities.find_one({"$or": [
                {"name": {"$regex": f"^{city_val}$", "$options": "i"}},
                {"city_name": {"$regex": f"^{city_val}$", "$options": "i"}}
            ]})
            if city_doc:
                city_val = str(city_doc["_id"])
                city_found = True
            else:
                # 🔹 Special Case: User passed a State name as City (e.g. "Gujarat")
                # Check if it matches a state
                state_match = await db.states.find_one({"$or": [
                    {"name": {"$regex": f"^{city_val}$", "$options": "i"}},
                    {"state_name": {"$regex": f"^{city_val}$", "$options": "i"}}
                ]})
                if state_match:
                    # print(f"DEBUG: '{city_val}' passed as City is actually State '{state_match['name']}'")
                    is_actually_state = True
                    final_state_id_from_city = str(state_match["_id"])

        # If it was identified as a state, apply State Filter INSTEAD of City Filter
        if is_actually_state and final_state_id_from_city:
             query["stateId"] = {"$in": [final_state_id_from_city, str(final_state_id_from_city)]}
             # Add ObjectId variant if possible regex check above passed
             try:
                 query["stateId"]["$in"].append(ObjectId(final_state_id_from_city))
             except:
                 pass
        else:
            # Standard City Filter
            query["cityId"] = {"$in": [city_val, str(city_val)]}
            if str(city_val).isdigit():
                query["cityId"]["$in"].append(int(city_val))
            try:
                if isinstance(city_val, str) and len(city_val) == 24:
                    query["cityId"]["$in"].append(ObjectId(city_val))
            except:
                pass

    # 3️⃣ Fetch Data
    # print(f"DEBUG: Query = {query}")
    # print(f"DEBUG: Collection = {collection_name}")
    
    total_count = await db[collection_name].count_documents(query)
    # print(f"DEBUG: Total count = {total_count}")
    
    cursor = db[collection_name].find(query).sort("publishedAt", -1).skip(skip).limit(limit)
    news_list = await cursor.to_list(length=limit)
    
    # print(f"DEBUG: Returned {len(news_list)} items")

    return {
        "status": "success",
        "language": lang_name,
        "total": total_count,
        "count": len(news_list),
        "news": serialize_doc(news_list)
    }


# ======================================================
# 🔹 GET NEWS BY CATEGORY (USER LANGUAGE)
# ======================================================
@router.get("/by-category/{category_id}")
async def get_news_by_category(
    category_id: int,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user = Depends(get_current_user)
):
    # 1️⃣ Check user language
    if not current_user.language_name:
        raise HTTPException(
            status_code=400,
            detail="User language not set"
        )

    lang = await db["languages"].find_one(
        {"name": {"$regex": f"^{re.escape(current_user.language_name)}$", "$options": "i"}},
        {"_id": 0},
    )

    if not lang:
        raise HTTPException(status_code=404, detail="Language not found")

    # Look up category by name using the same logic as get_news
    cat_list = [
        'Top News', 'State', 'Local / City', 'Entertainment', 'India / National',
        'International', 'Originals / Technology', 'Business', 'Share Marketing',
        'IT & AI News', 'Career', 'Job', 'Sports', 'Cricket', 'Magazine',
        'History', 'Lifestyle', 'Health', 'Weather', 'Education', 'Politics',
        'Spiritual', 'Utility', 'Astrology', 'Festival', 'Crime', 'Agriculture', 'Celebrities'
    ]
    
    cat_name = None
    try:
        idx = int(category_id) - 1
        if 0 <= idx < len(cat_list):
            cat_name = cat_list[idx]
    except:
        pass

    if not cat_name:
        raise HTTPException(status_code=404, detail="Category not found in index")

    category = await db["categories"].find_one({"name": cat_name})
    if not category:
        # Fallback to direct ID match if it exists
        category = await db["categories"].find_one({"id": int(category_id)})
    
    if not category:
        raise HTTPException(status_code=403, detail="Category disabled or not found")

    lang_key = lang.get("key")
    collection_name = f"news_{lang_key}"

    # Query for both field names to be safe
    news_list = await db[collection_name].find(
        {"$or": [
            {"category_id": int(category_id)},
            {"categoryId": category_id}, # Could be ObjectID or string
            {"categoryId": str(category["_id"])},
            {"categoryId": category["_id"]}
        ]}
    ).sort("pub_date", -1).to_list(length=limit if 'limit' in locals() else 50)

    return {
        "status": "success",
        "category": category.get("name"),
        "language": current_user.language_name,
        "total": len(news_list),
        "news": serialize_doc(news_list)
    }