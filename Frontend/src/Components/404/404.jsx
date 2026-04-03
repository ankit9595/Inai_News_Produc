import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import Navbar from '../Navbar/Navbar';


import homeIcon from '../../assets/icons/Home.svg';
import videoIcon from '../../assets/icons/Video.svg';
import veedsIcon from '../../assets/icons/veeds.svg';
import inaiLogo from '../../assets/logo/Inai_logo.PNG';
import inaiLightLogo from '../../assets/icons/inai_light.svg';
import inaiDarkLogo from '../../assets/icons/inai_dark.svg';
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

import { fetchProfileData } from '../../services/api';
import { useTheme } from '../../Context/ThemeContext';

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

const NotFound = () => {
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
    const { theme: selectedTheme, setTheme: setSelectedTheme } = useTheme();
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
        if (isAuthenticated) {
            const storedLanguage = resolveStoredLanguage();
            if (storedLanguage) {
                setSelectedLanguage(storedLanguage);
            }
        }
    }, [isAuthenticated]);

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

    useEffect(() => {
        if (!showProfileMenu) {
            setIsProfileDetailsOpen(false);
        }
    }, [showProfileMenu]);

    const handleProfileDetailsToggle = () => {
        setIsProfileDetailsOpen((prev) => !prev);
        if (isSettingsOpen) setIsSettingsOpen(false);
    };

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
                try {
                    localStorage.setItem('profileName', derivedName);
                } catch (storageError) {
                    console.error('Failed to persist profile name:', storageError);
                }
            }

            setProfileDetails((prev) => {
                const merged = mergeProfileDetails(prev, data);
                try {
                    localStorage.setItem('profileDetails', JSON.stringify(merged));
                } catch (storageError) {
                    console.error('Failed to persist profile details:', storageError);
                }
                return merged;
            });
        } catch (error) {
            console.error('Direct profile button fetch failed:', error);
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
        try {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
            localStorage.removeItem('profileName');
            localStorage.removeItem('profileDetails');
            sessionStorage.removeItem('newsInitialLoadCompleted');
        } catch (error) {
            console.error('Failed to clear session during logout:', error);
        }

        setProfileDetails(null);
        setProfileName('');
        setShowProfileMenu(false);
        setIsProfileDetailsOpen(false);
        setIsAuthenticated(false);
        navigate('/signin', { replace: true });
    };

    const handleThemeChange = (value) => {
        setSelectedTheme(value);
    };

    const handleLanguageChange = (value) => {
        setSelectedLanguage(value);
        try {
            localStorage.setItem(PREFERRED_LANGUAGE_KEY, value);
        } catch (error) {
            console.error('Failed to persist preferred language selection:', error);
        }
    };

    const profileInfo = useMemo(() => {
        let source = profileDetails;

        if (!source) {
            try {
                const stored =
                    localStorage.getItem('profileDetails') || localStorage.getItem('userData');
                if (stored) {
                    source = JSON.parse(stored);
                }
            } catch (error) {
                console.error('Failed to parse stored profile for summary:', error);
            }
        }

        const formatReadable = (value) => {
            if (typeof value !== 'string') {
                return undefined;
            }
            return value
                .split(/[\s_-]+/)
                .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
        };

        const fallbackEmail =
            typeof profileName === 'string' && profileName.includes('@') ? profileName : undefined;

        const email =
            extractField(source, ['email', 'mail', 'emailAddress', 'emailId', 'email_id']) ||
            extractField(source, ['username', 'userName']) ||
            fallbackEmail ||
            'Add your email';
        const language =
            formatReadable(
                extractField(source, ['language', 'preferredLanguage', 'lang']),
            ) || selectedLanguage;
        const state =
            formatReadable(
                extractField(source, ['state', 'stateName', 'region', 'province']),
            ) || 'Not provided';
        const city =
            formatReadable(extractField(source, ['city', 'cityName', 'town'])) || 'Not provided';

        return { email, language, state, city };
    }, [profileDetails, selectedLanguage, profileName]);

    return (
        <div className={`relative min-h-screen pb-24 lg:pb-0 transition-colors duration-300 ${selectedTheme === 'light' ? 'bg-[#F5F5F5] text-black' : 'bg-[#050505] text-white'}`}>
            <div className="w-full max-w-[1920px] mx-auto">
                <div className={`sticky top-0 z-50 transition-colors duration-300 ${selectedTheme === 'light' ? 'bg-[#F5F5F5]' : 'bg-[#050505]'}`}>
                    <div className={`flex lg:hidden items-center justify-between px-4 py-4 border-b transition-colors duration-300 ${selectedTheme === 'light' ? 'border-black/10 bg-[#F5F5F5]' : 'border-white/10 bg-[#050505]'}`}>
                        <div className="flex items-center gap-2">
                            <img src={selectedTheme === 'light' ? inaiLightLogo : inaiDarkLogo} alt="INAI News" className="h-8 object-contain" />
                        </div>
                        <button className={`p-1 ${selectedTheme === 'light' ? 'text-black' : 'text-white'}`}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="3" y1="12" x2="21" y2="12"></line>
                                <line x1="3" y1="6" x2="21" y2="6"></line>
                                <line x1="3" y1="18" x2="21" y2="18"></line>
                            </svg>
                        </button>
                    </div>

                    <div className={`fixed bottom-0 left-0 right-0 z-50 flex lg:hidden items-center justify-around border-t backdrop-blur-md safe-area-bottom px-6 py-3 transition-colors duration-300 ${selectedTheme === 'light' ? 'bg-white/95 border-black/10' : 'bg-[#0C0C0C]/95 border-white/10'}`}>
                        <button
                            onClick={() => navigate('/home')}
                            className={`flex flex-col items-center gap-1 ${location.pathname === '/home' || location.pathname === '/' ? (selectedTheme === 'light' ? 'text-black' : 'text-white') : (selectedTheme === 'light' ? 'text-black/40 hover:text-black/70' : 'text-white/40 hover:text-white/70')
                                }`}
                        >
                            <img src={homeIcon} alt="Home" className={`w-5 h-5 object-contain ${location.pathname === '/home' || location.pathname === '/' ? 'opacity-100' : 'opacity-40'}`} />
                            <span className="text-[10px] font-medium tracking-wide">Home</span>
                        </button>

                        <button
                            onClick={() => navigate('/video')}
                            className={`flex flex-col items-center gap-1 ${location.pathname === '/video' ? (selectedTheme === 'light' ? 'text-black' : 'text-white') : (selectedTheme === 'light' ? 'text-black/40 hover:text-black/70' : 'text-white/40 hover:text-white/70')
                                }`}
                        >
                            <img src={videoIcon} alt="Video" className={`w-5 h-5 object-contain ${location.pathname === '/video' ? 'opacity-100' : 'opacity-40'}`} />
                            <span className="text-[10px] font-medium tracking-wide">Video</span>
                        </button>

                        <button
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleProfileButtonClick();
                            }}
                            className={`flex flex-col items-center gap-1 ${showProfileMenu ? (selectedTheme === 'light' ? 'text-black' : 'text-white') : (selectedTheme === 'light' ? 'text-black/40 hover:text-black/70' : 'text-white/40 hover:text-white/70')
                                }`}
                        >
                            <img src={userIcon} alt="Profile" className={`w-5 h-5 object-contain filter ${selectedTheme === 'light' ? 'brightness-100' : 'brightness-0 invert'} ${showProfileMenu ? 'opacity-100' : 'opacity-40'}`} />
                            <span className="text-[10px] font-medium tracking-wide">Profile</span>
                        </button>
                    </div>

                    {showProfileMenu && (
                        <div
                            className="fixed inset-0 z-60 lg:hidden flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                            onClick={() => setShowProfileMenu(false)}
                        >
                            <div
                                className="w-full max-w-[340px] bg-[#0a0a0a] rounded-[32px] border border-white/10 overflow-hidden shadow-2xl animate-scale-up"
                                onClick={(e) => e.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                                onTouchStart={(e) => e.stopPropagation()}
                            >
                                {isAuthenticated ? (
                                    <>
                                        <div className="flex flex-col">
                                            <div className="border-b border-white/5">
                                                <button
                                                    onClick={handleNavigateToProfile}
                                                    className="w-full flex items-center justify-between p-5 bg-transparent transition-colors group hover:bg-white/5"
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/5">
                                                            <img src={myProfileIcon} alt="Profile" className="w-5 h-5 opacity-80" />
                                                        </div>
                                                        <span className="text-[15px] font-semibold text-white tracking-wide">My profile</span>
                                                    </div>
                                                    <svg className="w-5 h-5 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
                                                    </svg>
                                                </button>
                                            </div>

                                            <div className="border-b border-white/5">
                                                <button
                                                    onClick={handleSettingsToggle}
                                                    className={`w-full flex items-center justify-between p-5 bg-transparent transition-colors group ${isSettingsOpen ? 'bg-white/5' : 'active:bg-white/5'}`}
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/5">
                                                            <img src={settingsIcon} alt="Settings" className="w-5 h-5 opacity-80" />
                                                        </div>
                                                        <span className="text-[15px] font-semibold text-white tracking-wide">Settings</span>
                                                    </div>
                                                    <svg className={`w-5 h-5 text-white/50 transition-transform duration-300 ${isSettingsOpen ? 'rotate-180 text-white' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                    </svg>
                                                </button>

                                                <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isSettingsOpen ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'}`}>
                                                    <div className="bg-[#050505] px-6 py-6 space-y-6 border-t border-white/5">
                                                        <div>
                                                            <div className="flex items-center gap-3 mb-3">
                                                                <img src={themeIcon} alt="Theme" className="w-4 h-4 opacity-50" />
                                                                <span className="text-[11px] uppercase font-bold text-white/40 tracking-widest">Theme</span>
                                                            </div>
                                                            <div className="bg-[#141414] rounded-full p-1.5 flex items-center border border-white/5 h-10">
                                                                <button
                                                                    onClick={() => setSelectedTheme('light')}
                                                                    className={`flex-1 h-full rounded-full text-xs font-bold transition-all flex items-center justify-center ${selectedTheme === 'light' ? 'bg-white text-black shadow-sm' : 'text-white/40 hover:text-white/70'}`}
                                                                >
                                                                    Light
                                                                </button>
                                                                <button
                                                                    onClick={() => setSelectedTheme('dark')}
                                                                    className={`flex-1 h-full rounded-full text-xs font-bold transition-all flex items-center justify-center ${selectedTheme === 'dark' ? 'bg-white text-black shadow-sm' : 'text-white/40 hover:text-white/70'}`}
                                                                >
                                                                    Dark
                                                                </button>
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <div className="flex items-center gap-3 mb-3">
                                                                <img src={languageIcon} alt="Language" className="w-4 h-4 opacity-50" />
                                                                <span className="text-[11px] uppercase font-bold text-white/40 tracking-widest">Language</span>
                                                            </div>
                                                            <div className="bg-[#141414] rounded-full p-1.5 flex items-center border border-white/5 h-10">
                                                                {['English', 'Gujarati', 'Hindi'].map((lang) => (
                                                                    <button
                                                                        key={lang}
                                                                        onClick={() => setSelectedLanguage(lang)}
                                                                        className={`flex-1 h-full rounded-full text-[10px] font-bold transition-all flex items-center justify-center ${selectedLanguage === lang ? 'bg-white text-black shadow-sm' : 'text-white/40 hover:text-white/70'}`}
                                                                    >
                                                                        {lang}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div>
                                                <button
                                                    onClick={handleLogout}
                                                    className="w-full flex items-center gap-4 p-5 bg-transparent active:bg-red-500/5 transition-colors group"
                                                >
                                                    <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20 group-hover:bg-red-500/20 transition-colors">
                                                        <img src={logoutIcon} alt="Logout" className="w-5 h-5" style={{ filter: 'brightness(0) saturate(100%) invert(46%) sepia(35%) saturate(3069%) hue-rotate(333deg) brightness(101%) contrast(105%)' }} />
                                                    </div>
                                                    <span className="text-[15px] font-semibold text-[#FF5E5E]">Logout</span>
                                                </button>
                                            </div>
                                        </div>

                                        <div className="p-2 bg-[#050505] border-t border-white/5">
                                            <button
                                                onClick={() => setShowProfileMenu(false)}
                                                className="w-full py-3 rounded-2xl bg-[#141414] text-white/50 text-xs font-bold uppercase tracking-widest hover:bg-white/5 hover:text-white transition-colors"
                                            >
                                                Close
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <div className="p-8 text-center bg-transparent">
                                        <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/10">
                                            <img src={userIcon} alt="Sign In" className="w-8 h-8 opacity-30 invert" />
                                        </div>
                                        <h2 className="text-lg font-bold text-white mb-1">Welcome</h2>
                                        <p className="text-white/40 mb-6 text-xs leading-relaxed max-w-[200px] mx-auto">Sign in to manage your profile and settings</p>
                                        <button
                                            onClick={() => navigate('/signin')}
                                            className="w-full py-3.5 rounded-full bg-white text-black text-sm font-bold hover:bg-gray-200 transition-colors shadow-lg shadow-white/5"
                                        >
                                            Sign In
                                        </button>
                                        <button
                                            onClick={() => setShowProfileMenu(false)}
                                            className="w-full mt-3 py-3 rounded-full text-white/40 text-xs font-bold tracking-wider hover:text-white transition-colors"
                                        >
                                            CLOSE
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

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
                        onProfileDetailsToggle={handleProfileDetailsToggle}
                        onMyProfileClick={handleNavigateToProfile}
                        onSettingsToggle={handleSettingsToggle}
                        onLogout={handleLogout}
                        onThemeChange={handleThemeChange}
                        onLanguageChange={handleLanguageChange}
                        onCategoryDropdownStateChange={setIsCategoryDropdownOpen}
                    />
                </div>

                <div className={`border border-t-0 transition-colors duration-300 ${selectedTheme === 'light' ? 'bg-[#F5F5F5] border-black/10' : 'bg-[#050505] border-white/10'}`}>
                    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-6 md:gap-6 md:px-6 md:py-8 justify-center items-center min-h-[60vh]">
                        <h1 className="text-[60px] sm:text-[100px] md:text-[140px] font-bold text-[#e1ff00] drop-shadow-[0_0_50px_rgba(225,255,0,0.5)] font-sans tracking-tighter leading-none">404</h1>
                        <p className={`text-sm md:text-xl font-medium tracking-wide text-center transition-colors duration-300 ${selectedTheme === 'light' ? 'text-black/80' : 'text-white'}`}>OOPS! Page you're looking for doesn't exist. Please use search for help</p>
                    </main>

                </div>
            </div>
        </div>
    );
};

export default NotFound;
