import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import Navbar from '../Navbar/Navbar';

import homeIcon from '../../assets/icons/Home.svg';
import videoIcon from '../../assets/icons/Video.svg';
import veedsIcon from '../../assets/icons/veeds.svg';
import inaiLogo from '../../assets/logo/Inai_logo.PNG';
import instagramIcon from '../../assets/icons/Instagram.svg';
import facebookIcon from '../../assets/icons/Facebook.svg';
import twitterIcon from '../../assets/icons/Twitter.svg';
import telegramIcon from '../../assets/icons/Telegram.svg';
import whatsappIcon from '../../assets/icons/Whatsapp.svg';
import searchIcon from '../../assets/icons/Search.svg';
import userIcon from '../../assets/icons/User.svg';
import myProfileIcon from '../../assets/icons/My profile.svg';
import settingsIcon from '../../assets/icons/setting.svg';
import themeIcon from '../../assets/icons/Theme.svg';
import languageIcon from '../../assets/icons/Language.svg';
import logoutIcon from '../../assets/icons/Logout.svg';
import noInternetIcon from '../../assets/icons/No_internet.svg';

import { fetchProfileData } from '../../services/api';

const PREFERRED_LANGUAGE_KEY = 'preferredLanguage';

const deriveProfileName = (payload) => {
    if (!payload || typeof payload !== 'object') {
        return undefined;
    }

    const directMatch =
        payload.firstName ||
        payload.first_name ||
        payload.name ||
        payload.fullName ||
        payload.username ||
        payload.profileName ||
        payload.email;

    if (directMatch) {
        return directMatch;
    }

    const nestedKeys = ['profile', 'user', 'data', 'result'];

    for (const key of nestedKeys) {
        if (payload[key] && typeof payload[key] === 'object') {
            const nestedName = deriveProfileName(payload[key]);
            if (nestedName) {
                return nestedName;
            }
        }
    }

    return undefined;
};

const extractField = (payload, candidateKeys = []) => {
    if (!payload || typeof payload !== 'object') {
        return undefined;
    }

    if (Array.isArray(payload)) {
        for (const entry of payload) {
            const found = extractField(entry, candidateKeys);
            if (found !== undefined && found !== null && found !== '') {
                return found;
            }
        }
        return undefined;
    }

    const normalized = candidateKeys.map((key) => key.toLowerCase());

    for (const key of Object.keys(payload)) {
        if (normalized.includes(key.toLowerCase())) {
            const value = payload[key];
            if (value !== undefined && value !== null && value !== '') {
                return value;
            }
        }
    }

    for (const value of Object.values(payload)) {
        if (typeof value === 'object') {
            const nested = extractField(value, candidateKeys);
            if (nested !== undefined && nested !== null && nested !== '') {
                return nested;
            }
        }
    }

    return undefined;
};

const mergeProfileDetails = (baseDetails, incomingDetails) => {
    if (!incomingDetails || typeof incomingDetails !== 'object') {
        return baseDetails || null;
    }

    if (!baseDetails || typeof baseDetails !== 'object') {
        return incomingDetails;
    }

    return {
        ...baseDetails,
        ...incomingDetails,
    };
};

const hasActiveSession = () => {
    try {
        return Boolean(
            localStorage.getItem('authToken') ||
            localStorage.getItem('userData') ||
            localStorage.getItem('profileDetails'),
        );
    } catch {
        return false;
    }
};

const resolveStoredLanguage = () => {
    try {
        return localStorage.getItem(PREFERRED_LANGUAGE_KEY) || 'English';
    } catch {
        return 'English';
    }
};

const NetworkError = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const currentDate = useMemo(() => {
        const formatter = new Intl.DateTimeFormat('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        });
        return formatter.format(new Date());
    }, []);

    const socialIcons = [
        { alt: 'Instagram', icon: instagramIcon },
        { alt: 'Facebook', icon: facebookIcon },
        { alt: 'Twitter', icon: twitterIcon },
        { alt: 'Telegram', icon: telegramIcon },
        { alt: 'WhatsApp', icon: whatsappIcon },
        { alt: 'Search', icon: searchIcon },
    ];

    const navLinks = [
        { label: 'Home', icon: homeIcon, path: '/home', variant: 'pill' },
        { label: 'Video', icon: videoIcon, path: '/video', variant: 'pill' },
        { label: 'Veeds', icon: veedsIcon, path: '/veeds', variant: 'pill' },
    ];

    const [profileName, setProfileName] = useState(() => {
        try {
            const storedUser = localStorage.getItem('userData');
            const storedProfileName = localStorage.getItem('profileName');
            let parsedUser = null;

            if (storedUser) {
                parsedUser = JSON.parse(storedUser);
                const explicitName = parsedUser.firstName || parsedUser.first_name;
                if (explicitName) return explicitName;
            }

            if (storedProfileName) {
                return storedProfileName.split(' ')[0];
            }

            if (parsedUser) {
                return parsedUser.name || parsedUser.fullName || parsedUser.username || parsedUser.email || '';
            }
            return '';
        } catch {
            return '';
        }
    });
    const [isFetchingProfile, setIsFetchingProfile] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [selectedTheme, setSelectedTheme] = useState('dark');
    const [selectedLanguage, setSelectedLanguage] = useState(() => resolveStoredLanguage());

    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [profileDetails, setProfileDetails] = useState(() => {
        try {
            const storedUser = localStorage.getItem('userData');
            if (storedUser) {
                return JSON.parse(storedUser);
            }
            const storedDetails = localStorage.getItem('profileDetails');
            if (storedDetails) {
                return JSON.parse(storedDetails);
            }
            return null;
        } catch {
            return null;
        }
    });
    const [isProfileDetailsOpen, setIsProfileDetailsOpen] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(() => hasActiveSession());
    const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);

    const profileMenuRef = useRef(null);


    useEffect(() => {
        const updateAuthState = () => {
            setIsAuthenticated(hasActiveSession());
        };

        updateAuthState();
        window.addEventListener('storage', updateAuthState);
        return () => window.removeEventListener('storage', updateAuthState);
    }, []);

    useEffect(() => {
        if (location.state?.preferredLanguage) {
            const incoming = location.state.preferredLanguage;
            setSelectedLanguage(incoming);
            try {
                localStorage.setItem(PREFERRED_LANGUAGE_KEY, incoming);
                const existingProfile =
                    localStorage.getItem('profileDetails') ?? localStorage.getItem('userData');
                if (existingProfile) {
                    const parsed = JSON.parse(existingProfile);
                    const updated = { ...parsed, preferredLanguage: incoming };
                    localStorage.setItem('profileDetails', JSON.stringify(updated));
                    localStorage.setItem('userData', JSON.stringify(updated));
                }
            } catch (error) {
                console.error('Failed to persist preferred language from navigation state:', error);
            }
        }
    }, [location.state]);

    useEffect(() => {
        const handleClickAway = (event) => {
            if (
                profileMenuRef.current &&
                !profileMenuRef.current.contains(event.target)
            ) {
                setShowProfileMenu(false);
                setIsProfileDetailsOpen(false);
            }
        };

        const handleEsc = (event) => {
            if (event.key === 'Escape') {
                setShowProfileMenu(false);
                setIsProfileDetailsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickAway);
        document.addEventListener('keydown', handleEsc);

        return () => {
            document.removeEventListener('mousedown', handleClickAway);
            document.removeEventListener('keydown', handleEsc);
        };
    }, []);

    const handleProfileButtonClick = () => handleNavigateToProfile();

    const handleSettingsToggle = () => {
        setIsSettingsOpen((prev) => !prev);
        if (isProfileDetailsOpen) setIsProfileDetailsOpen(false);
    };

    const performProfileFetchAndNavigate = async () => {
        try {
            const data = await fetchProfileData();
            const derivedName = deriveProfileName(data);
            if (derivedName) {
                setProfileName(derivedName);
                localStorage.setItem('profileName', derivedName);
            }

            setProfileDetails((prev) => {
                const merged = mergeProfileDetails(prev, data);
                localStorage.setItem('profileDetails', JSON.stringify(merged));
                return merged;
            });
        } catch (error) {
            console.error('Profile fetch failed:', error);
        } finally {
            navigate('/profile');
        }
    };

    const handleNavigateToProfile = () => {
        setShowProfileMenu(false);
        setIsProfileDetailsOpen(false);
        performProfileFetchAndNavigate();
        return true;
    };

    const handleLogout = () => {
        localStorage.removeItem('authToken');
        localStorage.removeItem('userData');
        localStorage.removeItem('profileName');
        localStorage.removeItem('profileDetails');
        sessionStorage.removeItem('newsInitialLoadCompleted');

        setProfileDetails(null);
        setProfileName('');
        setShowProfileMenu(false);
        setIsProfileDetailsOpen(false);
        setIsAuthenticated(false);
        navigate('/signin', { replace: true });
    };

    const handleThemeChange = (value) => setSelectedTheme(value);

    const handleLanguageChange = (value) => {
        setSelectedLanguage(value);
        localStorage.setItem(PREFERRED_LANGUAGE_KEY, value);
    };

    const profileInfo = useMemo(() => {
        let source = profileDetails;
        if (!source) {
            try {
                const stored = localStorage.getItem('profileDetails') || localStorage.getItem('userData');
                if (stored) source = JSON.parse(stored);
            } catch { }
        }

        const formatReadable = (value) => {
            if (typeof value !== 'string') return undefined;
            return value.split(/[\s_-]+/).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
        };

        const email = extractField(source, ['email', 'username']) || 'Add your email';
        const language = formatReadable(extractField(source, ['language'])) || selectedLanguage;
        const state = formatReadable(extractField(source, ['state'])) || 'Not provided';
        const city = formatReadable(extractField(source, ['city'])) || 'Not provided';

        return { email, language, state, city };
    }, [profileDetails, selectedLanguage]);

    const handleRetry = () => {
        if (navigator.onLine) {
            const lastPath = sessionStorage.getItem('lastPath');
            if (lastPath && lastPath !== '/NetworkError') {
                navigate(lastPath);
                sessionStorage.removeItem('lastPath');
            } else {
                navigate('/home');
            }
        }
    };

    return (
        <div className="relative min-h-screen bg-[#050505] text-white pb-24 lg:pb-0">
            <div className="w-full max-w-[1920px] mx-auto">
                <div className="sticky top-0 z-50 bg-[#050505]">
                    <Navbar
                        className="rounded-none border border-white/10 border-t-0"
                        showTopBars
                        socialIcons={socialIcons}
                        navLinks={navLinks}
                        profileMenuRef={profileMenuRef}
                        topBarDate={currentDate}
                        profileName={profileName}
                        profileInfo={profileInfo}
                        showProfileMenu={showProfileMenu}
                        isProfileDetailsOpen={isProfileDetailsOpen}
                        isSettingsOpen={isSettingsOpen}
                        selectedTheme={selectedTheme}
                        selectedLanguage={selectedLanguage}
                        onProfileButtonClick={handleProfileButtonClick}
                        onLogout={handleLogout}
                        onThemeChange={handleThemeChange}
                        onLanguageChange={handleLanguageChange}
                    />
                </div>

                <div className="border border-white/10 border-t-0 bg-[#050505]">
                    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-12 justify-center items-center min-h-[75vh] text-center">
                        <div className="relative mb-4">
                            <div className="absolute inset-0 bg-[#e1ff00] blur-[100px] opacity-20 rounded-full animate-pulse"></div>
                            <img
                                src={noInternetIcon}
                                alt="No Internet"
                                className="w-32 h-32 md:w-48 md:h-48 relative z-10 opacity-90 drop-shadow-[0_0_15px_rgba(225,255,0,0.3)]"
                            />
                        </div>

                        <div className="space-y-4 max-w-2xl px-4">
                            <h1 className="text-[40px] sm:text-[60px] md:text-[80px] font-bold text-[#e1ff00] drop-shadow-[0_0_30px_rgba(225,255,0,0.4)] font-sans tracking-tighter leading-none uppercase">
                                Connection Lost
                            </h1>
                            <p className="text-base md:text-xl text-white/70 font-medium tracking-wide">
                                Oops! It seems you've wandered into a news-free zone. Please check your internet connection and try again.
                            </p>
                        </div>

                        <button
                            onClick={handleRetry}
                            className="mt-8 group relative flex items-center gap-3 px-10 py-4 bg-[#e1ff00] text-black font-bold uppercase tracking-widest rounded-full transition-all duration-300 hover:bg-white hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(225,255,0,0.2)] hover:shadow-[0_0_50px_rgba(225,255,0,0.4)]"
                        >
                            <svg
                                className="w-5 h-5 transition-transform duration-500 group-hover:rotate-180"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth="2.5"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span>Try Again</span>
                        </button>


                    </main>
                </div>
            </div>
        </div>
    );
};

export default NetworkError;