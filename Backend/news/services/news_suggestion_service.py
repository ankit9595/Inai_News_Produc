from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase


def serialize_doc(doc):
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    if isinstance(doc, dict):
        return {k: serialize_doc(v) for k, v in doc.items()}
    if isinstance(doc, ObjectId):
        return str(doc)
    return doc

async def get_news_suggestions_service(
    db: AsyncIOMotorDatabase,
    news_id: str,
    limit: int = 6,
    language_id: int = None  # Optional language override
):
    # 1️⃣ RESOLVE COLLECTION
    # Default is "news" unless language_id tells us otherwise
    collection_name = "news"
    
    if language_id:
        try:
            lang_query = {"id": int(language_id)}
            lang_doc = await db["languages"].find_one(lang_query)
            if lang_doc and "key" in lang_doc:
                collection_name = f"news_{lang_doc['key']}"
        except Exception as e:
            print(f"Error resolving language collection: {e}")

    # print(f"DEBUG: Initial target collection: {collection_name}")

    # 2️⃣ Get current news (with Auto-Discovery across language collections)
    current_news = None

    async def fetch_news(coll, nid):
        # Try ObjectId
        try:
            return await db[coll].find_one({"_id": ObjectId(nid)})
        except:
            pass
        # Try Numeric ID
        if str(nid).isdigit():
             return await db[coll].find_one({"id": int(nid)})
        return None

    # Try primary collection first
    current_news = await fetch_news(collection_name, news_id)

    # If Not Found AND Language was NOT specified, try searching all language collections
    if not current_news and not language_id:
        # print("DEBUG: News not found in default 'news', searching all language collections...")
        languages = await db["languages"].find({}).to_list(length=20)
        for lang in languages:
            key = lang.get("key") 
            if key:
                temp_coll = f"news_{key}"
                if temp_coll == collection_name: continue
                
                found_doc = await fetch_news(temp_coll, news_id)
                if found_doc:
                    current_news = found_doc
                    collection_name = temp_coll
                    # print(f"DEBUG: Found news {news_id} in {collection_name}")
                    break

    if not current_news:
        # print(f"DEBUG: News not found in {collection_name} or any other collection.")
        return []

    # 3️⃣ Build suggestion query
    # Exclude current news
    query = {"_id": {"$ne": current_news["_id"]}}
    
    # Match Category (Handle Schema Variations: categoryId vs category_id)
    cat_val = current_news.get("category_id") or current_news.get("categoryId")
    
    if cat_val:
        # Build list of possible values (Original, Int, String, ObjectId)
        cat_search_values = [cat_val]
        
        try:
            if isinstance(cat_val, str) and cat_val.isdigit():
                 cat_search_values.append(int(cat_val))
            elif isinstance(cat_val, int):
                 cat_search_values.append(str(cat_val))
                 
            if ObjectId.is_valid(cat_val):
                cat_search_values.append(ObjectId(cat_val))
                cat_search_values.append(str(cat_val))
        except:
            pass
            
        # Remove duplicates
        cat_search_values = list(set([x for x in cat_search_values if x is not None]))
        
        # Query both possible field names
        query["$or"] = [
            {"category_id": {"$in": cat_search_values}},
            {"categoryId": {"$in": cat_search_values}}
        ]

    # Match Language (Param > Article Language)
    target_lang_id = language_id if language_id else current_news.get("language_id")
    if target_lang_id:
        query["language_id"] = int(target_lang_id)
        
    # Optional: State Match
    if current_news.get("state_id"):
        query["state_id"] = current_news["state_id"]
    elif current_news.get("stateId"):
        query["stateId"] = current_news["stateId"]

    # Execute Query
    # Prefer newer news
    cursor = db[collection_name].find(query).sort("publishedAt", -1).limit(limit) 
    
    suggestions = await cursor.to_list(length=limit)
    
    # FALLBACK: If no related news found (strict category match), fetch latest news in same collection
    if not suggestions:
        # print("DEBUG: No suggestions by category, attempting fallback to latest in collection.")
        fallback_query = {
            "_id": {"$ne": current_news["_id"]},
        }
        # Only filter by language_id if we actually have one. 
        # Otherwise assume collection is sufficient context.
        if target_lang_id:
             fallback_query["language_id"] = int(target_lang_id)

        # Try to find by language only/latest
        cursor = db[collection_name].find(fallback_query).sort("publishedAt", -1).limit(limit)
        suggestions = await cursor.to_list(length=limit)

    return serialize_doc(suggestions)
