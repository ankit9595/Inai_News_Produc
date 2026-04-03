from typing import List, Optional
from datetime import datetime
from db.session import get_database
from news.models.news_model import CategoryLinkDB, NewsArticleDB
import pymongo
from bson import ObjectId

class NewsCRUD:
    @staticmethod
    async def get_active_category_links() -> List[CategoryLinkDB]:
        db = get_database()
        cursor = db.category_links.find({"isActive": True})
        links = []
        async for doc in cursor:
            if "_id" in doc:
                doc["_id"] = str(doc["_id"])
            if "categoryId" in doc:
                doc["categoryId"] = str(doc["categoryId"])
            if "stateId" in doc and doc["stateId"]:
                 doc["stateId"] = str(doc["stateId"])
            if "cityId" in doc and doc["cityId"]:
                 doc["cityId"] = str(doc["cityId"])
            links.append(CategoryLinkDB(**doc))
        return links

    @staticmethod
    async def ensure_indexes(language_code: str):
        """
        Ensures indexes exist for the given language collection.
        """
        db = get_database()
        collection_name = f"news_{language_code}"
        collection = db[collection_name]
        
        # Unique sourceLink
        await collection.create_index([("sourceLink", pymongo.ASCENDING)], unique=True)
        
        # Compound indexes
        await collection.create_index([("languageCode", pymongo.ASCENDING), ("categoryId", pymongo.ASCENDING)])
        await collection.create_index([("stateId", pymongo.ASCENDING), ("cityId", pymongo.ASCENDING)])
        
        # Publishing date for sorting
        await collection.create_index([("publishedAt", pymongo.DESCENDING)])

    @staticmethod
    async def upsert_article(article: NewsArticleDB):
        """
        Inserts or updates an article in the dynamic language collection.
        """
        db = get_database()
        collection_name = f"news_{article.languageCode}"
        collection = db[collection_name]
        
        # Ensure indexes (naive check, improved by caching or startup check)
        # For performance, maybe run this infrequently. 
        # But per requirements "System auto supports" triggers, so lazy check is good.
        # We'll rely on the service to call ensure_indexes once per batch or so.
        
        # Check specifically for title duplication to avoid "similar" news with different links
        # Explicit title check removed as per user request to fetch ALL data.
        # Duplicates are handled by unique sourceLink upsert below.
        # existing = await collection.find_one({
        #     "languageCode": article.languageCode,
        #     "title": article.title
        # })
        # if existing:
        #     print(f"⚠️ Duplicate News Skipped: {article.title}")
        #     return

        # Prepare data for MongoDB - CONVERT IDs TO OBJECTID
        article_data = article.model_dump(by_alias=True)
        
        # Convert categoryId to ObjectId
        if "categoryId" in article_data and article_data["categoryId"]:
            try:
                article_data["categoryId"] = ObjectId(article_data["categoryId"])
            except:
                pass # Keep as string if invalid
                
        # Convert stateId to ObjectId
        if "stateId" in article_data and article_data["stateId"]:
            try:
                article_data["stateId"] = ObjectId(article_data["stateId"])
            except:
                pass
                
        # Convert cityId to ObjectId
        if "cityId" in article_data and article_data["cityId"]:
            try:
                article_data["cityId"] = ObjectId(article_data["cityId"])
            except:
                pass

        # Upsert by sourceLink (standard unique check)
        # Upsert by sourceLink and return the document ID
        result = await collection.find_one_and_update(
            {"sourceLink": article.sourceLink},
            {"$set": article_data},
            upsert=True,
            return_document=pymongo.ReturnDocument.AFTER
        )
        return result["_id"]

    @staticmethod
    async def get_news(
        language_code: str,
        category_slug: Optional[str] = None,
        state_id: Optional[str] = None,
        city_id: Optional[str] = None,
        page: int = 1,
        limit: int = 10
    ) -> dict:
        """
        Get paginated news with category enrichment.
        Optimized for production with efficient aggregation pipeline.
        """
        db = get_database()
        collection_name = f"news_{language_code}"
        collection = db[collection_name]
        
        # Build query filters
        match_stage = {}
        
        # Category filter with slug-to-ID resolution
        if category_slug:
            cat_doc = await db.categories.find_one({"slug": category_slug})
            if cat_doc:
                match_stage["categoryId"] = cat_doc["_id"]
            else:
                # Category not found - return empty result
                return {
                    "data": [],
                    "total": 0,
                    "page": page,
                    "limit": limit,
                    "hasMore": False
                }
        
        # State and City filters
        if state_id:
            try:
                match_stage["stateId"] = ObjectId(state_id)
            except:
                match_stage["stateId"] = state_id
                
        if city_id:
            try:
                match_stage["cityId"] = ObjectId(city_id)
            except:
                match_stage["cityId"] = city_id

        # Calculate skip for pagination
        skip = (page - 1) * limit
        
        # Build aggregation pipeline for optimal performance
        pipeline = [
            {"$match": match_stage},
            {"$sort": {"publishedAt": -1}},
            {"$skip": skip},
            {"$limit": limit},
            # Enrich with category information
            {
                "$lookup": {
                    "from": "categories",
                    "localField": "categoryId",
                    "foreignField": "_id",
                    "as": "categoryInfo"
                }
            },
            {
                "$addFields": {
                    "categorySlug": {"$arrayElemAt": ["$categoryInfo.slug", 0]},
                    "categoryName": {"$arrayElemAt": ["$categoryInfo.name", 0]}
                }
            },
            # Remove temporary lookup field
            {"$project": {"categoryInfo": 0}}
        ]
        
        # Execute aggregation
        cursor = collection.aggregate(pipeline)
        
        # Get total count (separate query for efficiency)
        total = await collection.count_documents(match_stage)
        
        # Process results
        data = []
        async for doc in cursor:
            # Convert ObjectIds to strings
            doc["_id"] = str(doc["_id"])
            
            if doc.get("categoryId"):
                doc["categoryId"] = str(doc["categoryId"])
            if doc.get("stateId"):
                doc["stateId"] = str(doc["stateId"])
            if doc.get("cityId"):
                doc["cityId"] = str(doc["cityId"])
            
            # Ensure images field exists
            doc["images"] = doc.get("images", [])
            
            data.append(doc)
        
        # Calculate if there are more pages
        has_more = (skip + limit) < total
            
        return {
            "data": data,
            "total": total,
            "page": page,
            "limit": limit,
            "hasMore": has_more
        }

    @staticmethod
    async def get_latest_news(
        language_code: str,
        limit: int = 20,
        state_id: Optional[str] = None,
        city_id: Optional[str] = None
    ) -> dict:
        """
        Get latest news across all categories.
        Returns most recent news sorted by publishedAt.
        """
        db = get_database()
        collection_name = f"news_{language_code}"
        collection = db[collection_name]
        
        # Build query filters
        match_stage = {}
        
        if state_id:
            try:
                match_stage["stateId"] = ObjectId(state_id)
            except:
                match_stage["stateId"] = state_id
                
        if city_id:
            try:
                match_stage["cityId"] = ObjectId(city_id)
            except:
                match_stage["cityId"] = city_id
        
        # Aggregation pipeline
        pipeline = [
            {"$match": match_stage},
            {"$sort": {"publishedAt": -1}},
            {"$limit": limit},
            # Enrich with category
            {
                "$lookup": {
                    "from": "categories",
                    "localField": "categoryId",
                    "foreignField": "_id",
                    "as": "categoryInfo"
                }
            },
            {
                "$addFields": {
                    "categorySlug": {"$arrayElemAt": ["$categoryInfo.slug", 0]},
                    "categoryName": {"$arrayElemAt": ["$categoryInfo.name", 0]}
                }
            },
            {"$project": {"categoryInfo": 0}}
        ]
        
        cursor = collection.aggregate(pipeline)
        
        data = []
        async for doc in cursor:
            doc["_id"] = str(doc["_id"])
            if doc.get("categoryId"):
                doc["categoryId"] = str(doc["categoryId"])
            if doc.get("stateId"):
                doc["stateId"] = str(doc["stateId"])
            if doc.get("cityId"):
                doc["cityId"] = str(doc["cityId"])
            doc["images"] = doc.get("images", [])
            data.append(doc)
            
        return {
            "data": data,
            "total": len(data),
            "page": 1,
            "limit": limit,
            "hasMore": False
        }

    @staticmethod
    async def get_news_stats(language_code: str) -> dict:
        """
        Get news count statistics by category for a language.
        Uses efficient aggregation for production performance.
        """
        db = get_database()
        collection_name = f"news_{language_code}"
        collection = db[collection_name]
        
        # Aggregation pipeline to count by category
        pipeline = [
            {
                "$group": {
                    "_id": "$categoryId",
                    "count": {"$sum": 1}
                }
            },
            # Lookup category details
            {
                "$lookup": {
                    "from": "categories",
                    "localField": "_id",
                    "foreignField": "_id",
                    "as": "categoryInfo"
                }
            },
            {
                "$unwind": "$categoryInfo"
            },
            {
                "$project": {
                    "slug": "$categoryInfo.slug",
                    "name": "$categoryInfo.name",
                    "icon": "$categoryInfo.icon",
                    "count": 1
                }
            },
            {
                "$sort": {"count": -1}
            }
        ]
        
        cursor = collection.aggregate(pipeline)
        
        categories = []
        total_count = 0
        
        async for doc in cursor:
            categories.append({
                "slug": doc.get("slug", "unknown"),
                "name": doc.get("name", "Unknown"),
                "icon": doc.get("icon"),
                "count": doc["count"]
            })
            total_count += doc["count"]
        
        return {
            "languageCode": language_code,
            "categories": categories,
            "total": total_count
        }

    @staticmethod
    async def get_categories(language_code: Optional[str] = None) -> dict:
        """
        Get all active categories.
        Optionally filter by language support.
        """
        db = get_database()
        
        # Build query
        query = {"isActive": True}  # Assuming categories have isActive field
        
        # Fetch categories
        cursor = db.categories.find(query)
        
        categories = []
        async for doc in cursor:
            doc["_id"] = str(doc["_id"])
            categories.append(doc)
        
        return {
            "categories": categories,
            "total": len(categories)
        }


    @staticmethod
    async def get_languages() -> List[dict]:
        """
        Get list of all available languages.
        """
        db = get_database()
        cursor = db.languages.find({"isActive": True})
        
        languages = []
        async for doc in cursor:
            doc["_id"] = str(doc["_id"])
            languages.append(doc)
            
        return languages
