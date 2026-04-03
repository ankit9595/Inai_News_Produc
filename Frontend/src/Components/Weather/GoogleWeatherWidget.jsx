import React, { useState, useEffect } from 'react';
import sunnyIcon from '../../assets/weather/sunny.svg';
import rainIcon from '../../assets/weather/Group 65.svg';
import stormIcon from '../../assets/weather/Group 647.svg';
import cloudyIcon from '../../assets/weather/Group 650.svg';
import partCloudIcon from '../../assets/weather/Group 651.svg';

// City coordinates mapping for major Indian cities (matching WeatherWidget.jsx)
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

const GoogleWeatherWidget = ({ city = 'Surat' }) => {
    const [weatherData, setWeatherData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showForecast, setShowForecast] = useState(false); // Default to compact view

    // Helper to map WMO Weather Codes to our Icons
    const getWeatherIcon = (code) => {
        if (code === 0 || code === 1) return sunnyIcon;
        if (code === 2) return partCloudIcon;
        if (code === 3) return cloudyIcon;
        if (code === 45 || code === 48) return cloudyIcon;
        if (code >= 51 && code <= 82) return rainIcon;
        if (code >= 95) return stormIcon;
        if (code >= 71 && code <= 77) return rainIcon;
        return partCloudIcon;
    };

    // Helper to get coordinates
    const findCoordinatesInList = (cityName) => {
        if (!cityName || cityName === 'Not provided') return null;
        if (CITY_COORDINATES[cityName]) return CITY_COORDINATES[cityName];
        const cityKey = Object.keys(CITY_COORDINATES).find(
            key => key.toLowerCase() === cityName.toLowerCase()
        );
        return cityKey ? CITY_COORDINATES[cityKey] : null;
    };

    useEffect(() => {
        const fetchWeather = async () => {
            setLoading(true);
            try {
                let lat, lon;
                const cityToSearch = (!city || city === 'Not provided') ? 'Surat' : city;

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

                const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4`);
                const data = await response.json();

                if (data && data.current) {
                    const currentTemp = Math.round(data.current.temperature_2m);
                    const currentCode = data.current.weather_code;

                    // Format Daily Forecast
                    const daily = data.daily.time.map((time, index) => {
                        const date = new Date(time);
                        const dayName = index === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
                        const maxTemp = Math.round(data.daily.temperature_2m_max[index]);
                        const minTemp = Math.round(data.daily.temperature_2m_min[index]);
                        const code = data.daily.weather_code[index];
                        return {
                            day: dayName,
                            max: maxTemp,
                            min: minTemp,
                            icon: getWeatherIcon(code)
                        };
                    });

                    setWeatherData({
                        currentTemp,
                        currentIcon: getWeatherIcon(currentCode),
                        daily
                    });
                }
            } catch (error) {
                console.error("Weather fetch failed", error);
            } finally {
                setLoading(false);
            }
        };

        fetchWeather();
    }, [city]);

    if (loading || !weatherData) return null;

    return (
        <div className="my-1 flex justify-end w-full pr-1">
            <div className={`bg-[#202124] text-white rounded-lg py-2 pl-3 pr-7 flex items-center shadow-lg overflow-hidden relative transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] w-fit max-w-[calc(100vw-32px)]`}>

                {/* Forecast Section (Left) - Visible only if showForecast is true */}
                {/* When hidden, max-w-0 prevents it from taking space */}
                {/* Forecast Section (Left) - Visible only if showForecast is true */}
                {/* When hidden, max-w-0 prevents it from taking space */}
                <div className={`flex items-center gap-2 lg:gap-4 transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${showForecast ? 'opacity-100 max-w-[calc(100vw-180px)] lg:max-w-[300px] mr-2' : 'opacity-0 max-w-0 mr-0'} overflow-hidden`}>
                    <div className="flex gap-2 lg:gap-4 pr-2 overflow-x-auto no-scrollbar">
                        {weatherData.daily.map((day, index) => (
                            <div key={index} className="flex flex-col items-center min-w-[32px] shrink-0">
                                <span className="text-[10px] text-gray-400 mb-1">{day.day}</span>
                                <img src={day.icon} alt={day.day} className="w-5 h-5 lg:w-6 lg:h-6 my-0.5" />
                                <div className="flex gap-0.5 text-[9px] lg:text-[10px] font-medium">
                                    <span>{day.max}°</span>
                                    <span className="text-gray-500">{day.min}°</span>
                                </div>
                            </div>
                        ))}
                    </div>
                    {/* Vertical Separator */}
                    <div className="h-8 w-[1px] bg-white/20 shrink-0"></div>
                </div>

                {/* Toggle Arrow Button */}
                {/* Always visible, rotates based on state */}
                <button
                    onClick={() => setShowForecast(!showForecast)}
                    className="transition-colors z-10 flex-shrink-0 cursor-pointer mr-3 text-gray-400 hover:text-white"
                    aria-label={showForecast ? "Collapse" : "Expand"}
                >
                    {/* Left Arrow (<) when compact, Right Arrow (>) when expanded? 
                         Wait, if expanded (showForecast=true), content is on LEFT. Arrow should point RIGHT (>) to collapse? 
                         Or Left (<) to point back to content? 
                         Let's stick to the visual:
                         Compact: Needs to show expansion is possible. Arrow pointing LEFT (<) implies "Look Left"? 
                         Or maybe Arrow pointing RIGHT (>) implies "Expand Right"?
                         User's image shows < on Compact. 
                         So if !showForecast, show <.
                     */}
                    {showForecast ? (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                            {/* Right Chevron > */}
                            <polyline points="9 18 15 12 9 6"></polyline>
                        </svg>
                    ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                            {/* Left Chevron < */}
                            <polyline points="15 18 9 12 15 6"></polyline>
                        </svg>
                    )}
                </button>

                {/* Current Weather Section */}
                <div className="flex items-center min-w-[90px] gap-2">
                    {/* Current Icon */}
                    <img src={weatherData.currentIcon} alt="Current" className="w-10 h-10 object-contain" />

                    {/* Details */}
                    <div className="flex flex-col items-start">
                        <span className="text-xs text-gray-300 font-medium">{city}</span>
                        <div className="flex items-baseline">
                            <span className="text-2xl font-bold leading-none">{weatherData.currentTemp}°C</span>
                        </div>
                        {/* <span className="text-[9px] text-[#8ab4f8] font-medium mt-0.5">Google Weather</span> */}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GoogleWeatherWidget;
