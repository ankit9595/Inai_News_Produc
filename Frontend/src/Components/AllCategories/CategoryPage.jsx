import React, { useEffect, useMemo, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { TopNewsEmbed } from '../News/News';
import Navbar from '../Navbar/Navbar';
// import ProfileButton from '../common/ProfileButton';
import { getCategoryConfig } from '../../Config/Categories';
import { API_BASE_URL, API_ENDPOINTS } from '../../services/api';

import worldIcon from '../../assets/icons/World.svg';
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
import Chatbot from '../Chatbot/Chatbot';

const PROFILE_ENDPOINT = `${API_BASE_URL}${API_ENDPOINTS.PROFILE_ME}`;

// Helper functions
const deriveProfileName = (payload) => {
    if (!payload || typeof payload !== 'object') {
        return undefined;
    }

    const directMatch =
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

const CategoryPage = () => {
    const { category } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    // Profile State
    const [profileName, setProfileName] = useState('Profile');
    const [isFetchingProfile, setIsFetchingProfile] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [selectedTheme, setSelectedTheme] = useState('dark');
    const [selectedLanguage, setSelectedLanguage] = useState('English');
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [profileDetails, setProfileDetails] = useState(null);
    const [isProfileDetailsOpen, setIsProfileDetailsOpen] = useState(false);

    // Auth State (derived)
    const isAuthenticated = useMemo(() => {
        return !!(localStorage.getItem('authToken') || profileDetails);
    }, [profileDetails]);

    const profileMenuRef = useRef(null);

    // Profile Effects & Handlers
    useEffect(() => {
        try {
            const storedUser = localStorage.getItem('userData');
            if (storedUser) {
                const parsedUser = JSON.parse(storedUser);
                setProfileDetails((prev) => prev || parsedUser);
                const derivedName =
                    parsedUser?.name ||
                    parsedUser?.fullName ||
                    parsedUser?.username ||
                    parsedUser?.email ||
                    'Profile';
                setProfileName(derivedName);
                return;
            }

            const storedName = localStorage.getItem('profileName');
            if (storedName) {
                setProfileName(storedName);
            }

            const storedDetails = localStorage.getItem('profileDetails');
            if (storedDetails) {
                setProfileDetails(JSON.parse(storedDetails));
            }
        } catch (error) {
            console.error('Failed to load profile name:', error);
        }
    }, []);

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

    const handleProfileIconClick = async () => {
        if (isFetchingProfile) {
            return;
        }

        setIsFetchingProfile(true);
        try {
            const storedToken = localStorage.getItem('authToken');
            if (!storedToken) {
                navigate('/signin');
                return;
            }
            const bearerToken = storedToken.startsWith('Bearer ')
                ? storedToken
                : `Bearer ${storedToken}`;

            const response = await fetch(PROFILE_ENDPOINT, {
                headers: {
                    Authorization: bearerToken,
                },
            });

            if (!response.ok) {
                throw new Error(`Profile fetch failed: ${response.status}`);
            }

            const data = await response.json();
            const derivedName = deriveProfileName(data);

            if (derivedName) {
                setProfileName(derivedName);
                localStorage.setItem('profileName', derivedName);
            }
            const mergedDetails = mergeProfileDetails(profileDetails, data);
            setProfileDetails(mergedDetails);
            localStorage.setItem('profileDetails', JSON.stringify(mergedDetails));
        } catch (error) {
            console.error('Profile icon click failed:', error);
        } finally {
            setIsFetchingProfile(false);
        }
    };

    const handleProfileButtonClick = () => {
        if (!isAuthenticated) {
            navigate('/signin');
            return;
        }
        setShowProfileMenu((prev) => {
            const next = !prev;
            if (!prev) {
                handleProfileIconClick();
            } else {
                setIsProfileDetailsOpen(false);
            }
            return next;
        });
    };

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

    const handleLogout = () => {
        try {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
            localStorage.removeItem('profileName');
            localStorage.removeItem('profileDetails');
        } catch (error) {
            console.error('Failed to clear session during logout:', error);
        }

        setProfileDetails(null);
        setProfileName('Profile');
        setShowProfileMenu(false);
        setIsProfileDetailsOpen(false);
        navigate('/signin', { replace: true });
    };

    const renderThemeOption = (value, label) => {
        const isActive = selectedTheme === value;
        return (
            <button
                type="button"
                onClick={() => setSelectedTheme(value)}
                className={`flex-1 rounded-full px-3 py-1 text-sm font-semibold transition ${isActive
                    ? 'bg-white text-black shadow-[0_4px_16px_rgba(255,255,255,0.2)]'
                    : 'text-white/60 hover:text-white'
                    }`}
            >
                {label}
            </button>
        );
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

    // Get dynamic category configuration
    const categoryConfig = useMemo(() => getCategoryConfig(), []);
    const config = categoryConfig[category];

    // Debug logging
    console.log('Category from URL:', category);
    console.log('Category config:', config);
    console.log('All configs:', Object.keys(categoryConfig));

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
        { label: 'Home', icon: homeIcon, path: '/home' },
        { label: 'Video', icon: videoIcon, path: '/video' },
        { label: 'Veeds', icon: veedsIcon, path: '/veeds' },
    ];

    // Scroll Restoration Logic
    // Robust Scroll Restoration Logic
    useEffect(() => {
        const savedScrollPos = sessionStorage.getItem(`scrollPos_${category}`);
        const isBackNav = sessionStorage.getItem('isBackNav') === 'true';

        if (isBackNav && savedScrollPos) {
            const targetPos = parseInt(savedScrollPos, 10);
            let attempts = 0;
            const maxAttempts = 20; // 2 seconds max

            const scrollInterval = setInterval(() => {
                const currentHeight = document.documentElement.scrollHeight;

                if (currentHeight >= targetPos || attempts >= maxAttempts) {
                    window.scrollTo({
                        top: targetPos,
                        behavior: 'instant'
                    });

                    clearInterval(scrollInterval);
                    sessionStorage.removeItem('isBackNav');
                    // sessionStorage.removeItem(`scrollPos_${category}`);
                }

                attempts++;
            }, 100);

            return () => clearInterval(scrollInterval);
        } else if (!isBackNav) {
            window.scrollTo({ top: 0, behavior: 'instant' });
        }
    }, [category]);

    // Save scroll position before unmount or navigation
    useEffect(() => {
        const handleScroll = () => {
            sessionStorage.setItem(`scrollPos_${category}`, window.scrollY.toString());
        };

        window.addEventListener('scroll', handleScroll);
        return () => {
            window.removeEventListener('scroll', handleScroll);
        };
    }, [category]);

    // Redirect to home if invalid category
    useEffect(() => {
        if (!config) {
            console.log('Invalid category, redirecting to home');
            navigate('/home', { replace: true });
        }
    }, [config, navigate]);

    if (!config) {
        return null;
    }

    return (
        <div className="relative min-h-screen bg-[#050505] text-white">
            <div className="w-full max-w-[1920px] mx-auto">
                {/* Sticky Header Container */}
                <div className="sticky top-0 z-50 bg-[#050505]">
                    {/* Mobile/Tablet Header (< lg) */}
                    <div className="flex lg:hidden items-center justify-between px-4 py-4 border-b border-white/10 bg-[#050505]">
                        <div className="flex items-center gap-2">
                            <img src={inaiLogo} alt="INAI News" className="h-8 object-contain" />
                        </div>
                        <button
                            className="text-white p-1"
                            onClick={() => { setIsSettingsOpen(false); setShowProfileMenu(true); }}
                            aria-label="Open menu"
                        >
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="3" y1="12" x2="21" y2="12"></line>
                                <line x1="3" y1="6" x2="21" y2="6"></line>
                                <line x1="3" y1="18" x2="21" y2="18"></line>
                            </svg>
                        </button>
                    </div>

                    {/* Top status bar (Desktop >= lg) */}
                    <div className="hidden lg:flex h-12 items-center justify-between border border-white/10 bg-[#0C0C0C] px-[150px] py-3">
                        <div className="flex items-center gap-2 text-sm text-white/70">
                            <img src={worldIcon} alt="Date" className="w-4 h-4 object-contain" />
                            <span>{currentDate}</span>
                        </div>
                        <div className="flex items-center gap-0">
                            {socialIcons.map((item) => {
                                const isSearchIcon = item.alt === 'Search';
                                return (
                                    <React.Fragment key={item.alt}>
                                        {isSearchIcon && (
                                            <span className="mx-4 h-6 w-px rounded-full bg-white/40" aria-hidden="true" />
                                        )}
                                        <span className="flex h-8 w-8 items-center justify-center rounded-full hover:border-white/30 transition-colors">
                                            <img src={item.icon} alt={item.alt} className="w-5 h-5 object-contain" />
                                        </span>
                                    </React.Fragment>
                                );
                            })}
                        </div>
                    </div>

                    {/* Main Navigation (Desktop) */}
                    <div className="hidden lg:flex w-full max-w-[1920px] mx-auto border border-white/10 border-t-0 bg-[#0C0C0C] h-[90px] items-center justify-between px-[150px] py-4">
                        <div className="flex items-center gap-3">
                            {navLinks.map((link) => {
                                const isActive = link.label === 'Home';
                                return (
                                    <button
                                        key={link.label}
                                        type="button"
                                        onClick={() => navigate(link.path)}
                                        className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${isActive
                                            ? 'border border-white/30 bg-[#050505] text-white'
                                            : 'border border-transparent bg-[#050505] text-white hover:border-white/40'
                                            }`}
                                    >
                                        <img src={link.icon} alt={link.label} className="w-4 h-4 object-contain" />
                                        {link.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex items-center justify-center gap-5" style={{ width: '238.5847px', height: '50px' }}>
                            <img src={inaiLogo} alt="INAI News" className="h-full object-contain" />
                        </div>

                        {/* Desktop Profile Button (Reused Logic) */}
                        <div className="relative" ref={profileMenuRef}>
                            <button
                                type="button"
                                onClick={handleProfileButtonClick}
                                className="flex h-[43px] min-w-[125px] max-w-[200px] items-center justify-center gap-2 rounded-full border border-white/10 bg-white px-5 text-sm font-semibold text-[#050505] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                            >
                                <img src={userIcon} alt="Profile" className="w-5 h-5 shrink-0" />
                                <span className="truncate">{profileName}</span>
                            </button>

                            {showProfileMenu && (
                                <div className={`absolute right-0 z-50 mt-3 flex gap-3 rounded-3xl border border-white/15 bg-[#080808]/95 text-white shadow-[0_30px_80px_rgba(0,0,0,0.65)] backdrop-blur ${
                                    // Mobile specific positioning if needed (though mobile uses a different trigger, this menu is attached to this div)
                                    // Since this Div is HIDDEN on mobile, we need to move the menu outside or duplicate it for mobile.
                                    // But for now, since we have Bottom Nav, we should render the menu relative to the Bottom Nav on Mobile?
                                    // Actually, let's render the menu in a Portal or fixed position for Mobile.
                                    // But to keep it simple, I will let this menu serve Desktop.
                                    // AND I will add a Mobile Menu renderer.
                                    ''
                                    }`}>
                                    <div className="flex w-64 flex-col divide-y divide-white/5 rounded-3xl">
                                        <button
                                            type="button"
                                            onClick={handleProfileDetailsToggle}
                                            className="group flex items-center justify-between gap-3 rounded-t-3xl px-5 py-3 text-sm font-semibold transition-colors hover:bg-white/5"
                                            aria-expanded={isProfileDetailsOpen}
                                        >
                                            <span className="flex items-center gap-3">
                                                <span className="flex h-10 w-10 items-center justify-center">
                                                    <img
                                                        src={myProfileIcon}
                                                        alt="My profile icon"
                                                        className="h-5 w-5 object-contain filter brightness-0 invert"
                                                    />
                                                </span>
                                                <span className="text-left text-sm font-semibold">My profile</span>
                                            </span>
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                viewBox="0 0 24 24"
                                                className={`h-5 w-5 transition-transform ${isProfileDetailsOpen ? 'rotate-180' : ''}`}
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <polyline points="6 9 12 15 18 9" />
                                            </svg>
                                        </button>

                                        <div className="px-3 py-2">
                                            <button
                                                type="button"
                                                onClick={() => setIsSettingsOpen((prev) => !prev)}
                                                className="flex w-full items-center justify-between rounded-2xl px-2 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/5"
                                                aria-expanded={isSettingsOpen}
                                            >
                                                <span className="flex items-center gap-3">
                                                    <span className="flex h-10 w-10 items-center justify-center">
                                                        <img
                                                            src={settingsIcon}
                                                            alt="Settings icon"
                                                            className="h-5 w-5 object-contain filter brightness-0 invert"
                                                        />
                                                    </span>
                                                    Settings
                                                </span>
                                                <svg
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    viewBox="0 0 24 24"
                                                    className={`h-5 w-5 transition-transform ${isSettingsOpen ? 'rotate-180' : ''}`}
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <polyline points="6 9 12 15 18 9" />
                                                </svg>
                                            </button>

                                            {isSettingsOpen && (
                                                <div className="mt-4 space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                                                    <div>
                                                        <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/60">
                                                            <span className="flex h-8 w-8 items-center justify-center">
                                                                <img
                                                                    src={themeIcon}
                                                                    alt="Theme icon"
                                                                    className="h-4 w-4 object-contain filter brightness-0 invert"
                                                                />
                                                            </span>
                                                            Theme
                                                        </p>
                                                        <div className="flex gap-2 rounded-2xl border border-white/10 bg-black/40 p-1">
                                                            {renderThemeOption('light', 'Light')}
                                                            {renderThemeOption('dark', 'Dark')}
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <p className="mb-0 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/60">
                                                            <span className="flex h-8 w-8 items-center justify-center">
                                                                <img
                                                                    src={languageIcon}
                                                                    alt="Language icon"
                                                                    className="h-4 w-4 object-contain filter brightness-0 invert"
                                                                />
                                                            </span>
                                                            Language
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="group flex items-center gap-3 rounded-b-3xl px-5 py-3 text-sm font-semibold text-[#FF7A7A] transition-colors hover:bg-[#FF5E5E]/10"
                                        >
                                            <span className="flex h-10 w-10 items-center justify-center">
                                                <img
                                                    src={logoutIcon}
                                                    alt="Logout icon"
                                                    className="h-5 w-5 object-contain filter brightness-0 invert"
                                                />
                                            </span>
                                            Logout
                                        </button>
                                    </div>

                                    {isProfileDetailsOpen && (
                                        <div className="w-64 rounded-3xl border-l border-white/10 bg-black/60 px-5 py-6">
                                            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-white/60">
                                                Profile details
                                            </h4>
                                            <dl className="space-y-4 text-sm">
                                                <div>
                                                    <dt className="text-xs uppercase tracking-wide text-white/40">Email</dt>
                                                    <dd className="font-semibold text-white">
                                                        {profileInfo.email || 'Not provided'}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-xs uppercase tracking-wide text-white/40">Language</dt>
                                                    <dd className="font-semibold text-white">{profileInfo.language}</dd>
                                                </div>
                                                <div>
                                                    <dt className="text-xs uppercase tracking-wide text-white/40">State</dt>
                                                    <dd className="font-semibold text-white">{profileInfo.state}</dd>
                                                </div>
                                                <div>
                                                    <dt className="text-xs uppercase tracking-wide text-white/40">City</dt>
                                                    <dd className="font-semibold text-white">{profileInfo.city}</dd>
                                                </div>
                                            </dl>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Category Navbar */}
                    <Navbar showTopBars={true} className="rounded-none border border-white/10 border-t-0" />
                </div>

                {/* Content */}
                <div className="border border-white/10 border-t-0 bg-[#050505] pb-24 lg:pb-0">
                    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-6 md:gap-8 md:px-6 md:py-8 lg:flex-row lg:gap-10 lg:px-12 lg:py-10 xl:gap-12 xl:px-20">
                        {/* Main Content - Category News */}
                        <section className="flex-1 lg:max-w-[75%]">
                            <div className="mb-6">
                                <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">{config.name}</h1>
                                <p className="text-white/60 text-sm">Latest news from {config.name}</p>
                            </div>

                            <TopNewsEmbed
                                categoryFilter={category}
                                pageTitle={config.name}
                                cardLayout="vertical"
                            />
                        </section>

                        {/* Sidebar - Hidden on mobile, shown on lg+ */}
                        <aside className="hidden w-full lg:block lg:max-w-[25%]">
                            <div className="sticky top-0 flex flex-col gap-6">
                                <div className="flex items-center justify-center">
                                    <div className="h-[800px] w-full max-w-[300px] bg-[#1C1C1C] opacity-100 lg:h-[1000px] xl:h-[1200px] xl:max-w-[400px]" />
                                </div>
                            </div>
                        </aside>
                    </main>
                </div>

                {/* Mobile/Tablet Bottom Navigation (< lg) */}
                {/* Mobile/Tablet Profile Menu Popup (Centered Box Design) */}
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
                                    {/* Menu Items */}
                                    <div className="flex flex-col">
                                        {/* My Profile */}
                                        <div className="border-b border-white/5">
                                            <button
                                                onClick={handleProfileDetailsToggle}
                                                className={`w-full flex items-center justify-between p-5 bg-transparent transition-colors group ${isProfileDetailsOpen ? 'bg-white/5' : 'active:bg-white/5'}`}
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/5">
                                                        <img src={myProfileIcon} alt="Profile" className="w-5 h-5 opacity-80" />
                                                    </div>
                                                    <span className="text-[15px] font-semibold text-white tracking-wide">My profile</span>
                                                </div>
                                                <svg className={`w-5 h-5 text-white/50 transition-transform duration-300 ${isProfileDetailsOpen ? 'rotate-180 text-white' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </button>

                                            {/* Collapsible Profile Details */}
                                            <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isProfileDetailsOpen ? 'max-h-80 opacity-100' : 'max-h-0 opacity-0'}`}>
                                                <div className="bg-[#050505] px-6 py-6 space-y-5 border-t border-white/5 relative">
                                                    {/* Decorative background gradient */}
                                                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none -mr-10 -mt-10"></div>

                                                    <div>
                                                        <span className="text-[10px] uppercase font-bold text-white/30 tracking-[0.2em] mb-1.5 block">Email</span>
                                                        <span className="text-sm font-semibold text-white/90 break-all">{profileDetails?.email || 'N/A'}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] uppercase font-bold text-white/30 tracking-[0.2em] mb-1.5 block">Language</span>
                                                        <span className="text-sm font-semibold text-white/90">{profileDetails?.language || 'English'}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] uppercase font-bold text-white/30 tracking-[0.2em] mb-1.5 block">State</span>
                                                        <span className="text-sm font-semibold text-white/90">{profileDetails?.state || 'Gujarat'}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-[10px] uppercase font-bold text-white/30 tracking-[0.2em] mb-1.5 block">City</span>
                                                        <span className="text-sm font-semibold text-white/90">{profileDetails?.city || 'Ahmedabad'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Settings */}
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

                                            {/* Collapsible Settings */}
                                            <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isSettingsOpen ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'}`}>
                                                <div className="bg-[#050505] px-6 py-6 space-y-6 border-t border-white/5">
                                                    {/* Theme Toggle */}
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

                                                    {/* Language */}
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

                                        {/* Logout */}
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

                                    {/* Close Button removed - backdrop click is enough for box design, looks cleaner */}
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

                {/* Mobile/Tablet Bottom Navigation (< lg) */}
                <div className="fixed bottom-0 left-0 right-0 z-50 flex lg:hidden items-center justify-around border-t border-white/10 bg-[#0C0C0C]/95 px-6 py-3 backdrop-blur-md safe-area-bottom">
                    <button
                        onClick={() => navigate('/home')}
                        className={`flex flex-col items-center gap-1 ${location.pathname === '/home' || location.pathname === '/' ? 'text-white' : 'text-white/40 hover:text-white/70'
                            }`}
                    >
                        <img src={homeIcon} alt="Home" className={`w-5 h-5 object-contain ${location.pathname === '/home' || location.pathname === '/' ? 'opacity-100' : 'opacity-40'}`} />
                        <span className="text-[10px] font-medium tracking-wide">Home</span>
                    </button>

                    <button
                        onClick={() => navigate('/video')}
                        className={`flex flex-col items-center gap-1 ${location.pathname === '/video' ? 'text-white' : 'text-white/40 hover:text-white/70'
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
                        className={`flex flex-col items-center gap-1 ${showProfileMenu ? 'text-white' : 'text-white/40 hover:text-white/70'
                            }`}
                    >
                        <img src={userIcon} alt="Profile" className={`w-5 h-5 object-contain filter brightness-0 invert ${showProfileMenu ? 'opacity-100' : 'opacity-40'}`} />
                        <span className="text-[10px] font-medium tracking-wide">Profile</span>
                    </button>
                </div>
            </div>
            {/* Chatbot */}
            <Chatbot />
        </div>
    );
};

export default CategoryPage;
