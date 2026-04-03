"""
Service layer for RSS feed operations
Implements business logic and coordinates between Controller and CRUD layers.
"""
from typing import List, Optional, Dict, Any
from auth.crud.rss_links import RSSLinksCRUD
from auth.models.schemas import RSSLinkResponse, CategoryLink, Category, Language

class RSSService:
    """
    Service class for RSS operations.
    Handles business logic and data transformation.
    """
    
    @staticmethod
    async def get_links_by_category(
        category_name: str, 
        language_code: Optional[str] = None
    ) -> RSSLinkResponse:
        """
        Get RSS links for a category, optionally filtered by language.
        
        Args:
            category_name: Name of the category
            language_code: Optional language code filter
            
        Returns:
            RSSLinkResponse object
        """
        if language_code:
            links = await RSSLinksCRUD.get_links_by_category_and_language(
                category_name, language_code
            )
        else:
            links = await RSSLinksCRUD.get_links_by_category(category_name)
            
        return RSSLinkResponse(
            category=category_name,
            language=language_code,
            links=links,
            total=len(links)
        )

    @staticmethod
    async def get_links_by_language(
        language_code: str,
        category_name: Optional[str] = None
    ) -> RSSLinkResponse:
        """
        Get RSS links for a language, optionally filtered by category.
        
        Args:
            language_code: Language code
            category_name: Optional category name filter
            
        Returns:
            RSSLinkResponse object
        """
        if category_name:
            links = await RSSLinksCRUD.get_links_by_category_and_language(
                category_name, language_code
            )
        else:
            links = await RSSLinksCRUD.get_links_by_language(language_code)
            
        return RSSLinkResponse(
            category=category_name,
            language=language_code,
            links=links,
            total=len(links)
        )

    @staticmethod
    async def get_all_categories() -> Dict[str, Any]:
        """
        Get all active categories.
        
        Returns:
            Dictionary containing list of categories and total count
        """
        categories = await RSSLinksCRUD.get_all_categories()
        
        # Convert ObjectId to string is already handled in CRUD
        # But we can add extra business logic here if needed (e.g. sorting, filtering)
        
        return {
            "categories": categories,
            "total": len(categories)
        }

    @staticmethod
    async def get_all_languages() -> Dict[str, Any]:
        """
        Get all active languages.
        
        Returns:
            Dictionary containing list of languages and total count
        """
        languages = await RSSLinksCRUD.get_all_languages()
        
        return {
            "languages": languages,
            "total": len(languages)
        }
