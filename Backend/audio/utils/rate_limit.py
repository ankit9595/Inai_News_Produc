import time
from collections import defaultdict
from fastapi import Request, HTTPException, status

class RateLimiter:
    def __init__(self, requests_per_minute: int = 15):
        self.rate_limit = requests_per_minute
        self.time_window = 60  # 1 minute
        self.request_history = defaultdict(list)

    def is_allowed(self, client_ip: str) -> bool:
        current_time = time.time()
        # Clean up old requests
        self.request_history[client_ip] = [
            timestamp for timestamp in self.request_history[client_ip] 
            if current_time - timestamp < self.time_window
        ]
        
        # Check limit
        if len(self.request_history[client_ip]) >= self.rate_limit:
            return False
        
        # Add new request
        self.request_history[client_ip].append(current_time)
        return True

    async def check(self, request: Request):
        client_ip = request.client.host if request.client else "unknown"
        if not self.is_allowed(client_ip):
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many TTS requests. Please try again later."
            )

# Global instance
tts_rate_limiter = RateLimiter(requests_per_minute=100) # Setting generous default for now, can be tightened
