import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import Navbar from '../Navbar/Navbar';
import Footer from '../Common/Footer';
import Loading from '../Loading/Loading';
import { LANGUAGE_IDS, getLanguageId as getLanguageIdFromConfig } from '../../Config/Categories';

import inaiLogo from '../../assets/logo/Inai_logo.PNG';
import homeIcon from '../../assets/icons/Home.svg';
import videoIcon from '../../assets/icons/Video.svg';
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
import commentIcon from '../../assets/icons/Commnets.svg';
import likeIcon from '../../assets/icons/Like.svg';
import shareIcon from '../../assets/icons/Shares.svg';
import speakerIcon from '../../assets/icons/Speaker.svg';
import veedsIcon from '../../assets/icons/veeds.svg';
import {
  FaHeart,
  FaRegHeart,
  FaVolumeMute,
  FaVolumeUp,
  FaTimes,
  FaYoutube
} from 'react-icons/fa';
import ReactPlayer from 'react-player';

import { fetchProfileData, fetchVeeds, toggleVeedLike, API_BASE_URL, API_ENDPOINTS } from '../../services/api';
import { useTheme } from '../../Context/ThemeContext';
import GoogleAd from '../GoogleAd';
import CommentBottomSheet from './CommentBottomSheet';
import GuestSignupPopup from '../Common/GuestSignupPopup';

const PREFERRED_LANGUAGE_KEY = 'preferredLanguage';
const defaultProfile = 'https://via.placeholder.com/150'; // Placeholder for default profile picture

// API Configuration from .env
// API Configuration uses centralized constants from api.js

//Use centralized LANGUAGE_IDS from Categories.js to ensure consistency
const getLanguageId = getLanguageIdFromConfig;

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
    // Priority: Local Storage (Manual Override) > User Data (Profile) > Default
    const localPref = localStorage.getItem(PREFERRED_LANGUAGE_KEY);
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
};

const Veeds = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // YouTube API initialization
  useEffect(() => {
    if (!window.YT) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(tag);
    }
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



  const navLinks = useMemo(() => ([
    { label: 'Home', icon: homeIcon, path: '/home', variant: 'pill' },
    { label: 'Video', icon: videoIcon, path: '/video', variant: 'pill' },
    { label: 'Veeds', icon: veedsIcon, path: '/veeds', variant: 'pill' },
  ]), []);

  const actionButtons = useMemo(() => ([
    {
      label: 'Sound',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <path d="M3 9v6h3l4 4V5L6 9H3Z" />
          <path d="M16 8a5 5 0 0 1 0 8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 5a9 9 0 0 1 0 14" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      label: 'Share',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <circle cx="18" cy="5" r="2.5" />
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="19" r="2.5" />
          <path d="M8.2 11.1 15.8 6.4" strokeLinecap="round" />
          <path d="M8.2 12.9 15.8 17.6" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      label: 'Like',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <path d="M12 21s-6.5-4.35-8.5-8.1C1.7 9.6 3.4 6 6.75 6a4.1 4.1 0 0 1 3.25 1.64A4.1 4.1 0 0 1 13.25 6C16.6 6 18.3 9.6 17.5 12.9 15.5 16.65 12 21 12 21Z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      label: 'Comment',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <path d="M21 12a8.5 8.5 0 0 1-8.5 8.5H12a8.41 8.41 0 0 1-3.71-.86l-4.21 1.36 1.36-4.21A8.41 8.41 0 0 1 3.5 12 8.5 8.5 0 0 1 12 3.5h.5A8.5 8.5 0 0 1 21 12Z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  ]), []);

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
  const [showGuestSignupPrompt, setShowGuestSignupPrompt] = useState(false);

  // Veeds API state
  const [veeds, setVeeds] = useState([]);
  const [isLoadingVeeds, setIsLoadingVeeds] = useState(true);
  const [veedsError, setVeedsError] = useState(null);

  // Infinite scroll state
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMoreVeeds, setHasMoreVeeds] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const lastVeedRef = useRef(null);

  // Dynamic video refs and states for API videos
  const videoRefs = useRef({});
  const [playingStates, setPlayingStates] = useState({});
  const [mutedStates, setMutedStates] = useState({});
  const [likedStates, setLikedStates] = useState({});
  const [likeCounts, setLikeCounts] = useState({});
  const [showHeartStates, setShowHeartStates] = useState({});
  const [heartPositions, setHeartPositions] = useState({});
  const [showCommentsStates, setShowCommentsStates] = useState({});
  const [commentsData, setCommentsData] = useState({});
  const [newComments, setNewComments] = useState({});
  const [replyingToStates, setReplyingToStates] = useState({});
  const [expandedTextStates, setExpandedTextStates] = useState({});
  const commentInputRefs = useRef({});
  const clickTimeouts = useRef({});

  // Video refs and states for each video
  const videoRef1 = useRef(null);
  const videoRef2 = useRef(null);
  const videoRef3 = useRef(null);

  const [isPlaying1, setIsPlaying1] = useState(true);
  const [isPlaying2, setIsPlaying2] = useState(true);
  const [isPlaying3, setIsPlaying3] = useState(true);

  const [isMuted1, setIsMuted1] = useState(true);
  const [isMuted2, setIsMuted2] = useState(true);
  const [isMuted3, setIsMuted3] = useState(true);

  const [isLiked1, setIsLiked1] = useState(false);
  const [isLiked2, setIsLiked2] = useState(false);
  const [isLiked3, setIsLiked3] = useState(false);

  const [showHeart1, setShowHeart1] = useState(false);
  const [showHeart2, setShowHeart2] = useState(false);
  const [showHeart3, setShowHeart3] = useState(false);

  const [heartPos1, setHeartPos1] = useState({ x: 0, y: 0 });
  const [heartPos2, setHeartPos2] = useState({ x: 0, y: 0 });
  const [heartPos3, setHeartPos3] = useState({ x: 0, y: 0 });

  const [showComments1, setShowComments1] = useState(false);
  const [showComments2, setShowComments2] = useState(false);
  const [showComments3, setShowComments3] = useState(false);

  // Comments state
  const [comments1, setComments1] = useState([
    { id: 1, user: "Nation TV", text: "New Study Reveals Surprising Trends", time: "2h", isLiked: false }
  ]);
  const [comments2, setComments2] = useState([
    { id: 1, user: "Inai News", text: "Breaking: Tech conference starts today!", time: "1h", isLiked: false }
  ]);
  const [comments3, setComments3] = useState([
    { id: 1, user: "Daily Pulse", text: "Look at this amazing scenery!", time: "3h", isLiked: false }
  ]);

  const [newComment1, setNewComment1] = useState("");
  const [newComment2, setNewComment2] = useState("");
  const [newComment3, setNewComment3] = useState("");

  const [replyingTo1, setReplyingTo1] = useState(null);
  const [replyingTo2, setReplyingTo2] = useState(null);
  const [replyingTo3, setReplyingTo3] = useState(null);

  const commentInputRef1 = useRef(null);
  const commentInputRef2 = useRef(null);
  const commentInputRef3 = useRef(null);

  const handlePostComment = (videoId) => {
    if (videoId === 1 && newComment1.trim()) {
      const text = replyingTo1 ? `@${replyingTo1} ${newComment1}` : newComment1;
      setComments1([...comments1, { id: Date.now(), user: profileName || "You", text, time: "now", isLiked: false }]);
      setNewComment1("");
      setReplyingTo1(null);
    } else if (videoId === 2 && newComment2.trim()) {
      const text = replyingTo2 ? `@${replyingTo2} ${newComment2}` : newComment2;
      setComments2([...comments2, { id: Date.now(), user: profileName || "You", text, time: "now", isLiked: false }]);
      setNewComment2("");
      setReplyingTo2(null);
    } else if (videoId === 3 && newComment3.trim()) {
      const text = replyingTo3 ? `@${replyingTo3} ${newComment3}` : newComment3;
      setComments3([...comments3, { id: Date.now(), user: profileName || "You", text, time: "now", isLiked: false }]);
      setNewComment3("");
      setReplyingTo3(null);
    }
  };

  const handleReplyClick = (videoId, username) => {
    if (videoId === 1) {
      setReplyingTo1(username);
      commentInputRef1.current?.focus();
    } else if (videoId === 2) {
      setReplyingTo2(username);
      commentInputRef2.current?.focus();
    } else if (videoId === 3) {
      setReplyingTo3(username);
      commentInputRef3.current?.focus();
    }
  };

  const handleCommentLike = (videoId, commentId, forceLike = false) => {
    const getNewLikedState = (currentLiked) => forceLike ? true : !currentLiked;
    if (videoId === 1) {
      setComments1(comments1.map(c => c.id === commentId ? { ...c, isLiked: getNewLikedState(c.isLiked) } : c));
    } else if (videoId === 2) {
      setComments2(comments2.map(c => c.id === commentId ? { ...c, isLiked: getNewLikedState(c.isLiked) } : c));
    } else if (videoId === 3) {
      setComments3(comments3.map(c => c.id === commentId ? { ...c, isLiked: getNewLikedState(c.isLiked) } : c));
    }
  };

  const clickTimeout1 = useRef(null);
  const clickTimeout2 = useRef(null);
  const clickTimeout3 = useRef(null);

  const togglePlay1 = () => {
    if (videoRef1.current) {
      if (isPlaying1) {
        videoRef1.current.pause();
      } else {
        videoRef1.current.play();
      }
      setIsPlaying1(!isPlaying1);
    }
  };

  const toggleMute1 = () => {
    if (videoRef1.current) {
      const newMutedState = !videoRef1.current.muted;
      videoRef1.current.muted = newMutedState;
      if (!newMutedState) {
        videoRef1.current.volume = 1.0;
      }
      setIsMuted1(newMutedState);
    }
  };

  const togglePlay2 = () => {
    if (videoRef2.current) {
      if (isPlaying2) {
        videoRef2.current.pause();
      } else {
        videoRef2.current.play();
      }
      setIsPlaying2(!isPlaying2);
    }
  };

  const toggleMute2 = () => {
    if (videoRef2.current) {
      const newMutedState = !videoRef2.current.muted;
      videoRef2.current.muted = newMutedState;
      if (!newMutedState) {
        videoRef2.current.volume = 1.0;
      }
      setIsMuted2(newMutedState);
    }
  };

  const togglePlay3 = () => {
    if (videoRef3.current) {
      if (isPlaying3) {
        videoRef3.current.pause();
      } else {
        videoRef3.current.play();
      }
      setIsPlaying3(!isPlaying3);
    }
  };

  const toggleMute3 = () => {
    if (videoRef3.current) {
      const newMutedState = !videoRef3.current.muted;
      videoRef3.current.muted = newMutedState;
      if (!newMutedState) {
        videoRef3.current.volume = 1.0;
      }
      setIsMuted3(newMutedState);
    }
  };

  const toggleLike1 = () => setIsLiked1(!isLiked1);
  const toggleLike2 = () => setIsLiked2(!isLiked2);
  const toggleLike3 = () => setIsLiked3(!isLiked3);

  const handleDoubleClick1 = (e) => {
    if (clickTimeout1.current) {
      clearTimeout(clickTimeout1.current);
      clickTimeout1.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setHeartPos1({ x, y });
    setIsLiked1(true);
    setShowHeart1(true);
    setTimeout(() => setShowHeart1(false), 1000);
  };

  const handleDoubleClick2 = (e) => {
    if (clickTimeout2.current) {
      clearTimeout(clickTimeout2.current);
      clickTimeout2.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setHeartPos2({ x, y });
    setIsLiked2(true);
    setShowHeart2(true);
    setTimeout(() => setShowHeart2(false), 1000);
  };

  const handleDoubleClick3 = (e) => {
    if (clickTimeout3.current) {
      clearTimeout(clickTimeout3.current);
      clickTimeout3.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setHeartPos3({ x, y });
    setIsLiked3(true);
    setShowHeart3(true);
    setTimeout(() => setShowHeart3(false), 1000);
  };

  const handleVideoClick1 = () => {
    if (clickTimeout1.current) {
      clearTimeout(clickTimeout1.current);
      clickTimeout1.current = null;
    } else {
      clickTimeout1.current = setTimeout(() => {
        togglePlay1();
        clickTimeout1.current = null;
      }, 250);
    }
  };

  const handleVideoClick2 = () => {
    if (clickTimeout2.current) {
      clearTimeout(clickTimeout2.current);
      clickTimeout2.current = null;
    } else {
      clickTimeout2.current = setTimeout(() => {
        togglePlay2();
        clickTimeout2.current = null;
      }, 250);
    }
  };

  const handleVideoClick3 = () => {
    if (clickTimeout3.current) {
      clearTimeout(clickTimeout3.current);
      clickTimeout3.current = null;
    } else {
      clickTimeout3.current = setTimeout(() => {
        togglePlay3();
        clickTimeout3.current = null;
      }, 250);
    }
  };

  // Dynamic helper functions for ReactPlayer-based veeds
  const togglePlayDynamic = (veedId) => {
    // ReactPlayer uses 'playing' prop, so just toggle state
    setPlayingStates(prev => ({ ...prev, [veedId]: !prev[veedId] }));
  };

  const handleShareDynamic = async (veedId, veedData) => {
    // Share the application link instead of the video URL
    const shareUrl = `${window.location.origin}/veeds`;
    const shareTitle = veedData?.content || veedData?.title || veedData?.headline || 'Trending News';
    const shareText = `Check out this news on INAI News: "${shareTitle}"`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'INAI News',
          text: shareText,
          url: shareUrl,
        });
        console.log('News shared successfully');
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      // Fallback: Copy to clipboard
      try {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        alert('Link copied to clipboard!');
      } catch (err) {
        console.error('Failed to copy link:', err);
      }
    }
  };

  const toggleMuteDynamic = (veedId) => {
    // Check for YouTube iframe
    const ytFrame = document.getElementById(`yt-player-${veedId}`);
    if (ytFrame) {
      const isCurrentlyMuted = mutedStates[veedId] !== undefined ? mutedStates[veedId] : true;
      const func = isCurrentlyMuted ? 'unMute' : 'mute';
      ytFrame.contentWindow.postMessage(JSON.stringify({
        event: 'command',
        func: func,
        args: []
      }), '*');
    }
    setMutedStates(prev => ({ ...prev, [veedId]: !prev[veedId] }));
  };

  const toggleLikeDynamic = async (veedId) => {
    // Check for guest mode
    const isGuest = localStorage.getItem('isGuestMode') === 'true';
    if (isGuest) {
      setShowGuestSignupPrompt(true);
      return;
    }

    // Optimistic Update
    const isCurrentlyLiked = likedStates[veedId];
    const newLikedState = !isCurrentlyLiked;

    setLikedStates(prev => ({ ...prev, [veedId]: newLikedState }));
    setLikeCounts(prev => ({
      ...prev,
      [veedId]: (prev[veedId] || 0) + (newLikedState ? 1 : -1)
    }));

    // API Call
    try {
      const result = await toggleVeedLike(veedId);
      // Sync with server result (optional, but good for consistency)
      if (result && typeof result.like_count === 'number') {
        setLikeCounts(prev => ({ ...prev, [veedId]: result.like_count }));
      }
    } catch (error) {
      // Revert on error
      console.error("Like failed:", error);

      // If auth error, clear stale tokens and show signup prompt
      if (error.message.includes('401') || error.message.includes('token') || error.message.includes('unauthorized')) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        localStorage.setItem('isGuestMode', 'true');
        setShowGuestSignupPrompt(true);
      }

      setLikedStates(prev => ({ ...prev, [veedId]: isCurrentlyLiked }));
      setLikeCounts(prev => ({
        ...prev,
        [veedId]: (prev[veedId] || 0) + (isCurrentlyLiked ? 1 : -1)
      }));
    }
  };

  const handleDoubleClickDynamic = (e, veedId) => {
    if (clickTimeouts.current[veedId]) {
      clearTimeout(clickTimeouts.current[veedId]);
      clickTimeouts.current[veedId] = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setHeartPositions(prev => ({ ...prev, [veedId]: { x, y } }));

    // Only like if not already liked
    if (!likedStates[veedId]) {
      toggleLikeDynamic(veedId);
    }

    setShowHeartStates(prev => ({ ...prev, [veedId]: true }));
    setTimeout(() => setShowHeartStates(prev => ({ ...prev, [veedId]: false })), 1000);
  };

  const handleVideoClickDynamic = (veedId) => {
    if (clickTimeouts.current[veedId]) {
      clearTimeout(clickTimeouts.current[veedId]);
      clickTimeouts.current[veedId] = null;
    } else {
      clickTimeouts.current[veedId] = setTimeout(() => {
        togglePlayDynamic(veedId);
        clickTimeouts.current[veedId] = null;
      }, 250);
    }
  };

  const handlePostCommentDynamic = (veedId) => {
    const commentText = newComments[veedId];
    if (commentText && commentText.trim()) {
      const text = replyingToStates[veedId]
        ? `@${replyingToStates[veedId]} ${commentText}`
        : commentText;

      setCommentsData(prev => ({
        ...prev,
        [veedId]: [...(prev[veedId] || []), {
          id: Date.now(),
          user: profileName || "You",
          text,
          time: "now",
          isLiked: false
        }]
      }));
      setNewComments(prev => ({ ...prev, [veedId]: '' }));
      setReplyingToStates(prev => ({ ...prev, [veedId]: null }));
    }
  };

  const handleReplyClickDynamic = (veedId, username) => {
    setReplyingToStates(prev => ({ ...prev, [veedId]: username }));
    commentInputRefs.current[veedId]?.focus();
  };

  const handleCommentLikeDynamic = (veedId, commentId, forceLike = false) => {
    setCommentsData(prev => ({
      ...prev,
      [veedId]: (prev[veedId] || []).map(c =>
        c.id === commentId
          ? { ...c, isLiked: forceLike ? true : !c.isLiked }
          : c
      )
    }));
  };

  // useEffect to control video playback manually
  useEffect(() => {
    Object.keys(playingStates).forEach(veedId => {
      const videoElement = videoRefs.current[veedId];
      if (videoElement && videoElement.tagName === 'VIDEO') {
        if (playingStates[veedId]) {
          videoElement.play().catch(err => {
            console.warn(`Could not play video ${veedId}:`, err.message);
          });
        } else {
          videoElement.pause();
        }
      }
    });
  }, [playingStates]);

  // IntersectionObserver for auto-play/pause on scroll - works with ReactPlayer
  useEffect(() => {
    if (!veeds.length) return;

    const observerOptions = {
      root: null,
      rootMargin: '0px',
      threshold: 0.75  // Increased from 0.5 to 0.75 for better detection
    };

    // Debounce timer to prevent rapid state changes
    let debounceTimer = null;

    const handleIntersect = (entries) => {
      // Clear any pending debounce
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }

      // Debounce the state updates
      debounceTimer = setTimeout(() => {
        entries.forEach((entry) => {
          const wrapper = entry.target;
          const veedId = wrapper.getAttribute('data-veed-id');
          if (!veedId) return;

          console.log(`👁️ Video ${veedId}:`, entry.isIntersecting ? 'VISIBLE' : 'HIDDEN');

          if (entry.isIntersecting) {
            // First pause all videos
            setPlayingStates(prev => {
              const newStates = {};
              Object.keys(prev).forEach(id => {
                newStates[id] = false; // Pause all first
              });
              return newStates;
            });

            // Then play the visible one after a small delay
            setTimeout(() => {
              setPlayingStates(prev => ({
                ...prev,
                [veedId]: true
              }));
              // Force Unmute when video starts playing
              setMutedStates(prev => ({ ...prev, [veedId]: false }));
              console.log(`▶️ Playing video ${veedId}`);
            }, 100);
          } else {
            // Pause when leaving view
            setPlayingStates(prev => {
              if (prev[veedId]) {
                console.log(`⏸️ Pausing video ${veedId}`);
                return { ...prev, [veedId]: false };
              }
              return prev;
            });
          }
        });
      }, 150); // 150ms debounce
    };

    const observer = new IntersectionObserver(handleIntersect, observerOptions);

    // Delay to ensure DOM elements are rendered
    const timeoutId = setTimeout(() => {
      // Find all wrapper divs with data-veed-id attribute
      const wrappers = document.querySelectorAll('[data-veed-id]');
      console.log(`🔍 Found ${wrappers.length} video wrappers to observe`);

      wrappers.forEach((wrapper) => {
        observer.observe(wrapper);
      });

      // Auto-play first video if it exists
      if (wrappers.length > 0) {
        const firstVeedId = wrappers[0].getAttribute('data-veed-id');
        if (firstVeedId) {
          console.log(`🎬 Auto-playing first video: ${firstVeedId}`);
          // Immediately set first video to play
          setPlayingStates(prev => ({ ...prev, [firstVeedId]: true }));
          setMutedStates(prev => ({ ...prev, [firstVeedId]: true }));
        }
      }
    }, 500);  // Increased delay from 100ms to 500ms

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [veeds]);

  const profileMenuRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);
  const mobileProfileMenuRef = useRef(null);

  useEffect(() => {
    const updateAuthState = () => {
      setIsAuthenticated(hasActiveSession());
    };

    updateAuthState();
    window.addEventListener('storage', updateAuthState);
    return () => window.removeEventListener('storage', updateAuthState);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    const storedLanguage = resolveStoredLanguage();
    setSelectedLanguage(storedLanguage);
  }, [isAuthenticated]);

  // Listen for language changes from Navbar or Language.jsx
  useEffect(() => {
    const handleLanguageChange = () => {
      const newLang = resolveStoredLanguage();
      console.log('🌐 Language change detected in Veeds.jsx:', newLang);

      if (newLang !== selectedLanguage) {
        console.log(`📝 Updating Veeds selectedLanguage from "${selectedLanguage}" to "${newLang}"`);
        setSelectedLanguage(newLang);
      }
    };

    // Listen to custom language change events (same-tab changes)
    window.addEventListener('languageChanged', handleLanguageChange);

    // Also check on mount/component update
    handleLanguageChange();

    return () => {
      window.removeEventListener('languageChanged', handleLanguageChange);
    };
  }, [selectedLanguage]);

  // Logic to reopen settings menu after returning from profile
  useEffect(() => {
    const shouldOpen = sessionStorage.getItem('shouldOpenSettings') === 'true';
    if (shouldOpen) {
      setShowProfileMenu(true);
      setIsSettingsOpen(true);
      sessionStorage.removeItem('shouldOpenSettings');
    }
  }, []);

  // Fetch initial veeds from API
  useEffect(() => {
    const isGuest = localStorage.getItem('isGuestMode') === 'true';
    if (!isAuthenticated && !isGuest) return;

    const loadVeeds = async () => {
      setIsLoadingVeeds(true);
      setVeedsError(null);
      setCurrentPage(0);
      setHasMoreVeeds(true);

      try {
        const langId = getLanguageId(selectedLanguage);
        console.log(`🎬 Loading initial veeds for language: ${selectedLanguage} (ID: ${langId})`);

        const data = await fetchVeeds(langId, { limit: 20, skip: 0 });
        console.log(`✅ Loaded ${data.length} initial veeds`);

        if (!data || data.length === 0) {
          console.warn('⚠️ No veeds for selected language:', selectedLanguage);
          setVeeds([]);
          setHasMoreVeeds(false);
        } else {
          setVeeds(data);

          // Initialize Like States
          const initialLikes = {};
          const initialCounts = {};
          data.forEach(v => {
            const vid = v.id || v._id;
            initialLikes[vid] = v.is_liked || false;
            initialCounts[vid] = v.like_count || 0;
          });
          setLikedStates(initialLikes);
          setLikeCounts(initialCounts);

          setCurrentPage(1);
          // If we got less than requested, no more veeds
          if (data.length < 20) {
            setHasMoreVeeds(false);
          }
        }
      } catch (err) {
        console.error('❌ Failed to fetch veeds:', err);
        setVeedsError('Failed to load reels. Please try again later.');
      } finally {
        setIsLoadingVeeds(false);
      }
    };

    loadVeeds();
  }, [selectedLanguage, isAuthenticated]);

  // Load more veeds function
  const loadMoreVeeds = async () => {
    // Check for guest mode
    const isGuest = localStorage.getItem('isGuestMode') === 'true';
    if (isGuest && veeds.length >= 20) {
      setShowGuestSignupPrompt(true);
      return;
    }

    if (!hasMoreVeeds || isLoadingMore) return;

    setIsLoadingMore(true);
    try {
      const langId = getLanguageId(selectedLanguage);
      const skip = currentPage * 20;
      console.log(`📜 Loading more veeds... Page ${currentPage}, Skip ${skip}`);

      const data = await fetchVeeds(langId, { limit: 20, skip });
      console.log(`✅ Loaded ${data.length} more veeds`);

      if (data.length === 0) {
        console.log('🏁 No more veeds available');
        setHasMoreVeeds(false);
      } else {
        setVeeds(prev => [...prev, ...data]);

        // Append new like states
        const newLikes = {};
        const newCounts = {};
        data.forEach(v => {
          const vid = v.id || v._id;
          newLikes[vid] = v.is_liked || false;
          newCounts[vid] = v.like_count || 0;
        });
        setLikedStates(prev => ({ ...prev, ...newLikes }));
        setLikeCounts(prev => ({ ...prev, ...newCounts }));

        setCurrentPage(prev => prev + 1);
        if (data.length < 20) {
          setHasMoreVeeds(false);
        }
      }
    } catch (err) {
      console.error('❌ Failed to load more veeds:', err);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // IntersectionObserver for infinite scroll
  useEffect(() => {
    if (!lastVeedRef.current || !hasMoreVeeds) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          console.log('📍 Last veed visible - loading more...');
          loadMoreVeeds();
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(lastVeedRef.current);
    return () => observer.disconnect();
  }, [veeds, hasMoreVeeds, isLoadingMore, currentPage]);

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

  useEffect(() => {
    if (!showProfileMenu) {
      setIsProfileDetailsOpen(false);
    }
  }, [showProfileMenu]);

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

  const handleProfileButtonClick = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    setIsSettingsOpen(false);
    setShowProfileMenu((prev) => !prev);
  };

  const handleProfileDetailsToggle = () => {
    setIsProfileDetailsOpen((prev) => !prev);
    if (isSettingsOpen) setIsSettingsOpen(false);
  };

  const handleSettingsToggle = () => {
    setIsSettingsOpen((prev) => !prev);
    if (isProfileDetailsOpen) setIsProfileDetailsOpen(false);
  };

  const handleNavigateToProfile = () => {
    if (isFetchingProfile) {
      return false;
    }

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
    const profilePicture = extractField(source, ['profilePicture', 'avatar', 'image', 'photoURL']) || defaultProfile;

    return { email, language, state, city, profilePicture };
  }, [profileDetails, selectedLanguage, profileName]);

  return (
    <div className={`h-dvh flex flex-col font-sans selection:bg-pink-500 selection:text-white ${selectedTheme === 'dark' ? 'bg-[#050505] text-white' : 'bg-[#F2F4F7] text-black'} overflow-hidden`}>
      <div className="w-full max-w-[1920px] mx-auto flex flex-col h-full">
        <div className={`flex-none z-50 ${selectedTheme === 'dark' ? 'bg-[#050505]' : 'bg-white'}`}>
          <div className={`flex md:hidden items-center justify-between px-4 py-4 border-b ${selectedTheme === 'light' ? 'border-black/10 bg-[#F5F5F5]' : 'border-white/10 bg-[#050505]'}`}>
            <div className="flex items-center gap-3">
              <img src={inaiLogo} alt="INAI News" className="h-8 w-8 object-contain" />
              <span className={`text-lg font-bold tracking-wide ${selectedTheme === 'dark' ? 'text-white' : 'text-black'}`}>INAI News</span>
            </div>
            <button
              ref={mobileMenuButtonRef}
              className={`${selectedTheme === 'dark' ? 'text-white' : 'text-black'} p-1`}
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => { setIsSettingsOpen(false); setShowProfileMenu(true); }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
          </div>

          {showProfileMenu && (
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

          {showLogoutConfirm && (
            <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 md:hidden">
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

          <Navbar
            className="rounded-none border border-white/10 border-t-0"
            showTopBars
            showDateBar={false}
            showCategoryBar={false}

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

        {(isAuthenticated || localStorage.getItem('isGuestMode') === 'true') && (
          <div className={`flex-1 min-h-0 flex flex-col border border-t-0 ${selectedTheme === 'dark' ? 'border-white/10 bg-[#050505]' : 'border-black/10 bg-[#F5F5F5]'}`}>
            <main
              className="flex-1 w-full overflow-hidden pb-[80px] md:pb-0"
              aria-hidden={isCategoryDropdownOpen}
            >
              {/* Main Content Area with Static Sides - Uniform Background */}
              <div className={`relative w-full h-full overflow-hidden ${selectedTheme === 'dark' ? 'bg-black' : 'bg-white'}`}>

                {/* Static Left Side Box (Ad Space) */}
                <div className={`hidden lg:flex flex-col items-center justify-center absolute left-0 top-0 bottom-0 w-[calc((100%-400px)/2)] z-0 p-4 gap-2 ${selectedTheme === 'dark' ? 'bg-black border-r border-white/5' : 'bg-white border-r border-gray-100'}`}>
                  <GoogleAd slot="1234567890" className="w-[80%] h-full" />
                </div>

                {/* Static Right Side Box (Ad Space) */}
                <div className={`hidden lg:flex flex-col items-center justify-center absolute right-0 top-0 bottom-0 w-[calc((100%-400px)/2)] z-0 p-4 gap-2 ${selectedTheme === 'dark' ? 'bg-black border-l border-white/5' : 'bg-white border-l border-gray-100'}`}>
                  <GoogleAd slot="1234567890" className="w-[80%] h-full" />
                </div>

                {/* Scrollable Center Container */}
                <div className={`w-full h-full overflow-y-scroll snap-y snap-mandatory relative z-10 ${selectedTheme === 'dark' ? 'scrollbar-thin scrollbar-thumb-white/20' : 'scrollbar-thin scrollbar-thumb-gray-200'}`}>
                  {/* Loading State */}
                  {isLoadingVeeds && (
                    <div className="w-full h-full flex items-center justify-center">
                      <Loading simple={true} className="bg-transparent dark:bg-transparent min-h-0" />
                    </div>
                  )}

                  {/* Error State */}
                  {veedsError && !isLoadingVeeds && (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-center px-6">
                        <p className="text-red-500 font-medium">{veedsError}</p>
                      </div>
                    </div>
                  )}

                  {/* Empty State */}
                  {!isLoadingVeeds && !veedsError && veeds.length === 0 && (
                    <div className="w-full h-full flex items-center justify-center">
                      <p className={`text-lg ${selectedTheme === 'dark' ? 'text-white/60' : 'text-black/60'}`}>No veeds available</p>
                    </div>
                  )}

                  {/* Veeds List - Vertical Scroll */}
                  {!isLoadingVeeds && !veedsError && veeds.map((veed, index) => {
                    const veedId = veed.id || index;
                    const isLastVeed = index === veeds.length - 1;
                    const videoUrl = veed.video_url || veed.videoUrl || veed.url || veed.src;
                    const channelName = veed.channel_name || veed.channelName || veed.author || 'INAI News';
                    const channelLogo = veed.channel_logo || veed.channelLogo || veed.icon || null;
                    const title = veed.content || veed.title || veed.headline || 'Trending News';
                    const publishedDate = veed.published_at || veed.publishedAt || new Date().toISOString();
                    const isYouTube = videoUrl?.includes('youtube.com') || videoUrl?.includes('youtu.be');

                    // Format date
                    const formattedDate = new Date(publishedDate).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    });

                    return (
                      <React.Fragment key={veedId}>
                        <div
                          ref={isLastVeed ? lastVeedRef : null}
                          className="w-full h-full flex items-center justify-center snap-center snap-always shrink-0 relative bg-transparent"
                          data-veed-id={veedId}
                        >
                          {/* Center Video Card with Rounded Corners & Thin Grey Border */}
                          <div className={`relative w-full max-w-[400px] h-[96%] rounded-3xl overflow-hidden shadow-2xl border z-10 ${selectedTheme === 'dark' ? 'bg-black border-white/10' : 'bg-black border-white/10'}`}>
                            {/* Video Player - YouTube iframe or MP4 */}
                            {isYouTube ? (
                              <div className="relative w-full h-full rounded-3xl overflow-hidden">
                                <iframe
                                  id={`yt-player-${veedId}`}
                                  className="absolute inset-0 w-full h-full pointer-events-none rounded-3xl"
                                  src={`https://www.youtube.com/embed/${videoUrl.split('v=')[1]?.split('&')[0] || videoUrl.split('/').pop()}?enablejsapi=1&mute=1&autoplay=${playingStates[veedId] ? 1 : 0}&loop=1&playlist=${videoUrl.split('v=')[1]?.split('&[0]')[0] || videoUrl.split('/').pop()}&controls=0&modestbranding=1&rel=0&iv_load_policy=3&disablekb=1&fs=0&showinfo=0`}
                                  frameBorder="0"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                />
                                {/* Overlay to hide YouTube title/header */}
                                <div className="absolute top-0 left-0 right-0 h-32 bg-transparent pointer-events-none z-10" />
                              </div>
                            ) : (
                              <video
                                ref={(el) => { videoRefs.current[veedId] = el; }}
                                className="absolute inset-0 w-full h-full object-cover pointer-events-none rounded-3xl"
                                src={videoUrl}
                                loop
                                playsInline
                                muted={mutedStates[veedId] !== undefined ? mutedStates[veedId] : true}
                                autoPlay={playingStates[veedId] || false}
                              />
                            )}

                            {/* Play Button Overlay (center) */}
                            {!playingStates[veedId] && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/20 z-20 pointer-events-none">
                                <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" className="w-8 h-8 ml-1">
                                    <path d="M8 5v14l11-7z" />
                                  </svg>
                                </div>
                              </div>
                            )}

                            {/* Click overlay to pause/play */}
                            <div
                              className="absolute inset-0 z-5 cursor-pointer"
                              onClick={() => handleVideoClickDynamic(veedId)}
                              onDoubleClick={(e) => handleDoubleClickDynamic(e, veedId)}
                            />

                            {/* Top Right Buttons - Mute & Share */}
                            <div className="absolute top-4 right-4 flex flex-col gap-3 z-20">
                              {/* Mute/Unmute Button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleMuteDynamic(veedId);
                                }}
                                className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shadow-lg hover:bg-white transition-all"
                              >
                                {(mutedStates[veedId] !== undefined ? mutedStates[veedId] : true) ? (
                                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-black">
                                    <path d="M3.63 3.63a.996.996 0 0 0 0 1.41L7.29 8.7 7 9H4c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1h3l3.29 3.29c.63.63 1.71.18 1.71-.71v-4.17l4.18 4.18c-.49.37-1.02.68-1.6.91-.36.15-.58.53-.58.92 0 .72.73 1.18 1.39.91.8-.33 1.55-.77 2.22-1.31l1.34 1.34a.996.996 0 1 0 1.41-1.41L5.05 3.63c-.39-.39-1.02-.39-1.42 0zM19 12c0 .82-.15 1.61-.41 2.34l1.53 1.53c.56-1.17.88-2.48.88-3.87 0-3.83-2.4-7.11-5.78-8.4-.59-.23-1.22.23-1.22.86v.19c0 .38.25.71.61.85C17.18 6.54 19 9.06 19 12zm-8.71-6.29-.17.17L12 7.76V6.41c0-.89-1.08-1.33-1.71-.7zM16.5 12A4.5 4.5 0 0 0 14 7.97v1.79l2.48 2.48c.01-.08.02-.16.02-.24z" />
                                  </svg>
                                ) : (
                                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-black">
                                    <path d="M3 10v4c0 .55.45 1 1 1h3l3.29 3.29c.63.63 1.71.18 1.71-.71V6.41c0-.89-1.08-1.33-1.71-.71L7 9H4c-.55 0-1 .45-1 1zm13.5 2A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 4.45v.2c0 .38.25.71.6.85C17.18 6.53 19 9.06 19 12s-1.82 5.47-4.4 6.5c-.36.14-.6.47-.6.85v.2c0 .63.63 1.07 1.21.85C18.6 19.11 21 15.84 21 12s-2.4-7.11-5.79-8.4c-.58-.23-1.21.22-1.21.85z" />
                                  </svg>
                                )}
                              </button>

                              {/* Share Button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleShareDynamic(veedId, veed);
                                }}
                                className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shadow-lg hover:bg-white transition-all"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-black">
                                  <circle cx="18" cy="5" r="3" />
                                  <circle cx="6" cy="12" r="3" />
                                  <circle cx="18" cy="19" r="3" />
                                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                                </svg>
                              </button>
                            </div>

                            {/* Bottom Right Buttons - Like & Comment */}
                            <div className="absolute bottom-20 right-4 flex flex-col gap-3 z-20">
                              {/* Like Button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleLikeDynamic(veedId);
                                }}
                                className="w-11 h-11 rounded-full bg-white/90 flex items-center justify-center shadow-lg hover:bg-white transition-all"
                              >
                                {likedStates[veedId] ? (
                                  <FaHeart className="w-5 h-5 text-red-500" />
                                ) : (
                                  <FaRegHeart className="w-5 h-5 text-black" />
                                )}
                              </button>
                              <span className="text-white text-xs font-bold drop-shadow-md text-center">
                                {likeCounts[veedId] || 0}
                              </span>

                              {/* Comment Button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowCommentsStates(prev => ({ ...prev, [veedId]: true }));
                                }}
                                className="w-11 h-11 rounded-full bg-white/90 flex items-center justify-center shadow-lg hover:bg-white transition-all"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-black">
                                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                </svg>
                              </button>
                            </div>

                            {/* Comment Bottom Sheet */}
                            <CommentBottomSheet
                              veedId={veedId}
                              isOpen={showCommentsStates[veedId]}
                              onClose={() => setShowCommentsStates(prev => ({ ...prev, [veedId]: false }))}
                              theme={selectedTheme}
                            />

                            {/* Heart Animation on Double Click */}
                            {showHeartStates[veedId] && (
                              <div
                                className="absolute pointer-events-none z-30"
                                style={{
                                  left: `${heartPositions[veedId]?.x || 0}px`,
                                  top: `${heartPositions[veedId]?.y || 0}px`,
                                  transform: 'translate(-50%, -50%)'
                                }}
                              >
                                <div className="animate-[heart-pop_0.8s_ease-out_forwards]">
                                  <FaHeart className="text-8xl text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.6)]" />
                                </div>
                              </div>
                            )}

                            {/* Bottom - Channel Info Bar (2 Lines) */}
                            <div className="absolute bottom-0 left-0 right-0 px-3 py-3 bg-linear-to-t from-black via-black/80 to-transparent z-10">
                              {/* Line 1: Logo + Channel Name */}
                              {/* Line 1: Logo + Channel Name + YouTube Link */}
                              <div className="flex items-center gap-2 mb-1.5">
                                {/* Channel Logo - Real Image or Fallback */}
                                {channelLogo ? (
                                  <img
                                    src={channelLogo}
                                    alt={channelName}
                                    className="w-8 h-8 rounded object-cover shadow-lg shrink-0"
                                    onError={(e) => {
                                      e.target.style.display = 'none';
                                      e.target.nextSibling.style.display = 'flex';
                                    }}
                                  />
                                ) : null}
                                <div
                                  className="w-8 h-8 rounded bg-white flex items-center justify-center shadow-lg shrink-0"
                                  style={{ display: channelLogo ? 'none' : 'flex' }}
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-black">
                                    <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z" />
                                  </svg>
                                </div>
                                <span className="text-white font-bold text-sm drop-shadow-lg truncate">{channelName}</span>
                              </div>

                              {/* Line 2: Title + Date */}
                              <div className="flex items-center justify-between gap-3">
                                <span
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedTextStates(prev => ({ ...prev, [veedId]: !prev[veedId] }));
                                  }}
                                  className={`text-white/90 font-normal text-xs flex-1 drop-shadow-md cursor-pointer transition-all duration-300 ${expandedTextStates[veedId] ? 'whitespace-normal break-words' : 'truncate'}`}
                                >
                                  {title}
                                  {isYouTube && (
                                    <a
                                      href={videoUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-block ml-2 text-white/90 hover:text-white underline font-semibold transition-colors"
                                      title="Watch on YouTube"
                                    >
                                      Youtube
                                    </a>
                                  )}
                                </span>
                                <span className="text-white/70 font-normal text-xs whitespace-nowrap shrink-0 drop-shadow-md">
                                  {formattedDate}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        {(index + 1) % 5 === 0 && (
                          <div className="w-full h-full flex items-center justify-center snap-center snap-always shrink-0 relative bg-transparent">
                            <div className={`relative w-full max-w-[400px] h-[96%] rounded-3xl overflow-hidden shadow-2xl border z-10 flex items-center justify-center ${selectedTheme === 'dark' ? 'bg-[#1C1C1C] border-white/10' : 'bg-gray-100 border-black/10'}`}>
                              <GoogleAd slot="1234567890" className="w-full h-full" format="fluid" />
                              <span className="absolute bottom-4 right-4 text-[10px] font-bold opacity-50 px-2 py-1 bg-black/20 rounded">Ad</span>
                            </div>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}

                  {/* Loading More Indicator */}
                  {isLoadingMore && (
                    <div className="w-full h-32 flex items-center justify-center">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                    </div>
                  )}

                  {/* End Indicator */}
                  {!hasMoreVeeds && veeds.length > 0 && (
                    <div className="w-full h-32 flex items-center justify-center">
                      <p className={`text-sm ${selectedTheme === 'dark' ? 'text-white/40' : 'text-black/40'}`}>
                        You've reached the end
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </main>
          </div>
        )}

        {!isAuthenticated && localStorage.getItem('isGuestMode') !== 'true' && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#050505]/95 px-6 text-center backdrop-blur-md">
            <div className="max-w-lg space-y-4">
              <p className="text-sm uppercase tracking-[0.3em] text-white/40">Access restricted</p>
              <h2 className="text-3xl font-semibold leading-tight text-white">
                Sign in to unlock Veeds content tailored to your interests
              </h2>
              <p className="text-base text-white/70">
                Create an account or sign in to continue watching Veeds, personalise your video feeds, and sync your
                preferred language across devices.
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
        )}
        <GuestSignupPopup
          isOpen={showGuestSignupPrompt}
          onClose={() => setShowGuestSignupPrompt(false)}
          theme={selectedTheme}
        />
      </div>
    </div>
  );

};

export default Veeds;