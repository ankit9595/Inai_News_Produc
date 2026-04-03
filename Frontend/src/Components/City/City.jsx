import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useProfile } from '../../Context/ProfileContext';
import inai_logo from '../../assets/logo/Inai_logo.PNG';
import newspaper_logo from '../../assets/images/Newspaper_logo.png';
import { API_BASE_URL, API_ENDPOINTS } from '../../services/api';
import Loading from '../Loading/Loading';

const PREFERRED_CITY_KEY = 'preferredCity';

const City = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { profileDetails, updateProfile } = useProfile();
    const [selectedCity, setSelectedCity] = useState(() => {
        try {
            return localStorage.getItem(PREFERRED_CITY_KEY) || '';
        } catch {
            return '';
        }
    });
    const [newsItems, setNewsItems] = useState([]);
    const [isLoadingNews, setIsLoadingNews] = useState(false);
    const [newsError, setNewsError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const [cities, setCities] = useState([]);
    const [isLoadingCities, setIsLoadingCities] = useState(true);
    const [isNavigating, setIsNavigating] = useState(false);

    // Get state_id passed from State component
    const stateId = location.state?.state_id;

    // Fetch cities from API based on state_id
    useEffect(() => {
        const fetchCities = async () => {
            if (!stateId) {
                console.log('⚠️ No state_id provided to City component');
                return;
            }

            setIsLoadingCities(true);
            try {
                console.log(`🌍 Fetching cities for state_id: ${stateId}...`);
                const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.CITIES}?state_id=${stateId}`, {
                    headers: {
                        'Content-Type': 'application/json',
                    },
                });

                if (!response.ok) {
                    throw new Error(`Cities API failed: ${response.status}`);
                }

                const data = await response.json();
                console.log('✅ Cities API response:', data);

                if (Array.isArray(data)) {
                    setCities(data);
                } else if (data.cities && Array.isArray(data.cities)) {
                    setCities(data.cities);
                }
            } catch (error) {
                console.error('❌ Cities API error:', error);
                // Fallback? Or render empty?
                // For now, let's keep it empty or maybe show error
            } finally {
                setIsLoadingCities(false);
            }
        };

        fetchCities();
    }, [stateId]);

    const filteredCities = useMemo(() => {
        return cities.filter(city => {
            const cityName = city.city_name || city.name || '';
            return cityName.toLowerCase().includes(searchQuery.toLowerCase());
        });
    }, [cities, searchQuery]);

    const handleContinue = async () => {
        if (!selectedCity) return;

        // Find city object to get ID
        const cityObject = cities.find(c => (c.city_name || c.name || c) === selectedCity);
        const cityId = cityObject?.id || null;

        try {
            localStorage.setItem(PREFERRED_CITY_KEY, selectedCity);

            // Build updated profile object
            const updatedProfileData = {
                ...(profileDetails || {}),
                preferredCity: selectedCity,
                city: selectedCity,
                city_name: selectedCity,
                city_id: cityId,
                state_id: stateId,
            };

            // Update ProfileContext (this will trigger reactive updates in Home component)
            updateProfile(updatedProfileData);

            // Also update localStorage for persistence
            localStorage.setItem('profileDetails', JSON.stringify(updatedProfileData));
            localStorage.setItem('userData', JSON.stringify(updatedProfileData));

            // Call Profile Location Update API
            const storedToken = localStorage.getItem('authToken');
            if (storedToken && stateId && cityId) {
                const bearerToken = storedToken.startsWith('Bearer ') ? storedToken : `Bearer ${storedToken}`;
                console.log('📍 Updating profile location...', { state_id: stateId, city_id: cityId });

                const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.PROFILE_LOCATION}`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': bearerToken,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        state_id: stateId,
                        city_id: cityId
                    })
                });

                if (response.ok) {
                    console.log('✅ Profile location updated successfully');
                } else {
                    console.warn('⚠️ Profile location update failed:', response.status);
                }
            } else {
                console.warn('⚠️ Missing data for profile update:', { hasToken: !!storedToken, stateId, cityId });
            }

        } catch (error) {
            console.error('Failed to persist preferred city / update profile:', error);
        }

        // Navigate to Home page
        setIsNavigating(true);
        setTimeout(() => {
            navigate('/home', {
                replace: true,
                state: {
                    preferredCity: selectedCity,
                    fromCity: true,
                    state_id: stateId,
                    city_id: cityId
                },
            });
        }, 3000);
    };

    useEffect(() => {
        const controller = new AbortController();

        const fetchNewsByLanguage = async () => {
            setIsLoadingNews(true);
            setNewsError('');

            try {
                const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.NEWS}?language_id=1`, {
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(`News fetch failed: ${response.status}`);
                }

                const data = await response.json();
                const resolvedNews = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.data)
                        ? data.data
                        : data?.results || [];

                setNewsItems(resolvedNews);
            } catch (error) {
                if (error.name === 'AbortError') {
                    return;
                }
                console.error('Failed to fetch news by language:', error);
                setNewsError(error.message || 'Unable to load news at the moment.');
            } finally {
                setIsLoadingNews(false);
            }
        };

        fetchNewsByLanguage();

        return () => controller.abort();
    }, []);

    return (
        <>
            {isNavigating && (
                <div className="fixed inset-0 z-50 bg-[#050505] flex items-center justify-center">
                    <Loading />
                </div>
            )}
            <div className="flex min-h-screen bg-[#050505] text-white">
                <div className="hidden lg:flex lg:w-[30%] bg-linear-to-b from-[#050505] to-[#15191D] flex-col justify-center items-center p-[20px] text-center h-screen sticky top-0">
                    {/* Logo + Text Horizontal Layout */}
                    <div className="flex items-center gap-0 mb-8">
                        <img
                            src={inai_logo}
                            alt="INAI Logo"
                            className="object-contain w-[80px] h-[80px]"
                        />
                        <h1 className="text-white text-[32px] font-bold tracking-wide p-0 m-0">
                            INAI News
                        </h1>
                    </div>

                    {/* Image Carousel - 3 Images with Hidden Scroll */}
                    <div className="w-full mb-8 overflow-hidden">
                        <div
                            className="flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-2"
                            style={{
                                scrollbarWidth: 'none',
                                msOverflowStyle: 'none',
                                WebkitOverflowScrolling: 'touch'
                            }}
                        >
                            <div className="shrink-0 snap-center w-full">
                                <img
                                    src={newspaper_logo}
                                    alt="News 1"
                                    className="w-full h-64 object-contain rounded-lg"
                                />
                            </div>
                            <div className="shrink-0 snap-center w-full">
                                <img
                                    src={newspaper_logo}
                                    alt="News 2"
                                    className="w-full h-64 object-contain rounded-lg"
                                />
                            </div>
                            <div className="shrink-0 snap-center w-full">
                                <img
                                    src={newspaper_logo}
                                    alt="News 3"
                                    className="w-full h-64 object-contain rounded-lg"
                                />
                            </div>
                        </div>
                    </div>

                    <h1
                        className="text-white text-center text-[29px] font-bold leading-[100%] mb-4"
                        style={{
                            fontFamily: '"Bricolage Grotesque", sans-serif',
                            letterSpacing: '0%',
                            verticalAlign: 'middle',
                        }}
                    >
                        News crafted with <br /> responsibility delivered <br /> with integrity.
                    </h1>
                    <p className="text-gray-400 text-base text-[16px] max-w-xs">
                        Stay Informed with Trusted News, Anytime.
                    </p>
                </div>

                {/* City selection panel */}
                <div className="w-full lg:w-[70%] bg-[#050505] flex flex-col px-5 sm:px-12 lg:px-24 py-8 sm:py-10 lg:py-12 overflow-y-auto h-screen">
                    <div className="mx-auto w-full max-w-2xl flex flex-col h-full">
                        <h2 className="text-[30px] font-semibold text-white text-center mb-6">City</h2>

                        {/* Search Bar */}
                        <div className="relative mb-6">
                            <input
                                type="text"
                                placeholder="Search..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-[#0E0E0E] border border-white/18 rounded-md py-2.5 pl-12 pr-6 text-white placeholder-white/50 focus:outline-none focus:border-white/45 focus:bg-[#121212] transition-all duration-200"
                            />
                            <svg
                                className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                />
                            </svg>
                        </div>

                        {/* Cities Grid - Scrollable */}
                        <section className="grid gap-3 sm:grid-cols-3 flex-1 overflow-y-auto mb-6 content-start">
                            {isLoadingCities ? (
                                <div className="col-span-3 flex flex-col items-center justify-center py-12">
                                    <Loading simple={true} themeMode="dark" className="bg-transparent min-h-0" />
                                    <p className="text-white/60 text-sm mt-4">Loading cities...</p>
                                </div>
                            ) : filteredCities.length === 0 ? (
                                <div className="col-span-3 flex flex-col items-center justify-center py-12">
                                    <p className="text-white/60 text-sm">No cities found matching your search</p>
                                </div>
                            ) : (
                                filteredCities.map((city) => {
                                    const cityName = city.city_name || city.name || city;
                                    const isSelected = selectedCity === cityName;
                                    return (
                                        <button
                                            key={city.id || city}
                                            type="button"
                                            onClick={() => setSelectedCity(cityName)}
                                            className={`flex h-[68px] w-full min-w-[180px] items-center justify-center rounded-[18px] border text-[17px] font-semibold tracking-wide transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 cursor-pointer ${isSelected
                                                ? 'border-white/75 bg-[#121212] text-white shadow-[0_12px_28px_rgba(0,0,0,0.45),0_0_32px_rgba(255,255,255,0.28)]'
                                                : 'border-white/18 bg-[#0E0E0E] text-white/75 hover:text-white hover:border-white/45 hover:shadow-[0_12px_26px_rgba(0,0,0,0.5),0_0_24px_rgba(255,255,255,0.18)]'
                                                }`}
                                        >
                                            {cityName}
                                        </button>
                                    );
                                })
                            )}
                        </section>

                        {/* Continue Button - Fixed at Bottom */}
                        <footer className="flex flex-col items-center gap-5 pt-4 border-t border-white/10">
                            <div className="relative w-full max-w-[682px]">
                                <button
                                    type="button"
                                    onClick={handleContinue}
                                    className={`group relative w-full overflow-hidden rounded-[7px] border border-transparent px-8 py-[15px] text-lg font-semibold text-white shadow-[0_18px_38px_rgba(0,0,0,0.55)] transition-all duration-300 ${selectedCity
                                        ? 'bg-[linear-gradient(180deg,#050505_0%,#15191D_100%)] [border-image-source:linear-gradient(180deg,#404142_0%,#050505_100%)] [border-image-slice:1] hover:-translate-y-[1px] cursor-pointer'
                                        : 'bg-[linear-gradient(180deg,#050505_0%,#15191D_100%)] opacity-60 cursor-not-allowed [border-image-source:linear-gradient(180deg,#404142_0%,#050505_100%)] [border-image-slice:1] hover:translate-y-0'
                                        }`}
                                    disabled={!selectedCity}
                                >
                                    <span className="relative z-10">Continue</span>
                                    <span
                                        className={`pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-white to-transparent opacity-0 transition-all duration-700 -skew-y-12 -translate-y-full ${selectedCity ? 'group-hover:opacity-20 group-hover:translate-y-full' : ''
                                            }`}
                                        aria-hidden
                                    />
                                </button>
                            </div>
                        </footer>
                    </div>
                </div>
            </div>
        </>
    );
};

export default City;