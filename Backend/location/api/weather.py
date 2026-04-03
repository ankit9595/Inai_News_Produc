from fastapi import APIRouter, Depends, HTTPException
from location.services.weather_service import get_weather_from_profile
from auth.api.dependencies import get_current_user
from core.config import settings
import requests

router = APIRouter(prefix="/weather", tags=["Weather"])

@router.get("/")
def fetch_weather_for_logged_user(
    current_user = Depends(get_current_user)
):
    # Check if city is set in user profile
    if not current_user.city_name:
        raise HTTPException(
            status_code=400,
            detail="City not set in your profile. Please update your profile with city information to get weather data."
        )
    
    weather = get_weather_from_profile(
        city=current_user.city_name,
        state=current_user.state_name
    )

    if not weather:
        raise HTTPException(
            status_code=500,
            detail="Could not fetch weather data"
        )

    return weather


@router.get("/debug")
def debug_weather_api(
    current_user = Depends(get_current_user)
):
    """Debug endpoint - returns raw Weather API response"""
    city = current_user.city_name
    state = current_user.state_name
    
    if state:
        location = f"{city}, {state}, India"
    else:
        location = f"{city}, India"
    
    url = "https://api.weatherapi.com/v1/forecast.json"
    params = {
        "key": settings.weather_api_key,
        "q": location,
        "days": 7,
        "aqi": "yes",
        "alerts": "no"
    }
    
    response = requests.get(url, params=params)
    
    return {
        "status_code": response.status_code,
        "location_query": location,
        "raw_response": response.json() if response.status_code == 200 else response.text
    }
