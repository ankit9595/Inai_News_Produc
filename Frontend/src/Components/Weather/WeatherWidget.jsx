
import React, { useState, useEffect } from 'react';
import { useTheme } from '../../Context/ThemeContext';
import { fetchWeatherData } from '../../services/api';

// Import Weather Icons
import sunnyIcon from '../../assets/weather/sunny.svg';
import rainIcon from '../../assets/weather/Group 65.svg';
import stormIcon from '../../assets/weather/Group 647.svg';
import cloudyIcon from '../../assets/weather/Group 650.svg';
import partCloudIcon from '../../assets/weather/Group 651.svg';

// City coordinates mapping for major Indian cities
const CITY_COORDINATES = {
    'Surat': { lat: 21.1702, lon: 72.8311 },
    'Ahmedabad': { lat: 23.0225, lon: 72.5714 },
    'Mumbai': { lat: 19.0760, lon: 72.8777 },
    'Delhi': { lat: 28.7041, lon: 77.1025 },
    'Bangalore': { lat: 12.9716, lon: 77.5946 },
    'Hyderabad': { lat: 17.3850, lon: 78.4867 },
    'Chennai': { lat: 13.0827, lon: 80.2707 },
    'Kolkata': { lat: 22.5726, lon: 88.3639 },
    'Pune': { lat: 18.5204, lon: 73.8567 },
    'Jaipur': { lat: 26.9124, lon: 75.7873 },
    'Lucknow': { lat: 26.8467, lon: 80.9462 },
    'Kanpur': { lat: 26.4499, lon: 80.3319 },
    'Nagpur': { lat: 21.1458, lon: 79.0882 },
    'Indore': { lat: 22.7196, lon: 75.8577 },
    'Thane': { lat: 19.2183, lon: 72.9781 },
    'Bhopal': { lat: 23.2599, lon: 77.4126 },
    'Visakhapatnam': { lat: 17.6868, lon: 83.2185 },
    'Vadodara': { lat: 22.3072, lon: 73.1812 },
    'Rajkot': { lat: 22.3039, lon: 70.8022 },
};

const WeatherWidget = ({ city = 'Surat', language = 'English' }) => {
    const [weatherData, setWeatherData] = useState(null);
    const [loading, setLoading] = useState(true);


    // Helper to get coordinates without default fallback
    const findCoordinatesInList = (cityName) => {
        if (!cityName || cityName === 'Not provided' || cityName === 'not provided') return null;

        // Try exact match first
        if (CITY_COORDINATES[cityName]) {
            return CITY_COORDINATES[cityName];
        }
        // Try case-insensitive match
        const cityKey = Object.keys(CITY_COORDINATES).find(
            key => key.toLowerCase() === cityName.toLowerCase()
        );
        return cityKey ? CITY_COORDINATES[cityKey] : null;
    };

    // Display city name - use "Surat" if "Not provided"
    const displayCity = (!city || city === 'Not provided' || city === 'not provided') ? 'Surat' : city;

    // Helper to map WMO Weather Codes to our Icons
    const getWeatherIcon = (code) => {
        // 0: Clear sky, 1, 2, 3: Mainly clear, partly cloudy, and overcast
        if (code === 0 || code === 1) return sunnyIcon;
        if (code === 2) return partCloudIcon;
        if (code === 3) return cloudyIcon;

        // 45, 48: Fog
        if (code === 45 || code === 48) return cloudyIcon;

        // 51, 53, 55: Drizzle
        // 61, 63, 65: Rain
        // 80, 81, 82: Rain showers
        if (code >= 51 && code <= 82) return rainIcon;

        // 95, 96, 99: Thunderstorm
        if (code >= 95) return stormIcon;

        // Snow codes (71-77, 85-86) - Fallback to Rain/Storm for now as we don't have specific snow icon in the list provided
        if (code >= 71 && code <= 77) return rainIcon;

        return partCloudIcon; // Default fallback
    };

    // Main weather fetching effect
    useEffect(() => {
        const fetchWeather = async () => {
            setLoading(true);
            try {
                let lat, lon;
                const cityToSearch = (!city || city === 'Not provided' || city === 'not provided') ? 'Surat' : city;

                // 1. Try to find in hardcoded list first
                const localCoords = findCoordinatesInList(cityToSearch);

                if (localCoords) {
                    lat = localCoords.lat;
                    lon = localCoords.lon;
                } else {
                    // 2. If not found, use Geocoding API
                    try {
                        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityToSearch)}&count=1&language=en&format=json`;
                        const geoResponse = await fetch(geoUrl);
                        const geoData = await geoResponse.json();

                        if (geoData.results && geoData.results.length > 0) {
                            lat = geoData.results[0].latitude;
                            lon = geoData.results[0].longitude;
                        } else {
                            throw new Error('City not found in geocoding');
                        }
                    } catch (geoError) {
                        console.warn(`Geocoding failed for ${cityToSearch}, falling back to Surat`, geoError);
                        lat = CITY_COORDINATES['Surat'].lat;
                        lon = CITY_COORDINATES['Surat'].lon;
                    }
                }

                const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&hourly=temperature_2m,weather_code&timezone=auto&forecast_days=1`);
                const data = await response.json();

                if (data && data.current) {
                    const currentTemp = Math.round(data.current.temperature_2m);
                    const currentCode = data.current.weather_code;

                    // Get next 4 hours
                    const currentHour = new Date().getHours();
                    const hourly = data.hourly.temperature_2m.slice(currentHour, currentHour + 4).map((temp, index) => {
                        const hourCode = data.hourly.weather_code[currentHour + index];
                        return {
                            time: `${(currentHour + index) % 24}:00`,
                            temp: Math.round(temp),
                            icon: getWeatherIcon(hourCode)
                        };
                    });

                    setWeatherData({
                        currentTemp,
                        currentIcon: getWeatherIcon(currentCode),
                        hourly
                    });
                }
            } catch (error) {
                console.error("Weather fetch failed", error);
                // Fallback demo data
                setWeatherData({
                    currentTemp: 21,
                    currentIcon: sunnyIcon,
                    hourly: [
                        { time: '15:00', temp: 29, icon: sunnyIcon },
                        { time: '16:00', temp: 26, icon: partCloudIcon },
                        { time: '17:00', temp: 24, icon: cloudyIcon },
                        { time: '18:00', temp: 23, icon: cloudyIcon }
                    ]
                });
            } finally {
                setLoading(false);
            }
        };

        fetchWeather();
    }, [city]);

    if (loading) return null;

    return (
        <div className="group w-full max-w-[340px] h-[340px] rounded-xl p-6 relative overflow-hidden bg-linear-to-br from-[#4facfe] to-[#00f2fe] text-white mx-auto my-6 transition-all duration-300">
            {/* Background Decoration Lines */}
            <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none transition-transform duration-700 group-hover:scale-110" viewBox="0 0 340 340">
                <path d="M-20 100 Q 100 50 200 150 T 360 200" fill="none" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
                <path d="M-20 200 Q 80 150 180 250 T 360 300" fill="none" stroke="white" strokeWidth="1" strokeDasharray="5 5" />
            </svg>

            {/* Content Container */}
            <div className="relative z-10 flex flex-col h-full justify-between">

                {/* Top Section: Icon+Temp (Left) & City (Right) */}
                <div className="flex justify-between items-start pt-2">
                    {/* Left: Icon & Temp */}
                    <div className="flex items-center gap-4">
                        <img
                            src={weatherData?.currentIcon}
                            alt="Weather"
                            className="w-24 h-24 drop-shadow-xl object-contain transition-transform duration-500 ease-out group-hover:scale-110 group-hover:rotate-6"
                        />
                        <div className="flex items-start">
                            <span className="text-[52px] font-medium leading-none tracking-tight drop-shadow-sm">
                                {weatherData?.currentTemp}°
                            </span>
                            <span className="text-2xl font-light text-white/90 mt-1">C</span>
                        </div>
                    </div>

                    {/* Right: City Name */}
                    <div className="flex items-center gap-1 cursor-pointer hover:bg-white/10 px-2 py-1 rounded-lg transition -mt-1">
                        <span className="text-xl font-semibold tracking-wide">{displayCity}</span>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M6 9l6 6 6-6" />
                        </svg>
                    </div>
                </div>

                {/* Hourly Forecast Grid */}
                {/* Dotted Border Container */}
                <div className="grid grid-cols-4 gap-2 border-[1.5px] border-white/20 border-dashed rounded-[20px] p-2 bg-white/5">
                    {weatherData?.hourly.map((hour, index) => (
                        <div
                            key={index}
                            className={`flex flex-col items-center justify-between py-2 rounded-[16px] transition-all duration-300
                                ${index === 2 ? 'bg-white/20 backdrop-blur-md shadow-sm' : 'hover:bg-white/5'}`}
                        >
                            <span className="text-sm font-semibold mb-1">{hour.temp}°C</span>
                            <div className="w-8 h-8 my-1 flex items-center justify-center">
                                <img src={hour.icon} alt="icon" className="w-[60px] h-[60px] object-contain drop-shadow-sm" />
                            </div>
                            <span className="text-[10px] font-medium opacity-80 mt-1">{hour.time}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default WeatherWidget;
