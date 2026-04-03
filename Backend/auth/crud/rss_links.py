"""
CRUD operations for RSS links and categories
"""
from typing import List, Optional
from bson import ObjectId
from db.session import get_database
from auth.models.schemas import CategoryLink, Category


class RSSLinksCRUD:
    """CRUD operations for category links"""
    
    @staticmethod
    async def get_links_by_category(category_name: str) -> List[dict]:
        """Get all RSS links for a specific category"""
        db = get_database()
        
        # Find the category by name (case-insensitive)
        category = await db.categories.find_one({
            "name": {"$regex": f"^{category_name}$", "$options": "i"}
        })
        if not category:
            return []
        
        # Get all active links for this category (using ObjectId, not string)
        links = await db.category_links.find({
            "categoryId": category["_id"],  # Use ObjectId directly
            "isActive": True
        }).to_list(length=None)
        
        # Convert ObjectId to string for JSON serialization
        for link in links:
            if "_id" in link:
                link["_id"] = str(link["_id"])
            if "categoryId" in link:
                link["categoryId"] = str(link["categoryId"])
        
        return links

    
    @staticmethod
    async def get_links_by_language(language_code: str) -> List[dict]:
        """Get all RSS links for a specific language"""
        db = get_database()
        
        # Find language by code
        language = await db.languages.find_one({"code": language_code})
        if not language:
            return []
        
        # Get all active links for this language
        links = await db.category_links.find({
            "languageCode": language_code,
            "isActive": True
        }).to_list(length=None)
        
        # Convert ObjectId to string for JSON serialization
        for link in links:
            if "_id" in link:
                link["_id"] = str(link["_id"])
            if "categoryId" in link:
                link["categoryId"] = str(link["categoryId"])
        
        return links

    
    @staticmethod
    async def get_links_by_category_and_language(
        category_name: str, 
        language_code: str
    ) -> List[dict]:
        """Get RSS links filtered by both category and language"""
        db = get_database()
        
        # Find category (case-insensitive)
        category = await db.categories.find_one({
            "name": {"$regex": f"^{category_name}$", "$options": "i"}
        })
        if not category:
            return []
        
        # Find language
        language = await db.languages.find_one({"code": language_code})
        if not language:
            return []
        
        # Get filtered active links
        links = await db.category_links.find({
            "categoryId": category["_id"],  # Use ObjectId directly
            "languageCode": language_code,
            "isActive": True
        }).to_list(length=None)
        
        # Convert ObjectId to string for JSON serialization
        for link in links:
            if "_id" in link:
                link["_id"] = str(link["_id"])
            if "categoryId" in link:
                link["categoryId"] = str(link["categoryId"])
        
        return links

    
    @staticmethod
    async def get_all_categories() -> List[dict]:
        """Get all active categories"""
        db = get_database()
        categories = await db.categories.find({"isActive": True}).to_list(length=None)
        return categories
    
    @staticmethod
    async def get_all_languages() -> List[dict]:
        """Get all active languages"""
        db = get_database()
        languages = await db.languages.find({"isActive": True}).to_list(length=None)
        return languages
