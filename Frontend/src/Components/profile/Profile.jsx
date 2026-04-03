import React, { useEffect, useMemo, useState } from 'react';

import { useLocation, useNavigate } from 'react-router-dom';

import Navbar from '../Navbar/Navbar';

import { useTheme } from '../../Context/ThemeContext';

import { useProfile } from '../../Context/ProfileContext';



import profileSidebarIcon from '../../assets/icons/User.svg';

import notificationSidebarIcon from '../../assets/icons/Notification.svg';

import categorySidebarIcon from '../../assets/icons/category.svg';

import securitySidebarIcon from '../../assets/icons/Security.svg';

import stateSidebarIcon from '../../assets/icons/Building-estate.svg';

import citySidebarIcon from '../../assets/icons/City-one.svg';

import languageSidebarIcon from '../../assets/icons/languages.svg';

import defaultProfileIcon from '../../assets/icons/Default_profile.svg';

import topNewsIcon from '../../assets/icons/Top News.svg';

import stateIcon from '../../assets/icons/State.svg';

import localCityIcon from '../../assets/icons/Local City.svg';

import entertainmentIcon from '../../assets/icons/Entertainment.svg';

import indiaNationalIcon from '../../assets/icons/India National.svg';

import internationalIcon from '../../assets/icons/International.svg';

import originalsIcon from '../../assets/icons/Orignals Technology.svg';

import businessIcon from '../../assets/icons/Business.svg';

import shareMarketingIcon from '../../assets/icons/Share Marketing.svg';

import itAiIcon from '../../assets/icons/IT & AI News.svg';

import careerIcon from '../../assets/icons/Career.svg';

import jobIcon from '../../assets/icons/Job.svg';

import sportsIcon from '../../assets/icons/Sports.svg';

import cricketIcon from '../../assets/icons/Cricket.svg';

import techScienceIcon from '../../assets/icons/Tech & Science.svg';

import magazineIcon from '../../assets/icons/Magazine.svg';

import historyIcon from '../../assets/icons/History.svg';

import lifestyleIcon from '../../assets/icons/Lifestyle.svg';

import healthIcon from '../../assets/icons/Health.svg';

import mostReadIcon from '../../assets/icons/Most Read.svg';

import weatherIcon from '../../assets/icons/Weather.svg';

import educationIcon from '../../assets/icons/Education.svg';

import politicsIcon from '../../assets/icons/Politics.svg';

import spiritualIcon from '../../assets/icons/Spiritual.svg';

import utilityIcon from '../../assets/icons/Utility.svg';

import allNewsIcon from '../../assets/icons/All News.svg';

import astrologyIcon from '../../assets/icons/Astrology.svg';

import festivalIcon from '../../assets/icons/Festival.svg';

import crimeIcon from '../../assets/icons/Crime.svg';

import agricultureIcon from '../../assets/icons/Agriculture.svg';

import celebritiesIcon from '../../assets/icons/Celebrities.svg';



import {

    updateProfile,

    changePassword,

    fetchProfileData,

    fetchUserNotifications,

    deleteNotification as deleteNotificationAPI,

    checkLatestNews

} from '../../services/api';



const API_CATEGORIES = ['Top News', 'State', 'Local City', 'Entertainment', 'India National', 'International', 'Originals', 'Business', 'Share Marketing', 'IT & AI News', 'Career', 'Job', 'Sports', 'Cricket', 'Tech & Science', 'Magazine', 'History', 'Lifestyle', 'Health', 'Most Read', 'Weather', 'Education', 'Politics', 'Spiritual', 'Utility', 'All News', 'Astrology', 'Festival', 'Crime', 'Agriculture', 'Celebrities'];



// Get defaults from localStorage to prevent flashing

const getStoredProfileName = () => {

    try {

        return localStorage.getItem('profileName') || '.';

    } catch {

        return '.';

    }

};



const getStoredProfileEmail = () => {

    try {

        const stored = localStorage.getItem('profileDetails');

        if (stored) {

            const data = JSON.parse(stored);

            return data.email || 'user@example.com';

        }

    } catch { }

    return 'user@example.com';

};



const DEFAULT_PROFILE_NAME = getStoredProfileName();

const DEFAULT_PROFILE_EMAIL = getStoredProfileEmail();

const DEFAULT_FIRST_NAME = DEFAULT_PROFILE_NAME.split(' ')[0] || 'User';

const DEFAULT_LAST_NAME = DEFAULT_PROFILE_NAME.split(' ').slice(1).join(' ') || '';



const sidebarItems = [

    {

        key: 'profile',

        label: 'Profile',

    },

    {

        key: 'security',

        label: 'Security',

    },

    {

        key: 'notification',

        label: 'Notification',

    },

    // {

    //     key: 'category',

    //     label: 'Category',

    // },

    // {

    //     key: 'state',

    //     label: 'State',

    // },

    // {

    //     key: 'city',

    //     label: 'City',

    // },

    // {

    //     key: 'language',

    //     label: 'Language',

    // },

];



const renderSidebarIcon = (key, isActive, theme) => {

    // Determine brightness based on theme and active state

    // Light Mode:

    // - Active: filters to black/dark gray (brightness 0.2)

    // - Inactive: regular icon (assumed to be dark friendly, so might need adjustment for light mode if icons are white)



    // Actually, looking at the icons, they seem to be designed for dark mode (white icons).

    // In light mode:

    // - Active: Text is dark, so icon should be dark.

    // - Inactive: Text is gray, icon should be gray.



    // Let's rely on CSS filters/classes if possible or simple dynamic styles. 

    // Since we are passing 'theme', we can condition it.



    const isLight = theme === 'light';



    const finalStyle = isActive

        ? (isLight ? {} : { filter: 'brightness(0)' }) // Active: Light Mode -> White (Original). Dark Mode -> Black.

        : (isLight ? { filter: 'invert(1)' } /* Inactive Light -> Icon Dark */ : {} /* Inactive Dark -> Icon White */);





    switch (key) {

        case 'notification':

            return <img src={notificationSidebarIcon} alt="Notification" className="h-6 w-6 object-contain brightness-0 dark:brightness-0 dark:invert" />;

        case 'category':

            return <img src={categorySidebarIcon} alt="Category" className="h-6 w-6 object-contain brightness-0 dark:brightness-0 dark:invert" />;

        case 'security':

            return <img src={securitySidebarIcon} alt="Security" className="h-6 w-6 object-contain brightness-0 dark:brightness-0 dark:invert" />;

        case 'state':

            return <img src={stateSidebarIcon} alt="State" className="h-6 w-6 object-contain brightness-0 dark:brightness-0 dark:invert" />;

        case 'city':

            return <img src={citySidebarIcon} alt="City" className="h-6 w-6 object-contain brightness-0 dark:brightness-0 dark:invert" />;

        case 'language':

            return <img src={languageSidebarIcon} alt="Language" className="h-6 w-6 object-contain brightness-0 dark:brightness-0 dark:invert" />;

        case 'profile':

        default:

            return <img src={profileSidebarIcon} alt="Profile" className="h-6 w-6 object-contain brightness-0 dark:brightness-0 dark:invert" />;

    }

};



const EyeIcon = ({ isVisible }) => (

    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" className="h-5 w-5">

        <path

            d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"

            stroke="currentColor"

            strokeWidth="1.5"

            strokeLinecap="round"

            strokeLinejoin="round"

        />

        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />

        {!isVisible && (

            <path

                d="M4 4l16 16"

                stroke="currentColor"

                strokeWidth="1.5"

                strokeLinecap="round"

                strokeLinejoin="round"

            />

        )}

    </svg>

);



const Profile = () => {

    const navigate = useNavigate();

    const location = useLocation();

    const { theme: selectedTheme } = useTheme(); // Use ThemeContext
    const { updateProfile: updateProfileContext, profileDetails: contextProfileDetails } = useProfile(); // Use ProfileContext

    const isLight = selectedTheme === 'light';



    // Initialize from localStorage to prevent flashing

    const [profileData, setProfileData] = useState(() => {

        try {

            const stored = localStorage.getItem('profileDetails');

            return stored ? JSON.parse(stored) : null;

        } catch {

            return null;

        }

    });

    const [isLoading, setIsLoading] = useState(false);

    const [error, setError] = useState(null);

    // Initialize activeTab based on screen size

    const [activeTab, setActiveTab] = useState(() => {

        if (typeof window !== 'undefined') {

            return window.innerWidth >= 768 ? 'profile' : null;

        }

        return 'profile';

    });



    // Handle Resize

    useEffect(() => {

        const handleResize = () => {

            if (window.innerWidth >= 768 && !activeTab) {

                setActiveTab('profile');

            }

        };



        window.addEventListener('resize', handleResize);

        return () => window.removeEventListener('resize', handleResize);

    }, [activeTab]);



    useEffect(() => {

        const requestedTab = location?.state?.activeTab;

        if (requestedTab === 'profile' || requestedTab === 'security' || requestedTab === 'notification') {

            setActiveTab(requestedTab);

        }

    }, [location?.state?.activeTab]);

    // Sync with global context
    useEffect(() => {
        if (contextProfileDetails) {
            setProfileData(prev => ({ ...prev, ...contextProfileDetails }));
        }
    }, [contextProfileDetails]);



    // Check authentication on mount

    useEffect(() => {

        const checkAuth = () => {

            const authToken = localStorage.getItem('authToken');

            const userData = localStorage.getItem('userData');

            const profileDetails = localStorage.getItem('profileDetails');



            console.log('🔐 Profile Auth Check:', {

                hasAuthToken: !!authToken,

                hasUserData: !!userData,

                hasProfileDetails: !!profileDetails

            });



            // If ANY authentication data exists, allow access

            // Changed from AND (&&) to OR (||) - user needs at least ONE

            const isAuthenticated = authToken || userData || profileDetails;



            if (!isAuthenticated) {

                console.log('❌ No authentication found, redirecting to signin');

                navigate('/signin', { replace: true });

                return false;

            }



            console.log('✅ Authentication verified, staying on profile page');

            return true;

        };



        checkAuth();

    }, [navigate]);



    // Fetch notifications from API
    const [notifications, setNotifications] = useState([]);
    const [notificationsLoading, setNotificationsLoading] = useState(true);

    // Browser notification state
    const [browserNotificationsEnabled, setBrowserNotificationsEnabled] = useState(() => {
        return localStorage.getItem('browserNotificationsEnabled') === 'true';
    });

    // Fetch notifications from backend
    useEffect(() => {
        const loadNotifications = async () => {
            try {
                setNotificationsLoading(true);
                const response = await fetchUserNotifications();
                if (response.success && response.notifications) {
                    setNotifications(response.notifications);
                }
            } catch (error) {
                console.error('Error loading notifications:', error);
                // Keep notifications empty on error
            } finally {
                setNotificationsLoading(false);
            }
        };

        loadNotifications();
    }, []);

    // News notification polling when browser notifications are enabled
    useEffect(() => {
        if (!browserNotificationsEnabled) {
            return;
        }

        const pollInterval = 30000; // 30 seconds
        let intervalId;

        const checkForNewNews = async () => {
            try {
                // Get last checked timestamp from localStorage
                const lastChecked = localStorage.getItem('lastNewsCheck') || new Date().toISOString();

                // Get user's language preference
                const userData = JSON.parse(localStorage.getItem('userData') || '{}');
                const languageId = userData.language || 4; // Default to Gujarati

                console.log('🔔 Checking for latest news...');
                const response = await checkLatestNews(lastChecked, languageId);

                if (response.has_new && response.news) {
                    console.log('✅ New news found:', response.news.title);

                    // Show browser notification
                    const { showNewsNotification } = await import('../../services/notificationService');
                    showNewsNotification(response.news);

                    // Update last checked timestamp
                    localStorage.setItem('lastNewsCheck', new Date().toISOString());
                }
            } catch (error) {
                console.error('Error checking for new news:', error);
            }
        };

        // Check immediately on mount
        checkForNewNews();

        // Then check every 30 seconds
        intervalId = setInterval(checkForNewNews, pollInterval);

        return () => {
            if (intervalId) {
                clearInterval(intervalId);
            }
        };
    }, [browserNotificationsEnabled]);



    const categoryIconMap = useMemo(

        () => ({

            'Top News': topNewsIcon,

            State: stateIcon,

            'Local City': localCityIcon,

            'Local / City': localCityIcon,

            Entertainment: entertainmentIcon,

            'India National': indiaNationalIcon,

            'India / National': indiaNationalIcon,

            International: internationalIcon,

            'Originals / Technology': originalsIcon,

            Originals: originalsIcon,

            Technology: originalsIcon,

            Business: businessIcon,

            'Share Marketing': shareMarketingIcon,

            'IT & AI News': itAiIcon,

            Career: careerIcon,

            Job: jobIcon,

            Sports: sportsIcon,

            Cricket: cricketIcon,

            'Tech & Science': techScienceIcon,

            Magazine: magazineIcon,

            History: historyIcon,

            Lifestyle: lifestyleIcon,

            Health: healthIcon,

            'Most Read': mostReadIcon,

            Weather: weatherIcon,

            Education: educationIcon,

            Politics: politicsIcon,

            Spiritual: spiritualIcon,

            Utility: utilityIcon,

            'All News': allNewsIcon,

            Astrology: astrologyIcon,

            Festival: festivalIcon,

            Crime: crimeIcon,

            Agriculture: agricultureIcon,

            Celebrities: celebritiesIcon,

        }),

        []

    );



    const profileCategories = useMemo(

        () =>

            API_CATEGORIES.map((category) => ({

                name: category,

                icon: categoryIconMap[category] || allNewsIcon,

                enabled: true,

            })),

        [categoryIconMap]

    );



    const [selectedCategories, setSelectedCategories] = useState(() => profileCategories);

    const [securityVisibility, setSecurityVisibility] = useState({

        current: false,

        new: false,

        confirm: false,

    });



    // State selection

    const indianStates = [

        'Delhi',

        'Gujarat',

        'Uttar Pradesh',

        'Tamil Nadu',

        'Andhra Pradesh / Telangana',

        'Karnataka',

        'Kerala',

        'West Bengal',

        'Maharashtra',

        'Punjab',

        'Odisha',

        'Assam',

        'Telangana',

        'Sikkim'

    ];

    const [selectedState, setSelectedState] = useState('Delhi');



    // City selection

    const indianCities = [

        'Mumbai',

        'Delhi',

        'Bangalore',

        'Hyderabad',

        'Ahmedabad',

        'Chennai',

        'Kolkata',

        'Pune',

        'Jaipur',

        'Surat',

        'Lucknow',

        'Kanpur',

        'Nagpur',

        'Indore'

    ];

    const [selectedCity, setSelectedCity] = useState('Mumbai');



    // Language selection

    const languages = [

        'English',

        'Hindi',

        'Gujarati',

        'Tamil',

        'Telugu',

        'Kannada',

        'Malayalam',

        'Bengali',

        'Marathi',

        'Punjabi',

        'Odia',

        'Assamese'

    ];

    const [selectedLanguage, setSelectedLanguage] = useState('English');



    useEffect(() => {

        setSelectedCategories(profileCategories);

    }, [profileCategories]);



    const handleCategoryToggle = (categoryName) => {

        setSelectedCategories((prev) =>

            prev.map((category) =>

                category.name === categoryName ? { ...category, enabled: !category.enabled } : category

            )

        );

    };



    const toggleSecurityVisibility = (field) => {

        setSecurityVisibility((prev) => ({

            ...prev,

            [field]: !prev[field],

        }));

    };



    const handleProfileUpdate = async (e) => {

        e.preventDefault();

        setIsLoading(true);

        setError(null);



        try {

            const formData = new FormData(e.target);

            const data = {

                first_name: formData.get('firstName'),

                last_name: formData.get('lastName'),

                email: formData.get('email'),

                state_name: formData.get('state'),

                city_name: formData.get('city'),

                preferred_language: formData.get('language')

            };



            await updateProfile(data);



            // Refresh local profile data

            const updatedData = { ...profileData, ...data };

            // Map back snake_case to what component expects if inconsistent, 

            // but fetchProfileData returns snake_case mostly.

            setProfileData(updatedData);

            localStorage.setItem('profileDetails', JSON.stringify(updatedData));

            // Update ProfileContext to trigger reactive updates across the app
            updateProfileContext(updatedData);



            if (data.first_name || data.last_name) {

                const fullName = [data.first_name, data.last_name].filter(Boolean).join(' ');

                if (fullName) localStorage.setItem('profileName', fullName);

            }



            alert('Profile updated successfully!');

        } catch (err) {

            console.error('Profile update error:', err);

            setError(err.message);

            alert(`Failed to update profile: ${err.message}`);

        } finally {

            setIsLoading(false);

        }

    };



    const handleSecurityUpdate = async (e) => {

        e.preventDefault();

        setIsLoading(true);

        setError(null);



        try {

            const formData = new FormData(e.target);

            const currentPassword = formData.get('current');

            const newPassword = formData.get('new');

            const confirmPassword = formData.get('confirm');



            if (newPassword !== confirmPassword) {

                throw new Error('New passwords do not match');

            }



            if (newPassword.length < 6) {

                throw new Error('Password must be at least 6 characters long');

            }



            await changePassword(currentPassword, newPassword);



            alert('Password changed successfully!');

            e.target.reset(); // Clear the form

        } catch (err) {

            console.error('Security update error:', err);

            setError(err.message);

            alert(`Failed to update password: ${err.message}`);

        } finally {

            setIsLoading(false);

        }

    };



    // Removed API call for instant page load

    // Fetch profile data on mount

    useEffect(() => {

        let isMounted = true;



        const loadProfile = async () => {

            const token = localStorage.getItem('authToken');

            if (!token) {

                console.warn('⚠️ No auth token found, using cached profile data');

                return;

            }



            setIsLoading(true);

            try {

                const data = await fetchProfileData();



                if (isMounted && data) {

                    setProfileData(data);

                    // Update localStorage

                    localStorage.setItem('profileDetails', JSON.stringify(data));



                    // Also update profileName if present

                    if (data.first_name || data.last_name) {

                        const fullName = [data.first_name, data.last_name].filter(Boolean).join(' ');

                        if (fullName) localStorage.setItem('profileName', fullName);

                    }

                }

            } catch (err) {

                if (isMounted) {

                    console.warn('⚠️ Profile fetch failed, using cached data:', err.message);

                    // Don't set error state - just continue with cached data

                    // This prevents logout when token is expired

                }

            } finally {

                if (isMounted) {

                    setIsLoading(false);

                }

            }

        };



        loadProfile();



        return () => {

            isMounted = false;

        };

    }, []);



    const profileName = useMemo(() => {

        // Try to get from profileData first

        if (profileData) {

            return (

                profileData.name ??

                profileData.fullName ??

                profileData.full_name ??

                profileData.username ??

                profileData.displayName ??

                profileData.display_name ??

                DEFAULT_PROFILE_NAME

            );

        }



        // Fallback to localStorage to prevent flashing

        try {

            const storedName = localStorage.getItem('profileName');

            if (storedName) return storedName;

        } catch { }



        return DEFAULT_PROFILE_NAME;

    }, [profileData]);



    const profileEmail = useMemo(() => {

        // Try to get from profileData first

        if (profileData) {

            return (

                profileData.email ??

                profileData.contactEmail ??

                profileData.contact_email ??

                profileData.primaryEmail ??

                profileData.primary_email ??

                DEFAULT_PROFILE_EMAIL

            );

        }



        // Fallback to localStorage to prevent flashing

        try {

            const stored = localStorage.getItem('profileDetails');

            if (stored) {

                const data = JSON.parse(stored);

                return data.email ?? DEFAULT_PROFILE_EMAIL;

            }

        } catch { }



        return DEFAULT_PROFILE_EMAIL;

    }, [profileData]);



    const [defaultFirstName, defaultLastName] = useMemo(() => {

        if (!profileData) {

            return [DEFAULT_FIRST_NAME, DEFAULT_LAST_NAME];

        }



        const fallbackName = (profileName || `${DEFAULT_FIRST_NAME} ${DEFAULT_LAST_NAME}`).trim();

        const pieces = fallbackName.split(/\s+/);



        const first =

            profileData.first_name ??

            profileData.firstName ??

            profileData.given_name ??

            pieces[0] ??

            DEFAULT_FIRST_NAME;



        const last =

            profileData.last_name ??

            profileData.lastName ??

            profileData.family_name ??

            (pieces.slice(1).join(' ') || DEFAULT_LAST_NAME);



        return [first, last];

    }, [profileData, profileName]);



    return (

        <div className={`relative min-h-screen overflow-x-hidden ${isLight ? 'bg-[#F5F5F5] text-black' : 'bg-[#050505] text-white'}`}>

            <div className="w-full max-w-[1920px] mx-auto">

                <div className={`sticky top-0 z-50 ${isLight ? 'bg-[#F5F5F5]' : 'bg-[#050505]'}`}>

                    <Navbar showTopBars showCategoryBar={false} className={`rounded-none border-t-0 ${isLight ? 'border-black/10' : 'border-white/10'}`} />

                </div>



                <main className={`${activeTab ? 'max-md:px-0 max-md:py-0' : 'px-2 py-12'} md:px-2 md:py-12 lg:px-[140px]`}>

                    <div className="flex flex-col gap-8 min-h-[80vh]">

                        <section className="grid gap-6 md:grid-cols-[280px_minmax(0,1fr)] items-start">

                            {/* Sidebar - Visible on Mobile if no activeTab, Always visible on Tablet+ */}

                            <aside className={`md:sticky md:top-24 rounded-xl border p-0 overflow-hidden ${isLight ? 'shadow-none border-black/10 bg-white' : 'shadow-none border-white/15 bg-[#080808]'} ${activeTab ? 'max-md:hidden' : 'block'}`}>

                                {/* Mobile Back Button Header - visible only on mobile when showing sidebar */}

                                <div className={`md:hidden sticky top-0 px-6 py-4 flex items-center gap-3 z-10 ${isLight ? 'bg-white' : 'bg-[#080808]'} border-b ${isLight ? 'border-black/10' : 'border-white/10'}`}>

                                    <button

                                        onClick={() => {
                                            sessionStorage.setItem('shouldOpenSettings', 'true');
                                            navigate(-1);
                                        }}

                                        className={`p-2 rounded-full ${isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'} cursor-pointer`}

                                    >

                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">

                                            <path d="M19 12H5" />

                                            <path d="M12 19l-7-7 7-7" />

                                        </svg>

                                    </button>

                                    <h2 className="text-xl font-bold">Settings</h2>

                                </div>

                                <div className="flex flex-col">

                                    {sidebarItems.map((item) => {

                                        const isActive = item.key === activeTab;

                                        // Mobile: Show all items when no tab selected (activeTab is null)

                                        // Tablet+: Highlight active, show all



                                        return (

                                            <button

                                                key={item.key}

                                                type="button"

                                                onClick={() => setActiveTab(item.key)}

                                                className={`group relative flex w-full items-center justify-between px-6 py-5 text-left transition cursor-pointer ${

                                                    // Tablet/Desktop Active Styles

                                                    isActive

                                                        ? 'md:bg-[#EEEEEE] md:dark:bg-[#1A1A1A] md:font-semibold'

                                                        : 'hover:bg-[#F5F5F5] dark:hover:bg-[#1A1A1A]'

                                                    } ${isActive ? (isLight ? 'bg-[#EEEEEE] text-black font-semibold' : 'bg-[#1A1A1A] text-white font-semibold') : (isLight ? 'text-black/80' : 'text-white/80')} max-md:border-b max-md:border-white/5 max-md:last:border-0 md:first:rounded-t-xl md:last:rounded-b-xl`}

                                            >

                                                <div className="flex items-center gap-4">

                                                    <span className={`transition ${isActive ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'}`}>

                                                        {renderSidebarIcon(item.key, isActive, selectedTheme)}

                                                    </span>

                                                    <span className={`text-[15px] font-medium tracking-wide ${isActive

                                                        ? (isLight ? 'text-black' : 'text-white')

                                                        : (isLight ? 'text-black' : 'text-[#E0E0E0]')

                                                        }`}>

                                                        {item.label}

                                                    </span>

                                                </div>



                                                {/* Right Chevron for Mobile/Tablet Design */}

                                                <svg

                                                    xmlns="http://www.w3.org/2000/svg"

                                                    viewBox="0 0 24 24"

                                                    fill="none"

                                                    stroke="currentColor"

                                                    strokeWidth="2"

                                                    strokeLinecap="round"

                                                    strokeLinejoin="round"

                                                    className={`h-4 w-4 transition-transform ${isLight ? 'text-black/30' : 'text-white/30'} ${isActive ? 'max-md:translate-x-1' : ''}`}

                                                >

                                                    <polyline points="9 18 15 12 9 6" />

                                                </svg>

                                            </button>

                                        );

                                    })}

                                </div>

                            </aside>



                            {/* Main Content Area - Hidden on Mobile if no activeTab, Always visible on Tablet+ */}

                            <div className={`transition-all duration-200 ${activeTab ? 'max-md:fixed max-md:inset-0 max-md:z-50 max-md:w-screen max-md:h-dvh max-md:px-4 max-md:py-0 max-md:overflow-x-hidden' : ''} px-4 py-4 md:px-8 md:py-8 md:rounded-xl md:border ${isLight ? 'bg-[#F5F5F5] md:bg-white md:border-black/10 md:shadow-none' : 'bg-[#050505] md:bg-[#080808] md:border-white/10 md:shadow-[0_25px_60px_rgba(0,0,0,0.45)]'} ${!activeTab ? 'max-md:hidden' : 'block'} min-h-[600px] max-md:overflow-y-auto`}>





                                {/* Mobile Back Button */}

                                <div className={`md:hidden sticky top-0 -mx-4 mb-6 px-6 py-4 flex items-center gap-3 z-10 ${isLight ? 'bg-[#F5F5F5]' : 'bg-[#050505]'} border-b ${isLight ? 'border-black/10' : 'border-white/10'}`}>

                                    <button

                                        onClick={() => {
                                            sessionStorage.setItem('shouldOpenSettings', 'true');
                                            navigate(-1);
                                        }}

                                        className={`p-2 rounded-full ${isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'} cursor-pointer`}

                                    >

                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">

                                            <path d="M19 12H5" />

                                            <path d="M12 19l-7-7 7-7" />

                                        </svg>

                                    </button>

                                    <h2 className="text-xl font-bold">{sidebarItems.find(i => i.key === activeTab)?.label || 'Back'}</h2>

                                </div>

                                {activeTab === 'profile' && (

                                    <div className="max-md:px-4 max-md:pb-6">

                                        <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">

                                            <div className="flex items-center gap-5 min-w-0">

                                                <div className="relative">

                                                    <span className={`flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border ${isLight ? 'border-black/10 bg-gray-100' : 'border-white/15 bg-[#0E0E0E]'}`}>

                                                        <img

                                                            src={defaultProfileIcon}

                                                            alt="Profile picture"

                                                            className={`h-full w-full object-cover ${isLight ? 'brightness-0 opacity-20' : ''}`}

                                                        />

                                                    </span>

                                                    <button

                                                        type="button"

                                                        className={`absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border shadow-[0_8px_15px_rgba(255,255,255,0.25)] cursor-pointer ${isLight ? 'border-black/20 bg-black text-white' : 'border-white/20 bg-white text-[#050505]'

                                                            }`}

                                                        aria-label="Update profile picture"

                                                    >

                                                        <svg

                                                            xmlns="http://www.w3.org/2000/svg"

                                                            viewBox="0 0 24 24"

                                                            fill="none"

                                                            className="h-4 w-4"

                                                        >

                                                            <path

                                                                d="M21 17a2 2 0 0 1-2 2H5l-2 2V7a2 2 0 0 1 2-2h2.17a2 2 0 0 0 1.41-.59L11 2h2l2.41 2.41A2 2 0 0 0 16.83 5H19a2 2 0 0 1 2 2Z"

                                                                stroke="currentColor"

                                                                strokeWidth="1.5"

                                                                strokeLinecap="round"

                                                                strokeLinejoin="round"

                                                            />

                                                            <path

                                                                d="M12 11v6M9 14h6"

                                                                stroke="currentColor"

                                                                strokeWidth="1.5"

                                                                strokeLinecap="round"

                                                                strokeLinejoin="round"

                                                            />

                                                        </svg>

                                                    </button>

                                                </div>



                                                <div className="min-w-0">

                                                    <h2 className={`text-2xl font-semibold ${isLight ? 'text-black' : 'text-white'}`}>{defaultFirstName}</h2>

                                                    <p className={`text-sm break-all ${isLight ? 'text-black/50' : 'text-white/50'}`}>{profileEmail}</p>

                                                </div>

                                            </div>

                                        </div>



                                        <form key={profileData ? `profile-loaded-${profileData.city || profileData.city_name || ''}-${profileData.state || profileData.state_name || ''}` : 'profile-initial'} className="space-y-8" onSubmit={handleProfileUpdate}>

                                            <div className="grid gap-6 md:grid-cols-2">

                                                <label className="flex flex-col gap-2 text-sm">

                                                    <span className={`${isLight ? 'text-black/60' : 'text-white/60'}`}>First Name</span>

                                                    <input

                                                        type="text"

                                                        name="firstName"

                                                        defaultValue={defaultFirstName}

                                                        className={`rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-opacity-100 ${isLight

                                                            ? 'border-black/10 bg-[#F5F5F5] text-black placeholder-black/40 focus:border-black/40'

                                                            : 'border-white/10 bg-[#0B0B0B] text-white placeholder-white/60 focus:border-white/40'

                                                            }`}

                                                    />

                                                </label>

                                                <label className="flex flex-col gap-2 text-sm">

                                                    <span className={`${isLight ? 'text-black/60' : 'text-white/60'}`}>Last Name</span>

                                                    <input

                                                        type="text"

                                                        name="lastName"

                                                        defaultValue={defaultLastName}

                                                        className={`rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-opacity-100 ${isLight

                                                            ? 'border-black/10 bg-[#F5F5F5] text-black placeholder-black/40 focus:border-black/40'

                                                            : 'border-white/10 bg-[#0B0B0B] text-white placeholder-white/60 focus:border-white/40'

                                                            }`}

                                                    />

                                                </label>

                                                <label className="flex flex-col gap-2 text-sm md:col-span-2">

                                                    <span className={`${isLight ? 'text-black/60' : 'text-white/60'}`}>Your Email</span>

                                                    <input

                                                        type="email"

                                                        name="email"

                                                        defaultValue={profileEmail}

                                                        className={`rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-opacity-100 ${isLight

                                                            ? 'border-black/10 bg-[#F5F5F5] text-black placeholder-black/40 focus:border-black/40'

                                                            : 'border-white/10 bg-[#0B0B0B] text-white placeholder-white/60 focus:border-white/40'

                                                            }`}

                                                    />

                                                </label>

                                            </div>



                                            <div className="grid gap-6 md:grid-cols-2">

                                                <label className="space-y-2">

                                                    <span className={`text-sm font-medium ${isLight ? 'text-black/70' : 'text-white/70'}`}>State</span>

                                                    <input

                                                        type="text"

                                                        name="state"

                                                        placeholder="Enter your state"

                                                        defaultValue={profileData?.state || profileData?.state_name || ''}

                                                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all ${isLight

                                                            ? 'border-black/10 bg-[#F5F5F5] text-black placeholder-black/30 focus:border-black/30 focus:bg-white'

                                                            : 'border-white/10 bg-[#0B0B0B] text-white placeholder-white/30 focus:border-white/30 focus:bg-[#101010]'

                                                            }`}

                                                    />

                                                </label>

                                                <label className="space-y-2">

                                                    <span className={`text-sm font-medium ${isLight ? 'text-black/70' : 'text-white/70'}`}>City</span>

                                                    <input

                                                        type="text"

                                                        name="city"

                                                        placeholder="Enter your city"

                                                        defaultValue={profileData?.city || profileData?.city_name || ''}

                                                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all ${isLight

                                                            ? 'border-black/10 bg-[#F5F5F5] text-black placeholder-black/30 focus:border-black/30 focus:bg-white'

                                                            : 'border-white/10 bg-[#0B0B0B] text-white placeholder-white/30 focus:border-white/30 focus:bg-[#101010]'

                                                            }`}

                                                    />

                                                </label>

                                                <label className="space-y-2">

                                                    <span className={`text-sm font-medium ${isLight ? 'text-black/70' : 'text-white/70'}`}>Language</span>

                                                    <input

                                                        type="text"

                                                        name="language"

                                                        placeholder="Select your preferred language"

                                                        defaultValue={profileData?.language_name || profileData?.preferredLanguage || profileData?.preferred_language || localStorage.getItem('preferredLanguage') || 'English'}

                                                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all ${isLight

                                                            ? 'border-black/10 bg-[#F5F5F5] text-black placeholder-black/30 focus:border-black/30 focus:bg-white'

                                                            : 'border-white/10 bg-[#0B0B0B] text-white placeholder-white/30 focus:border-white/30 focus:bg-[#101010]'

                                                            }`}

                                                    />

                                                </label>

                                            </div>



                                            {/* <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

                                                <button

                                                    type="submit"

                                                    disabled={isLoading}

                                                    className={`inline-flex items-center gap-2 rounded-lg border px-5 py-2 text-sm font-semibold transition ${isLoading ? 'cursor-wait' : 'cursor-pointer'} ${isLight

                                                        ? 'border-black bg-black text-white hover:bg-black/90'

                                                        : 'border-black bg-white text-black hover:bg-white/90'

                                                        }`}

                                                >

                                                    <span>Update</span>

                                                    <span aria-hidden="true" className="text-base leading-none">

                                                        &rarr;

                                                    </span>

                                                </button>

                                            </div> */}

                                        </form>

                                    </div>

                                )}



                                {activeTab === 'notification' && (

                                    <div className="max-md:px-4 max-md:pb-6">

                                        <div className="flex flex-col gap-8">

                                            <header className={`border-b pb-4 ${isLight ? 'border-black/5' : 'border-white/5'}`}>

                                                <h2 className={`text-3xl px-3 font-semibold ${isLight ? 'text-black' : 'text-white'}`}>Notifications</h2>

                                            </header>

                                            {/* Browser Notification Toggle */}
                                            <div className={`rounded-xl overflow-hidden ${isLight ? 'bg-white' : 'bg-[#080808]'}`}>
                                                <div className={`flex items-center justify-between px-6 py-5 border-b ${isLight ? 'border-black/10' : 'border-white/10'}`}>
                                                    <div className="flex items-start gap-4">
                                                        <div className={`flex h-12 w-12 items-center justify-center rounded-full border ${isLight ? 'border-[#3EE7FF]/30 bg-[#3EE7FF]/10 text-[#00bcd4]' : 'border-[#3EE7FF]/30 bg-[#0D1F24] text-[#3EE7FF]'}`}>
                                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                                                                <path d="M12 3.5a6.5 6.5 0 0 0-6.5 6.5c0 3.363-1.655 4.97-1.655 4.97a1 1 0 0 0 .745 1.63h14.82a1 1 0 0 0 .746-1.63s-1.656-1.607-1.656-4.97A6.5 6.5 0 0 0 12 3.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                                                                <path d="M9.75 18.5a2.25 2.25 0 0 0 4.5 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                                            </svg>
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <p className={`text-sm font-semibold ${isLight ? 'text-black' : 'text-white'}`}>Browser Notifications</p>
                                                            <p className={`text-xs mt-1 ${isLight ? 'text-black/50' : 'text-white/50'}`}>Get notified when new news is published</p>
                                                        </div>
                                                    </div>
                                                    <label className="relative inline-flex items-center cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            className="peer sr-only"
                                                            checked={browserNotificationsEnabled}
                                                            onChange={async (e) => {
                                                                const enabled = e.target.checked;
                                                                if (enabled) {
                                                                    // Request permission
                                                                    const { requestNotificationPermission } = await import('../../services/notificationService');
                                                                    const granted = await requestNotificationPermission();
                                                                    if (granted) {
                                                                        setBrowserNotificationsEnabled(true);
                                                                        localStorage.setItem('browserNotificationsEnabled', 'true');
                                                                    } else {
                                                                        alert('Please allow notifications in your browser settings');
                                                                    }
                                                                } else {
                                                                    setBrowserNotificationsEnabled(false);
                                                                    localStorage.setItem('browserNotificationsEnabled', 'false');
                                                                }
                                                            }}
                                                        />
                                                        <div className={`w-[44px] h-[24px] rounded-full transition-colors duration-200 ${isLight ? 'bg-gray-200 peer-checked:bg-black' : 'bg-white/20 peer-checked:bg-white/40'}`}></div>
                                                        <div className={`absolute left-[2px] top-[2px] w-[20px] h-[20px] bg-white rounded-full transition-transform duration-200 peer-checked:translate-x-[20px] flex items-center justify-center shadow-sm`}>
                                                        </div>
                                                    </label>
                                                </div>
                                            </div>

                                            <div className={`divide-y overflow-hidden rounded-xl ${isLight ? 'divide-black/10 bg-white' : 'divide-white/10 bg-[#080808]'

                                                }`}>

                                                {notifications.length > 0 ? (

                                                    notifications.map((notification) => (

                                                        <div

                                                            key={notification.id}
                                                            className={`flex items-start gap-4 px-6 py-5 transition cursor-pointer ${isLight ? 'hover:bg-black/5' : 'hover:bg-white/5'}`}
                                                            onClick={(e) => {
                                                                // Don't navigate if clicking delete button
                                                                if (e.target.closest('button')) return;

                                                                if (notification.link) {
                                                                    // Extract ID from link if possible, or just navigate
                                                                    navigate(notification.link);
                                                                } else if (notification.data?.news_id) {
                                                                    navigate(`/news-detail?id=${notification.data.news_id}`);
                                                                }
                                                            }}
                                                        >
                                                            {notification.image ? (
                                                                <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border border-black/10 dark:border-white/10">
                                                                    <img
                                                                        src={notification.image}
                                                                        alt={notification.title}
                                                                        className="h-full w-full object-cover"
                                                                        onError={(e) => {
                                                                            e.target.onerror = null;
                                                                            e.target.style.display = 'none';
                                                                            e.target.parentElement.innerHTML = '<div class="h-full w-full bg-gray-200 dark:bg-gray-800 flex items-center justify-center"><svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"></path></svg></div>';
                                                                        }}
                                                                    />
                                                                </div>
                                                            ) : (
                                                                <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full border ${isLight ? 'border-[#3EE7FF]/30 bg-[#3EE7FF]/10 text-[#00bcd4]' : 'border-[#3EE7FF]/30 bg-[#0D1F24] text-[#3EE7FF]'}`}>
                                                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                                                                        <path
                                                                            d="M12 3.5a6.5 6.5 0 0 0-6.5 6.5c0 3.363-1.655 4.97-1.655 4.97a1 1 0 0 0 .745 1.63h14.82a1 1 0 0 0 .746-1.63s-1.656-1.607-1.656-4.97A6.5 6.5 0 0 0 12 3.5Z"
                                                                            stroke="currentColor"
                                                                            strokeWidth="1.4"
                                                                            strokeLinecap="round"
                                                                            strokeLinejoin="round"
                                                                        />
                                                                        <path d="M9.75 18.5a2.25 2.25 0 0 0 4.5 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                                                    </svg>
                                                                </div>
                                                            )}

                                                            <div className="flex flex-1 flex-col gap-1">
                                                                <h4 className={`text-sm font-semibold ${isLight ? 'text-black' : 'text-white'}`}>
                                                                    {notification.title || 'Notification'}
                                                                </h4>
                                                                <p className={`text-xs leading-relaxed line-clamp-2 ${isLight ? 'text-black/60' : 'text-white/60'}`}>
                                                                    {notification.body || notification.message}
                                                                </p>
                                                            </div>

                                                            <div className="flex flex-col items-end gap-3 text-right">
                                                                <span className={`text-xs font-medium ${isLight ? 'text-black/40' : 'text-white/40'}`}>
                                                                    {notification.created_at ? new Date(notification.created_at).toLocaleDateString() : notification.date}
                                                                </span>

                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        deleteNotification(notification.id);
                                                                    }}
                                                                    className={`p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition ${isLight ? 'text-black/40 hover:text-red-500' : 'text-white/40 hover:text-red-400'}`}
                                                                    aria-label="Dismiss notification"
                                                                >
                                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ))
                                                ) : (

                                                    <div className={`px-6 py-12 text-center text-sm ${isLight ? 'text-black/50' : 'text-white/50'}`}>

                                                        You're all caught up! No new notifications at the moment.

                                                    </div>

                                                )}

                                            </div>

                                        </div>

                                    </div>

                                )}



                                {activeTab === 'security' && (

                                    <div className="max-md:px-4 max-md:pb-6">

                                        <div className="flex flex-col gap-10">

                                            <header className="space-y-2">

                                                <h2 className={`text-2xl font-semibold ${isLight ? 'text-black' : 'text-white'}`}>Security</h2>

                                                <p className={`text-sm ${isLight ? 'text-black/50' : 'text-white/50'}`}>

                                                    Update your password regularly to keep your account protected.

                                                </p>

                                            </header>



                                            <form className="space-y-6" onSubmit={handleSecurityUpdate}>

                                                {[

                                                    {

                                                        key: 'current',

                                                        label: 'Current Password',

                                                        placeholder: 'Enter current password',

                                                    },

                                                    {

                                                        key: 'new',

                                                        label: 'New Password',

                                                        placeholder: 'Create a new strong password',

                                                    },

                                                    {

                                                        key: 'confirm',

                                                        label: 'Confirm Password',

                                                        placeholder: 'Confirm your new password',

                                                    },

                                                ].map(({ key, label, placeholder }) => (

                                                    <label key={key} className={`flex flex-col gap-2 text-sm ${isLight ? 'text-black/70' : 'text-white/70'}`}>

                                                        <span className={`${isLight ? 'text-black/60' : 'text-white/60'}`}>{label}</span>

                                                        <div className="relative flex items-center">

                                                            <input

                                                                type={securityVisibility[key] ? 'text' : 'password'}

                                                                name={key}

                                                                placeholder={placeholder}

                                                                className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-opacity-100 ${isLight

                                                                    ? 'border-black/10 bg-[#F5F5F5] text-black placeholder-black/40 focus:border-black/30'

                                                                    : 'border-white/10 bg-[#101010] text-white placeholder-white/40 focus:border-white/30'

                                                                    }`}

                                                            />

                                                            <button

                                                                type="button"

                                                                onClick={() => toggleSecurityVisibility(key)}

                                                                className={`absolute right-3 inline-flex h-9 w-9 items-center justify-center rounded-full transition cursor-pointer ${isLight ? 'text-black/60 hover:text-black' : 'text-white/60 hover:text-white'

                                                                    }`}

                                                                aria-label={securityVisibility[key] ? 'Hide password' : 'Show password'}

                                                            >

                                                                <EyeIcon isVisible={securityVisibility[key]} />

                                                            </button>

                                                        </div>

                                                    </label>

                                                ))}



                                                <div className="pt-2">

                                                    <button

                                                        type="submit"

                                                        disabled={isLoading}

                                                        className={`inline-flex items-center gap-2 rounded-lg border px-5 py-2 text-sm font-semibold transition ${isLoading ? 'cursor-wait' : 'cursor-pointer'} ${isLight

                                                            ? 'border-black bg-black text-white hover:bg-black/90'

                                                            : 'border-black bg-white text-black hover:bg-white/90'

                                                            }`}

                                                    >

                                                        <span>Update Password</span>

                                                        <span aria-hidden="true" className="text-base leading-none">

                                                            &rarr;

                                                        </span>

                                                    </button>

                                                </div>

                                            </form>

                                        </div>

                                    </div>

                                )}



                                {activeTab === 'category' && (

                                    <div className="max-md:px-4 max-md:pb-6">

                                        <div className="flex flex-col">

                                            <div className={`overflow-hidden rounded-xl ${isLight ? 'bg-white' : 'bg-[#080808]'}`}>

                                                {selectedCategories.map((category) => (

                                                    <div

                                                        key={category.name}

                                                        className={`flex items-center justify-between px-0 py-5 transition ${isLight ? 'border-b border-black/5 last:border-0' : 'border-b border-gray-800 last:border-0'}`}

                                                    >

                                                        <div className="flex items-center gap-4">

                                                            <img src={category.icon} alt={category.name} className="h-6 w-6 object-contain" />

                                                            <span className={`text-[15px] font-medium ${isLight ? 'text-black' : 'text-white'}`}>{category.name}</span>

                                                        </div>



                                                        <label className="relative inline-flex items-center cursor-pointer">

                                                            <input

                                                                type="checkbox"

                                                                className="peer sr-only"

                                                                checked={category.enabled}

                                                                onChange={() => handleCategoryToggle(category.name)}

                                                            />

                                                            <div className={`w-[44px] h-[24px] rounded-full transition-colors duration-200 ${isLight ? 'bg-gray-200 peer-checked:bg-black' : 'bg-white/20 peer-checked:bg-white/40'}`}></div>

                                                            <div className={`absolute left-[2px] top-[2px] w-[20px] h-[20px] bg-white rounded-full transition-transform duration-200 peer-checked:translate-x-[20px] flex items-center justify-center shadow-sm`}>

                                                            </div>

                                                        </label>

                                                    </div>

                                                ))}

                                            </div>

                                        </div>

                                    </div>

                                )}



                                {activeTab === 'state' && (

                                    <div className="max-md:px-4 max-md:pb-6">

                                        <div className="flex flex-col gap-8 py-0">

                                            <div className={`overflow-hidden ${isLight ? 'bg-white' : 'bg-[#080808]'}`}>

                                                {indianStates.map((state) => (

                                                    <div

                                                        key={state}

                                                        className={`flex items-center justify-between px-6 py-5 transition cursor-pointer ${isLight ? 'text-black hover:bg-black/5' : 'text-white hover:bg-white/5'

                                                            }`}

                                                        onClick={() => setSelectedState(state)}

                                                    >

                                                        <span className={`text-base font-normal ${isLight ? 'text-black' : 'text-white'}`}>{state}</span>

                                                        <label className="relative inline-flex h-6 w-6 cursor-pointer items-center">

                                                            <input

                                                                type="radio"

                                                                name="state"

                                                                className="peer sr-only"

                                                                checked={selectedState === state}

                                                                onChange={() => setSelectedState(state)}

                                                            />

                                                            <span className={`absolute inset-0 rounded-full border-2 transition peer-checked:border-0 ${isLight

                                                                ? 'border-black/40 peer-checked:bg-black'

                                                                : 'border-white/40 peer-checked:bg-white'

                                                                }`} />

                                                        </label>

                                                    </div>

                                                ))}

                                            </div>

                                        </div>

                                    </div>

                                )}



                                {activeTab === 'city' && (

                                    <div className="max-md:px-4 max-md:pb-6">

                                        <div className="flex flex-col gap-8 py-0">

                                            <div className={`overflow-hidden ${isLight ? 'bg-white' : 'bg-[#080808]'}`}>

                                                {indianCities.map((city) => (

                                                    <div

                                                        key={city}

                                                        className={`flex items-center justify-between px-6 py-5 transition cursor-pointer ${isLight ? 'text-black hover:bg-black/5' : 'text-white hover:bg-white/5'

                                                            }`}

                                                        onClick={() => setSelectedCity(city)}

                                                    >

                                                        <span className={`text-base font-normal ${isLight ? 'text-black' : 'text-white'}`}>{city}</span>

                                                        <label className="relative inline-flex h-6 w-6 cursor-pointer items-center">

                                                            <input

                                                                type="radio"

                                                                name="city"

                                                                className="peer sr-only"

                                                                checked={selectedCity === city}

                                                                onChange={() => setSelectedCity(city)}

                                                            />

                                                            <span className={`absolute inset-0 rounded-full border-2 transition peer-checked:border-0 ${isLight

                                                                ? 'border-black/40 peer-checked:bg-black'

                                                                : 'border-white/40 peer-checked:bg-white'

                                                                }`} />

                                                        </label>

                                                    </div>

                                                ))}

                                            </div>

                                        </div>

                                    </div>

                                )}



                                {activeTab === 'language' && (

                                    <div className="max-md:px-4 max-md:pb-6">

                                        <div className="flex flex-col gap-8 py-0">

                                            <div className={`overflow-hidden ${isLight ? 'bg-white' : 'bg-[#080808]'}`}>

                                                {languages.map((language) => (

                                                    <div

                                                        key={language}

                                                        className={`flex items-center justify-between px-6 py-5 transition cursor-pointer ${isLight ? 'text-black hover:bg-black/5' : 'text-white hover:bg-white/5'

                                                            }`}

                                                        onClick={() => setSelectedLanguage(language)}

                                                    >

                                                        <span className={`text-base font-normal ${isLight ? 'text-black' : 'text-white'}`}>{language}</span>

                                                        <label className="relative inline-flex h-6 w-6 cursor-pointer items-center">

                                                            <input

                                                                type="radio"

                                                                name="language"

                                                                className="peer sr-only"

                                                                checked={selectedLanguage === language}

                                                                onChange={() => setSelectedLanguage(language)}

                                                            />

                                                            <span className={`absolute inset-0 rounded-full border-2 transition peer-checked:border-0 ${isLight

                                                                ? 'border-black/40 peer-checked:bg-black'

                                                                : 'border-white/40 peer-checked:bg-white'

                                                                }`} />

                                                        </label>

                                                    </div>

                                                ))}

                                            </div>

                                        </div>

                                    </div>

                                )}

                            </div>

                        </section>

                    </div>

                </main>

            </div>

        </div>

    );

};



export default Profile;