import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { fetchAllVideos, API_BASE_URL, API_ENDPOINTS } from '../../services/api';
import Navbar from '../Navbar/Navbar';
import Loading from '../Loading/Loading';
import { useTheme } from '../../Context/ThemeContext';
import GoogleAd from '../GoogleAd';

// Import navigation icons
import worldIcon from '../../assets/icons/World.svg';
import facebookIcon from '../../assets/icons/Facebook.svg';
import instagramIcon from '../../assets/icons/Instagram.svg';
import twitterIcon from '../../assets/icons/Twitter.svg';
import telegramIcon from '../../assets/icons/Telegram.svg';
import whatsappIcon from '../../assets/icons/Whatsapp.svg';
import searchIcon from '../../assets/icons/Search.svg';
import homeIcon from '../../assets/icons/Home.svg';
import videoIcon from '../../assets/icons/Video.svg';
import veedsIcon from '../../assets/icons/veeds.svg';
import inaiLogo from '../../assets/logo/Inai_logo.PNG';
import userIcon from '../../assets/icons/User.svg';
import myProfileIcon from '../../assets/icons/My profile.svg';
import settingsIcon from '../../assets/icons/setting.svg';
import themeIcon from '../../assets/icons/Theme.svg';
import languageIcon from '../../assets/icons/Language.svg';
import logoutIcon from '../../assets/icons/Logout.svg';
import topNewsIcon from '../../assets/icons/Top News.svg';
import stateIcon from '../../assets/icons/State.svg';
import localCityIcon from '../../assets/icons/Local City.svg';
import GuestSignupPopup from '../Common/GuestSignupPopup';

const PROFILE_ENDPOINT = `${API_BASE_URL}${API_ENDPOINTS.PROFILE_ME}`;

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

const Video = () => {
    console.log('🎬 Video Component Loaded!');

    const navigate = useNavigate();
    const location = useLocation();

    const [videos, setVideos] = useState([]);
    const [selectedVideo, setSelectedVideo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState(null);
    const [isPlaying, setIsPlaying] = useState(true);
    const [isMuted, setIsMuted] = useState(false);
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
    const [currentOffset, setCurrentOffset] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [waitingForMore, setWaitingForMore] = useState(false); // Play next batch automatically
    const [activeNav, setActiveNav] = useState('Video');
    const [progress, setProgress] = useState(0);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
    const [showGuestSignupPrompt, setShowGuestSignupPrompt] = useState(false);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const playerRef = useRef(null);
    const iframeRef = useRef(null);
    const desktopRef = useRef(null); // Desktop container
    const mobilePlayerRef = useRef(null);
    const desktopPlayerRef = useRef(null);
    const [lastTapTime, setLastTapTime] = useState(0);
    const [showSeekOverlay, setShowSeekOverlay] = useState(null); // 'forward' or 'backward'
    const tapTimeout = useRef(null);

    // Play/Pause Toggle
    const handlePlayPause = () => {
        if (playerRef.current && typeof playerRef.current.getPlayerState === 'function') {
            const playerState = playerRef.current.getPlayerState();
            if (playerState === 1) { // Playing
                playerRef.current.pauseVideo();
                setIsPlaying(false);
            } else {
                playerRef.current.playVideo();
                setIsPlaying(true);
            }
        }
    };

    // Seek function
    const handleSeek = (seconds) => {
        if (playerRef.current && playerRef.current.getCurrentTime) {
            const currentTime = playerRef.current.getCurrentTime();
            playerRef.current.seekTo(currentTime + seconds, true);
            setShowSeekOverlay(seconds > 0 ? 'forward' : 'backward');
            setTimeout(() => setShowSeekOverlay(null), 1000);
        }
    };

    // Smart Single/Double Click Handler
    const handleSmartClick = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const width = rect.width;
        const clickPercent = x / width;

        const now = Date.now();
        const timeDiff = now - lastTapTime;

        // Determine Zone
        let zone = 'center';
        if (clickPercent < 0.35) zone = 'left';
        else if (clickPercent > 0.65) zone = 'right';

        if (zone === 'center') {
            // Center = Instant Play/Pause
            handlePlayPause();
            // Clear any pending side taps to prevent conflicts
            if (tapTimeout.current) {
                clearTimeout(tapTimeout.current);
                tapTimeout.current = null;
            }
        } else {
            // Side = Wait for Double Tap
            if (timeDiff < 300) {
                // Double Tap confirmed
                if (tapTimeout.current) {
                    clearTimeout(tapTimeout.current);
                    tapTimeout.current = null;
                }
                handleSeek(zone === 'right' ? 10 : -10);
            } else {
                // Potential Single Tap
                tapTimeout.current = setTimeout(() => {
                    handlePlayPause();
                }, 300);
            }
        }
        setLastTapTime(now);
    };

    const handleSeekChange = (e) => {
        e.stopPropagation(); // prevent smart click
        const newProgress = parseFloat(e.target.value);
        setProgress(newProgress);
        if (playerRef.current && typeof playerRef.current.seekTo === 'function') {
            const duration = playerRef.current.getDuration();
            if (duration) {
                const seekTime = (newProgress / 100) * duration;
                playerRef.current.seekTo(seekTime, true);
            }
        }
    };

    const isPlayingRef = useRef(true); // Track playing state in ref for callbacks
    const gridRef = useRef(null);
    const [playingVideoId, setPlayingVideoId] = useState(null);
    const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024); // Initialize based on width

    // Update isDesktop on resize
    useEffect(() => {
        const handleResize = () => {
            setIsDesktop(window.innerWidth >= 1024);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Profile-related states
    const [profileName, setProfileName] = useState(() => {
        try {
            if (localStorage.getItem('isGuestMode') === 'true') return 'Guest';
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
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const { theme: selectedTheme, setTheme: setSelectedTheme } = useTheme();
    const [selectedLanguage, setSelectedLanguage] = useState(() => {
        try {
            // Prioritize Local Storage (Manual Override) > User Data (Profile) > Default
            const localPref = localStorage.getItem('preferredLanguage');
            if (localPref) return localPref;

            const userData = localStorage.getItem('userData');
            if (userData) {
                const parsed = JSON.parse(userData);
                if (parsed.language) return parsed.language;
                if (parsed.preferredLanguage) return parsed.preferredLanguage;
            }
            return 'English';
        } catch {
            return 'English';
        }
    });

    // Listen for language changes from other components (like Navbar)
    useEffect(() => {
        const handleLanguageChange = () => {
            let newLang = 'English';
            try {
                // Priority: Local Storage (Manual) > UserProfile > Default
                newLang = localStorage.getItem('preferredLanguage');

                if (!newLang) {
                    const userData = localStorage.getItem('userData');
                    if (userData) {
                        const parsed = JSON.parse(userData);
                        newLang = parsed.language || parsed.preferredLanguage || 'English';
                    }
                }
                if (!newLang) newLang = 'English';
            } catch {
                newLang = 'English';
            }

            console.log('🌐 Language change detected in Video.jsx:', newLang);
            if (newLang !== selectedLanguage) {
                console.log(`📝 Updating selectedLanguage from "${selectedLanguage}" to "${newLang}"`);
                setSelectedLanguage(newLang);
            }
        };

        // Listen to storage events (cross-tab changes)
        window.addEventListener('storage', handleLanguageChange);

        // Listen to custom language change events (same-tab changes)
        window.addEventListener('languageChanged', handleLanguageChange);

        // Also check on mount/component update
        handleLanguageChange();

        return () => {
            window.removeEventListener('storage', handleLanguageChange);
            window.removeEventListener('languageChanged', handleLanguageChange);
        };
    }, [selectedLanguage]);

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
    const profileMenuRef = useRef(null);
    const mobileMenuButtonRef = useRef(null);
    const mobileProfileMenuRef = useRef(null);

    // Navigation data
    const socialIcons = [
        { icon: instagramIcon, alt: 'Instagram' },
        { icon: facebookIcon, alt: 'Facebook' },
        { icon: twitterIcon, alt: 'Twitter' },
        { icon: telegramIcon, alt: 'Telegram' },
        { icon: whatsappIcon, alt: 'WhatsApp' }
    ];

    const navLinks = [
        { label: 'Home', icon: homeIcon, path: '/home' },
        { label: 'Video', icon: videoIcon, path: '/video' },
        { label: 'Veeds', icon: veedsIcon, path: '/veeds' }
    ];

    // Current date
    const currentDate = useMemo(() => {
        const date = new Date();
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }, []);

    const VIDEOS_PER_LOAD = 50; // Fetch 50 videos from API at a time
    const VIDEOS_PER_PAGE = 12; // Display 12 videos at a time

    // Update authentication state
    useEffect(() => {
        const updateAuthState = () => {
            setIsAuthenticated(hasActiveSession());
        };

        updateAuthState();
        window.addEventListener('storage', updateAuthState);
        return () => window.removeEventListener('storage', updateAuthState);
    }, []);

    // Handle click away from profile menu
    useEffect(() => {
        const handleClickAway = (event) => {
            if (mobileMenuButtonRef.current && mobileMenuButtonRef.current.contains(event.target)) {
                return;
            }
            if (mobileProfileMenuRef.current && mobileProfileMenuRef.current.contains(event.target)) {
                return;
            }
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

    // Logic to reopen settings menu after returning from profile
    useEffect(() => {
        const shouldOpen = sessionStorage.getItem('shouldOpenSettings') === 'true';
        if (shouldOpen) {
            setShowProfileMenu(true);
            setIsSettingsOpen(true);
            sessionStorage.removeItem('shouldOpenSettings');
        }
    }, []);

    // Close profile details when menu closes
    useEffect(() => {
        if (!showProfileMenu) {
            setIsProfileDetailsOpen(false);
        }
    }, [showProfileMenu]);

    // Load YouTube IFrame API
    useEffect(() => {
        console.log('📺 Loading YouTube IFrame API...');
        if (!window.YT) {
            const tag = document.createElement('script');
            tag.src = 'https://www.youtube.com/iframe_api';
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        }

        window.onYouTubeIframeAPIReady = () => {
            console.log('✅ YouTube IFrame API Ready');
        };
    }, []);

    // Initialize YouTube player for auto-next
    useEffect(() => {
        if (playerRef.current && typeof playerRef.current.mute === 'function') {
            if (isMuted) {
                playerRef.current.mute();
            } else {
                playerRef.current.unMute();
            }
        }
    }, [isMuted]);

    // Sync ref with state
    useEffect(() => {
        isPlayingRef.current = isPlaying;
    }, [isPlaying]);

    // Handle player state changes
    const onPlayerStateChange = (event) => {
        console.log('🎬 Player state changed:', event.data);
        if (event.data === 1) { // PLAYING
            setIsPlaying(true);
        } else if (event.data === 2) { // PAUSED
            setIsPlaying(false);
        } else if (event.data === 0) { // ENDED
            console.log('⏭️ Video ended, playing next...');
            handleVideoEnd();
        }
    };

    // Update progress bar
    useEffect(() => {
        let interval;
        if (isPlaying) {
            interval = setInterval(() => {
                if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
                    try {
                        const currentTime = playerRef.current.getCurrentTime();
                        const duration = playerRef.current.getDuration();
                        if (duration > 0) {
                            setProgress((currentTime / duration) * 100);
                        }
                    } catch (e) {
                        // ignore
                    }
                }
            }, 500);
        }
        return () => clearInterval(interval);
    }, [isPlaying]);

    useEffect(() => {
        if (!selectedVideo) return;

        // Reset play state for new video
        setIsPlaying(true);
        isPlayingRef.current = true;

        const timer = setTimeout(() => {
            if (iframeRef.current && window.YT && window.YT.Player) {
                console.log('🎥 Initializing YouTube player for:', selectedVideo.title);

                if (playerRef.current) {
                    try {
                        playerRef.current.destroy();
                        playerRef.current = null;
                    } catch (e) {
                        console.log('⚠️ Error destroying player:', e);
                    }
                }

                try {
                    playerRef.current = new window.YT.Player(iframeRef.current, {
                        events: {
                            onStateChange: onPlayerStateChange,
                            onReady: (event) => {
                                console.log('✅ YouTube player ready');
                                if (isPlayingRef.current) {
                                    event.target.playVideo();
                                }
                                if (isMuted) {
                                    event.target.mute();
                                } else {
                                    event.target.unMute();
                                }
                            },
                            onError: (event) => {
                                console.error('❌ YouTube player error:', event.data);
                                if (event.data === 150 || event.data === 101 || event.data === 100) {
                                    console.log('⏭️ Video unavailable, skipping to next...');
                                    handleVideoEnd();
                                }
                            }
                        },
                    });
                    console.log('✅ YouTube player initialized');
                } catch (error) {
                    console.error('❌ Error initializing YouTube player:', error);
                }
            }
        }, 100);

        return () => {
            clearTimeout(timer);
            if (playerRef.current) {
                try {
                    playerRef.current.destroy();
                    playerRef.current = null;
                } catch (e) {
                    console.log('⚠️ Cleanup error:', e);
                }
            }
        };
    }, [selectedVideo?.id, isMobile]);

    // Helper function to format videos
    const formatVideos = (rawVideos) => {
        const getYouTubeVideoId = (url) => {
            try {
                if (!url) return '';
                const videoId = url.split('v=')[1]?.split('&')[0];
                return videoId || '';
            } catch (error) {
                return '';
            }
        };

        return rawVideos.map(video => ({
            id: video.id,
            videoUrl: video.video_url || video.videoUrl,
            title: video.context || video.title || video.content || 'Untitled Video',
            description: video.context || video.description || video.content || '',
            thumbnail: `https://img.youtube.com/vi/${getYouTubeVideoId(video.video_url || video.videoUrl)}/hqdefault.jpg`,
            channelLogo: video.channel_logo || video.logo || '',
            channel: video.channel_name || video.channel || 'Unknown Channel',
            views: video.views || '0 views',
            time: video.created_at || video.fetched_at ? (() => {
                const date = new Date(video.created_at || video.fetched_at);
                const day = date.getDate();
                const month = date.toLocaleDateString('en-US', { month: 'short' });
                const year = date.getFullYear();
                return `${day} ${month} ${year}`;
            })() : 'Recently',
            duration: video.duration || '0:00'
        }));
    };

    // Fetch initial videos
    useEffect(() => {
        const loadInitialVideos = async () => {
            try {
                console.log('🎬 Loading initial videos...');
                setLoading(true);
                setError(null); // Clear any previous errors

                // Check if user is authenticated or guest
                const token = localStorage.getItem('authToken');
                const isGuestMode = localStorage.getItem('isGuestMode') === 'true';

                if (!token && !isGuestMode) {
                    console.error('❌ No auth token found and not in guest mode');
                    setError('Please login to view videos');
                    setLoading(false);
                    return;
                }

                // ============ API CALL ============
                const limit = isGuestMode ? 20 : VIDEOS_PER_LOAD;
                console.log(`📡 Fetching ${limit} videos from API for language: ${selectedLanguage}`);
                console.log('🔑 Auth token exists:', !!token);

                let apiResponse = await fetchAllVideos(0, limit, selectedLanguage);
                console.log('📦 API Response received:', apiResponse);

                let rawData = [];
                if (Array.isArray(apiResponse)) {
                    rawData = apiResponse;
                } else if (apiResponse && apiResponse.videos) {
                    rawData = apiResponse.videos;
                } else if (apiResponse && apiResponse.data) {
                    rawData = Array.isArray(apiResponse.data) ? apiResponse.data : [apiResponse.data];
                }

                console.log('📊 Raw data extracted:', rawData.length, 'videos');

                // (Removed Fallback to prevent mixed-language content)
                if (rawData.length === 0) {
                    console.warn('⚠️ No videos found for language:', selectedLanguage);
                }

                const data = formatVideos(rawData);
                // ============ END API CALL ============

                console.log('✅ Videos formatted:', data.length);

                if (!data || data.length === 0) {
                    console.warn('⚠️ No videos returned from API');
                    setError('No videos available at the moment');
                    setLoading(false);
                    return;
                }

                // Check if there are more videos
                setHasMore(data.length === limit);
                setCurrentOffset(data.length);

                setVideos(data);
                setSelectedVideo(data[0]);
                setCurrentVideoIndex(0);
                setIsPlaying(true);

                // Autoplay first video on mobile feed (if available)
                if (data.length > 0) {
                    setPlayingVideoId(data[0].id);
                }

                console.log('✅ Video component ready with API data!');
                // Set a minimum loading time of 3 seconds as requested
                setTimeout(() => {
                    setLoading(false);
                }, 3000);
            } catch (err) {
                console.error('💥 Critical Error Details:', {
                    message: err.message,
                    stack: err.stack,
                    error: err
                });

                // Provide more specific error messages
                let errorMessage = 'Failed to load videos. Please try again later.';

                if (err.message.includes('No authentication token')) {
                    errorMessage = 'Please login to view videos';
                } else if (err.message.includes('401')) {
                    errorMessage = 'Session expired. Please login again';
                } else if (err.message.includes('Network') || err.message.includes('fetch')) {
                    errorMessage = 'Network error. Please check your connection';
                } else if (err.message.includes('500')) {
                    errorMessage = 'Server error. Please try again later';
                }

                setError(errorMessage);
                setLoading(false);
            }
        };

        loadInitialVideos();
    }, [selectedLanguage]);

    // Infinite scroll handler
    useEffect(() => {
        const grid = gridRef.current;
        const desktop = desktopRef.current;

        const handleScroll = (e) => {
            if (loadingMore || !hasMore) return;
            const target = e.target;
            const scrollTop = target.scrollTop;
            const scrollHeight = target.scrollHeight;
            const clientHeight = target.clientHeight;

            // Load more when scrolled to 80% of the way down
            if (scrollTop + clientHeight >= scrollHeight * 0.8) {
                loadMoreVideos();
            }
        };

        if (grid) {
            grid.addEventListener('scroll', handleScroll);
        }
        if (desktop) {
            desktop.addEventListener('scroll', handleScroll);
        }

        return () => {
            if (grid) grid.removeEventListener('scroll', handleScroll);
            if (desktop) desktop.removeEventListener('scroll', handleScroll);
        };
    }, [loadingMore, hasMore, currentOffset]);

    // Effect: Continue playing after loading more videos
    useEffect(() => {
        if (waitingForMore && videos.length > currentVideoIndex + 1) {
            console.log('🎬 New videos loaded, resuming playback sequence...');
            setWaitingForMore(false);
            const nextIndex = currentVideoIndex + 1;
            const nextVideo = videos[nextIndex];
            setSelectedVideo(nextVideo);
            setPlayingVideoId(nextVideo.id);
            setCurrentVideoIndex(nextIndex);
            setIsPlaying(true);
        }
    }, [videos.length, waitingForMore, currentVideoIndex, videos]);

    // Load more videos from API
    const loadMoreVideos = async () => {
        // Check for guest mode
        const isGuest = localStorage.getItem('isGuestMode') === 'true';
        if (isGuest && videos.length >= 20) {
            setShowGuestSignupPrompt(true);
            return;
        }

        if (loadingMore || !hasMore) return;

        console.log('📜 Loading more videos from API...');
        setLoadingMore(true);

        try {
            console.log(`📡 Fetching next ${VIDEOS_PER_LOAD} videos (skip: ${currentOffset})`);
            const apiResponse = await fetchAllVideos(currentOffset, VIDEOS_PER_LOAD, selectedLanguage);

            let rawData = [];
            if (Array.isArray(apiResponse)) {
                rawData = apiResponse;
            } else if (apiResponse && apiResponse.videos) {
                rawData = apiResponse.videos;
            } else if (apiResponse && apiResponse.data) {
                rawData = Array.isArray(apiResponse.data) ? apiResponse.data : [apiResponse.data];
            }

            const newVideos = formatVideos(rawData);

            if (newVideos.length > 0) {
                setVideos(prev => {
                    // Filter out duplicates
                    const existingIds = new Set(prev.map(v => v.id));
                    const uniqueNewVideos = newVideos.filter(v => !existingIds.has(v.id));
                    return [...prev, ...uniqueNewVideos];
                });
                setCurrentOffset(prev => prev + newVideos.length);
                setHasMore(newVideos.length === VIDEOS_PER_LOAD);
                console.log(`✅ Loaded ${newVideos.length} more videos.`);
            } else {
                setHasMore(false);
                console.log('🏁 No more videos to load');
            }
        } catch (error) {
            console.error('❌ Error loading more videos:', error);
            setHasMore(false);
        }

        setLoadingMore(false);
    };

    const handleVideoClick = (video, index) => {
        console.log(`👆 User clicked video ${index + 1}`);
        setSelectedVideo(video);
        setCurrentVideoIndex(index);
        setIsPlaying(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (desktopRef.current) {
            desktopRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handleVideoEnd = () => {
        const nextIndex = currentVideoIndex + 1;
        if (nextIndex < videos.length) {
            console.log(`⏭️ Moving to video ${nextIndex + 1}/${videos.length}`);
            const nextVideo = videos[nextIndex];
            setSelectedVideo(nextVideo);
            setPlayingVideoId(nextVideo.id); // Sync ID for mobile view
            setCurrentVideoIndex(nextIndex);
            setIsPlaying(true);
        } else if (hasMore) {
            console.log('📡 Loading next batch for auto-play...');
            setWaitingForMore(true); // Flag to play next once loaded
            loadMoreVideos();
        } else {
            console.log('🔄 Reached end, looping to first video');
            const firstVideo = videos[0];
            setSelectedVideo(firstVideo);
            setPlayingVideoId(firstVideo.id); // Sync ID for mobile view
            setCurrentVideoIndex(0);
            setIsPlaying(true);
        }
    };

    // Toast notification helper
    const showToastMessage = (message) => {
        setToastMessage(message);
        setShowToast(true);
        setTimeout(() => setShowToast(false), 2000);
    };

    // Profile handlers
    const handleProfileIconClick = async () => {
        if (isFetchingProfile) {
            return;
        }

        setIsFetchingProfile(true);
        try {
            const storedToken = localStorage.getItem('authToken');
            if (!storedToken) {
                setIsAuthenticated(false);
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
            setIsAuthenticated(true);
        } catch (error) {
            console.error('Profile icon click failed:', error);
        } finally {
            setIsFetchingProfile(false);
        }
    };

    const handleProfileButtonClick = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        setIsSettingsOpen(false);
        console.log('Profile button clicked, current state:', showProfileMenu);
        setShowProfileMenu((prev) => {
            const next = !prev;
            console.log('Setting showProfileMenu to:', next);
            if (next) {
                // Only fetch profile if we don't have profile details yet
                if (!profileDetails || Object.keys(profileDetails).length === 0) {
                    setTimeout(() => handleProfileIconClick(), 100);
                }
            } else {
                setIsProfileDetailsOpen(false);
            }
            return next;
        });
    };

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
        setProfileName('');
        setShowProfileMenu(false);
        setIsProfileDetailsOpen(false);
        setIsAuthenticated(false);
        navigate('/signin', { replace: true });
    };

    const renderThemeOption = (value, label) => {
        const isActive = selectedTheme === value;
        return (
            <button
                type="button"
                onClick={() => setSelectedTheme(value)}
                className={`flex-1 rounded-full px-3 py-1 text-sm font-semibold transition ${isActive
                    ? 'bg-[#2C2C2C] dark:bg-white text-white dark:text-black shadow-[0_4px_16px_rgba(255,255,255,0.2)]'
                    : 'text-black/60 dark:text-white/60 hover:text-black dark:hover:text-white'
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
                onClick={() => setSelectedLanguage(value)}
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
    }, [profileDetails, selectedLanguage, profileName]);

    // Mute/Unmute handler
    const handleMuteToggle = () => {
        if (playerRef.current) {
            try {
                if (isMuted) {
                    playerRef.current.unMute();
                    setIsMuted(false);
                } else {
                    playerRef.current.mute();
                    setIsMuted(true);
                }
            } catch (error) {
                console.log('Mute toggle error:', error);
            }
        }
    };

    // Share handler
    const handleShare = async () => {
        if (!selectedVideo) return;

        const shareUrl = `${window.location.origin}/video`;
        const shareText = `Check out this video on INAI News: "${selectedVideo.title}"`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'INAI News',
                    text: shareText,
                    url: shareUrl
                });
                showToastMessage('📤 Shared!');
            } catch (error) {
                if (error.name !== 'AbortError') {
                    console.log('Share failed:', error);
                    handleCopyLink(); // Fallback to copy
                }
            }
        } else {
            handleCopyLink(); // Fallback for browsers without share API
        }
    };

    const handleCopyLink = async () => {
        if (!selectedVideo) return;

        const shareUrl = `${window.location.origin}/video`;
        const shareText = `Check out this video on INAI News: "${selectedVideo.title}"`;

        try {
            await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
            showToastMessage('🔗 Link Copied!');
        } catch (error) {
            console.log('Copy failed:', error);
            showToastMessage('❌ Copy Failed');
        }
    };

    const handleFullScreen = () => {
        const container = isMobile ? mobilePlayerRef.current : desktopPlayerRef.current;
        if (!container) return;

        if (!document.fullscreenElement) {
            if (container.requestFullscreen) {
                container.requestFullscreen().catch((err) => {
                    console.error(`Error enabling full-screen mode: ${err.message} (${err.name})`);
                });
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            }
        }
    };

    const getYouTubeVideoId = (url) => {
        try {
            if (!url) return '';
            const videoId = url.split('v=')[1]?.split('&')[0];
            return videoId || '';
        } catch (error) {
            return '';
        }
    };

    const getYouTubeEmbedUrl = (url) => {
        try {
            const videoId = getYouTubeVideoId(url);
            if (videoId) {
                const params = new URLSearchParams({
                    autoplay: '1',
                    mute: '0',
                    enablejsapi: '1',
                    origin: window.location.origin,
                    rel: '0',
                    modestbranding: '1',
                    playsinline: '1',
                    controls: '0',
                    fs: '0',
                    iv_load_policy: '3',
                    showinfo: '0',
                    autohide: '1',
                    color: 'white',
                    disablekb: '1',
                    cc_load_policy: '0'
                });

                return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
            }
            return url;
        } catch (error) {
            console.error('❌ Error creating embed URL:', error);
            return url;
        }
    };

    // Show error screen only
    if (error) {
        const isAuthError = error.includes('login') || error.includes('Session expired');

        return (
            <div className={`min-h-screen ${selectedTheme === 'light' ? 'bg-white' : 'bg-black'} flex items-center justify-center p-4`}>
                <div className="text-center max-w-md">
                    <div className="text-red-500 text-6xl mb-4">⚠️</div>
                    <p className="text-white text-lg mb-6">{error}</p>
                    <div className="flex gap-3 justify-center">
                        <button
                            onClick={() => window.location.reload()}
                            className="px-6 py-3 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors duration-200 font-medium"
                        >
                            Retry
                        </button>
                        {isAuthError && (
                            <button
                                onClick={() => navigate('/signin')}
                                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors duration-200 font-medium"
                            >
                                Login
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // Always show UI - videos load in background
    return (
        <div
            ref={desktopRef}
            className={`relative h-dvh lg:min-h-screen ${selectedTheme === 'light' ? 'bg-white lg:bg-[#F5F5F5]' : 'bg-black'} overflow-hidden lg:overflow-y-auto flex flex-col`}
        >
            <div className="w-full lg:max-w-[1920px] mx-auto flex flex-col flex-1 h-full lg:h-auto overflow-hidden lg:overflow-visible">{/* Header Container (Static on Mobile) */}
                <div className={`shrink-0 z-50 ${selectedTheme === 'light' ? 'bg-[#F5F5F5]' : 'bg-[#050505]'}`}>
                    <div className={`flex md:hidden items-center justify-between px-4 py-3.5 border-b ${selectedTheme === 'light' ? 'border-black/10 bg-[#F5F5F5]' : 'border-white/10 bg-[#050505]'}`}>
                        <div className="flex items-center gap-3">
                            <img src={inaiLogo} alt="INAI News" className="h-9 w-9 object-contain" />
                            <span className={`text-xl font-bold tracking-wide ${selectedTheme === 'light' ? 'text-black' : 'text-white'}`}>INAI News</span>
                        </div>
                        <button
                            ref={mobileMenuButtonRef}
                            className={`p-2 rounded-lg transition-colors ${selectedTheme === 'light' ? 'text-black hover:bg-black/5' : 'text-white hover:bg-white/5'}`}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={() => { setIsSettingsOpen(false); setShowProfileMenu(true); }}
                        >
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="3" y1="12" x2="21" y2="12"></line>
                                <line x1="3" y1="6" x2="21" y2="6"></line>
                                <line x1="3" y1="18" x2="21" y2="18"></line>
                            </svg>
                        </button>
                    </div>

                    <Navbar
                        className="rounded-none border border-white/10 border-t-0"
                        showTopBars
                        showDateBar={false}
                        showCategoryBar={false}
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
                        onMyProfileClick={() => navigate('/profile')}
                        onSettingsToggle={handleSettingsToggle}
                        onLogout={handleLogout}
                        onThemeChange={(value) => setSelectedTheme(value)}
                        onLanguageChange={(value) => setSelectedLanguage(value)}
                    />
                </div>

                {/* Main Content Area */}

                {/* Mobile/Tablet Profile Menu Popup (Centered Box Design) */}
                {
                    showProfileMenu && (
                        <div
                            className="fixed inset-0 z-60 md:hidden flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                            onClick={() => {
                                setShowProfileMenu(false);
                                setIsSettingsOpen(false);
                            }}
                        >
                            <div
                                ref={mobileProfileMenuRef}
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
                                            <div className={`${selectedTheme === 'light' ? 'bg-[#F2F2F2]' : 'bg-[#141414]'} rounded-[20px] p-4 mb-5`}
                                            >
                                                <div className={`flex items-center gap-2.5 mb-3 ${selectedTheme === 'light' ? 'text-black/80' : 'text-white/80'}`}>
                                                    <span className="text-[16px] font-bold">Theme</span>
                                                </div>
                                                <div className={`flex rounded-lg p-1 gap-1 ${selectedTheme === 'light' ? 'bg-white' : 'bg-[#0a0a0a]'}`}>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedTheme('light')}
                                                        className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all ${selectedTheme === 'light' ? 'bg-black text-white shadow-md' : 'text-white/50 hover:text-white'}`}
                                                    >
                                                        Light
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedTheme('dark')}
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

                {showLogoutConfirm && (
                    <div className="fixed inset-0 z-[70] md:hidden flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                        <div className={`w-full max-w-[320px] rounded-[20px] overflow-hidden shadow-2xl ${selectedTheme === 'light' ? 'bg-white' : 'bg-[#0a0a0a]'}`}>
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

                            <div className="px-5 py-6 text-center">
                                <h3 className={`text-lg font-bold mb-2 ${selectedTheme === 'light' ? 'text-black' : 'text-white'}`}>
                                    Are you sure?
                                </h3>
                                <p className={`text-sm ${selectedTheme === 'light' ? 'text-black/60' : 'text-white/60'}`}>
                                    Are you sure you want to logout? You'll need to sign in again to access your account.
                                </p>
                            </div>

                            <div className="px-5 pb-5 flex gap-3">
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
                {/* 4. Main Content Area (Fills remaining height) */}
                {/* Mobile Feed View (<lg) */}
                <div className={`md:hidden flex-1 flex flex-col ${selectedTheme === 'light' ? 'bg-white' : 'bg-black'} overflow-hidden relative min-h-0`}>
                    {/* Fixed Player Section */}
                    <div className={`w-full ${selectedTheme === 'light' ? 'bg-white' : 'bg-black'} z-50 shrink-0 px-4 pt-4 pb-3`}>
                        {(() => {
                            const activeVideo = videos.find(v => v.id === playingVideoId) || videos[0];
                            if (!activeVideo) return null;

                            return (
                                <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-white/10 shadow-2xl group" ref={mobilePlayerRef}>
                                    {isMobile && (
                                        <iframe
                                            key={activeVideo.id}
                                            ref={iframeRef}
                                            src={`https://www.youtube.com/embed/${(() => {
                                                const url = activeVideo.videoUrl;
                                                const id = url && url.split('v=')[1]?.split('&')[0];
                                                return id || '';
                                            })()}?autoplay=1&mute=0&enablejsapi=1&origin=${window.location.origin}&controls=0&rel=0&modestbranding=1&showinfo=0`}
                                            title={activeVideo.title}
                                            className="w-full h-full object-contain pointer-events-none"
                                            frameBorder="0"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        />
                                    )}

                                    {/* Interaction Layer - Unified Smart Click */}
                                    <div
                                        className="absolute inset-0 z-10 cursor-pointer active:bg-white/5 transition-colors"
                                        onClick={handleSmartClick}
                                    />

                                    {/* Seek Feedback Animation */}
                                    {showSeekOverlay && (
                                        <div className={`absolute inset-y-0 ${showSeekOverlay === 'forward' ? 'right-0 w-1/2 rounded-l-full' : 'left-0 w-1/2 rounded-r-full'} bg-white/10 flex items-center justify-center z-20 animate-pulse`}>
                                            <div className="flex flex-col items-center text-white/90 font-bold drop-shadow-md">
                                                {showSeekOverlay === 'forward' ? (
                                                    <>
                                                        <div className="flex gap-1 mb-1">
                                                            <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z" /></svg>
                                                        </div>
                                                        <span className="text-xs">+10 Seconds</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="flex gap-1 mb-1">
                                                            <svg className="w-6 h-6 fill-current rotate-180" viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z" /></svg>
                                                        </div>
                                                        <span className="text-xs">-10 Seconds</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Overlay Gradient */}
                                    <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.8),rgba(0,0,0,0.4),transparent)] pointer-events-none" />

                                    {/* Interaction Blocker - Prevents YouTube Title Bar on Hover */}
                                    <div className="absolute top-0 left-0 right-0 h-24 z-10 bg-transparent" />

                                    {/* Right Side Buttons (Floating Top Right) */}
                                    <div className="absolute right-2 top-3 flex flex-col gap-2.5 z-30">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleMuteToggle(); }}
                                            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white active:scale-95 transition-all outline-none border border-white/20"
                                        >
                                            {isMuted ? (
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>
                                            ) : (
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                                            )}
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleShare(); }}
                                            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white active:scale-95 transition-all outline-none border border-white/20"
                                        >
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleCopyLink(); }}
                                            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white active:scale-95 transition-all outline-none border border-white/20"
                                        >
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                                        </button>
                                    </div>

                                    {/* Play Button Overlay (Centered Visual) */}
                                    <div className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${isPlaying ? 'opacity-0' : 'opacity-100'}`}>
                                        <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center border-2 border-white/40 shadow-xl">
                                            {isPlaying ? (
                                                <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
                                            ) : (
                                                <svg className="w-4 h-4 text-white fill-current translate-x-0.5" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                            )}
                                        </div>
                                    </div>

                                    {/* Bottom Info Overlay */}
                                    <div className="absolute bottom-0 left-0 right-0 p-2 z-30 flex flex-col gap-2">
                                        <div className="flex items-center justify-between">
                                            {/* Left: Channel */}
                                            <div className="flex items-center gap-2">
                                                <div className="w-4 h-4 rounded-full bg-white flex items-center justify-center overflow-hidden shadow-lg">
                                                    {activeVideo.channelLogo ? (
                                                        <img src={activeVideo.channelLogo} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span className="text-[10px] font-bold text-black">{activeVideo.channel?.charAt(0)}</span>
                                                    )}
                                                </div>
                                                <span className="text-white font-bold text-xs tracking-wide shadow-black drop-shadow-md truncate max-w-[150px]">{activeVideo.channel}</span>
                                            </div>

                                        </div>
                                        <h3 className="text-white text-xs font-bold leading-tight line-clamp-1 drop-shadow-md">
                                            {activeVideo.title}
                                        </h3>
                                        <div className="w-full mt-1 flex items-center gap-1" onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                                            <input
                                                type="range"
                                                min="0"
                                                max="100"
                                                step="0.1"
                                                value={progress}
                                                onChange={handleSeekChange}
                                                style={{ background: `linear-gradient(to right, white ${progress}%, rgba(255, 255, 255, 0.3) ${progress}%)` }}
                                                className="flex-1 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer focus:outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-red-600 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleFullScreen}
                                                className="w-6 h-6 flex items-center justify-center text-white hover:bg-white/20 rounded-full transition-colors shrink-0 ml-1"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-maximize-icon lucide-maximize"><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></svg>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>

                    {/* Scrollable Content */}
                    <div
                        ref={gridRef}
                        className={`flex-1 overflow-y-auto ${selectedTheme === 'light' ? 'bg-white' : 'bg-[#050505]'} pb-24 scroll-smooth overscroll-contain`}
                        style={{
                            WebkitOverflowScrolling: 'touch',
                            scrollbarWidth: 'none',
                            msOverflowStyle: 'none'
                        }}
                    >
                        {/* Video Grid (2 Columns) */}
                        <div className="px-4 pt-4">
                            {/* Animation Styles */}
                            <style>{`
                                @keyframes fadeInUp {
                                    from { opacity: 0; transform: translateY(20px); }
                                    to { opacity: 1; transform: translateY(0); }
                                }
                                /* Hide scrollbar for Chrome, Safari and Opera */
                                div::-webkit-scrollbar {
                                    display: none;
                                }
                            `}</style>
                            <div className="grid grid-cols-2 gap-3.5">{videos.map((video, index) => (
                                <React.Fragment key={video.id}>
                                    <div
                                        className={`relative cursor-pointer group flex flex-col gap-2 ${playingVideoId === video.id ? 'opacity-50' : 'opacity-0'} animate-[fadeInUp_0.5s_ease-out_forwards]`}
                                        style={{ animationDelay: `${(index % 10) * 0.1}s` }}
                                        onClick={() => {
                                            setPlayingVideoId(video.id);
                                            setSelectedVideo(video); // Sync for auto-play logic
                                            setCurrentVideoIndex(index); // Sync index for next video
                                            setIsPlaying(true);
                                            window.scrollTo({ top: 0, behavior: 'smooth' });
                                            if (gridRef.current) {
                                                gridRef.current.scrollTo({ top: 0, behavior: 'smooth' });
                                            }
                                        }}
                                    >
                                        <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-white/10 shadow-lg mx-auto w-full">
                                            {/* Thumbnail */}
                                            <img
                                                src={video.thumbnail}
                                                alt={video.title}
                                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-active:scale-95"
                                            />

                                            {/* Overlay Gradient */}
                                            <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.7),rgba(0,0,0,0.3),transparent)] pointer-events-none" />

                                            {/* Play Button (Center) */}
                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 group-active:opacity-100 transition-opacity">
                                                <div className="w-10 h-10 rounded-full bg-white/30 backdrop-blur-sm flex items-center justify-center border border-white/50">
                                                    <svg className="w-4 h-4 text-white fill-current translate-x-0.5" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                                </div>
                                            </div>

                                            {/* Bottom Info Overlay */}
                                            <div className="absolute bottom-0 left-0 right-0 p-1.5 z-30 flex flex-col gap-1.5">
                                                <div className="flex items-center justify-between">
                                                    {/* Left: Channel */}
                                                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                                        <div className="w-4 h-4 rounded-full bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-md">
                                                            {video.channelLogo ? (
                                                                <img src={video.channelLogo} alt="" className="w-full h-full object-cover" />
                                                            ) : (
                                                                <span className="text-[7px] font-bold text-black">{video.channel?.charAt(0)}</span>
                                                            )}
                                                        </div>
                                                        <span className="text-white font-bold text-[10px] tracking-wide drop-shadow-md truncate">{video.channel}</span>
                                                    </div>
                                                    {/* Right: Time */}
                                                    <span className="text-white/90 text-[9px] font-medium drop-shadow-md flex items-center gap-1 shrink-0 bg-black/30 px-1.5 py-0.5 rounded-full backdrop-blur-sm">
                                                        <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                        {video.time || "Just now"}
                                                    </span>
                                                </div>
                                                <h3 className="text-white text-[10px] font-bold leading-tight line-clamp-1 drop-shadow-md">
                                                    {video.title}
                                                </h3>
                                            </div>
                                        </div>
                                    </div>
                                    {(index + 1) % 4 === 0 && (
                                        <div className="col-span-full w-full">
                                            <GoogleAd slot="1234567890" className="w-full" />
                                        </div>
                                    )}
                                </React.Fragment>
                            ))}
                            </div>
                        </div>

                        {/* Loading Spinner for Infinite Scroll */}
                        {loadingMore && (
                            <div className="w-full flex justify-center mt-8 mb-8">
                                <Loading simple={true} className="h-10 w-full min-h-0 bg-transparent" />
                            </div>
                        )}
                    </div>
                </div>

                {/* Desktop View (>= lg) */}
                <div className={`hidden md:block min-h-screen ${selectedTheme === 'light' ? 'bg-[#F5F5F5]' : 'bg-black'} px-8 py-8 no-scrollbar`}>
                    <div className="max-w-[1250px] mx-auto space-y-12">

                        {/* 1. Featured Video Section (Top) */}
                        {/* 1. Featured Video Section (Top) */}
                        <div ref={desktopPlayerRef} className="relative w-full aspect-video max-h-[calc(100vh-140px)] rounded-xl overflow-hidden group bg-zinc-900 shadow-2xl mx-auto border border-white/20">
                            {selectedVideo ? (
                                <>
                                    {/* Video Background / Iframe */}
                                    <div className="absolute inset-0">
                                        {!isMobile && (
                                            <iframe
                                                ref={iframeRef}
                                                key={selectedVideo.id}
                                                src={`https://www.youtube.com/embed/${getYouTubeVideoId(selectedVideo.videoUrl)}?autoplay=0&mute=0&enablejsapi=1&origin=${window.location.origin}&controls=0&rel=0&modestbranding=1&showinfo=0`}
                                                title={selectedVideo.title}
                                                className="w-full h-full object-contain pointer-events-none"
                                                frameBorder="0"
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            />
                                        )}
                                        {/* Overlay Gradient - Red tint as per image */}
                                        {/* Overlay Gradient - Red tint as per image */}
                                        <div className="absolute inset-0 bg-linear-to-t from-black via-black/20 to-transparent pointer-events-none" />
                                        <div className="absolute inset-0 bg-linear-to-tr from-red-900/10 via-transparent to-transparent pointer-events-none" />
                                    </div>

                                    {/* Controls (Top Right) */}
                                    <div className="absolute top-8 right-8 flex flex-col gap-4 z-20">
                                        {[
                                            {
                                                icon: isMuted ? (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>
                                                ) : (
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                                                ), action: handleMuteToggle
                                            },
                                            { icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>, action: handleShare },
                                            { icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>, action: handleCopyLink }
                                        ].map((btn, i) => (
                                            <button
                                                key={i}
                                                onClick={btn.action}
                                                className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center hover:bg-gray-200 transition-colors shadow-lg"
                                            >
                                                {btn.icon}
                                            </button>
                                        ))}
                                    </div>

                                    {/* Interaction Layer - Unified Smart Click (Desktop) */}
                                    <div
                                        className="absolute inset-0 z-10 cursor-pointer"
                                        onClick={handleSmartClick}
                                    />

                                    {/* Seek Feedback Animation (Desktop) */}
                                    {showSeekOverlay && (
                                        <div className={`absolute inset-y-0 ${showSeekOverlay === 'forward' ? 'right-0 w-1/4 rounded-l-full' : 'left-0 w-1/4 rounded-r-full'} bg-white/10 flex items-center justify-center z-20 animate-pulse pointer-events-none`}>
                                            <div className="flex flex-col items-center text-white/90 font-bold drop-shadow-md">
                                                {showSeekOverlay === 'forward' ? (
                                                    <>
                                                        <div className="flex gap-1 mb-1">
                                                            <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z" /></svg>
                                                        </div>
                                                        <span className="text-sm">+10s</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="flex gap-1 mb-1">
                                                            <svg className="w-8 h-8 fill-current rotate-180" viewBox="0 0 24 24"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z" /></svg>
                                                        </div>
                                                        <span className="text-sm">-10s</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Center Play/Pause Button Overlay */}
                                    <div className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-all duration-300 ${isPlaying ? 'opacity-0 scale-110' : 'opacity-100 scale-100'}`}>
                                        <div className="w-20 h-20 rounded-full border border-white/20 flex items-center justify-center backdrop-blur-md bg-black/40 shadow-2xl">
                                            {isPlaying ? (
                                                <svg className="w-8 h-8 text-white fill-white" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
                                            ) : (
                                                <svg className="w-8 h-8 text-white fill-white ml-1" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                            )}
                                        </div>
                                    </div>

                                    {/* Bottom Info */}
                                    <div className="absolute bottom-0 left-0 right-0 p-8 z-20">
                                        <div className="flex items-end justify-between mb-4">
                                            {/* Left: Channel + Title */}
                                            <div className="space-y-3 max-w-[80%]">
                                                {/* Channel */}
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center backdrop-blur-sm overflow-hidden">
                                                        {selectedVideo.channelLogo ? (
                                                            <img
                                                                src={selectedVideo.channelLogo}
                                                                className="w-full h-full object-cover"
                                                                alt={selectedVideo.channel}
                                                                onError={(e) => {
                                                                    e.target.style.display = 'none';
                                                                    e.target.parentNode.classList.add('fallback-icon');
                                                                }}
                                                            />
                                                        ) : (
                                                            <img src={videoIcon} className="w-4 h-4 invert opacity-80" alt="" />
                                                        )}
                                                        {/* Fallback icon if image fails to load */}
                                                        <img
                                                            src={videoIcon}
                                                            className="w-4 h-4 invert opacity-80 hidden fallback-show"
                                                            alt=""
                                                        />
                                                    </div>
                                                    <span className="text-white/90 text-[15px] font-['Bricolage_Grotesque'] font-medium tracking-wide">
                                                        {selectedVideo.channel}
                                                    </span>
                                                </div>

                                                {/* Title */}
                                                <h1 className="font-['Bricolage_Grotesque'] font-semibold text-[15px] leading-[28px] tracking-[0px] capitalize text-white">
                                                    {selectedVideo.title}
                                                </h1>
                                            </div>

                                            {/* Right: Time */}
                                            <div className="flex items-center gap-2 text-white/60 mb-1 shrink-0">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                <span className="font-['Bricolage_Grotesque'] font-normal text-[16px] leading-[100%] tracking-[0px]">
                                                    {selectedVideo.time}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Progress Bar - Full Width Row */}
                                        <div className="w-full flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
                                            <input
                                                type="range"
                                                min="0"
                                                max="100"
                                                step="0.1"
                                                value={progress}
                                                onChange={handleSeekChange}
                                                style={{ background: `linear-gradient(to right, white ${progress}%, rgba(255, 255, 255, 0.3) ${progress}%)` }}
                                                className="flex-1 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer focus:outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-red-600 [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleFullScreen}
                                                className="w-8 h-8 flex items-center justify-center text-white hover:bg-white/20 rounded-full transition-colors shrink-0 ml-1"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-maximize-icon lucide-maximize"><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></svg>
                                            </button>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-white/30">Select a video</div>
                            )}
                        </div>

                        {/* 2. Bottom Content (Grid + Sidebar) */}
                        <div className="flex gap-8">
                            {/* Left: Video Grid */}
                            <div className="flex-1">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-x-4 gap-y-8">{videos.map((video, index) => (
                                    <React.Fragment key={video.id}>
                                        <div
                                            onClick={() => handleVideoClick(video, index)}
                                            className="group cursor-pointer relative aspect-video bg-zinc-900 rounded-2xl overflow-hidden border border-white/10 shadow-lg transition-transform duration-300 hover:scale-[1.02]"
                                        >
                                            {/* Thumbnail Image */}
                                            <img
                                                src={video.thumbnail}
                                                alt={video.title}
                                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                            />

                                            {/* Gradient Overlay */}
                                            <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/50 to-transparent opacity-90 transition-opacity duration-300 group-hover:opacity-100" />

                                            {/* Top Right - Time Badge */}
                                            <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-md px-2 py-1 rounded-lg border border-white/10 flex items-center gap-1.5 z-10">
                                                <svg className="w-3.5 h-3.5 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span className="text-[11px] font-bold text-white/90 tracking-wide">
                                                    {video.time || '19 Jan 2026'}
                                                </span>
                                            </div>

                                            {/* Bottom Content Area */}
                                            <div className="absolute bottom-0 left-0 right-0 p-3 flex flex-col justify-end z-10 gap-1.5">
                                                {/* Channel Info */}
                                                <div className="flex items-center gap-2 mb-1">
                                                    <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center overflow-hidden shadow-sm">
                                                        {video.channelLogo ? (
                                                            <img src={video.channelLogo} alt="" className="w-full h-full object-cover" />
                                                        ) : (
                                                            <span className="text-[8px] font-bold text-black">{video.channel?.charAt(0)}</span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <span className="text-white font-bold text-xs tracking-wide shadow-black drop-shadow-md">
                                                            {video.channel}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Title */}
                                                <h3 className="text-white text-[12px] font-bold leading-tight truncate drop-shadow-md mb-1 font-['Bricolage_Grotesque']">
                                                    {video.title}
                                                </h3>
                                            </div>
                                        </div>
                                        {(index + 1) % 4 === 0 && (
                                            <div className="col-span-full w-full xl:hidden min-h-[280px] flex items-center justify-center bg-[#1C1C1C] rounded-xl overflow-hidden">
                                                <GoogleAd slot="1234567890" className="w-full h-full" />
                                            </div>
                                        )}
                                        {(index + 1) % 6 === 0 && (
                                            <div className="col-span-full w-full hidden xl:block min-h-[280px] flex items-center justify-center bg-[#1C1C1C] rounded-xl overflow-hidden">
                                                <GoogleAd slot="1234567890" className="w-full h-full" />
                                            </div>
                                        )}
                                    </React.Fragment>
                                ))}
                                </div>
                            </div>

                            {/* Right: Sidebar / Ad Box */}
                            <div className="hidden xl:block w-[350px] shrink-0">
                                <div className="flex h-full min-h-[600px] flex-col gap-6">
                                    <div className="sticky top-24 flex flex-col items-center justify-center gap-2">
                                        <div className={`w-full h-[600px] ${selectedTheme === 'light' ? 'bg-[#FFFFFF] border-black/10' : 'bg-[#1C1C1C] border-white/5'} border flex items-center justify-center relative overflow-hidden rounded-xl`}>
                                            <div className="absolute inset-0 bg-repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.01) 10px, rgba(255,255,255,0.01) 20px)"></div>
                                            <GoogleAd slot="1234567890" className="w-full h-full" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

                {/* Toast Notification */}
                {
                    showToast && (
                        <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 bg-black/90 text-white px-6 py-3 rounded-full shadow-lg backdrop-blur-sm z-50 animate-fade-in">
                            <span className="text-sm font-medium">{toastMessage}</span>
                        </div>
                    )
                }
            </div >
            {/* Guest Signup Prompt */}
            <GuestSignupPopup
                isOpen={showGuestSignupPrompt}
                onClose={() => setShowGuestSignupPrompt(false)}
                theme={selectedTheme}
            />
        </div >
    );
};

export default Video;   