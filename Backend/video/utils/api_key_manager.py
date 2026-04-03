import os
from typing import List, Optional
from threading import Lock


class APIKeyManager:
    """
    Manages YouTube API keys with automatic rotation when quota is exceeded
    Thread-safe implementation for concurrent requests
    """

    def __init__(self):
        self.api_keys: List[str] = []
        self.current_index: int = 0
        self.lock = Lock()
        self._load_api_keys()

    def _load_api_keys(self):
        """Load API keys from environment variable"""
        keys_str = os.getenv("YOUTUBE_API_KEYS", "")
        if not keys_str:
            print("⚠️ Warning: No YouTube API keys found in .env file! YouTube fetching features will be disabled.")
            self.api_keys = []
            return
        
        # Split by comma and clean up whitespace
        self.api_keys = [key.strip() for key in keys_str.split(",") if key.strip()]
        
        if not self.api_keys:
            print("⚠️ Warning: No valid YouTube API keys found! YouTube fetching features will be disabled.")
            self.api_keys = []
            return
        
        print(f"✅ Loaded {len(self.api_keys)} YouTube API keys")

    def get_current_key(self) -> str:
        """Get the current API key"""
        with self.lock:
            if not self.api_keys:
                raise ValueError("❌ No API keys available!")
            return self.api_keys[self.current_index]

    def rotate_key(self) -> str:
        """
        Rotate to the next API key when current one hits quota limit
        Returns the new current key
        """
        with self.lock:
            if len(self.api_keys) <= 1:
                print("⚠️ Only one API key available, cannot rotate!")
                return self.api_keys[0]
            
            old_index = self.current_index
            self.current_index = (self.current_index + 1) % len(self.api_keys)
            
            print(f"🔄 Rotated API key from index {old_index} to {self.current_index}")
            return self.api_keys[self.current_index]

    def get_total_keys(self) -> int:
        """Get total number of API keys"""
        return len(self.api_keys)

    def reset(self):
        """Reset to first API key"""
        with self.lock:
            self.current_index = 0
            print("🔄 Reset to first API key")


# Global instance
api_key_manager = APIKeyManager()
