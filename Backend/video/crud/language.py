from typing import Optional, List, Any
from bson import ObjectId


class LanguageCRUD:
    """CRUD operations for Language model using MongoDB"""

    @staticmethod
    async def create(db, language_name: str) -> dict:
        """Create a new language (Enforcing Lowercase)"""
        # Enforce lowercase
        clean_name = language_name.lower().strip()
        
        language_dict = {"language_name": clean_name}
        result = await db.languages.insert_one(language_dict)
        language_dict['id'] = str(result.inserted_id)
        return language_dict

    @staticmethod
    async def get_by_id(db, language_id: Any) -> Optional[dict]:
        """Get language by ID"""
        try:
            if isinstance(language_id, str):
                language_id = ObjectId(language_id)
            language = await db.languages.find_one({"_id": language_id})
            if language:
                language['id'] = str(language['_id'])
                return language
        except Exception:
            pass
        return None

    @staticmethod
    async def get_by_code(db, code: str) -> Optional[dict]:
        """Get language by code (e.g., 'hi', 'en', 'gu')"""
        clean_code = code.lower().strip()
        # Database uses 'key' field, not 'code'
        language = await db.languages.find_one({"key": clean_code})
        if language:
            # Return the numeric id field that exists in database
            # Don't override with _id string
            return language
        return None

    @staticmethod
    async def get_by_name(db, language_name: str) -> Optional[dict]:
        """Get language by name (Case Insensitive)"""
        clean_name = language_name.capitalize().strip()
        language = await db.languages.find_one({"name": clean_name})
        if not language:
            # Try lowercase just in case
            language = await db.languages.find_one({"name": language_name.lower().strip()})
            
        if language:
            # Return the numeric id field that exists in database
            return language
        return None

    @staticmethod
    async def get_or_create(db, language_name: str) -> dict:
        """Get existing language or create new one"""
        clean_name = language_name.lower().strip()
        
        language = await LanguageCRUD.get_by_name(db, clean_name)
        if not language:
            language = await LanguageCRUD.create(db, clean_name)
        return language

    @staticmethod
    async def get_all(db, skip: int = 0, limit: int = 100) -> List[dict]:
        """Get all languages with pagination"""
        cursor = db.languages.find().skip(skip).limit(limit)
        languages_list = await cursor.to_list(length=limit)
        for lang in languages_list:
            lang['id'] = str(lang['_id'])
        return languages_list

    @staticmethod
    async def delete(db, language_id: Any) -> bool:
        """Delete a language"""
        try:
            if isinstance(language_id, str):
                language_id = ObjectId(language_id)
            result = await db.languages.delete_one({"_id": language_id})
            return result.deleted_count > 0
        except Exception:
            return False
