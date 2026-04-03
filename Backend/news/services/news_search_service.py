from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import Optional, List, Any
import asyncio
from bson import ObjectId

# Helper to serialize ObjectId
def serialize_doc(doc):
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    if isinstance(doc, dict):
        return {k: serialize_doc(v) for k, v in doc.items()}
    if isinstance(doc, ObjectId):
        return str(doc)
    return doc

async def search_news_service(
    db: AsyncIOMotorDatabase,
    keyword: str,
    language_id: Optional[int] = None,
    category_id: Optional[int] = None,
    state_id: Optional[int] = None,
    city_id: Optional[int] = None,
    limit: int = 50
):
    """
    Search news articles by keyword with optional filters.
    Searches across relevant language collections.
    """
    
    # 1. IDENTIFY COLLECTIONS TO SEARCH
    collections_to_search = []
    
    if language_id:
        # User specified a language, find its collection
        try:
            lang_query = {"id": int(language_id)}
            lang_doc = await db["languages"].find_one(lang_query)
            if lang_doc and "key" in lang_doc:
                collections_to_search.append(f"news_{lang_doc['key']}")
            else:
                 collections_to_search.append("news") # Fallback
        except:
            collections_to_search.append("news")
    else:
        # No language specified: Search ALL known languages + default
        collections_to_search.append("news") # Default
        try:
            languages = await db["languages"].find({}).to_list(length=100)
            for lang in languages:
                if "key" in lang:
                    coll_name = f"news_{lang['key']}"
                    if coll_name not in collections_to_search:
                         collections_to_search.append(coll_name)
        except Exception as e:
            print(f"Error fetching languages for search: {e}")

    # print(f"DEBUG: Searching in collections: {collections_to_search}")

    # 2. BUILD QUERY
    # smart_search: Split query into words to handle sentences like "Show me news about X"
    import re
    
    clean_keyword = keyword.strip()
    regex_pattern = re.escape(clean_keyword) # Default to exact phrase
    
    # If multiple words, switch to OR-based keyword search (basic full-text simulation)
    if " " in clean_keyword:
        words = [re.escape(w) for w in clean_keyword.split() if len(w) > 2] # Ignore 1-2 char words
        if words:
            regex_pattern = "|".join(words)
            # print(f"DEBUG: Smart search pattern: {regex_pattern}")

    search_regex = {"$regex": regex_pattern, "$options": "i"}
    
    query = {
        "$or": [
            {"title": search_regex},
            {"description": search_regex},
            {"ai_summary": search_regex},
            {"fullContent": search_regex}, 
            {"author": search_regex}
        ]
    }
    
    # Add filters
    if category_id:
        # Handle both camelCase and snake_case for categoryId
        query["$and"] = query.get("$and", [])
        query["$and"].append({
            "$or": [
                {"category_id": category_id},
                {"category_id": str(category_id)},
                {"categoryId": category_id},
                {"categoryId": str(category_id)},
                # Try ObjectId match if possible
                *([{"categoryId": ObjectId(category_id)}] if ObjectId.is_valid(category_id) else []),
                *([{"category_id": ObjectId(category_id)}] if ObjectId.is_valid(category_id) else [])
            ]
        })

    if state_id:
         query["$and"] = query.get("$and", [])
         query["$and"].append({
            "$or": [
                {"state_id": state_id},
                {"stateId": state_id},
                {"state_id": str(state_id)},
                {"stateId": str(state_id)}
            ]
        })
    
    if city_id:
         query["$and"] = query.get("$and", [])
         query["$and"].append({
             "$or": [
                {"city_id": city_id},
                {"cityId": city_id},
                {"city_id": str(city_id)},
                 {"cityId": str(city_id)}
            ]
        })

    if "$and" in query and not query["$and"]:
        del query["$and"]


    # 3. EXECUTE SEARCH IN PARALLEL
    async def search_collection(coll_name):
        try:
            # Sort by publishedAt (from screenshot) or pub_date (legacy)
            # We fetch a bit more than limit to allow for merging
            cursor = db[coll_name].find(query).sort("publishedAt", -1).limit(limit)
            return await cursor.to_list(length=limit)
        except Exception as e:
            print(f"Error searching {coll_name}: {e}")
            return []

    tasks = [search_collection(coll) for coll in collections_to_search]
    results_lists = await asyncio.gather(*tasks)
    
    # 4. AGGREGATE RESULTS
    all_results = []
    for res_list in results_lists:
        all_results.extend(res_list)
        
    # 5. SORT AGGREGATED RESULTS
    # Sort key: publishedAt desc, fallback to createdAt
    def get_sort_key(item):
        return item.get("publishedAt") or item.get("pub_date") or item.get("createdAt") or ""
        
    all_results.sort(key=get_sort_key, reverse=True)
    
    # Slice to final limit
    final_results = all_results[:limit]
    
    # 6. SERIALIZE
    final_results = serialize_doc(final_results)

    return {
        "status": "success",
        "total": len(final_results), # Total returned
        "count": len(final_results),
        "results": final_results,
        "keyword": keyword,
        "searched_collections": collections_to_search
    }
