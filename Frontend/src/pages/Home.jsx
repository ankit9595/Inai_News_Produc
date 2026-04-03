import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar/Navbar';
import TopNewsEmbed from '../Components/News/News';
import Loading from '../Components/Loading/Loading';
import DefaultNewsGrid from '../Components/News/DefaultNewsGrid';
import GoogleAd from '../Components/GoogleAd';
import Chatbot from '../Components/Chatbot/Chatbot';
import { useTheme } from '../Context/ThemeContext';
import { useProfile } from '../Context/ProfileContext';
import GuestSignupPopup from '../Components/Common/GuestSignupPopup';
import homeIcon from '../assets/icons/Home.svg';
import videoIcon from '../assets/icons/Video.svg';
import veedsIcon from '../assets/icons/veeds.svg';
import inaiLogoPlaceholder from '../assets/logo/Inai_logo.PNG';
import inaiLightLogo from '../assets/icons/inai_light.svg';
import inaiDarkLogo from '../assets/icons/inai_dark.svg';
import inaiNewsLogo from '../assets/logo/Frame 3.svg';

import instagramIcon from '../assets/icons/Instagram.svg';
import facebookIcon from '../assets/icons/Facebook.svg';
import twitterIcon from '../assets/icons/Twitter.svg';
import telegramIcon from '../assets/icons/Telegram.svg';
import whatsappIcon from '../assets/icons/Whatsapp.svg';
import searchIcon from '../assets/icons/Search.svg';
import userIcon from '../assets/icons/User.svg';
import myProfileIcon from '../assets/icons/My profile.svg';
import settingsIcon from '../assets/icons/setting.svg';
import themeIcon from '../assets/icons/Theme.svg';
import languageIcon from '../assets/icons/Language.svg';
import logoutIcon from '../assets/icons/Logout.svg';
import topNewsIcon from '../assets/icons/Top News.svg';
import stateIcon from '../assets/icons/State.svg';
import localCityIcon from '../assets/icons/Local City.svg';
import { fetchProfileData, API_BASE_URL } from '../services/api';
import { requestNotificationPermission, showNewsNotification } from '../services/notificationService';
import WeatherWidget from '../Components/Weather/WeatherWidget';
import GoogleWeatherWidget from '../Components/Weather/GoogleWeatherWidget';
import MarketWidget from '../Components/Markets/MarketWidget';
import { getLanguageId as getLanguageIdFromConfig } from '../Config/Categories';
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
    // Check if user is in guest mode
    const isGuestMode = localStorage.getItem('isGuestMode') === 'true';
    if (isGuestMode) {
      return true; // Allow guest users to access home page
    }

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
const Home = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [profileName, setProfileName] = useState(() => {
    try {
      // Check if user is in guest mode
      const isGuestMode = localStorage.getItem('isGuestMode') === 'true';
      if (isGuestMode) {
        return 'Guest';
      }

      const storedUser = localStorage.getItem('userData');
      const storedProfileName = localStorage.getItem('profileName');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        // Prioritize explicit First Name field
        const explicitName = parsedUser.firstName || parsedUser.first_name;
        if (explicitName) return explicitName;
      }
      // If no explicit first name in userData, try stored profileName (First Name part)
      if (storedProfileName) {
        return storedProfileName.split(' ')[0];
      }
      // Fallback to other fields in userData
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return parsedUser.name || parsedUser.fullName || parsedUser.username || parsedUser.email || '';
      }
      return '';
    } catch {
      return '';
    }
  });

  const [activeNav, setActiveNav] = useState('');
  const [isFetchingProfile, setIsFetchingProfile] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showGuestSignupPrompt, setShowGuestSignupPrompt] = useState(false);
  const { theme: selectedTheme, setTheme: setSelectedTheme } = useTheme();
  const [selectedLanguage, setSelectedLanguage] = useState(() => resolveStoredLanguage());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isProfileDetailsOpen, setIsProfileDetailsOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(() => hasActiveSession());
  const [isLoadingNews, setIsLoadingNews] = useState(() => {
    // If already completed in this session, don't show loading
    return !sessionStorage.getItem('newsInitialLoadCompleted');
  });
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const { profileDetails, refreshProfile } = useProfile();
  const profileMenuRef = useRef(null);

  // Robust Scroll Restoration Logic
  useEffect(() => {
    const savedScrollPos = sessionStorage.getItem('homeScrollPos');
    const isBackNav = sessionStorage.getItem('isBackNav') === 'true';

    if (isBackNav && savedScrollPos && !isLoadingNews) {
      const targetPos = parseInt(savedScrollPos, 10);
      let attempts = 0;
      const maxAttempts = 20; // 2 seconds max

      const scrollInterval = setInterval(() => {
        const currentHeight = document.documentElement.scrollHeight;
        const viewportHeight = window.innerHeight;

        // Check if the page is tall enough to scroll to targetPos
        // We add some buffer or just check if it's rendered enough
        if (currentHeight >= targetPos || attempts >= maxAttempts) {
          window.scrollTo({
            top: targetPos,
            behavior: 'instant'
          });

          clearInterval(scrollInterval);
          sessionStorage.removeItem('isBackNav');
          // sessionStorage.removeItem('homeScrollPos'); // Keep it till next navigation if needed? No, better clear.
        }

        attempts++;
      }, 100);

      return () => clearInterval(scrollInterval);
    } else if (!isBackNav && !isLoadingNews) {
      window.scrollTo(0, 0);
    }
  }, [isLoadingNews]);

  // Save scroll position before unmount or navigation
  useEffect(() => {
    const handleScroll = () => {
      sessionStorage.setItem('homeScrollPos', window.scrollY.toString());
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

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
  ];

  const navLinks = [
    { label: 'Home', icon: homeIcon, path: '/home', variant: 'pill' },
    { label: 'Video', icon: videoIcon, path: '/video', variant: 'pill' },
    { label: 'Veeds', icon: veedsIcon, path: '/veeds', variant: 'pill' },
  ];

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
      if (!storedLanguage) {
        navigate('/language', { replace: true, state: { next: '/home' } });
        return;
      }
      setSelectedLanguage(storedLanguage);
      // Check if initial load was already completed in this session
      const hasCompleted = sessionStorage.getItem('newsInitialLoadCompleted');
      if (!hasCompleted) {
        // First time in this session - show loading
        setIsLoadingNews(true);
        const timer = setTimeout(() => {
          setIsLoadingNews(false);
          sessionStorage.setItem('newsInitialLoadCompleted', 'true');
        }, 500); // 0.5 seconds loading time
        return () => clearTimeout(timer);
      } else {
        // Already loaded in this session - no loading
        setIsLoadingNews(false);
      }
    } else {
      // Not authenticated - no need to show loading news state (restricted access screen will show)
      setIsLoadingNews(false);
    }
  }, [isAuthenticated, navigate]);

  // Show notification permission prompt on first visit
  useEffect(() => {
    if (!isAuthenticated) return;

    // Only show on localhost, not on production server
    const isLocalhost = window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname.includes('localhost');

    if (!isLocalhost) {
      console.log('🚫 Notification prompt disabled on production server');
      return;
    }

    const hasSeenPrompt = localStorage.getItem('hasSeenNotificationPrompt');
    if (!hasSeenPrompt) {
      // Show prompt after a short delay (2 seconds after page load)
      const timer = setTimeout(() => {
        const shouldAsk = window.confirm(
          'INAI News માંથી તાજા સમાચાર માટે નોટિફિકેશન મેળવવા માંગો છો?\n\nWould you like to receive notifications for latest news from INAI News?'
        );

        if (shouldAsk) {
          requestNotificationPermission().then(granted => {
            if (granted) {
              localStorage.setItem('browserNotificationsEnabled', 'true');
            }
          });
        }

        localStorage.setItem('hasSeenNotificationPrompt', 'true');
      }, 2000); // 2 second delay

      return () => clearTimeout(timer);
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

  // Logic to reopen settings menu after returning from profile
  useEffect(() => {
    const shouldOpen = sessionStorage.getItem('shouldOpenSettings') === 'true';
    if (shouldOpen) {
      setShowProfileMenu(true);
      setIsSettingsOpen(true);
      sessionStorage.removeItem('shouldOpenSettings');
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

  // News Notification Polling
  useEffect(() => {
    if (!isAuthenticated) return;

    // Check if browser notifications are enabled in settings
    const notificationsEnabled = localStorage.getItem('browserNotificationsEnabled') === 'true';
    if (!notificationsEnabled) {
      console.log('📵 Browser notifications disabled in settings');
      return;
    }

    // Request notification permission on mount
    requestNotificationPermission();

    // Initialize last check timestamp
    const lastCheck = localStorage.getItem('lastNewsCheck');
    if (!lastCheck) {
      localStorage.setItem('lastNewsCheck', new Date().toISOString());
    }

    // Poll for new news every 5 minutes
    const checkForNewNews = async () => {
      try {
        const lastChecked = localStorage.getItem('lastNewsCheck') || new Date().toISOString();
        const languageId = getLanguageIdFromConfig(selectedLanguage);

        const response = await fetch(
          `${API_BASE_URL}/notifications/latest-news-check?last_checked=${encodeURIComponent(lastChecked)}&language_id=${languageId}`
        );

        if (response.ok) {
          const data = await response.json();

          if (data.has_new && data.news) {
            // Show browser notification
            showNewsNotification(data.news);

            // Update last check timestamp
            localStorage.setItem('lastNewsCheck', new Date().toISOString());
          }
        }
      } catch (error) {
        console.error('❌ Error checking for new news:', error);
      }
    };

    // Check immediately on mount
    checkForNewNews();

    // Then check every 1 minute for faster updates
    const interval = setInterval(checkForNewNews, 1 * 60 * 1000); // 1 minute

    return () => clearInterval(interval);
  }, [isAuthenticated, selectedLanguage]);

  const handleProfileIconClick = async () => {
    if (isFetchingProfile) {
      return;
    }
    setIsFetchingProfile(true);
    try {
      const data = await fetchProfileData();
      const derivedName = deriveProfileName(data);
      if (derivedName) {
        setProfileName(derivedName);
        localStorage.setItem('profileName', derivedName);
      }
      const mergedDetails = mergeProfileDetails(profileDetails, data);
      setProfileDetails(mergedDetails);
      localStorage.setItem('profileDetails', JSON.stringify(mergedDetails));
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Profile icon click failed:', error);
    } finally {
      setIsFetchingProfile(false);
    }
  };
  const handleProfileButtonClick = () => {
    // Check if user is in guest mode
    const isGuestMode = localStorage.getItem('isGuestMode') === 'true';
    if (isGuestMode) {
      // Show signup prompt for guest users
      setShowGuestSignupPrompt(true);
      return;
    }
    handleNavigateToProfile();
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
      sessionStorage.removeItem('newsInitialLoadCompleted'); // Clear news loading flag
    } catch (error) {
      console.error('Failed to clear session during logout:', error);
    }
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
  const renderThemeOption = (value, label) => {
    const isActive = selectedTheme === value;
    return (
      <button
        type="button"
        onClick={() => handleThemeChange(value)}
        className={`flex-1 rounded-full px-3 py-1 text-sm font-semibold transition ${isActive
          ? 'bg-white text-black shadow-[0_4px_16px_rgba(255,255,255,0.2)]'
          : 'text-white/60 hover:text-white'
          }`}
      >
        {label}
      </button>
    );
  };
  const renderLanguageOption = (value) => {
    const isActive = selectedLanguage === value;
    return (
      <button
        key={value}
        type="button"
        onClick={() => handleLanguageChange(value)}
        className={`rounded-full px-4 py-1 text-sm font-semibold transition ${isActive
          ? 'bg-white text-black shadow-[0_4px_16px_rgba(255,255,255,0.15)]'
          : 'border border-white/20 text-white/70 hover:text-white'
          }`}
      >
        {value}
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
  }, [profileDetails, selectedLanguage]);
  return (
    <div className="relative min-h-screen pb-24 lg:pb-0 no-scrollbar bg-[#F5F5F5] dark:bg-[#050505] text-black dark:text-white">
      <div className="w-full max-w-[1920px] mx-auto no-scrollbar">
        {/* Sticky Header Container */}
        <div className="sticky top-0 z-50 bg-white dark:bg-[#050505]">
          {/* Top status bar */}
          {/* Mobile/Tablet Header (< md) */}
          <div className="flex md:hidden items-center justify-between px-3 xxs:px-4 py-2 xxs:py-3 border-b border-black/10 dark:border-white/10 bg-white dark:bg-[#050505]">
            <div className="flex items-center gap-1.5 xxs:gap-2" onClick={() => navigate('/home')}>
              <img src={inaiNewsLogo} alt="INAI News" className="h-8 xxs:h-9 w-auto object-contain cursor-pointer" />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleProfileButtonClick}
                className="flex items-center gap-2 rounded-full border border-black/10 dark:border-white/10 bg-black dark:bg-white px-3 py-1.5 text-xs font-bold text-white dark:text-[#050505] transition-all hover:opacity-90"
              >
                <img src={userIcon} alt="Profile" className="w-4 h-4 shrink-0 dark:invert-0 invert" />
                <span className="max-w-[80px] truncate">{profileName}</span>
              </button>

              <button
                className="xs:hidden text-black dark:text-white p-0.5 xxs:p-1 transition-colors duration-200"
                onClick={() => { setIsSettingsOpen(false); setShowProfileMenu(true); }}
                aria-label="Open menu"
              >
                <svg className="w-5 h-5 xxs:w-6 xxs:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="3" y1="12" x2="21" y2="12"></line>
                  <line x1="3" y1="6" x2="21" y2="6"></line>
                  <line x1="3" y1="18" x2="21" y2="18"></line>
                </svg>
              </button>
            </div>
          </div>
          {showProfileMenu && (
            <div
              className="fixed inset-0 z-60 md:hidden flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
              onClick={() => { setShowProfileMenu(false); setIsSettingsOpen(false); }}
            >
              <div
                className={`w-full max-w-[340px] rounded-[24px] overflow-hidden shadow-2xl border ${selectedTheme === 'light' ? 'bg-white text-black border-black/10' : 'bg-[#0a0a0a] text-white border-white/10'}`}
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen((prev) => !prev)}
                  className={`w-full flex items-center gap-3 px-5 py-4 border-b ${selectedTheme === 'light' ? 'border-black/10' : 'border-white/10'}`}
                >
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center ${selectedTheme === 'light' ? 'bg-black/5' : 'bg-white/5'}`}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 15.5A3.5 3.5 0 1 0 12 8.5a3.5 3.5 0 0 0 0 7z"></path><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09a1.65 1.65 0 0 0-1.51-1 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51.35.15.74.22 1.12.2H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                  </div>
                  <div className="flex-1">
                    <div className="text-lg font-bold">Settings</div>
                  </div>
                  <svg className={`w-5 h-5 opacity-50 transition-transform ${isSettingsOpen ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
                {isAuthenticated ? (
                  isSettingsOpen ? (
                    <div className={`p-2 ${selectedTheme === 'light' ? 'bg-[#F5F5F5]' : 'bg-[#0a0a0a]'}`}>
                      {[{ key: 'profile', label: 'Profile' }, { key: 'security', label: 'Security' }, { key: 'notification', label: 'Notification' }].map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            setShowProfileMenu(false);
                            setIsSettingsOpen(false);
                            navigate('/profile', { state: { activeTab: item.key } });
                          }}
                          className={`w-full flex items-center justify-between px-4 py-4 rounded-xl ${selectedTheme === 'light' ? 'bg-white text-black' : 'bg-[#141414] text-white'} transition-colors`}
                        >
                          <span className="text-sm font-semibold">{item.label}</span>
                          <svg className="w-5 h-5 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className={`p-5 ${selectedTheme === 'light' ? 'bg-white' : 'bg-[#0a0a0a]'}`}>
                      <div className={`${selectedTheme === 'light' ? 'bg-[#F2F2F2]' : 'bg-[#141414]'} rounded-[20px] p-4 mb-5`}>
                        <div className={`flex items-center gap-2.5 mb-3 ${selectedTheme === 'light' ? 'text-black/80' : 'text-white/80'}`}>
                          <span className="text-[16px] font-bold">Theme</span>
                        </div>
                        <div className={`flex rounded-lg p-1 gap-1 ${selectedTheme === 'light' ? 'bg-white' : 'bg-[#0a0a0a]'}`}>
                          <button
                            type="button"
                            onClick={() => handleThemeChange('light')}
                            className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all ${selectedTheme === 'light' ? 'bg-black text-white shadow-md' : 'text-white/50 hover:text-white'}`}
                          >
                            Light
                          </button>
                          <button
                            type="button"
                            onClick={() => handleThemeChange('dark')}
                            className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all ${selectedTheme === 'dark' ? 'bg-white text-black shadow-md' : 'text-black/50 hover:text-black'}`}
                          >
                            Dark
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowLogoutConfirm(true)}
                        className={`w-full py-3 rounded-full font-bold ${selectedTheme === 'light' ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-red-600 text-white hover:bg-red-700'} transition-colors`}
                      >
                        <span className="text-[16px] font-bold">Logout</span>
                      </button>
                    </div>
                  )
                ) : (
                  <div className={`p-8 text-center ${selectedTheme === 'light' ? 'bg-white text-black' : 'bg-[#0a0a0a] text-white'}`}>
                    <p className={`${selectedTheme === 'light' ? 'text-black/60' : 'text-white/60'} text-sm mb-4`}>Sign in to access your profile and settings.</p>
                  </div>
                )}
              </div>
            </div>
          )}
          {/* Custom Logout Confirmation Dialog */}
          {showLogoutConfirm && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <div className={`w-full max-w-[320px] rounded-[20px] overflow-hidden shadow-2xl ${selectedTheme === 'light' ? 'bg-white' : 'bg-[#0a0a0a]'}`}>
                {/* Header */}
                <div className={`px-5 py-4 border-b ${selectedTheme === 'light' ? 'border-black/10' : 'border-white/10'}`}>
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${selectedTheme === 'light' ? 'bg-red-100' : 'bg-red-900/30'}`}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={selectedTheme === 'light' ? 'text-red-600' : 'text-red-400'}>
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16,17 21,12 16,7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowLogoutConfirm(false)}
                      className={`p-1 rounded-lg transition-colors ${selectedTheme === 'light' ? 'text-black/40 hover:text-black/60' : 'text-white/40 hover:text-white/60'}`}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                      </svg>
                    </button>
                  </div>
                </div>
                {/* Content */}
                <div className="px-5 py-6 text-center">
                  <h3 className={`text-lg font-bold mb-2 ${selectedTheme === 'light' ? 'text-black' : 'text-white'}`}>
                    Are you sure?
                  </h3>
                  <p className={`text-sm ${selectedTheme === 'light' ? 'text-black/60' : 'text-white/60'}`}>
                    Are you sure you want to logout? You'll need to sign in again to access your account.
                  </p>
                </div>
                {/* Actions */}
                <div className={`px-5 pb-5 flex gap-3`}>
                  <button
                    type="button"
                    onClick={() => setShowLogoutConfirm(false)}
                    className={`flex-1 py-3 rounded-full font-bold transition-colors ${selectedTheme === 'light'
                      ? 'bg-gray-100 text-black hover:bg-gray-200'
                      : 'bg-[#1a1a1a] text-white hover:bg-[#2a2a2a]'
                      }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLogoutConfirm(false);
                      handleLogout();
                    }}
                    className="flex-1 py-3 rounded-full font-bold bg-red-600 text-white hover:bg-red-700 transition-colors"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Guest Signup Prompt Dialog */}
          <GuestSignupPopup
            isOpen={showGuestSignupPrompt}
            onClose={() => setShowGuestSignupPrompt(false)}
            theme={selectedTheme}
          />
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
        {isAuthenticated && (
          <div className="border border-t-0 border-black/10 dark:border-white/10 bg-[#F5F5F5] dark:bg-[#050505]">
            <Chatbot hideChatbot={isCategoryDropdownOpen} />
            {isLoadingNews ? (
              <Loading />
            ) : (
              <>
                {/* Mobile Weather Widget (Visible < LG) */}
                <div className="block lg:hidden w-full mt-1 bg-[#F5F5F5] dark:bg-[#050505] flex justify-end">
                  <div className="w-auto">
                    <GoogleWeatherWidget
                      city={profileDetails?.city}
                    />
                  </div>
                </div>

                {/* Top Banner Ad - Above All Categories */}
                <div className="w-full flex justify-center py-4 bg-[#F5F5F5] dark:bg-[#050505] border-b border-black/5 dark:border-white/5">
                  <GoogleAd slot="1234567890" className="w-full max-w-7xl h-[100px] md:h-[200px]" />
                </div>

                <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-6 pb-20 md:gap-8 md:px-6 md:py-8 md:pb-8 lg:flex-row lg:gap-10 lg:px-12 lg:py-10 xl:gap-12 xl:px-20 no-scrollbar">
                  {/* Main Content - 75% */}
                  <section className="flex-1 lg:max-w-[75%]">
                    <DefaultNewsGrid hideChatbot={isCategoryDropdownOpen} />
                  </section>
                  {/* Sidebar - Hidden on mobile, shown on lg+ */}
                  <aside className="hidden w-full lg:block lg:max-w-[25%]">
                    <div className="flex flex-col gap-6 h-full min-h-screen">
                      {/* Weather Widget */}
                      <div className="w-full">
                        <WeatherWidget
                          city={profileDetails?.city || profileInfo?.city || 'Surat'}
                          language={selectedLanguage || 'English'}
                        />
                      </div>
                      {/* Market Widget */}
                      <div className="w-full">
                        <MarketWidget />
                      </div>
                      {/* Sticky Ad Container */}
                      <div className="sticky top-24 flex flex-col items-center justify-center gap-2">
                        <GoogleAd slot="1234567890" className="w-full h-[400px] lg:h-[600px]" />
                      </div>
                    </div>
                  </aside>
                </main>
              </>
            )}
          </div>
        )}
      </div>
      {
        !isAuthenticated && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#050505]/95 px-6 text-center backdrop-blur-md">
            <div className="max-w-lg space-y-4">
              <p className="text-sm uppercase tracking-[0.3em] text-white/40">Access restricted</p>
              <h2 className="text-3xl font-semibold leading-tight text-white">
                Sign up to unlock your personalised INAI news dashboard
              </h2>
              <p className="text-base text-white/70">
                It looks like you have not signed up yet. Create an account now to receive fresh news
                tailored to your city, language, and interests, or sign in if you already have one.
              </p>
            </div>
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="w-64 rounded-full bg-white px-6 py-3 text-base font-semibold text-[#050505] transition hover:bg-white/90"
              >
                Create your INAI account
              </button>
              <button
                type="button"
                onClick={() => navigate('/signin')}
                className="w-64 rounded-full border border-white/30 px-6 py-3 text-base font-semibold text-white transition hover:border-white/60"
              >
                Already signed up? Sign in
              </button>
            </div>
          </div>
        )
      }
    </div >
  );
};
export default Home;