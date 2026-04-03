import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { API_CATEGORIES, categoryToSlug, getLanguageId } from '../../Config/Categories';
import { useTheme } from '../../Context/ThemeContext';
import { API_BASE_URL, API_ENDPOINTS } from '../../services/api';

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

import worldIcon from '../../assets/icons/World.svg';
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
import lightModeIcon from '../../assets/icons/Light mode.svg';
import darkModeIcon from '../../assets/icons/Dark mode.svg';
import languageIcon from '../../assets/icons/Language.svg';
import logoutIcon from '../../assets/icons/Logout.svg';

const PROFILE_ENDPOINT = `${API_BASE_URL}${API_ENDPOINTS.PROFILE_ME}`;

// Helper functions
const deriveProfileName = (payload) => {
    if (!payload || typeof payload !== 'object') return undefined;
    return payload.firstName || payload.first_name || payload.name || payload.fullName || payload.username || payload.profileName || payload.email;
};

const extractField = (payload, candidateKeys = []) => {
    if (!payload || typeof payload !== 'object') return undefined;
    const normalized = candidateKeys.map((key) => key.toLowerCase());
    for (const key of Object.keys(payload)) {
        if (normalized.includes(key.toLowerCase())) {
            const value = payload[key];
            if (value !== undefined && value !== null && value !== '') return value;
        }
    }
    return undefined;
};

// Icon mapping for categories
const iconMap = {
    'Top News': topNewsIcon,
    'State': stateIcon,
    'Local': localCityIcon,
    'Local / City': localCityIcon,
    'Entertainment': entertainmentIcon,
    'National': indiaNationalIcon,
    'India / National': indiaNationalIcon,
    'International': internationalIcon,
    'Technology': originalsIcon,
    'Originals / Technology': originalsIcon,
    'Business': businessIcon,
    'Share Marketing': shareMarketingIcon,
    'IT & AI News': itAiIcon,
    'Career': careerIcon,
    'career': careerIcon,
    'Job': jobIcon,
    'job': jobIcon,
    'Sports': sportsIcon,
    'Cricket': cricketIcon,
    'Tech & Science': techScienceIcon,
    'Magazine': magazineIcon,
    'History': historyIcon,
    'history': historyIcon,
    'Lifestyle': lifestyleIcon,
    'lifestyle': lifestyleIcon,
    'Health': healthIcon,
    'Most Read': mostReadIcon,
    'most read': mostReadIcon,
    'Weather': weatherIcon,
    'weather': weatherIcon,
    'Education': educationIcon,
    'Politics': politicsIcon,
    'Spiritual': spiritualIcon,
    'spiritual': spiritualIcon,
    'Utility': utilityIcon,
    'utility': utilityIcon,
    'Astrology': astrologyIcon,
    'astrology': astrologyIcon,
    'Festival': festivalIcon,
    'festival': festivalIcon,
    'Crime': crimeIcon,
    'crime': crimeIcon,
    'Agriculture': agricultureIcon,
    'agriculture': agricultureIcon,
    'Celebrities': celebritiesIcon,
    'celebrities': celebritiesIcon,
    'Travel': lifestyleIcon,
    'Food': lifestyleIcon,
    'Fashion': lifestyleIcon,
    'Automobile': businessIcon,
    'Real Estate': businessIcon,
    'Jobs': jobIcon,
    'Environment': agricultureIcon,
    'Art & Culture': magazineIcon,
    'Religion': spiritualIcon,
    'Social': allNewsIcon,
    'Opinion': allNewsIcon,
    'Editorial': allNewsIcon,
    'Special': allNewsIcon,
};

const formatTimeAgo = (input, nowMs) => {
    let from;

    // Handle string input to fix timezone issues
    if (typeof input === 'string') {
        let dateStr = input;
        // FIX: Handle server timestamps that are UTC but missing 'Z' (naive)
        if (!dateStr.endsWith('Z') && !dateStr.includes('+')) {
            // Basic ISO pattern check
            if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(dateStr)) {
                dateStr += 'Z';
            }
        }
        from = new Date(dateStr).getTime();
    } else {
        from = Number(input);
    }

    const now = Number(nowMs || Date.now());

    if (!Number.isFinite(from) || !Number.isFinite(now)) {
        return 'Just now';
    }
    const diffMs = Math.max(0, now - from);
    const diffSeconds = Math.floor(diffMs / 1000);

    const userLang = localStorage.getItem('preferredLanguage') || 'English';
    const isGujarati = userLang === 'Gujarati' || userLang === 'ગુજરાતી';
    const isHindi = userLang === 'Hindi' || userLang === 'हिंदी';

    if (diffSeconds < 45) {
        if (isGujarati) return 'હમણા જ';
        if (isHindi) return 'अभी-अभी';
        return 'Just now';
    }

    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) {
        if (isGujarati) return `${diffMinutes} મિનિટ પહેલા`;
        if (isHindi) return `${diffMinutes} मिनट पहले`;
        const label = diffMinutes === 1 ? 'minute' : 'minutes';
        return `${diffMinutes} ${label} ago`;
    }

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
        if (isGujarati) return `${diffHours} કલાક પહેલા`;
        if (isHindi) return `${diffHours} घंटे पहले`;
        const label = diffHours === 1 ? 'hour' : 'hours';
        return `${diffHours} ${label} ago`;
    }

    const diffDays = Math.floor(diffHours / 24);
    if (isGujarati) return `${diffDays} દિવસ પહેલા`;
    if (isHindi) return `${diffDays} दिन पहले`;
    const label = diffDays === 1 ? 'day' : 'days';
    return `${diffDays} ${label} ago`;
};

const Navbar = ({
    className = '',
    showTopBars = false,
    disableCategoryClick = false,
    socialIcons: overrideSocialIcons,
    navLinks: overrideNavLinks,
    profileMenuRef: externalProfileMenuRef,
    topBarDate,
    profileName: profileNameProp,
    profileInfo: profileInfoProp,
    showProfileMenu: showProfileMenuProp,
    isProfileDetailsOpen: isProfileDetailsOpenProp,
    isSettingsOpen: isSettingsOpenProp,
    selectedTheme: selectedThemeProp,
    selectedLanguage: selectedLanguageProp,
    onProfileButtonClick,
    onProfileDetailsToggle,
    onSettingsToggle,
    onLogout,
    onThemeChange,
    onLanguageChange,
    onCategoryDropdownStateChange,
    showDateBar = true,
    showCategoryBar = true,
}) => {
    const navigate = useNavigate();
    const location = useLocation();

    const containerRef = useRef(null);
    const trackRef = useRef(null);
    const ownProfileMenuRef = useRef(null);
    const profileMenuRef = externalProfileMenuRef || ownProfileMenuRef;
    const animationRef = useRef();
    const contentWidthRef = useRef(0);
    const positionRef = useRef(0);
    const categoryDropdownRef = useRef(null);

    const [scrollDirection, setScrollDirection] = useState(-1);
    const [activeCategory, setActiveCategory] = useState(() => {
        // Initialize based on current URL
        const pathParts = location.pathname.split('/');
        if (pathParts[1] === 'category' && pathParts[2]) {
            // Find category by slug from API_CATEGORIES
            const tempCategories = API_CATEGORIES.map(categoryName => ({
                label: categoryName,
                slug: categoryToSlug(categoryName),
            }));
            const foundCategory = tempCategories.find(cat => cat.slug === pathParts[2]);
            return foundCategory?.label || '';
        }
        return '';
    });
    const [profileName, setProfileName] = useState('User');
    const [profileDetails, setProfileDetails] = useState(null);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [isProfileDetailsOpen, setIsProfileDetailsOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isFetchingProfile, setIsFetchingProfile] = useState(false);
    const { theme: selectedTheme, setTheme: setSelectedTheme } = useTheme();
    const [selectedLanguage, setSelectedLanguage] = useState('English');
    const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

    // Dynamic categories based on user's language
    // Initialize with default categories so UI isn't blank while fetching
    const [dynamicCategories, setDynamicCategories] = useState(() =>
        API_CATEGORIES.map(categoryName => ({
            label: categoryName,
            slug: categoryToSlug(categoryName),
            icon: iconMap[categoryName] || topNewsIcon,
        }))
    );
    const [isFetchingCategories, setIsFetchingCategories] = useState(false);

    useEffect(() => {
        const handleLanguageChanged = (event) => {
            const newLang = event.detail.language;
            console.log('Navbar received languageChanged:', newLang);
            setSelectedLanguage(newLang);

            // Also update profileDetails if it exists
            setProfileDetails(prev => prev ? ({ ...prev, language: newLang, preferredLanguage: newLang }) : prev);
        };

        window.addEventListener('languageChanged', handleLanguageChanged);

        // Initial load
        const storedLang = localStorage.getItem('preferredLanguage');
        if (storedLang) {
            setSelectedLanguage(storedLang);
        }

        return () => {
            window.removeEventListener('languageChanged', handleLanguageChanged);
        };
    }, []);

    // New state for desktop dropdown
    const [showDesktopMenu, setShowDesktopMenu] = useState(false);
    const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);

    // Fetch categories with data based on selected language
    useEffect(() => {
        const fetchCategoriesWithData = async () => {
            setIsFetchingCategories(true);
            try {
                const userLang = localStorage.getItem('preferredLanguage') || 'English';
                const langId = getLanguageId(userLang);

                const token = localStorage.getItem('token');
                const response = await fetch(
                    `${API_BASE_URL}/categories/with-data?language_id=${langId}`,
                    {
                        headers: {
                            Authorization: token || '',
                        },
                    }
                );

                if (response.ok) {
                    const data = await response.json();

                    // Map to format compatible with existing code
                    const formattedCategories = (data.categories || []).map(cat => ({
                        label: cat.name,
                        slug: categoryToSlug(cat.name),
                        icon: iconMap[cat.name] || topNewsIcon,
                        newsCount: cat.news_count || 0,
                    }));

                    // Define priority order for categories
                    const priorityOrder = [
                        'Top News',
                        'State',
                        'Local / City',
                        'Entertainment',
                        'India / National',
                        'International',
                        'Originals / Technology',
                        'Cricket',
                        'Business',
                        'Sports'
                    ];

                    // Sort categories based on priority order
                    const sortedCategories = formattedCategories.sort((a, b) => {
                        const indexA = priorityOrder.indexOf(a.label);
                        const indexB = priorityOrder.indexOf(b.label);

                        // If both are in priority list, sort by their position
                        if (indexA !== -1 && indexB !== -1) {
                            return indexA - indexB;
                        }

                        // Priority items come first
                        if (indexA !== -1) return -1;
                        if (indexB !== -1) return 1;

                        // Non-priority items: sort alphabetically
                        return a.label.localeCompare(b.label);
                    });

                    setDynamicCategories(sortedCategories);
                } else {
                    console.error('Failed to fetch categories');
                    // Fallback to default categories if API fails
                    const fallbackCategories = API_CATEGORIES.map(categoryName => ({
                        label: categoryName,
                        slug: categoryToSlug(categoryName),
                        icon: iconMap[categoryName] || topNewsIcon,
                    }));
                    setDynamicCategories(fallbackCategories);
                }
            } catch (error) {
                console.error('Error fetching categories:', error);
                // Fallback to default categories
                const fallbackCategories = API_CATEGORIES.map(categoryName => ({
                    label: categoryName,
                    slug: categoryToSlug(categoryName),
                    icon: iconMap[categoryName] || topNewsIcon,
                }));
                setDynamicCategories(fallbackCategories);
            } finally {
                setIsFetchingCategories(false);
            }
        };

        fetchCategoriesWithData();
    }, [selectedLanguage]); // Refetch when language changes

    // Create duplicated categories for infinite scroll effect
    const categories = dynamicCategories;
    const duplicatedCategories = categories.length > 0 ? [...categories, ...categories] : [];

    const relativeTimeOriginMs = useMemo(() => Date.now(), []);
    const [relativeTimeNowMs, setRelativeTimeNowMs] = useState(() => Date.now());

    useEffect(() => {
        const interval = setInterval(() => {
            setRelativeTimeNowMs(Date.now());
        }, 30000);
        return () => clearInterval(interval);
    }, []);

    const resolvedTopBarDate = useMemo(() => {
        const formatter = new Intl.DateTimeFormat('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        });
        return formatter.format(new Date());
    }, []);

    const currentVideoTab = useMemo(() => {
        try {
            return new URLSearchParams(location.search).get('tab');
        } catch {
            return null;
        }
    }, [location.search]);

    const socialIcons = overrideSocialIcons || [
        { alt: 'Instagram', icon: instagramIcon },
        { alt: 'Facebook', icon: facebookIcon },
        { alt: 'Twitter', icon: twitterIcon },
        { alt: 'Telegram', icon: telegramIcon },
        { alt: 'WhatsApp', icon: whatsappIcon },
    ];

    const navLinks = overrideNavLinks || [
        { label: 'Home', icon: homeIcon, path: '/home' },
        { label: 'Video', icon: videoIcon, path: '/video' },
        { label: 'Veeds', icon: veedsIcon, path: '/veeds' },
    ];

    const isProfileMenuControlled = typeof showProfileMenuProp === 'boolean';
    const isProfileDetailsControlled = typeof isProfileDetailsOpenProp === 'boolean';
    const isSettingsControlled = typeof isSettingsOpenProp === 'boolean';
    const isThemeControlled = typeof selectedThemeProp === 'string';
    const isLanguageControlled = typeof selectedLanguageProp === 'string';

    const resolvedShowProfileMenu = isProfileMenuControlled ? showProfileMenuProp : showProfileMenu;
    const resolvedProfileDetailsOpen = isProfileDetailsControlled ? isProfileDetailsOpenProp : isProfileDetailsOpen;
    const resolvedSettingsOpen = isSettingsControlled ? isSettingsOpenProp : isSettingsOpen;
    const resolvedSelectedTheme = isThemeControlled ? selectedThemeProp : selectedTheme;
    const resolvedSelectedLanguage = isLanguageControlled ? selectedLanguageProp : selectedLanguage;
    const isLightTheme = resolvedSelectedTheme === 'light';

    const profileInfo = useMemo(() => {
        let source = profileDetails;
        if (!source) {
            try {
                const stored = localStorage.getItem('profileDetails') || localStorage.getItem('userData');
                if (stored) source = JSON.parse(stored);
            } catch (error) {
                console.error('Failed to parse stored profile:', error);
            }
        }

        const formatReadable = (value) => {
            if (typeof value !== 'string') return undefined;
            return value.split(/[\s_-]+/).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
        };

        const fallbackEmail = typeof profileName === 'string' && profileName.includes('@') ? profileName : undefined;
        const email = extractField(source, ['email', 'mail']) || fallbackEmail || 'Add your email';
        const language = formatReadable(extractField(source, ['language'])) || resolvedSelectedLanguage;
        const state = formatReadable(extractField(source, ['state'])) || 'Not provided';
        const city = formatReadable(extractField(source, ['city'])) || 'Not provided';

        return { email, language, state, city };
    }, [profileDetails, resolvedSelectedLanguage, profileName]);
    const resolvedProfileName = profileNameProp ?? profileName;
    const resolvedProfileInfo = profileInfoProp ?? profileInfo;

    useEffect(() => {
        if (onCategoryDropdownStateChange) {
            onCategoryDropdownStateChange(showCategoryDropdown);
        }
    }, [showCategoryDropdown, onCategoryDropdownStateChange]);

    useEffect(() => {
        try {
            // Priority: profileDetails (Updated via Profile Page) -> userData (Login Snapshot)
            const storedProfile = localStorage.getItem('profileDetails');
            const storedUser = localStorage.getItem('userData');
            const storedProfileName = localStorage.getItem('profileName');

            const sourceData = storedProfile ? JSON.parse(storedProfile) : (storedUser ? JSON.parse(storedUser) : null);

            let derivedName = null;

            if (sourceData) {
                setProfileDetails(sourceData);

                // Check explicit first name fields
                const explicitFirstName = sourceData.first_name || sourceData.firstName;

                if (explicitFirstName) {
                    derivedName = explicitFirstName;
                } else if (storedProfileName) {
                    // If no explicit first name in object, but we have stored profileName
                    derivedName = storedProfileName.split(' ')[0];
                } else {
                    // Method to get fallback (name, username, email)
                    derivedName = deriveProfileName(sourceData);
                }
            }

            // Fallback if derivedName is still null/empty
            if (!derivedName && storedProfileName) {
                derivedName = storedProfileName.split(' ')[0];
            }

            setProfileName(derivedName || 'User');

        } catch (error) {
            console.error('Failed to load profile name:', error);
        }
    }, []);

    // Sync activeCategory with URL changes
    useEffect(() => {
        const pathParts = location.pathname.split('/');
        if (pathParts[1] === 'category' && pathParts[2]) {
            const foundCategory = categories.find(cat => cat.slug === pathParts[2]);
            if (foundCategory) {
                setActiveCategory(foundCategory.label);
            }
        } else if (pathParts[1] === 'home' || pathParts[1] === '') {
            // Clear selection when on home page
            setActiveCategory('');
        }
    }, [location.pathname]);

    useEffect(() => {
        const handleClickAway = (event) => {
            if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
                setShowProfileMenu(false);
                setIsProfileDetailsOpen(false);
                setShowDesktopMenu(false); // Close desktop menu
            }
            if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target)) {
                setShowCategoryDropdown(false);
            }
        };

        const handleEsc = (event) => {
            if (event.key === 'Escape') {
                setShowProfileMenu(false);
                setIsProfileDetailsOpen(false);
                setShowCategoryDropdown(false);
                setShowDesktopMenu(false); // Close desktop menu
            }
        };

        document.addEventListener('mousedown', handleClickAway);
        document.addEventListener('keydown', handleEsc);

        return () => {
            document.removeEventListener('mousedown', handleClickAway);
            document.removeEventListener('keydown', handleEsc);
        };
    }, []);

    useEffect(() => {
        if (!showProfileMenu) {
            setIsProfileDetailsOpen(false);
        }
    }, [showProfileMenu]);

    useEffect(() => {
        const trackEl = trackRef.current;
        if (!trackEl) return;

        const measureWidth = () => {
            contentWidthRef.current = trackEl.scrollWidth / 2;
        };

        measureWidth();
        window.addEventListener('resize', measureWidth);
        return () => window.removeEventListener('resize', measureWidth);
    }, []);

    useEffect(() => {
        const animate = () => {
            const trackEl = trackRef.current;
            const width = contentWidthRef.current;

            if (trackEl && width > 0 && scrollDirection !== 0) {
                const step = 0.5;
                if (scrollDirection === -1) {
                    positionRef.current += step;
                    if (positionRef.current >= width) positionRef.current = 0;
                } else if (scrollDirection === 1) {
                    positionRef.current -= step;
                    if (positionRef.current < 0) positionRef.current = width;
                }
                trackEl.style.transform = `translateX(-${positionRef.current}px)`;
            }
            animationRef.current = requestAnimationFrame(animate);
        };

        animationRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animationRef.current);
    }, [scrollDirection]);

    const handleProfileIconClick = async () => {
        if (isFetchingProfile) return;
        setIsFetchingProfile(true);

        try {
            const storedToken = localStorage.getItem('authToken');
            if (!storedToken) return;

            const bearerToken = storedToken.startsWith('Bearer ') ? storedToken : `Bearer ${storedToken}`;
            const response = await fetch(PROFILE_ENDPOINT, { headers: { Authorization: bearerToken } });

            if (!response.ok) throw new Error(`Profile fetch failed: ${response.status}`);

            const data = await response.json();
            const derivedName = deriveProfileName(data);

            if (derivedName) {
                setProfileName(derivedName);
                localStorage.setItem('profileName', derivedName);
            }

            setProfileDetails(data);
            localStorage.setItem('profileDetails', JSON.stringify(data));
        } catch (error) {
            console.error('Profile fetch failed:', error);
        } finally {
            setIsFetchingProfile(false);
        }
    };

    const handleProfileButtonClickInternal = () => {
        // Check for guest mode
        const isGuestMode = localStorage.getItem('isGuestMode') === 'true';

        // If guest, defer to parent handler (which shows popup)
        if (isGuestMode && onProfileButtonClick) {
            onProfileButtonClick();
            return;
        }

        // Toggle desktop menu instead of navigating for logged-in users
        setShowDesktopMenu(!showDesktopMenu);
    };

    const handleProfileDetailsToggleInternal = () => {
        if (onProfileDetailsToggle) {
            onProfileDetailsToggle();
        }

        if (!isProfileDetailsControlled) {
            setIsProfileDetailsOpen((prev) => !prev);
        }

        if (!isSettingsControlled) {
            setIsSettingsOpen(false);
        }
    };

    const handleSettingsToggleInternal = () => {
        if (onSettingsToggle) {
            onSettingsToggle();
        }

        if (!isSettingsControlled) {
            setIsSettingsOpen((prev) => !prev);
        }

        if (!isProfileDetailsControlled) {
            setIsProfileDetailsOpen(false);
        }
    };

    const handleLogoutInternal = () => {
        setShowLogoutConfirmation(true);
        setShowDesktopMenu(false);
    };

    const handleConfirmLogout = async () => {
        if (onLogout) {
            onLogout();
            return;
        }

        try {
            // Call logout API
            const storedToken = localStorage.getItem('authToken');
            if (storedToken) {
                const bearerToken = storedToken.startsWith('Bearer ') ? storedToken : `Bearer ${storedToken}`;

                console.log('🚪 Calling logout API...');
                const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH_LOGOUT}`, {
                    method: 'POST',
                    headers: {
                        'Authorization': bearerToken,
                        'Content-Type': 'application/json',
                    },
                });

                if (response.ok) {
                    console.log('✅ Logout API successful');
                } else {
                    console.warn('⚠️ Logout API failed:', response.status);
                }
            }
        } catch (error) {
            console.error('❌ Logout API error:', error);
            // Continue with logout even if API fails
        }

        // Clear localStorage
        try {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
            localStorage.removeItem('profileName');
            localStorage.removeItem('profileDetails');
            localStorage.removeItem('preferredLanguage');
        } catch (error) {
            console.error('Failed to clear session:', error);
        }

        setProfileDetails(null);
        setProfileName('User');
        setShowProfileMenu(false);
        setIsProfileDetailsOpen(false);
        setShowDesktopMenu(false);
        navigate('/signin', { replace: true });
        setShowLogoutConfirmation(false);
    };

    const handleThemeChange = (value) => {
        if (onThemeChange) {
            onThemeChange(value);
        }
        setSelectedTheme(value);
    };

    const handleLanguageChange = (value) => {
        if (onLanguageChange) {
            onLanguageChange(value);
        }
        if (!isLanguageControlled) {
            setSelectedLanguage(value);
        }

        // Dispatch custom event so other components can detect language change
        window.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: value } }));
        console.log('🌐 Language changed event dispatched:', value);
    };

    const handleMouseEnter = () => setScrollDirection(0);
    const handleMouseLeave = () => setScrollDirection(-1);

    const handleCategoryClick = (category) => {
        setActiveCategory(category.label);
        navigate(`/category/${category.slug}`);
    };

    const handleNavLinkClick = (link) => {
        navigate(link.path);
    };

    const renderThemeOption = (value, label) => {
        const isActive = resolvedSelectedTheme === value;
        return (
            <button
                type="button"
                onClick={() => handleThemeChange(value)}
                className={`flex-1 rounded-full px-3 py-1 text-sm font-semibold transition ${isActive ? 'bg-white text-black shadow-[0_4px_16px_rgba(255,255,255,0.2)]' : 'text-white/60 hover:text-white'
                    }`}
            >
                {label}
            </button>
        );
    };

    return (
        <>
            {showTopBars && (
                <>
                    {/* {showDateBar && (
                        // <div className="hidden md:flex h-12 items-center justify-between border border-black/10 dark:border-white/10 bg-white dark:bg-[#0C0C0C] px-[40px] lg:px-[150px] py-3 transition-colors duration-200">
                        //     <div className="flex items-center gap-2 text-sm text-black/70 dark:text-white/70">
                        //         <img src={worldIcon} alt="Date" className="w-4 h-4 object-contain brightness-0 dark:brightness-0 dark:invert" />
                        //         <span>{resolvedTopBarDate}</span>
                        //     </div>

                        // </div>
                    )} */}

                    <div className="hidden md:grid w-full max-w-[1920px] mx-auto border border-black/10 dark:border-white/10 border-t-0 h-[90px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-6 lg:gap-12 px-[40px] lg:px-[150px] py-[10px] bg-white dark:bg-[#050505] transition-colors duration-200">
                        <div
                            className="flex items-center gap-3 min-w-[180px] lg:min-w-[220px] cursor-pointer"
                            onClick={() => navigate('/home')}
                        >
                            <img src={selectedTheme === 'dark' ? inaiDarkLogo : inaiLightLogo} alt="INAI News" className="h-[32px] w-[32px] lg:h-[40px] lg:w-[40px] object-contain" />
                            <span className="text-2xl lg:text-3xl font-semibold tracking-wide text-black dark:text-white">INAI News</span>
                        </div>

                        <div className="flex items-center justify-center gap-2">
                            {navLinks.map((link) => {
                                const isVeedsLink = Boolean(link.path?.includes('tab=veeds'));
                                const isActive = isVeedsLink
                                    ? location.pathname === '/video' && currentVideoTab === 'veeds'
                                    : location.pathname === link.path ||
                                    (link.path === '/home' && (location.pathname === '/' || location.pathname === '/home'));
                                return (
                                    <button
                                        key={link.label}
                                        type="button"
                                        onClick={() => handleNavLinkClick(link)}
                                        className={`flex items-center gap-2 rounded-full px-3 lg:px-4 py-2 text-xs lg:text-sm font-medium transition-colors border ${isActive
                                            ? 'border-black dark:border-white text-black dark:text-white'
                                            : 'border-transparent text-black/60 dark:text-white/60 hover:text-black dark:hover:text-white'
                                            }`}
                                    >
                                        <img src={link.icon} alt={link.label} className="w-3.5 h-3.5 lg:w-4 lg:h-4 object-contain brightness-0 dark:brightness-0 dark:invert" />
                                        {link.label}
                                    </button>
                                );
                            })}


                        </div>

                        <div className="relative flex items-center justify-end gap-4" ref={profileMenuRef}>
                            {/* Social Icons (Moved Next to Profile) */}
                            <div className="hidden xl:flex items-center gap-0">
                                {socialIcons.map((item) => {
                                    const isSearchIcon = item.alt === 'Search';
                                    return (
                                        <React.Fragment key={item.alt}>
                                            {isSearchIcon && <span className="mx-3 h-5 w-px rounded-full bg-black/20 dark:bg-white/20" aria-hidden="true" />}
                                            <span className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer group">
                                                <img
                                                    src={item.icon}
                                                    alt={item.alt}
                                                // className="w-4 h-4 object-contain brightness-0 dark:brightness-0 dark:invert opacity-60 group-hover:opacity-100 transition-opacity"
                                                />
                                            </span>
                                        </React.Fragment>
                                    );
                                })}
                            </div>

                            {/* Divider */}
                            <div className="hidden xl:block h-8 w-px bg-black/10 dark:bg-white/10" />
                            <button
                                type="button"
                                onClick={handleProfileButtonClickInternal}
                                className="flex h-[43px] min-w-[125px] max-w-[200px] items-center justify-center gap-2 rounded-full border border-black/10 dark:border-white/10 bg-black dark:bg-white px-5 text-sm font-semibold text-white dark:text-[#050505] transition-all hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:focus-visible:outline-white duration-200"
                            >
                                <img src={userIcon} alt="Profile" className="w-5 h-5 shrink-0 dark:invert-0 invert" />
                                <span className="truncate">{resolvedProfileName}</span>
                            </button>

                            {/* Desktop Settings Menu Dropdown */}
                            {showDesktopMenu && (
                                <div className="absolute top-full right-0 mt-3 w-[260px] rounded-xl bg-white dark:bg-[#1A1A1A] p-5 shadow-2xl animate-scale-up origin-top-right z-50 text-black dark:text-white border border-black/10 dark:border-white/10 transition-colors duration-200">
                                    <button
                                        onClick={() => {
                                            navigate('/profile');
                                            setShowDesktopMenu(false);
                                        }}
                                        className="flex items-center gap-3 mb-5 w-full text-left hover:opacity-80 transition-opacity cursor-pointer"
                                    >
                                        <img src={settingsIcon} alt="Settings" className="w-6 h-6 dark:invert" />
                                        <span className="text-[20px] font-bold tracking-tight">Settings</span>
                                    </button>

                                    {/* Theme Section */}
                                    <div className="bg-[#F2F2F2] dark:bg-[#2C2C2C] rounded-[20px] p-4 mb-4 transition-colors duration-200">
                                        <div className="flex items-center gap-2.5 mb-3 text-black/80 dark:text-white/80">
                                            <img src={themeIcon} alt="Theme" className="w-5 h-5 opacity-70 dark:invert" />
                                            <span className="text-[16px] font-bold">Theme</span>
                                        </div>
                                        <div className="flex rounded-lg p-1 gap-1">
                                            <button
                                                onClick={() => handleThemeChange('light')}
                                                className={`flex-1 flex items-center justify-center gap-3 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${selectedTheme === 'light' ? 'bg-black text-white shadow-md' : 'text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-white'}`}
                                            >
                                                <img src={lightModeIcon} alt="Light" className={`w-5 h-5 ${selectedTheme === 'light' ? 'brightness-0 invert' : ''}`} />
                                                Light
                                            </button>
                                            <button
                                                onClick={() => handleThemeChange('dark')}
                                                className={`flex-1 flex items-center justify-center gap-3 rounded-lg py-1.5 text-xs font-bold transition-all cursor-pointer ${selectedTheme === 'dark' ? 'bg-white text-black shadow-md' : 'text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-white'}`}
                                            >
                                                <img src={darkModeIcon} alt="Dark" className={`w-5 h-5 ${selectedTheme === 'dark' ? '' : ''}`} />
                                                Dark
                                            </button>
                                        </div>
                                    </div>



                                    {/* Logout */}
                                    <button
                                        onClick={handleLogoutInternal}
                                        className="flex items-center gap-3 w-full text-[#FF0000] px-1 hover:opacity-80 transition-opacity cursor-pointer"
                                    >
                                        <img src={logoutIcon} alt="Logout" className="w-5 h-5" style={{ filter: 'brightness(0) saturate(100%) invert(20%) sepia(96%) saturate(6966%) hue-rotate(358deg) brightness(103%) contrast(116%)' }} />
                                        <span className="text-[16px] font-bold">Logout</span>
                                    </button>
                                </div>
                            )}

                        </div>
                    </div>
                </>

            )}

            {/* Category Navbar */}
            {showCategoryBar && (
                <div
                    className="relative z-40"
                    ref={categoryDropdownRef}
                >
                    <div
                        ref={containerRef}

                        className={`relative overflow-hidden w-full max-w-[1920px] mx-auto bg-white dark:bg-[#050505] border border-black/15 dark:border-white/15 ${showTopBars ? 'border-t-0' : ''} h-[45px] xxs:h-[50px] md:h-[55px] flex items-center px-4 md:px-[100px] lg:px-[200px] py-0 text-black dark:text-white transition-colors duration-200 ${className}`}
                        onMouseEnter={handleMouseEnter}
                        onMouseLeave={handleMouseLeave}
                        onWheel={(e) => {
                            // Manual Scroll Logic on Wheel
                            e.preventDefault();
                            e.stopPropagation();

                            const trackEl = trackRef.current;
                            const width = contentWidthRef.current; // This is half width usually for duplicated handling

                            if (trackEl && width > 0) {
                                // Support both vertical (mouse wheel) and horizontal (trackpad) scrolling
                                let delta = e.deltaX;
                                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                                    delta = e.deltaY;
                                }

                                // Adjust sensitivity (0.5 is a good balance)
                                const moveAmount = delta * 0.5;
                                positionRef.current += moveAmount;

                                // Infinite Loop Logic for Manual Scroll
                                if (positionRef.current >= width) {
                                    positionRef.current -= width;
                                } else if (positionRef.current < 0) {
                                    positionRef.current += width;
                                }

                                trackEl.style.transform = `translateX(-${positionRef.current}px)`;
                            }
                        }}
                    >
                        <div className="pointer-events-none absolute inset-y-0 left-0 w-[200px] bg-white dark:bg-[#050505] transition-colors duration-200" />
                        <div className="pointer-events-none absolute inset-y-0 left-0 w-8 xxs:w-12 md:w-[200px] bg-gradient-to-r from-white dark:from-[#050505] to-transparent z-10 transition-colors duration-200" />

                        <div className="flex items-center gap-[3px]" ref={trackRef}>
                            {duplicatedCategories.map((category, index) => {
                                const isActive = category.label === activeCategory;
                                return (
                                    <div key={`${category.label}-${index}`} className="flex items-center min-w-max">
                                        <button
                                            type="button"
                                            onClick={() => !disableCategoryClick && handleCategoryClick(category)}
                                            className={`flex items-center gap-2 rounded-full px-3 py-1.5 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-black/30 dark:focus:ring-white/30 ${isActive
                                                ? 'bg-black/10 dark:bg-white/10 border border-black/25 dark:border-white/25 shadow-[0_8px_25px_rgba(0,0,0,0.1)] dark:shadow-[0_8px_25px_rgba(0,0,0,0.35)]'
                                                : 'border border-transparent hover:bg-black/5 dark:hover:bg-white/5'
                                                }`}
                                        >
                                            <img src={category.icon} alt={category.label} className="w-5 h-5 object-contain" />
                                            <span className="text-sm font-medium whitespace-nowrap">{category.label}</span>
                                        </button>
                                        {index !== duplicatedCategories.length - 1 && <span className="mx-2 xxs:mx-3 md:mx-4 text-black/30 dark:text-white/30 font-light">|</span>}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Right Arrow Button */}
                        <div className="hidden md:block absolute right-4 top-1/2 -translate-y-1/2 z-10">
                            <button
                                type="button"
                                onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                                className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 dark:bg-[rgba(38,38,38,1)] border border-black/10 dark:border-white/20 transition-all duration-200"
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    className={`w-5 h-5 text-black dark:text-white transition-transform duration-200 ${showCategoryDropdown ? 'rotate-90' : ''}`}
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="9 18 15 12 9 6" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Side Panel Dropdown Menu */}
                    {showCategoryDropdown && (
                        <>
                            {/* Backdrop Overlay */}
                            <div
                                className="fixed inset-0 bg-black/60 z-40"
                                onClick={() => setShowCategoryDropdown(false)}
                            />

                            {/* Right Side Panel - Below Navbar */}
                            <div className="absolute right-4 top-full mt-2 w-[380px] bg-white dark:bg-[#1A1A1A]/98 border border-black/10 dark:border-white/20 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.8)] backdrop-blur-md z-50 max-h-[500px] overflow-y-auto animate-slide-in-right no-scrollbar transition-colors duration-200">
                                <div className="p-5">
                                    <div className="grid grid-cols-2 gap-x-3">
                                        {categories.map((category) => {
                                            return (
                                                <button
                                                    key={category.label}
                                                    type="button"
                                                    onClick={() => {
                                                        if (!disableCategoryClick) {
                                                            handleCategoryClick(category);
                                                            setShowCategoryDropdown(false);
                                                        }
                                                    }}
                                                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition-all duration-200 bg-transparent hover:bg-black/5 dark:hover:bg-white/8"
                                                >
                                                    <img src={category.icon} alt={category.label} className="w-5 h-5 object-contain shrink-0" />
                                                    <span className="text-[13px] font-medium transition-colors duration-200 text-black/70 dark:text-white">{category.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Logout Confirmation Modal */}
            {showLogoutConfirmation && (
                <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="w-[400px] bg-white dark:bg-[#1A1A1A] rounded-xl shadow-2xl p-0 overflow-hidden text-black dark:text-white animate-scale-up border border-black/10 dark:border-white/10 transition-colors duration-200">
                        <div className="p-4 text-center">
                            <h3 className="text-xl font-bold text-black dark:text-white">Logout</h3>
                        </div>
                        <div className="h-px bg-black/10 dark:bg-white/10 w-full" />
                        <div className="p-8 text-center">
                            <p className="text-lg text-black/60 dark:text-white/60 font-medium">Are you sure you want to logout?</p>
                        </div>
                        <div className="h-px bg-black/10 dark:bg-white/10 w-full" />
                        <div className="flex items-center justify-center gap-4 p-4">
                            <button
                                onClick={() => setShowLogoutConfirmation(false)}
                                className="px-6 py-2 rounded-lg bg-black/5 dark:bg-white/5 text-black dark:text-white font-semibold hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                            >
                                cancel
                            </button>
                            <button
                                onClick={handleConfirmLogout}
                                className="px-6 py-2 rounded-lg bg-[#FF0000] text-white font-semibold hover:bg-[#FF0000]/90 transition-colors"
                            >
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Mobile Bottom Navigation - Glassmorphism Style */}
            <div className="fixed bottom-0 left-0 right-0 z-100 md:hidden">
                <div
                    className="grid grid-cols-3 items-center px-4 py-2"
                    style={{
                        background: 'rgba(255, 255, 255, 0.2)',
                        border: '0.5px solid rgba(255, 255, 255, 1)',
                        borderBottom: 'none',
                        borderTopLeftRadius: '10px',
                        borderTopRightRadius: '10px',
                        backdropFilter: 'blur(20px)',
                        WebkitBackdropFilter: 'blur(20px)',
                    }}
                >
                    <button
                        onClick={() => navigate('/home')}
                        className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-all w-fit mx-auto ${(location.pathname === '/home' || location.pathname === '/')
                            ? 'bg-[#2C2C2C] text-white'
                            : `bg-transparent ${isLightTheme ? 'text-black/50' : 'text-white/60'}`
                            }`}
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                            <polyline points="9 22 9 12 15 12 15 22" />
                        </svg>
                        <span className="hidden sm:inline">Home</span>
                        <span className="sm:hidden">Home</span>
                    </button>
                    <button
                        onClick={() => navigate('/video')}
                        className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-all w-fit mx-auto ${location.pathname === '/video'
                            ? 'bg-[#2C2C2C] text-white'
                            : `bg-transparent ${isLightTheme ? 'text-black/50' : 'text-white/60'}`
                            }`}
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polygon points="23 7 16 12 23 17 23 7" />
                            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                        </svg>
                        <span className="hidden sm:inline">Video</span>
                        <span className="sm:hidden">Video</span>
                    </button>
                    <button
                        onClick={() => navigate('/veeds')}
                        className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-all w-fit mx-auto ${location.pathname === '/veeds'
                            ? 'bg-[#2C2C2C] text-white'
                            : `bg-transparent ${isLightTheme ? 'text-black/50' : 'text-white/60'}`
                            }`}
                    >
                        <img
                            src={veedsIcon}
                            alt="Veeds"
                            className={`h-5 w-5 ${location.pathname === '/veeds' ? 'opacity-100' : 'opacity-60'} ${isLightTheme && location.pathname !== '/veeds' ? 'brightness-0' : ''}`}
                        />
                        <span className="hidden sm:inline">Veeds</span>
                        <span className="sm:hidden">Veeds</span>
                    </button>
                </div>
            </div>
        </>
    );
};

export default Navbar;