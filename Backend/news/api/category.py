from fastapi import APIRouter, Depends, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import Optional, Any
import re

from db.session import get_db
from news.crud.category import get_all_categories, toggle_category
from news.schemas.category import CategoryResponse

router = APIRouter(tags=["Categories"])


def serialize_doc(doc):
    """Serialize MongoDB document"""
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    if isinstance(doc, dict):
        from bson import ObjectId
        return {k: (str(v) if isinstance(v, ObjectId) else serialize_doc(v)) for k, v in doc.items()}
    return doc


@router.get("/", response_model=list[CategoryResponse])
async def list_categories(db: AsyncIOMotorDatabase = Depends(get_db)):
    return await get_all_categories(db)


@router.get("/with-data")
async def get_categories_with_data(
    language_id: Any = Query(None, description="Language ID or name"),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Get categories that have news articles for the specified language.
    Only returns categories with actual data in the language-specific news collection.
    """
    # 1️⃣ Resolve language
    lang = None
    if language_id:
        try:
            # Try as numeric ID
            lang = await db["languages"].find_one({"id": int(language_id)})
        except:
            # Try as name
            lang = await db["languages"].find_one({
                "name": {"$regex": f"^{re.escape(str(language_id))}$", "$options": "i"}
            })
    
    if not lang:
        # Default to English
        lang = await db["languages"].find_one({"id": 1})
    
    if not lang:
        raise HTTPException(status_code=404, detail="Language not found")
    
    lang_key = lang.get("key")
    collection_name = f"news_{lang_key}"
    
    # 2️⃣ Get unique categoryIds from news collection
    try:
        # Get distinct categoryIds from the news collection
        category_ids = await db[collection_name].distinct("categoryId")
        
        if not category_ids:
            return {
                "language": lang.get("name"),
                "language_key": lang_key,
                "categories": []
            }
        
        # 3️⃣ Get category details for those IDs and count news per category
        categories_with_data = []
        
        for cat_id in category_ids:
            # Get category document
            category = await db["categories"].find_one({"_id": cat_id})
            
            if category and category.get("isActive", True):
                # Count news in this category
                count = await db[collection_name].count_documents({"categoryId": cat_id})
                
                if count > 0:
                    categories_with_data.append({
                        **serialize_doc(category),
                        "news_count": count
                    })
        
        # Sort by name
        categories_with_data.sort(key=lambda x: x.get("name", ""))
        
        return {
            "language": lang.get("name"),
            "language_key": lang_key,
            "total_categories": len(categories_with_data),
            "categories": categories_with_data
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error fetching categories: {str(e)}"
        )


@router.put("/{category_id}/toggle", response_model=CategoryResponse)
async def toggle(category_id: str, db: AsyncIOMotorDatabase = Depends(get_db)):
    category = await toggle_category(db, category_id)

    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    return category
