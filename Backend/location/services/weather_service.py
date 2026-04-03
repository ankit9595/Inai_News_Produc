import requests
from core.config import settings
from datetime import datetime


def get_weather_from_profile(city: str, state: str):
    # Validate inputs - city is required
    if not city or not city.strip():
        return None
    
    # Build location string - handle missing state
    if state and state.strip():
        location = f"{city.strip()}, {state.strip()}, India"
    else:
        location = f"{city.strip()}, India"

    url = "https://api.weatherapi.com/v1/forecast.json"

    params = {
        "key": settings.weather_api_key,
        "q": location,
        "days": 7,          # today + next 6 days
        "aqi": "yes",
        "alerts": "no"
    }

    try:
        response = requests.get(url, params=params)

        if response.status_code != 200:
            print(f"Weather API Error: {response.status_code} - {response.text}")
            return None

        data = response.json()

        # Check if response has required data
        if "forecast" not in data:
            print("Weather API: Missing 'forecast' in response")
            return None

        forecast_days = data.get("forecast", {}).get("forecastday", [])
        if not forecast_days:
            print("Weather API: No forecast days available")
            return None

        # ================= CURRENT WEATHER =================
        # Check if 'current' data exists and has content
        current_data = data.get("current", {})
        
        # If current is empty, use today's hourly data for current time
        if not current_data or not current_data.get("temp_c"):
            print("Weather API: 'current' is empty, using hourly forecast data")
            today_forecast = forecast_days[0]
            today_hours = today_forecast.get("hour", [])
            
            # Find the current hour data
            current_hour = datetime.now().hour
            current_hour_data = None
            
            for hour_data in today_hours:
                hour_time = hour_data.get("time", "")
                if hour_time:
                    try:
                        hour_val = int(hour_time.split(" ")[1].split(":")[0])
                        if hour_val == current_hour:
                            current_hour_data = hour_data
                            break
                    except:
                        continue
            
            # If no exact match, use the latest available hour
            if not current_hour_data and today_hours:
                current_hour_data = today_hours[-1]
            
            if current_hour_data:
                # Get air quality from hourly data
                air_quality_pm25 = None
                if "air_quality" in current_hour_data and "pm2_5" in current_hour_data["air_quality"]:
                    air_quality_pm25 = round(current_hour_data["air_quality"]["pm2_5"])
                
                current = {
                    "city": city,
                    "state": state,
                    "country": "India",
                    "temperature": current_hour_data.get("temp_c"),
                    "feels_like": current_hour_data.get("feelslike_c"),
                    "condition": current_hour_data.get("condition", {}).get("text", "Unknown"),
                    "icon": "https:" + current_hour_data.get("condition", {}).get("icon", ""),
                    "wind_kph": current_hour_data.get("wind_kph"),
                    "humidity": current_hour_data.get("humidity"),
                    "visibility_km": current_hour_data.get("vis_km"),
                    "pressure_mb": current_hour_data.get("pressure_mb"),
                    "dew_point": current_hour_data.get("dewpoint_c"),
                    "air_quality": air_quality_pm25
                }
            else:
                # Fallback to daily average if no hourly data
                today_day = today_forecast.get("day", {})
                air_quality_pm25 = None
                if "air_quality" in today_day and "pm2_5" in today_day["air_quality"]:
                    air_quality_pm25 = round(today_day["air_quality"]["pm2_5"])
                
                current = {
                    "city": city,
                    "state": state,
                    "country": "India",
                    "temperature": today_day.get("avgtemp_c"),
                    "feels_like": today_day.get("avgtemp_c"),
                    "condition": today_day.get("condition", {}).get("text", "Unknown"),
                    "icon": "https:" + today_day.get("condition", {}).get("icon", ""),
                    "wind_kph": today_day.get("maxwind_kph"),
                    "humidity": today_day.get("avghumidity"),
                    "visibility_km": today_day.get("avgvis_km"),
                    "pressure_mb": None,
                    "dew_point": None,
                    "air_quality": air_quality_pm25
                }
        else:
            # Use the actual current data
            air_quality_pm25 = None
            if "air_quality" in current_data and "pm2_5" in current_data["air_quality"]:
                air_quality_pm25 = round(current_data["air_quality"]["pm2_5"])
            
            current = {
                "city": city,
                "state": state,
                "country": "India",
                "temperature": current_data.get("temp_c"),
                "feels_like": current_data.get("feelslike_c"),
                "condition": current_data.get("condition", {}).get("text", "Unknown"),
                "icon": "https:" + current_data.get("condition", {}).get("icon", ""),
                "wind_kph": current_data.get("wind_kph"),
                "humidity": current_data.get("humidity"),
                "visibility_km": current_data.get("vis_km"),
                "pressure_mb": current_data.get("pressure_mb"),
                "dew_point": current_data.get("dewpoint_c"),
                "air_quality": air_quality_pm25
            }

        # ================= NEXT 6 DAYS (DETAILED) =================
        next_6_days = []

        for day in forecast_days[1:7]:
            day_data = day.get("day", {})
            
            # Get air quality for the day
            day_air_quality = None
            if "air_quality" in day_data and "pm2_5" in day_data["air_quality"]:
                day_air_quality = round(day_data["air_quality"]["pm2_5"])
            
            next_6_days.append({
                "date": day.get("date"),
                "temperature": day_data.get("avgtemp_c"),
                "feels_like": day_data.get("avgtemp_c"),
                "condition": day_data.get("condition", {}).get("text", "Unknown"),
                "icon": "https:" + day_data.get("condition", {}).get("icon", ""),
                "wind_kph": day_data.get("maxwind_kph"),
                "humidity": day_data.get("avghumidity"),
                "visibility_km": day_data.get("avgvis_km"),
                "pressure_mb": None,
                "dew_point": None,
                "air_quality": day_air_quality
            })

        return {
            "current": current,
            "next_6_days": next_6_days
        }
        
    except Exception as e:
        print(f"Weather API Error: {e}")
        return None

