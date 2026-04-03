from pydantic import BaseModel

class WeatherResponse(BaseModel):
    city: str
    temperature: float
    feels_like: float
    humidity: int
    weather: str
    description: str
