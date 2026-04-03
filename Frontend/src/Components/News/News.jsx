// import React, { useEffect, useMemo, useRef, useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import axios from 'axios';
// import {
//   QueryClient,
//   QueryClientProvider,
//   useInfiniteQuery,
// } from '@tanstack/react-query';

// import Navbar from '../Navbar/Navbar';
// import Loading from '../Loading/Loading';
// import { useTheme } from '../../Context/ThemeContext';
// import { getCategoryId, API_CATEGORIES, getLanguageId } from '../../Config/Categories';

// import worldIcon from '../../assets/icons/World.svg';
// import instagramIcon from '../../assets/icons/instagram.svg';
// import facebookIcon from '../../assets/icons/facebook.svg';
// import twitterIcon from '../../assets/icons/twitter.svg';
// import telegramIcon from '../../assets/icons/telegram.svg';
// import whatsappIcon from '../../assets/icons/whatsapp.svg';
// import inaiLogo from '../../assets/logo/inai_logo.PNG';
// import defaultNewsImage from '../../assets/images/Newspaper_logo.png';
// import soundIcon from '../../assets/icons/sound.svg';
// import msgIcon from '../../assets/icons/msg.svg';
// import aiIcon from '../../assets/icons/AI.svg';
// import homeIcon from '../../assets/icons/Home.svg';
// import videoIcon from '../../assets/icons/Video.svg';
// import userIcon from '../../assets/icons/user.svg';
// import myProfileIcon from '../../assets/icons/my profile.svg';
// import settingsIcon from '../../assets/icons/setting.svg';
// import themeIcon from '../../assets/icons/theme.svg';
// import languageIcon from '../../assets/icons/language.svg';
// import logoutIcon from '../../assets/icons/logout.svg';
// import defaultLogo from '../../assets/icons/default_logo.svg';

// import { API_BASE_URL } from '../../services/api';
// const PAGE_SIZE = 30;
// const LIVE_REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
// const RELATIVE_TIME_TICK_MS = 30 * 1000;
// const queryClient = new QueryClient();

// const apiClient = axios.create({
//   baseURL: API_BASE_URL,
//   timeout: 12000,
// });

// const getAuthToken = () => {
//   try {
//     const token = localStorage.getItem('authToken');
//     if (token) {
//       return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
//     }
//   } catch {
//     // Ignore storage access issues
//   }
//   return null; // Return null if no token found - user must login
// };


// const stripHtml = (html) => {
//   if (!html) return '';
//   let text = html.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
//   text = text.replace(/<[^>]*>?/gm, '');
//   // Remove residual attributes
//   text = text.replace(/(p|span|div|b|i)\s+class\s*=?\s*["'][^"']*["']/gi, '');
//   text = text.replace(/(p|span|div|b|i)\s+class["'][^"']*["']/gi, '');
//   text = text.replace(/style\s*=?\s*["'][^"']*["']/gi, '');
//   text = text.replace(/Mso\w+/gi, '');
//   return text.trim();
// };

// const LiveNewsRail = ({ entries, heading, description, variant = 'live', refreshLabel }) => {
//   const navigate = useNavigate();

//   const handleNewsClick = (item) => {
//     navigate('/news-detail', { state: { newsItem: item } });
//   };

//   return (
//     <section className="rounded-[32px] border border-emerald-400/20 bg-gradient-to-r from-emerald-500/10 via-white dark:via-[#050505] to-white dark:to-[#050505] p-6 shadow-[0_35px_80px_rgba(0,0,0,0.4) dark:shadow-[0_35px_80px_rgba(0,0,0,0.45)] transition-colors duration-200">
//       <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-4">
//         <div>
//           <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300">
//             {variant === 'live' ? 'Live update' : 'Latest update'}
//           </p>
//           <h3 className="mt-1 text-2xl font-semibold text-black dark:text-white transition-colors duration-200">{heading}</h3>
//           <p className="text-sm text-black/70 dark:text-white/70 transition-colors duration-200">{description}</p>
//           {refreshLabel && (
//             <p className="mt-2 text-xs font-semibold uppercase tracking-[0.15em] text-emerald-200/90">
//               Auto-refresh · Updated {refreshLabel}
//             </p>
//           )}
//         </div>
//         <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-emerald-200">
//           <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-300" />
//           {variant === 'live' ? 'Live feed' : 'Top stories'}
//         </span>
//       </div>

//       <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
//         {entries.map(({ item, minutesAgo }) => {
//           const summary =
//             item.ai_summary ||
//             item.description ||
//             'Detailed report coming soon. Stay tuned for the latest verified update.';
//           const publishContext = formatLiveBadge(minutesAgo);
//           const category = item.category?.name || 'Top News';
//           return (
//             <article
//               key={item.id ?? item.title}
//               onClick={() => handleNewsClick(item)}
//               className="flex flex-col gap-3 rounded-3xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/30 p-4 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-black/40 dark:hover:border-white/40 cursor-pointer"
//             >
//               <div className="relative h-48 w-full overflow-hidden rounded-2xl">
//                 <img
//                   src={item.image_url || defaultNewsImage}
//                   alt={item.title}
//                   className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
//                   onError={(e) => { e.target.src = defaultNewsImage; }}
//                 />
//                 <div className="absolute top-2 left-2">
//                   <span className="inline-flex items-center rounded-full bg-black/60 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-md border border-white/10">
//                     {category}
//                   </span>
//                 </div>
//               </div>

//               <div className="flex items-center justify-between text-xs font-semibold text-emerald-200">
//                 <span className="inline-flex items-center gap-2">
//                   <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
//                   {variant === 'live' ? 'Live now' : 'Latest'}
//                 </span>
//                 <span className="text-black/70 dark:text-white/70">{publishContext}</span>
//               </div>

//               <h4 className="text-lg font-semibold text-black dark:text-white line-clamp-2">{item.title}</h4>
//               <p className="text-sm leading-relaxed text-black/70 dark:text-white/70 line-clamp-3">{summary}</p>
//             </article>
//           );
//         })}
//       </div>
//     </section>
//   );
// };

// const fetchNewsPage = async ({ pageParam = 0, token, categoryFilter, userState, userCity }) => {
//   if (!token) {
//     throw new Error('Authentication token missing. Please sign in again.');
//   }

//   // Determine language ID from localStorage
//   const userLang = localStorage.getItem('preferredLanguage') || 'English';
//   const langId = getLanguageId(userLang);

//   const params = {
//     page: pageParam,
//     limit: PAGE_SIZE,
//     language_id: langId,
//   };

//   // Add category filter if provided
//   // When a specific category is selected, ONLY send category_id
//   // Do NOT send state/city to avoid mixing location-based news
//   if (categoryFilter && categoryFilter !== 'all') {
//     const catId = getCategoryId(categoryFilter);
//     if (catId) {
//       params.category_id = catId;
//     }
//   } else {
//     // Only on Home page (no category selected), add user's location preferences
//     // Add state filter if provided (from user signup)
//     if (userState) {
//       params.state = userState;
//     }

//     // Add city filter if provided (from user signup)
//     if (userCity) {
//       params.city = userCity;
//     }
//   }

//   // Debug logging
//   console.log('API Request params:', params);

//   const { data } = await apiClient.get('/news', {
//     params,
//     headers: {
//       Authorization: token,
//     },
//   });

//   const rawItems = Array.isArray(data?.news) ? data.news : [];

//   // Normalize items to match UI expectations
//   const items = rawItems.map(item => ({
//     ...item,
//     title: item.clean_title || item.original_title || item.title,
//     description: stripHtml(item.ai_description || item.description || item.original_description),
//     ai_summary: stripHtml(item.ai_description || item.description),
//     // Construct category object if missing
//     category: item.category || {
//       name: (item.category_id && API_CATEGORIES[item.category_id - 1])
//         ? API_CATEGORIES[item.category_id - 1]
//         : 'News'
//     },
//     image_url: item.image_url || defaultNewsImage,
//     pub_date: item.pub_date || item.created_at
//   }));

//   const totalAvailable = Number.isFinite(Number(data?.total))
//     ? Number(data?.total)
//     : Number.isFinite(Number(data?.count))
//       ? Number(data?.count)
//       : undefined;

//   const resolvedPage = Number.isFinite(Number(pageParam)) ? Number(pageParam) : 0;
//   const consumedItems = (resolvedPage + 1) * PAGE_SIZE;

//   const hasMore =
//     items.length === PAGE_SIZE &&
//     (totalAvailable != null ? consumedItems < totalAvailable : true);

//   return {
//     items,
//     total: totalAvailable,
//     hasMore,
//   };
// };

// const parseTimestamp = (value) => {
//   if (!value) {
//     return null;
//   }
//   if (typeof value === 'number') {
//     if (value > 1e12) {
//       return value;
//     }
//     if (value > 1e9) {
//       return value * 1000;
//     }
//   }
//   if (typeof value === 'string') {
//     const trimmed = value.trim();
//     if (!trimmed) {
//       return null;
//     }
//     const numeric = Number(trimmed);
//     if (!Number.isNaN(numeric)) {
//       if (numeric > 1e12) {
//         return numeric;
//       }
//       if (numeric > 1e9) {
//         return numeric * 1000;
//       }
//     }
//     const parsed = new Date(trimmed);
//     const ms = parsed.getTime();
//     return Number.isNaN(ms) ? null : ms;
//   }
//   const parsed = new Date(value);
//   const ms = parsed.getTime();
//   return Number.isNaN(ms) ? null : ms;
// };

// const formatRelativeTime = (value) => {
//   const timestamp =
//     typeof value === 'number' && Number.isFinite(value) ? value : parseTimestamp(value);
//   if (!timestamp) {
//     return 'Just now';
//   }

//   const now = Date.now();
//   const diffInMinutes = Math.max(0, Math.floor((now - timestamp) / (1000 * 60)));

//   if (diffInMinutes < 1) {
//     return 'Just now';
//   }
//   if (diffInMinutes < 60) {
//     return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
//   }

//   const diffInHours = Math.floor(diffInMinutes / 60);
//   if (diffInHours < 24) {
//     return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`;
//   }

//   const diffInDays = Math.floor(diffInHours / 24);
//   if (diffInDays < 7) {
//     return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
//   }

//   const targetDate = new Date(timestamp);
//   if (Number.isNaN(targetDate.getTime())) {
//     return 'Just now';
//   }

//   return targetDate.toLocaleDateString('en-US', {
//     month: 'short',
//     day: 'numeric',
//   });
// };

// const publishFieldCandidates = [
//   'pub_date',
//   'pubDate',
//   'published_at',
//   'publishedAt',
//   'published_on',
//   'publishedOn',
//   'created_at',
//   'createdAt',
//   'updated_at',
//   'updatedAt',
//   'news_date',
//   'newsDate',
//   'date',
//   'timestamp',
// ];

// const getPublishTimestamp = (item) => {
//   if (!item || typeof item !== 'object') {
//     return 0;
//   }

//   const timestamps = publishFieldCandidates
//     .map((field) => parseTimestamp(item[field]))
//     .filter((value) => typeof value === 'number' && Number.isFinite(value));

//   if (timestamps.length === 0) {
//     return 0;
//   }

//   return Math.max(...timestamps);
// };

// const getMinutesSincePublished = (item) => {
//   const timestamp = getPublishTimestamp(item);
//   if (!timestamp) {
//     return Number.POSITIVE_INFINITY;
//   }
//   const diffMs = Date.now() - timestamp;
//   if (diffMs < 0) {
//     return 0;
//   }
//   return Math.floor(diffMs / (1000 * 60));
// };

// const formatLiveBadge = (minutesAgo) => {
//   if (!Number.isFinite(minutesAgo) || minutesAgo <= 0) {
//     return 'Just now';
//   }

//   if (minutesAgo < 60) {
//     return `${minutesAgo} min${minutesAgo === 1 ? '' : 's'} ago`;
//   }

//   const hours = Math.floor(minutesAgo / 60);
//   if (hours < 24) {
//     return `${hours} hour${hours === 1 ? '' : 's'} ago`;
//   }

//   const days = Math.floor(hours / 24);
//   if (days < 7) {
//     return `${days} day${days === 1 ? '' : 's'} ago`;
//   }

//   const weeks = Math.floor(days / 7);
//   if (weeks < 5) {
//     return `${weeks} week${weeks === 1 ? '' : 's'} ago`;
//   }

//   const months = Math.floor(days / 30);
//   if (months < 12) {
//     return `${months} month${months === 1 ? '' : 's'} ago`;
//   }

//   const years = Math.floor(days / 365);
//   return `${years} year${years === 1 ? '' : 's'} ago`;
// };

// const socialLinks = [
//   { alt: 'Instagram', icon: instagramIcon },
//   { alt: 'Facebook', icon: facebookIcon },
//   { alt: 'X', icon: twitterIcon },
//   { alt: 'Telegram', icon: telegramIcon },
//   { alt: 'WhatsApp', icon: whatsappIcon },
// ];

// const adsInventory = [{ id: 'ad-placeholder' }];

// const SkeletonCard = () => (
//   <div className="animate-pulse rounded-[28px] border border-white/5 bg-[#0A0A0A] p-6 shadow-[0_35px_80px_rgba(0,0,0,0.45)]">
//     <div className="mb-4 h-4 w-32 rounded-full bg-white/10" />
//     <div className="mb-3 h-6 w-3/4 rounded-full bg-white/15" />
//     <div className="mb-2 h-4 w-full rounded-full bg-white/10" />
//     <div className="mb-6 h-4 w-5/6 rounded-full bg-white/10" />
//     <div className="flex flex-col gap-4 lg:flex-row">
//       <div className="flex-1 space-y-3">
//         <div className="h-4 w-24 rounded-full bg-white/10" />
//         <div className="h-4 w-40 rounded-full bg-white/10" />
//         <div className="h-4 w-32 rounded-full bg-white/10" />
//       </div>
//       <div className="h-40 w-full rounded-2xl bg-white/5 lg:w-[260px]" />
//     </div>
//   </div>
// );

// const NewsCard = ({ item }) => {
//   const navigate = useNavigate();

//   // Check if this news item has audio playing from sessionStorage
//   const audioStateKey = `audio_${item.id}`;
//   const savedAudioState = sessionStorage.getItem(audioStateKey);

//   const [isLoadingAudio, setIsLoadingAudio] = React.useState(false);
//   const [isPlayingAudio, setIsPlayingAudio] = React.useState(savedAudioState === 'playing');
//   const [isAudioActive, setIsAudioActive] = React.useState(!!savedAudioState); // Check if audio session exists

//   const audioRef = React.useRef(null);
//   const welcomeAudioRef = React.useRef(null);
//   const newsAudioUrlRef = React.useRef(null); // Store news audio URL for later

//   const summary = item.ai_summary || item.description;
//   const category = item.category?.name || 'Top News';
//   const publishTime = formatRelativeTime(getPublishTimestamp(item));
//   const imageSrc = item.image_url || inaiLogo;

//   // Get channel name and logo from API (they come directly in item object)
//   const channelNameRaw = item.channel_name || '';

//   // Remove domain extensions (.com, .co.in, .org, .net, etc.)
//   const sourceName = channelNameRaw
//     .replace(/\.(com|co\.in|org|net|in|io|tv)$/i, '')
//     .trim();

//   // Get location: if city exists, show city; otherwise show state
//   const locationName = item.city?.name || item.state?.name || null;

//   // Use default logo always
//   const sourceLogo = defaultLogo;

//   // Restore audio state on component mount
//   React.useEffect(() => {
//     const savedAudioUrl = sessionStorage.getItem(`${audioStateKey}_url`);
//     const savedCurrentTime = sessionStorage.getItem(`${audioStateKey}_time`);

//     if (savedAudioUrl && (savedAudioState === 'playing' || savedAudioState === 'paused')) {
//       console.log('🔄 Restoring audio state:', savedAudioState);

//       setIsAudioActive(true);

//       // Create audio element with saved URL

//       audioRef.current = new Audio(savedAudioUrl);

//       // Set up event listeners
//       audioRef.current.onended = () => {
//         console.log('🏁 Audio ended');
//         setIsPlayingAudio(false);
//         sessionStorage.removeItem(audioStateKey);
//         sessionStorage.removeItem(`${audioStateKey}_url`);
//         sessionStorage.removeItem(`${audioStateKey}_time`);
//       };

//       audioRef.current.onerror = (e) => {
//         console.error('❌ Audio error:', e);
//         setIsPlayingAudio(false);
//         sessionStorage.removeItem(audioStateKey);
//         sessionStorage.removeItem(`${audioStateKey}_url`);
//         sessionStorage.removeItem(`${audioStateKey}_time`);
//       };

//       // Restore playback position
//       if (savedCurrentTime) {
//         audioRef.current.currentTime = parseFloat(savedCurrentTime);
//       }

//       // ALWAYS pause when returning from detail page
//       // User can click Resume to continue
//       console.log('⏸️ Pausing audio on return from detail page');
//       setIsPlayingAudio(false);
//       sessionStorage.setItem(audioStateKey, 'paused');
//     }
//   }, []); // Run only on mount

//   const handleClick = () => {
//     // Save audio state and position WITHOUT pausing
//     // Audio will continue playing in background
//     if (audioRef.current && audioRef.current.src) {
//       const currentState = isPlayingAudio ? 'playing' : 'paused';
//       sessionStorage.setItem(audioStateKey, currentState);
//       sessionStorage.setItem(`${audioStateKey}_url`, audioRef.current.src);
//       sessionStorage.setItem(`${audioStateKey}_time`, audioRef.current.currentTime.toString());
//     }
//     navigate('/news-detail', { state: { newsItem: item } });
//   };

//   // Helper function to generate welcome audio
//   const generateWelcomeAudio = async () => {
//     try {
//       console.log('🎙️ Generating welcome message...');
//       const welcomeResponse = await fetch(`${API_BASE_URL}/audio/speak`, {
//         method: 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//       });

//       if (welcomeResponse.ok) {
//         const welcomeData = await welcomeResponse.json();
//         if (welcomeData.audio_url) {
//           const welcomeUrl = `${API_BASE_URL}${welcomeData.audio_url}`;
//           console.log('✅ Welcome audio URL:', welcomeUrl);
//           return welcomeUrl;
//         }
//       }
//     } catch (error) {
//       console.warn('⚠️ Welcome audio generation failed:', error);
//     }
//     return null;
//   };

//   const stopAudio = (e) => {
//     e.stopPropagation();
//     console.log('🛑 Stopping audio');
//     if (audioRef.current) {
//       audioRef.current.pause();
//       audioRef.current.currentTime = 0;
//     }
//     setIsPlayingAudio(false);
//     setIsAudioActive(false);
//     sessionStorage.removeItem(audioStateKey);
//     sessionStorage.removeItem(`${audioStateKey}_url`);
//     sessionStorage.removeItem(`${audioStateKey}_time`);
//   };

//   const handleAudioClick = async (e) => {
//     e.stopPropagation();

//     // If we're starting new audio (from idle state), set active
//     if (!isAudioActive && !isPlayingAudio) {
//       setIsAudioActive(true);
//     }


//     console.log('🎯 Audio button clicked');
//     console.log('Current state - isPlaying:', isPlayingAudio, 'isLoading:', isLoadingAudio);

//     // If audio exists and is playing, pause it (don't reset currentTime)
//     if (isPlayingAudio && audioRef.current) {
//       console.log('⏸️ Pausing audio');
//       audioRef.current.pause();
//       setIsPlayingAudio(false);
//       sessionStorage.setItem(audioStateKey, 'paused'); // Save paused state
//       sessionStorage.setItem(`${audioStateKey}_url`, audioRef.current.src);
//       sessionStorage.setItem(`${audioStateKey}_time`, audioRef.current.currentTime.toString());
//       return;
//     }

//     // If audio exists but is paused, resume it
//     if (!isPlayingAudio && audioRef.current && audioRef.current.src) {
//       console.log('▶️ Resuming audio from:', audioRef.current.currentTime);
//       try {
//         await audioRef.current.play();
//         setIsPlayingAudio(true);
//         sessionStorage.setItem(audioStateKey, 'playing'); // Save playing state
//         sessionStorage.setItem(`${audioStateKey}_url`, audioRef.current.src);
//         sessionStorage.setItem(`${audioStateKey}_time`, audioRef.current.currentTime.toString());
//         console.log('🎶 Audio resumed!');
//         return;
//       } catch (error) {
//         console.error('❌ Resume error:', error);
//       }
//     }

//     // Otherwise, load new audio

//     setIsLoadingAudio(true);
//     console.log('⏳ Loading new audio...');

//     try {
//       // First, try to generate welcome audio
//       const welcomeUrl = await generateWelcomeAudio();

//       console.log('🎵 Generating news audio for:', item.title);
//       console.log('API URL:', `${API_BASE_URL}/audio/speak`);

//       const response = await fetch(`${API_BASE_URL}/audio/speak`, {
//         method: 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify({
//           news_id: item.id,
//           title: item.title,
//           description: item.description || item.ai_summary || summary
//         }),
//       });

//       console.log('📡 Response status:', response.status);

//       if (!response.ok) {
//         throw new Error(`Audio API failed: ${response.status}`);
//       }

//       const data = await response.json();
//       console.log('✅ Full API response:', JSON.stringify(data, null, 2));

//       // API returns audio_url in response
//       if (data.audio_url) {
//         const audioUrl = `${API_BASE_URL}${data.audio_url}`;
//         console.log('🔊 Full audio URL:', audioUrl);

//         if (!audioRef.current) {
//           console.log('🆕 Creating new Audio element');
//           audioRef.current = new Audio();

//           audioRef.current.onloadeddata = () => {
//             console.log('✅ Audio loaded successfully');
//           };

//           audioRef.current.oncanplay = () => {
//             console.log('✅ Audio can play');
//           };

//           audioRef.current.onplay = () => {
//             console.log('▶️ Audio started playing');
//           };

//           audioRef.current.onpause = () => {
//             console.log('⏸️ Audio paused');
//           };

//           audioRef.current.onended = () => {
//             console.log('🏁 Audio ended');
//             setIsPlayingAudio(false);
//             sessionStorage.removeItem(audioStateKey); // Clear state when audio ends
//           };

//           audioRef.current.onerror = (e) => {
//             console.error('❌ Audio error event:', e);
//             console.error('Error code:', audioRef.current.error?.code);
//             console.error('Error message:', audioRef.current.error?.message);
//             console.error('Failed URL:', audioUrl);
//             setIsPlayingAudio(false);
//             sessionStorage.removeItem(audioStateKey); // Clear state on error
//             setIsLoadingAudio(false);
//             alert('Audio play કરવામાં સમસ્યા આવી. Console check કરો.');
//           };
//         }

//         console.log('📝 Setting news audio src:', audioUrl);
//         newsAudioUrlRef.current = audioUrl; // Store news URL

//         // Play audio - with or without welcome
//         console.log('▶️ Attempting to play...');
//         try {
//           if (welcomeUrl) {
//             // Play welcome first, then news
//             console.log('🎙️ Playing welcome message first...');
//             welcomeAudioRef.current = new Audio(welcomeUrl);

//             welcomeAudioRef.current.onended = () => {
//               console.log('✅ Welcome ended, playing news...');
//               audioRef.current.src = audioUrl;
//               audioRef.current.play()
//                 .then(() => {
//                   console.log('🎶 News audio playing!');
//                 })
//                 .catch(err => console.error('❌ News play error:', err));
//             };

//             welcomeAudioRef.current.onerror = () => {
//               console.warn('⚠️ Welcome error, playing news directly');
//               audioRef.current.src = audioUrl;
//               audioRef.current.play();
//             };

//             await welcomeAudioRef.current.play();
//             setIsPlayingAudio(true);
//             sessionStorage.setItem(audioStateKey, 'playing'); // Save playing state
//             sessionStorage.setItem(`${audioStateKey}_url`, audioUrl); // Save URL
//             console.log('🎙️ Welcome message playing!');
//           } else {
//             // No welcome, play news directly
//             audioRef.current.src = audioUrl;
//             await audioRef.current.play();
//             setIsPlayingAudio(true);
//             sessionStorage.setItem(audioStateKey, 'playing'); // Save playing state
//             sessionStorage.setItem(`${audioStateKey}_url`, audioUrl); // Save URL
//             console.log('🎶 News audio playing successfully!');
//           }
//         } catch (playError) {
//           console.error('❌ Play error:', playError);
//           console.error('Error name:', playError.name);
//           console.error('Error message:', playError.message);
//           throw playError;
//         }
//       } else {
//         console.error('❌ No audio_url in response');
//         throw new Error('No audio URL in response');
//       }

//     } catch (error) {
//       console.error('❌ Failed to play audio:', error);
//       console.error('Error stack:', error.stack);
//       alert(`Audio error: ${error.message}`);
//     } finally {
//       setIsLoadingAudio(false);
//       console.log('✅ Loading complete');
//     }
//   };

//   return (
//     <article
//       onClick={handleClick}
//       className="group relative flex cursor-pointer flex-col overflow-hidden bg-transparent mb-8"
//     >
//       {/* 1. Header Text (Title & Summary) - Above Image */}
//       <div className="flex flex-col gap-2 px-1 mb-4">
//         <h2 className="text-xl font-bold leading-tight text-black dark:text-white line-clamp-2 md:text-2xl">
//           {item.title}
//         </h2>
//         <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
//           {summary}
//         </p>
//       </div>

//       {/* 2. Main Image Container */}
//       <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl md:aspect-[16/9] shadow-lg">
//         {/* Badge (Top Left) */}
//         <div className="absolute left-4 top-4 z-20">
//           <span className="inline-flex items-center rounded-full bg-white px-4 py-1.5 text-xs font-bold text-black shadow-sm">
//             {category}
//           </span>
//         </div>

//         {/* Image */}
//         <img
//           src={imageSrc}
//           alt={item.title}
//           loading="lazy"
//           className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
//           onError={(event) => {
//             event.currentTarget.onerror = null;
//             event.currentTarget.src = defaultNewsImage;
//           }}
//         />

//         {/* Content Overlay (Bottom Gradient) - Light Background */}
//         <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-white/95 via-white/60 to-transparent pt-32 pb-6 px-5">
//           <div className="flex items-center justify-between">
//             {/* Source Info (Bottom Left) */}
//             <div className="flex items-center gap-3">
//               <div className="h-10 w-10 rounded-xl bg-black/10 backdrop-blur-md p-1 border border-black/10 flex items-center justify-center">
//                 <img src={sourceLogo} alt="Source" className="h-full w-full object-contain rounded-md" />
//               </div>
//               <div className="flex flex-col gap-0.5">
//                 <span className="text-sm font-bold text-black tracking-wide">{sourceName || 'Unknown Source'}</span>
//                 <span className="text-[11px] text-black/70 font-medium flex items-center gap-1.5">
//                   <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
//                     <circle cx="12" cy="12" r="10" />
//                     <path d="M12 6v6l4 2" />
//                   </svg>
//                   {publishTime}
//                 </span>
//               </div>
//             </div>

//             {/* Right Side Actions: Audio & Share */}
//             <div className="flex items-center gap-3">
//               {/* Audio Toggle (Mini) */}
//               <button
//                 onClick={handleAudioClick}
//                 className={`h-10 w-10 rounded-full backdrop-blur-md border flex items-center justify-center transition active:scale-95 ${isPlayingAudio ? 'bg-green-500 text-white border-green-500' : 'bg-black/10 border-black/20 text-black hover:bg-black/20'}`}
//               >
//                 {isPlayingAudio ? (
//                   <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
//                 ) : (
//                   <img src={soundIcon} alt="Listen" className="w-4 h-4" />
//                 )}
//               </button>

//               {/* Share Button (Black Circle) */}
//               <button
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   // Share functionality would go here
//                   if (navigator.share) {
//                     navigator.share({
//                       title: item.title,
//                       text: summary,
//                       url: window.location.href
//                     }).catch(() => { });
//                   }
//                 }}
//                 className="h-10 w-10 rounded-full bg-black flex items-center justify-center text-white shadow-lg transition hover:scale-105 active:scale-95"
//               >
//                 <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
//                   <circle cx="18" cy="5" r="3"></circle>
//                   <circle cx="6" cy="12" r="3"></circle>
//                   <circle cx="18" cy="19" r="3"></circle>
//                   <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
//                   <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
//                 </svg>
//               </button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </article>
//   );
// };


// const TopNewsContent = ({
//   showGlobalChrome = true,
//   scrollContainerClassName = '',
//   categoryFilter = null,
//   pageTitle = 'Top News',
//   cityFilter = null,
//   cardLayout = 'vertical'
// }) => {
//   const navigate = useNavigate();
//   const token = useMemo(() => getAuthToken(), []);
//   const loaderRef = useRef(null);
//   const [hasUserInitiatedScroll, setHasUserInitiatedScroll] = useState(false);
//   const [relativeNow, setRelativeNow] = useState(Date.now());
//   const [lastRefreshTimestamp, setLastRefreshTimestamp] = useState(null);
//   const [isChatOpen, setIsChatOpen] = useState(false);
//   const [chatMessage, setChatMessage] = useState('');
//   const [chatMessages, setChatMessages] = useState([
//     {
//       type: 'bot',
//       text: 'Type a topic and get the latest updates.......'
//     }
//   ]);
//   const [isChatLoading, setIsChatLoading] = useState(false);
//   const [isLoadingCategory, setIsLoadingCategory] = useState(() => {
//     // Check if initial load was already completed in this session
//     return !sessionStorage.getItem('newsInitialLoadCompleted');
//   });
//   const chatMessagesEndRef = useRef(null);

//   // Profile State
//   const [showProfileMenu, setShowProfileMenu] = useState(false);
//   const [isProfileDetailsOpen, setIsProfileDetailsOpen] = useState(false);
//   const [isSettingsOpen, setIsSettingsOpen] = useState(false);
//   const [profileDetails, setProfileDetails] = useState(null);
//   const { theme: selectedTheme, setTheme: setSelectedTheme } = useTheme();
//   const [selectedLanguage, setSelectedLanguage] = useState('English');

//   // Auth State
//   const isAuthenticated = useMemo(() => {
//     return !!(localStorage.getItem('authToken') || profileDetails);
//   }, [profileDetails]);

//   // Load profile from local storage on mount
//   useEffect(() => {
//     const storedUser = localStorage.getItem('userData');
//     if (storedUser) {
//       try {
//         setProfileDetails(JSON.parse(storedUser));
//       } catch (e) {
//         console.error("Error parsing user data", e);
//       }
//     }
//     const storedDetails = localStorage.getItem('profileDetails');
//     if (storedDetails) {
//       try {
//         const parsed = JSON.parse(storedDetails);
//         setProfileDetails(prev => ({ ...prev, ...parsed }));
//       } catch (e) {
//         console.error("Error parsing profile details", e);
//       }
//     }
//   }, []);

//   const handleProfileButtonClick = (e) => {
//     if (e) {
//       e.preventDefault();
//       e.stopPropagation();
//     }
//     if (!isAuthenticated) {
//       navigate('/signin');
//       return;
//     }
//     setShowProfileMenu(prev => !prev);
//   };

//   const handleProfileDetailsToggle = () => {
//     setIsProfileDetailsOpen((prev) => !prev);
//     if (isSettingsOpen) setIsSettingsOpen(false);
//   };

//   const handleSettingsToggle = () => {
//     setIsSettingsOpen((prev) => !prev);
//     if (isProfileDetailsOpen) setIsProfileDetailsOpen(false);
//   };

//   const handleLogout = () => {
//     localStorage.removeItem('authToken');
//     localStorage.removeItem('userData');
//     localStorage.removeItem('profileDetails');
//     setProfileDetails(null);
//     setShowProfileMenu(false);
//     navigate('/signin');
//   };
//   // Scroll to bottom of chat when new messages arrive
//   useEffect(() => {
//     if (chatMessagesEndRef.current) {
//       chatMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
//     }
//   }, [chatMessages]);

//   // Handle chatbot message send
//   const handleSendChatMessage = async () => {
//     if (!chatMessage.trim() || isChatLoading) return;

//     const userMessage = chatMessage.trim();
//     setChatMessage('');

//     // Add user message to chat
//     setChatMessages(prev => [...prev, { type: 'user', text: userMessage }]);
//     setIsChatLoading(true);

//     try {
//       console.log('🤖 Sending message to chatbot:', userMessage);

//       // Use full lowercase language name as per user cURL example (e.g., 'english')
//       const apiLanguage = selectedLanguage ? selectedLanguage.toLowerCase() : 'english';
//       console.log(`🌐 Language sent: ${apiLanguage}`);

//       const response = await fetch(`${API_BASE_URL}/chatbot/ask`, {
//         method: 'POST',
//         headers: {
//           'Authorization': 'application/json',
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify({
//           question: userMessage,
//           language: apiLanguage
//         }),
//       });

//       console.log('📡 Chatbot response status:', response.status);

//       if (!response.ok) {
//         throw new Error(`Chatbot API failed: ${response.status}`);
//       }

//       const data = await response.json();
//       console.log('✅ Chatbot Full Response:', JSON.stringify(data, null, 2));

//       // Check if response has news_articles array
//       const firstArticle = data.news_articles && data.news_articles.length > 0 ? data.news_articles[0] : null;

//       // Add bot response to chat
//       // Support multiple response formats (answer/summary/text)
//       const botResponse = data.answer || data.summary || data.text || data.response || 'Sorry, I could not process your request.';

//       // Extract news card data - prioritize news_articles if available
//       let imageUrl = null;
//       let title = null;
//       let link = null;

//       if (firstArticle) {
//         // Extract from news_articles[0]
//         title = firstArticle.title || firstArticle.clean_title || firstArticle.original_title;
//         imageUrl = firstArticle.image || firstArticle.image_url || firstArticle.img;
//         link = firstArticle.link || firstArticle.url || firstArticle.source_url;
//       } else {
//         // Fallback to top-level fields
//         title = data.title || data.headline;
//         imageUrl = data.image || data.image_url || data.img;
//         link = data.link || data.url || data.source_url || data.source;
//       }

//       // Handle relative URLs
//       if (imageUrl && imageUrl.startsWith('/')) {
//         imageUrl = `${API_BASE_URL}${imageUrl}`;
//       }

//       console.log('📊 Parsed Data:');
//       console.log('  - Using news_articles:', firstArticle ? 'YES' : 'NO');
//       console.log('  - Title:', title || 'NOT FOUND');
//       console.log('  - Image URL:', imageUrl || 'NOT FOUND');
//       console.log('  - Link:', link || 'NOT FOUND');
//       console.log('  - Text:', botResponse);

//       const newsData = {
//         type: 'bot',
//         text: botResponse,
//         title: title,
//         image: imageUrl,
//         link: link,
//         category: data.category || (firstArticle && firstArticle.category)
//       };

//       console.log('💬 Message Object Created:', newsData);
//       setChatMessages(prev => [...prev, newsData]);

//     } catch (error) {
//       console.error('❌ Chatbot error:', error);
//       let errorMessage = 'Sorry, I encountered an error. Please try again.';

//       if (error.message.includes('Failed to fetch')) {
//         errorMessage = 'Network error: Unable to connect to the server. Please check your internet connection or if the server is running.';
//       } else if (error.message.includes('Chatbot API failed')) {
//         errorMessage = `Server Error: ${error.message}`;
//       }

//       setChatMessages(prev => [
//         ...prev,
//         { type: 'bot', text: errorMessage }
//       ]);
//     } finally {
//       setIsChatLoading(false);
//     }
//   };

//   // Handle Enter key press in chat input
//   const handleChatKeyPress = (e) => {
//     if (e.key === 'Enter' && !e.shiftKey) {
//       e.preventDefault();
//       handleSendChatMessage();
//     }
//   };

//   // Disable background scroll when chat is open
//   useEffect(() => {
//     if (isChatOpen) {
//       // Save current scroll position
//       const scrollY = window.scrollY;

//       // Disable scroll
//       document.body.style.overflow = 'hidden';
//       document.body.style.position = 'fixed';
//       document.body.style.top = `-${scrollY}px`;
//       document.body.style.width = '100%';

//       return () => {
//         // Re-enable scroll and restore position
//         document.body.style.overflow = '';
//         document.body.style.position = '';
//         document.body.style.top = '';
//         document.body.style.width = '';
//         window.scrollTo(0, scrollY);
//       };
//     }
//   }, [isChatOpen]);

//   useEffect(() => {
//     if (!token) {
//       navigate('/signin', { replace: true });
//     }
//   }, [navigate, token]);

//   // Get user's state and city from localStorage
//   const userProfile = useMemo(() => {
//     try {
//       const storedUser = localStorage.getItem('userData') || localStorage.getItem('profileDetails');
//       if (storedUser) {
//         const parsedUser = JSON.parse(storedUser);
//         return {
//           state: parsedUser?.state || null,
//           city: parsedUser?.city || null,
//         };
//       }
//     } catch (error) {
//       console.error('Failed to parse user profile:', error);
//     }
//     return { state: null, city: null };
//   }, []);

//   // Log user profile on mount
//   useEffect(() => {
//     if (userProfile.state || userProfile.city) {
//       console.log('📍 User Location Preferences:');
//       console.log('   State:', userProfile.state || 'Not set');
//       console.log('   City:', userProfile.city || 'Not set');
//       console.log('   News will be filtered based on these preferences');
//     } else {
//       console.log('📍 No location preferences set - showing all news');
//     }
//   }, [userProfile]);

//   const {
//     data,
//     error,
//     isError,
//     isLoading,
//     fetchNextPage,
//     hasNextPage,
//     isFetchingNextPage,
//     refetch,
//   } = useInfiniteQuery({
//     queryKey: ['news-feed', token, categoryFilter, userProfile.state, cityFilter || userProfile.city],
//     queryFn: ({ pageParam = 0 }) => fetchNewsPage({
//       pageParam,
//       token,
//       categoryFilter,
//       userState: userProfile.state,
//       userCity: cityFilter || userProfile.city  // Use cityFilter if provided, otherwise use profile city
//     }),
//     getNextPageParam: (lastPage, pages) =>
//       lastPage?.hasMore ? pages.length : undefined,
//     enabled: Boolean(token),
//     staleTime: 1000 * 60,
//     gcTime: 1000 * 60 * 10,
//     refetchOnWindowFocus: false,
//     refetchInterval: token ? LIVE_REFRESH_INTERVAL_MS : false,
//     refetchIntervalInBackground: true,
//   });

//   // Add loading delay ONLY on initial load (first time or refresh)
//   useEffect(() => {
//     // Check if initial load was already completed in this session
//     const hasCompleted = sessionStorage.getItem('newsInitialLoadCompleted');

//     if (!hasCompleted) {
//       // First time in this session - show loading
//       setIsLoadingCategory(true);
//       const timer = setTimeout(() => {
//         setIsLoadingCategory(false);
//         sessionStorage.setItem('newsInitialLoadCompleted', 'true');
//       }, 2500); // 2.5 seconds loading time

//       return () => clearTimeout(timer);
//     } else {
//       // Already loaded in this session - no loading
//       setIsLoadingCategory(false);
//     }
//   }, [categoryFilter]); // Trigger when category changes

//   const newsItems = useMemo(() => {
//     const items = data?.pages.flatMap((page) => page.items) ?? [];

//     // Deduplicate items based on ID to prevent repeated cards
//     const uniqueItems = [];
//     const seenIds = new Set();

//     for (const item of items) {
//       if (item.id && !seenIds.has(item.id)) {
//         seenIds.add(item.id);
//         uniqueItems.push(item);
//       }
//     }

//     return uniqueItems.sort((a, b) => getPublishTimestamp(b) - getPublishTimestamp(a));
//   }, [data]);

//   const liveNews = useMemo(() => {
//     if (!newsItems.length) {
//       return [];
//     }
//     return newsItems
//       .map((item) => ({
//         item,
//         minutesAgo: getMinutesSincePublished(item),
//       }))
//       .filter(({ minutesAgo }) => Number.isFinite(minutesAgo) && minutesAgo <= 60)
//       .sort((a, b) => a.minutesAgo - b.minutesAgo)
//       .slice(0, 6);
//   }, [newsItems, relativeNow]);

//   const fallbackTopStories = useMemo(() => {
//     if (liveNews.length > 0) {
//       return [];
//     }
//     return newsItems
//       .slice(0, 6)
//       .map((item) => ({
//         item,
//         minutesAgo: getMinutesSincePublished(item),
//       }));
//   }, [liveNews.length, newsItems, relativeNow]);

//   useEffect(() => {
//     const tick = setInterval(() => {
//       setRelativeNow(Date.now());
//     }, RELATIVE_TIME_TICK_MS);
//     return () => clearInterval(tick);
//   }, []);

//   useEffect(() => {
//     if (data?.pages?.length) {
//       setLastRefreshTimestamp(Date.now());
//     }
//   }, [data]);

//   useEffect(() => {
//     const handleScroll = () => {
//       setHasUserInitiatedScroll(true);
//     };

//     window.addEventListener('scroll', handleScroll, { passive: true });
//     return () => window.removeEventListener('scroll', handleScroll);
//   }, []);

//   useEffect(() => {
//     const target = loaderRef.current;
//     if (!target || !hasNextPage || !hasUserInitiatedScroll) {
//       return undefined;
//     }

//     const observer = new IntersectionObserver(
//       (entries) => {
//         entries.forEach((entry) => {
//           if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
//             fetchNextPage();
//           }
//         });
//       },
//       { rootMargin: '260px' },
//     );

//     observer.observe(target);
//     return () => observer.disconnect();
//   }, [fetchNextPage, hasNextPage, hasUserInitiatedScroll, isFetchingNextPage]);

//   const formattedDate = useMemo(() => {
//     const formatter = new Intl.DateTimeFormat('en-US', {
//       weekday: 'long',
//       month: 'long',
//       day: 'numeric',
//       year: 'numeric',
//     });
//     return formatter.format(new Date());
//   }, []);

//   if (!token) {
//     return null;
//   }

//   const refreshLabel = lastRefreshTimestamp ? formatRelativeTime(lastRefreshTimestamp) : null;

//   const content = (
//     <main
//       className={`mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-6 md:gap-8 md:px-6 md:py-8 lg:flex-row lg:gap-10 lg:px-12 lg:py-10 xl:gap-12 xl:px-20 ${scrollContainerClassName}`}
//     >
//       <section className="flex-1 lg:max-w-[75%]">
//         <div className="flex flex-col gap-4 md:gap-6">
//           {(isLoading || isLoadingCategory) && <Loading />}


//           {/* LiveNewsRail only shows on Home page (null categoryFilter) or Top News category */}
//           {!isLoading && !isLoadingCategory && (!categoryFilter || categoryFilter === 'Top News' || categoryFilter === 'topnews') && (
//             <LiveNewsRail
//               entries={liveNews.length > 0 ? liveNews : fallbackTopStories}
//               heading={
//                 liveNews.length > 0
//                   ? 'Latest within the last hour'
//                   : "Today's freshest headlines"
//               }
//               description={
//                 liveNews.length > 0
//                   ? 'Stories updated in under 60 minutes appear here first.'
//                   : 'No live updates in the last hour, but here are the most recent stories.'
//               }
//               variant={liveNews.length > 0 ? 'live' : 'latest'}
//               refreshLabel={refreshLabel}
//             />
//           )}

//           {!isLoading && !isLoadingCategory && newsItems.length === 0 && !isError && (
//             <div className={`rounded-2xl border p-6 text-center text-sm md:rounded-[32px] md:p-10 md:text-base ${selectedTheme === 'light' ? 'border-black/10 bg-white/50 text-black/70' : 'border-white/10 bg-[#080808] text-white/70'}`}>
//               <p className={`mb-2 text-lg font-semibold ${selectedTheme === 'light' ? 'text-black' : 'text-white'}`}>No news found</p>
//               <p>No stories available for this category at the moment. Please check back later or try a different category.</p>
//             </div>
//           )}

//           {!isLoading && !isLoadingCategory && newsItems.map((item) => (
//             <React.Fragment key={item.id ?? item.title}>
//               {cardLayout === 'horizontal' ? (
//                 <HorizontalNewsCard item={item} />
//               ) : (
//                 <NewsCard item={item} />
//               )}
//               <div className="mx-auto w-[100%] py-0.5 md:py-1">
//                 <div className={`mx-auto mt-0.5 h-px w-[100%] ${selectedTheme === 'light' ? 'bg-black/20' : 'bg-white/20'}`} />
//               </div>
//             </React.Fragment>
//           ))}


//           {!isLoading && !isLoadingCategory && isError && (
//             <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-4 text-center text-xs text-red-200 md:rounded-[28px] md:p-6 md:text-sm">
//               <p>{error?.message || 'Unable to load news right now.'}</p>
//               <button
//                 type="button"
//                 onClick={() => refetch()}
//                 className="mt-3 rounded border border-white/30 px-4 py-1.5 text-xs font-semibold text-white transition hover:border-white/60 md:mt-4 md:px-5 md:py-2 md:text-sm"
//               >
//                 Retry loading
//               </button>
//             </div>
//           )}

//           <div ref={loaderRef} className="h-2 w-full" />

//           {isFetchingNextPage && (
//             <div className="flex items-center justify-center gap-2 py-4 text-xs text-white/70 md:gap-3 md:py-6 md:text-sm">
//               <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white md:h-5 md:w-5" />
//               Loading more stories...
//             </div>
//           )}

//           {!hasNextPage && newsItems.length > 0 && (
//             <div className="pb-4 text-center text-xs text-white/40 md:pb-6 md:text-sm">
//               You&apos;ve reached the end of today's briefings.
//             </div>
//           )}
//         </div>
//       </section>



//       {/* Sidebar - Hidden on mobile, shown on lg+ */}
//       <aside className="hidden w-full lg:block lg:max-w-[25%]">
//         <div className="sticky top-0 flex flex-col gap-6">
//           {adsInventory.map((ad) => (
//             <div key={ad.id} className="flex items-center justify-center">
//               <div className={`h-[800px] w-full max-w-[300px] opacity-100 lg:h-[1000px] xl:h-[1200px] xl:max-w-[400px] ${selectedTheme === 'light' ? 'bg-[#FFFFFF]' : 'bg-[#1C1C1C]'}`} />
//             </div>
//           ))}
//         </div>
//       </aside>

//       {showGlobalChrome && (
//         <>
//           {/* Floating Comment Icon - Right Side (Global) */}
//           <button
//             type="button"
//             onClick={() => setIsChatOpen(true)}
//             className="fixed right-2 bottom-20 z-50 flex h-12 w-12 items-center justify-center rounded-full border border-[rgba(64,65,66,1)] shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition-all hover:scale-110 hover:border-white hover:shadow-[0_12px_48px_rgba(0,0,0,0.6)] xl:right-5 xl:h-14 xl:w-14"
//             style={{ background: 'linear-gradient(180deg, #050505 0%, #15191D 100%)' }}
//             aria-label="Comments"
//           >
//             <img
//               src={msgIcon}
//               alt="Message"
//               className="h-6 w-6 xl:h-7 xl:w-7"
//             />
//           </button>

//           {/* Chat Modal (Global) */}
//           {isChatOpen && (
//             <>
//               {/* Blur Overlay */}
//               <div
//                 className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm opacity-93"
//                 onClick={() => setIsChatOpen(false)}
//               />

//               <div
//                 className="fixed right-5 bottom-20 z-[70] w-[400px] rounded-3xl border border-[#404142] shadow-[0_20px_60px_rgba(0,0,0,0.8)]"
//                 style={{
//                   background: 'linear-gradient(180deg, #050505 0%, #15191D 100%)',
//                   height: '524px'
//                 }}
//               >
//                 {/* Header */}
//                 <div className="flex items-center justify-between rounded-t-3xl border-b border-white/10 bg-white/10 px-6 py-4">
//                   <div className="flex items-center gap-3">
//                     <div className="flex h-10 w-10 items-center justify-center">
//                       <img src={aiIcon} alt="AI" className="h-8 w-8" />
//                     </div>
//                     <div>
//                       <h3
//                         className="font-semibold text-white"
//                         style={{
//                           fontFamily: 'Bricolage Grotesque, sans-serif',
//                           fontWeight: 600,
//                           fontSize: '22px',
//                           lineHeight: '100%',
//                           letterSpacing: '0%'
//                         }}
//                       >NewsHub AI</h3>
//                       <p className="text-xs text-white/60">Ask me about news</p>
//                     </div>
//                   </div>
//                   <button
//                     type="button"
//                     onClick={() => setIsChatOpen(false)}
//                     className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
//                   >
//                     <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
//                       <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
//                     </svg>
//                   </button>
//                 </div>

//                 {/* Chat Messages Area */}
//                 <div className="h-[376px] overflow-y-auto p-6">
//                   {chatMessages.map((msg, index) => (
//                     <div key={index} className={`mb-4 ${msg.type === 'user' ? 'text-right' : ''}`}>
//                       <div className={`inline-block text-left rounded-2xl overflow-hidden ${msg.type === 'user'
//                         ? 'bg-blue-500/20 border border-blue-500/30 px-4 py-3'
//                         : msg.image ? 'bg-[#15191D] border border-white/10 p-0 max-w-[280px]' : 'bg-white/10 px-4 py-3 max-w-[85%]'
//                         }`}>

//                         {msg.image ? (
//                           <div className="flex flex-col">
//                             {msg.title && (
//                               <div className="px-3 pt-3 pb-2">
//                                 <h4 className="text-white font-bold text-sm leading-snug text-left line-clamp-2">{msg.title}</h4>
//                               </div>
//                             )}

//                             <div className="relative w-full aspect-video mb-2 bg-black">
//                               <img
//                                 src={msg.image}
//                                 alt="News"
//                                 className="w-full h-full object-cover"
//                                 onError={(e) => {
//                                   console.warn('❌ Chatbot image failed to load:', msg.image);
//                                   e.target.onerror = null; // Prevent infinite loop
//                                   e.target.src = defaultNewsImage; // Fallback to default image
//                                 }}
//                               />
//                             </div>

//                             {msg.link && (
//                               <div className="px-3 flex justify-end mb-1">
//                                 <a href={msg.link} target="_blank" rel="noopener noreferrer" className="text-[#3ea6ff] text-[10px] hover:underline flex items-center gap-1">
//                                   View Source
//                                   <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
//                                     <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
//                                     <polyline points="15 3 21 3 21 9"></polyline>
//                                     <line x1="10" y1="14" x2="21" y2="3"></line>
//                                   </svg>
//                                 </a>
//                               </div>
//                             )}

//                             <div className="px-3 pb-3">
//                               <p
//                                 className="text-white/80 text-left"
//                                 style={{
//                                   fontFamily: 'Bricolage Grotesque, sans-serif',
//                                   fontWeight: 300,
//                                   fontSize: '13px',
//                                   lineHeight: '140%',
//                                   letterSpacing: '0%'
//                                 }}
//                               >
//                                 {msg.text}
//                               </p>
//                             </div>
//                           </div>
//                         ) : (
//                           <p
//                             className="text-white"
//                             style={{
//                               fontFamily: 'Bricolage Grotesque, sans-serif',
//                               fontWeight: 300,
//                               fontSize: '16px',
//                               lineHeight: '140%',
//                               letterSpacing: '0%'
//                             }}
//                           >
//                             {msg.text}
//                           </p>
//                         )}
//                       </div>
//                     </div>
//                   ))}

//                   {/* Loading indicator */}
//                   {isChatLoading && (
//                     <div className="mb-4">
//                       <div className="inline-block rounded-2xl bg-white/10 px-4 py-3">
//                         <div className="flex items-center gap-2">
//                           <div className="h-2 w-2 animate-bounce rounded-full bg-white/60" style={{ animationDelay: '0ms' }} />
//                           <div className="h-2 w-2 animate-bounce rounded-full bg-white/60" style={{ animationDelay: '150ms' }} />
//                           <div className="h-2 w-2 animate-bounce rounded-full bg-white/60" style={{ animationDelay: '300ms' }} />
//                         </div>
//                       </div>
//                     </div>
//                   )}

//                   {/* Scroll anchor */}
//                   <div ref={chatMessagesEndRef} />
//                 </div>

//                 {/* Input Area */}
//                 <div className="border-t border-white/10 p-4">
//                   <div className="flex items-center gap-3">
//                     {/* AI Icon */}
//                     <div className="flex h-12 w-12 shrink-0 items-center justify-center">
//                       <img src={aiIcon} alt="AI" className="h-10 w-10" />
//                     </div>

//                     {/* Input Field */}
//                     <input
//                       type="text"
//                       value={chatMessage}
//                       onChange={(e) => setChatMessage(e.target.value)}
//                       onKeyPress={handleChatKeyPress}
//                       placeholder="Type A Message"
//                       disabled={isChatLoading}
//                       className="flex-1 rounded-full bg-white/5 px-6 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none disabled:opacity-50"
//                     />

//                     {/* Send Button - Circular */}
//                     <button
//                       type="button"
//                       onClick={handleSendChatMessage}
//                       disabled={isChatLoading || !chatMessage.trim()}
//                       className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
//                       style={{ background: 'rgba(255, 255, 255, 0.05)' }}
//                     >
//                       {isChatLoading ? (
//                         <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
//                           <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
//                           <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
//                         </svg>
//                       ) : (
//                         <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
//                           <path d="M2.01 21L23 12L2.01 3L2 10L17 12L2 14L2.01 21Z" />
//                         </svg>
//                       )}
//                     </button>
//                   </div>
//                 </div>
//               </div>
//             </>
//           )}
//         </>
//       )}
//     </main>
//   );

//   if (!showGlobalChrome) {
//     return <div className={`${selectedTheme === 'light' ? 'bg-[#F5F5F5] text-black' : 'bg-[#050505] text-white'}`}>{content}</div>;
//   }

//   return (
//     <div className={`min-h-screen ${selectedTheme === 'light' ? 'bg-[#F5F5F5] text-black' : 'bg-[#050505] text-white'}`}>
//       <div className={`sticky top-0 z-30 border-b ${selectedTheme === 'light' ? 'border-black/10 bg-[#F5F5F5]/95' : 'border-white/10 bg-[#050505]/95'} backdrop-blur-xl`}>
//         {/* Top Bar - Hidden on mobile */}
//         <div className="hidden h-12 items-center justify-between px-4 md:flex md:px-8 lg:px-20 xl:px-[150px]">
//           <div className={`flex items-center gap-2 text-xs md:text-sm ${selectedTheme === 'light' ? 'text-black/70' : 'text-white/70'}`}>
//             <img src={worldIcon} alt="World clock" className="h-3 w-3 md:h-4 md:w-4" />
//             <span className="hidden md:inline">{formattedDate}</span>
//           </div>
//           <div className="flex items-center gap-0">
//             {socialLinks.map((item) => (
//               <span
//                 key={item.alt}
//                 className="flex h-7 w-7 items-center justify-center rounded-full border border-transparent transition hover:border-white/30 md:h-8 md:w-8"
//               >
//                 <img src={item.icon} alt={item.alt} className="h-3 w-3 object-contain md:h-4 md:w-4" />
//               </span>
//             ))}
//           </div>
//         </div>

//         {/* Main Navigation */}
//         <div className={`flex h-16 items-center justify-between border-t ${selectedTheme === 'light' ? 'border-black/10 bg-[#F5F5F5]/95' : 'border-white/10 bg-[#050505]/95'} px-4 md:h-20 md:px-8 lg:h-[90px] lg:px-20 xl:px-[150px]`}>
//           {/* Left Navigation */}
//           <div className={`flex items-center gap-2 text-xs md:gap-3 md:text-sm ${selectedTheme === 'light' ? 'text-black/80' : 'text-white/80'}`}>
//             <button
//               type="button"
//               className={`rounded-full border px-3 py-1.5 font-semibold transition md:px-4 md:py-2 ${selectedTheme === 'light' ? 'border-black/20 text-black hover:border-black/50' : 'border-white/20 text-white hover:border-white/50'}`}
//             >
//               Home
//             </button>
//             <button
//               type="button"
//               className={`rounded-full border border-transparent px-3 py-1.5 font-semibold transition md:px-4 md:py-2 ${selectedTheme === 'light' ? 'text-black/70 hover:border-black/30 hover:text-black' : 'text-white/70 hover:border-white/30 hover:text-white'}`}
//             >
//               Video
//             </button>
//           </div>

//           {/* Center Logo */}
//           <div className="flex items-center justify-center">
//             <img src={inaiLogo} alt="INAI News" className="h-8 object-contain md:h-10 lg:h-12" />
//           </div>

//           {/* Right Actions */}
//           <div className="flex items-center gap-2 md:gap-3">
//             <button
//               type="button"
//               className={`hidden rounded-full border px-3 py-1.5 text-xs font-semibold transition md:inline-block md:px-4 md:py-2 md:text-sm lg:px-5 ${selectedTheme === 'light' ? 'border-black/15 bg-black/5 text-black hover:border-black/50' : 'border-white/15 bg-white/5 text-white hover:border-white/50'}`}
//             >
//               Profile
//             </button>
//             <button
//               type="button"
//               onClick={() => navigate('/signin')}
//               className="rounded-full border border-white bg-white px-3 py-1.5 text-xs font-bold text-[#050505] transition hover:opacity-85 md:px-4 md:py-2 md:text-sm lg:px-5"
//             >
//               Logout
//             </button>
//           </div>
//         </div>
//       </div>

//       {content}

//       {/* Mobile/Tablet Profile Menu Popup (Centered Box Design) */}
//       {showProfileMenu && (
//         <div
//           className="fixed inset-0 z-[60] lg:hidden flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
//           onClick={() => setShowProfileMenu(false)}
//         >
//           <div
//             className="w-full max-w-[340px] bg-[#0a0a0a] rounded-[32px] border border-white/10 overflow-hidden shadow-2xl animate-scale-up"
//             onClick={(e) => e.stopPropagation()}
//             onMouseDown={(e) => e.stopPropagation()}
//             onTouchStart={(e) => e.stopPropagation()}
//           >
//             {isAuthenticated ? (
//               <>
//                 {/* Menu Items */}
//                 <div className="flex flex-col">
//                   {/* My Profile */}
//                   <div className="border-b border-white/5">
//                     <button
//                       onClick={handleProfileDetailsToggle}
//                       className={`w-full flex items-center justify-between p-5 bg-transparent transition-colors group ${isProfileDetailsOpen ? 'bg-white/5' : 'active:bg-white/5'}`}
//                     >
//                       <div className="flex items-center gap-4">
//                         <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/5">
//                           <img src={myProfileIcon} alt="Profile" className="w-5 h-5 opacity-80" />
//                         </div>
//                         <span className="text-[15px] font-semibold text-white tracking-wide">My profile</span>
//                       </div>
//                       <svg className={`w-5 h-5 text-white/50 transition-transform duration-300 ${isProfileDetailsOpen ? 'rotate-180 text-white' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
//                       </svg>
//                     </button>

//                     {/* Collapsible Profile Details */}
//                     <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isProfileDetailsOpen ? 'max-h-80 opacity-100' : 'max-h-0 opacity-0'}`}>
//                       <div className="bg-[#050505] px-6 py-6 space-y-5 border-t border-white/5 relative">
//                         {/* Decorative background gradient */}
//                         <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none -mr-10 -mt-10"></div>

//                         <div>
//                           <span className="text-[10px] uppercase font-bold text-white/30 tracking-[0.2em] mb-1.5 block">Email</span>
//                           <span className="text-sm font-semibold text-white/90 break-all">{profileDetails?.email || 'N/A'}</span>
//                         </div>
//                         <div>
//                           <span className="text-[10px] uppercase font-bold text-white/30 tracking-[0.2em] mb-1.5 block">Language</span>
//                           <span className="text-sm font-semibold text-white/90">{profileDetails?.language || 'English'}</span>
//                         </div>
//                         <div>
//                           <span className="text-[10px] uppercase font-bold text-white/30 tracking-[0.2em] mb-1.5 block">State</span>
//                           <span className="text-sm font-semibold text-white/90">{profileDetails?.state || 'Gujarat'}</span>
//                         </div>
//                         <div>
//                           <span className="text-[10px] uppercase font-bold text-white/30 tracking-[0.2em] mb-1.5 block">City</span>
//                           <span className="text-sm font-semibold text-white/90">{profileDetails?.city || 'Ahmedabad'}</span>
//                         </div>
//                       </div>
//                     </div>
//                   </div>

//                   {/* Settings */}
//                   <div className="border-b border-white/5">
//                     <button
//                       onClick={handleSettingsToggle}
//                       className={`w-full flex items-center justify-between p-5 bg-transparent transition-colors group ${isSettingsOpen ? 'bg-white/5' : 'active:bg-white/5'}`}
//                     >
//                       <div className="flex items-center gap-4">
//                         <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/5">
//                           <img src={settingsIcon} alt="Settings" className="w-5 h-5 opacity-80" />
//                         </div>
//                         <span className="text-[15px] font-semibold text-white tracking-wide">Settings</span>
//                       </div>
//                       <svg className={`w-5 h-5 text-white/50 transition-transform duration-300 ${isSettingsOpen ? 'rotate-180 text-white' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
//                       </svg>
//                     </button>

//                     {/* Collapsible Settings */}
//                     <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isSettingsOpen ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'}`}>
//                       <div className="bg-[#050505] px-6 py-6 space-y-6 border-t border-white/5">
//                         {/* Theme Toggle */}
//                         <div>
//                           <div className="flex items-center gap-3 mb-3">
//                             <img src={themeIcon} alt="Theme" className="w-4 h-4 opacity-50" />
//                             <span className="text-[11px] uppercase font-bold text-white/40 tracking-[0.1em]">Theme</span>
//                           </div>
//                           <div className="bg-[#141414] rounded-full p-1.5 flex items-center border border-white/5 h-10">
//                             <button
//                               onClick={() => setSelectedTheme('light')}
//                               className={`flex-1 h-full rounded-full text-xs font-bold transition-all flex items-center justify-center ${selectedTheme === 'light' ? 'bg-white text-black shadow-sm' : 'text-white/40 hover:text-white/70'}`}
//                             >
//                               Light
//                             </button>
//                             <button
//                               onClick={() => setSelectedTheme('dark')}
//                               className={`flex-1 h-full rounded-full text-xs font-bold transition-all flex items-center justify-center ${selectedTheme === 'dark' ? 'bg-white text-black shadow-sm' : 'text-white/40 hover:text-white/70'}`}
//                             >
//                               Dark
//                             </button>
//                           </div>
//                         </div>

//                         {/* Language */}
//                         <div>
//                           <div className="flex items-center gap-3 mb-3">
//                             <img src={languageIcon} alt="Language" className="w-4 h-4 opacity-50" />
//                             <span className="text-[11px] uppercase font-bold text-white/40 tracking-[0.1em]">Language</span>
//                           </div>
//                           <div className="bg-[#141414] rounded-full p-1.5 flex items-center border border-white/5 h-10">
//                             {['English', 'Gujarati', 'Hindi'].map((lang) => (
//                               <button
//                                 key={lang}
//                                 onClick={() => setSelectedLanguage(lang)}
//                                 className={`flex-1 h-full rounded-full text-[10px] font-bold transition-all flex items-center justify-center ${selectedLanguage === lang ? 'bg-white text-black shadow-sm' : 'text-white/40 hover:text-white/70'}`}
//                               >
//                                 {lang}
//                               </button>
//                             ))}
//                           </div>
//                         </div>
//                       </div>
//                     </div>
//                   </div>

//                   {/* Logout */}
//                   <div>
//                     <button
//                       onClick={handleLogout}
//                       className="w-full flex items-center gap-4 p-5 bg-transparent active:bg-red-500/5 transition-colors group"
//                     >
//                       <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20 group-hover:bg-red-500/20 transition-colors">
//                         <img src={logoutIcon} alt="Logout" className="w-5 h-5" style={{ filter: 'brightness(0) saturate(100%) invert(46%) sepia(35%) saturate(3069%) hue-rotate(333deg) brightness(101%) contrast(105%)' }} />
//                       </div>
//                       <span className="text-[15px] font-semibold text-[#FF5E5E]">Logout</span>
//                     </button>
//                   </div>
//                 </div>

//                 {/* Close Button removed - backdrop click is enough for box design, looks cleaner */}
//                 <div className="p-2 bg-[#050505] border-t border-white/5">
//                   <button
//                     onClick={() => setShowProfileMenu(false)}
//                     className="w-full py-3 rounded-2xl bg-[#141414] text-white/50 text-xs font-bold uppercase tracking-widest hover:bg-white/5 hover:text-white transition-colors"
//                   >
//                     Close
//                   </button>
//                 </div>
//               </>
//             ) : (
//               <div className="p-8 text-center bg-transparent">
//                 <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/10">
//                   <img src={userIcon} alt="Sign In" className="w-8 h-8 opacity-30 invert" />
//                 </div>
//                 <h2 className="text-lg font-bold text-white mb-1">Welcome</h2>
//                 <p className="text-white/40 mb-6 text-xs leading-relaxed max-w-[200px] mx-auto">Sign in to manage your profile and settings</p>
//                 <button
//                   onClick={() => navigate('/signin')}
//                   className="w-full py-3.5 rounded-full bg-white text-black text-sm font-bold hover:bg-gray-200 transition-colors shadow-lg shadow-white/5"
//                 >
//                   Sign In
//                 </button>
//                 <button
//                   onClick={() => setShowProfileMenu(false)}
//                   className="w-full mt-3 py-3 rounded-full text-white/40 text-xs font-bold tracking-wider hover:text-white transition-colors"
//                 >
//                   CLOSE
//                 </button>
//               </div>
//             )}
//           </div>
//         </div>
//       )}

//       <Navbar className="hidden" showTopBars={false} />
//     </div>
//   );
// };

// const TopNewsPage = () => (
//   <QueryClientProvider client={queryClient}>
//     <TopNewsContent />
//   </QueryClientProvider>
// );

// const HorizontalNewsCard = ({ item }) => {
//   const navigate = useNavigate();
//   const summary = item.ai_summary || item.description || 'Detailed report coming soon. Stay tuned for the latest verified update.';
//   const imageSrc = item.image_url || defaultNewsImage;
//   const sourceLogo = item.source_logo || defaultLogo;
//   const sourceName = item.source_name || 'Nation TV'; // Fallback
//   // Format published time (e.g., "25 minutes ago")
//   const publishTime = useMemo(() => {
//     if (!item.published_at) return 'Just now';
//     try {
//       const diffMs = Date.now() - new Date(item.published_at).getTime();
//       const diffMins = Math.floor(diffMs / 60000);
//       if (diffMins < 60) return `${diffMins} minutes ago`;
//       const diffHours = Math.floor(diffMins / 60);
//       return `${diffHours} hours ago`;
//     } catch {
//       return 'Just now';
//     }
//   }, [item.published_at]);

//   const category = item.category?.name || 'Top News';

//   const handleClick = () => {
//     navigate('/news-detail', { state: { newsItem: item } });
//   };

//   return (
//     <article
//       onClick={handleClick}
//       className="group relative flex w-full cursor-pointer items-stretch gap-4 overflow-hidden rounded-2xl bg-[#080808] p-3 transition-colors hover:bg-white/5"
//     >
//       {/* Left Data Content */}
//       <div className="flex flex-1 flex-col justify-between py-1">
//         <div className="space-y-2">
//           <h3 className="line-clamp-2 text-base font-bold leading-tight text-white md:text-lg">
//             {item.title}
//           </h3>
//           <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400 md:text-sm">
//             {summary}
//           </p>
//         </div>

//         <div className="mt-3 flex items-center gap-2">
//           <div className="flex h-5 w-5 items-center justify-center rounded bg-white text-black">
//             <img
//               src={sourceLogo}
//               alt={sourceName}
//               className="h-4 w-4 object-contain"
//               onError={(e) => { e.currentTarget.style.display = 'none'; }}
//             />
//           </div>
//           <div className="flex items-center gap-2 text-[10px] font-medium text-zinc-500">
//             <span className="text-zinc-300">{sourceName}</span>
//             <span className="h-0.5 w-0.5 rounded-full bg-zinc-600"></span>
//             <div className="flex items-center gap-1">
//               <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
//                 <circle cx="12" cy="12" r="10" />
//                 <polyline points="12 6 12 12 16 14" />
//               </svg>
//               <span>{publishTime}</span>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Right Image Content */}
//       <div className="relative h-[110px] w-[130px] shrink-0 overflow-hidden rounded-xl md:h-[130px] md:w-[160px]">
//         <img
//           src={imageSrc}
//           alt={item.title}
//           loading="lazy"
//           className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
//           onError={(event) => {
//             event.currentTarget.onerror = null;
//             event.currentTarget.src = defaultNewsImage;
//           }}
//         />
//         {/* Category Badge on Image */}
//         <div className="absolute left-2 top-2 z-10">
//           <span className="inline-flex items-center rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold text-black backdrop-blur-sm">
//             {category}
//           </span>
//         </div>
//       </div>
//     </article>
//   );
// };

// export const TopNewsEmbed = ({ scrollContainerClassName = '', categoryFilter = null, pageTitle = 'Top News', cityFilter = null, cardLayout = 'vertical' }) => (
//   <QueryClientProvider client={queryClient}>
//     <TopNewsContent
//       showGlobalChrome={false}
//       scrollContainerClassName={scrollContainerClassName}
//       categoryFilter={categoryFilter}
//       pageTitle={pageTitle}
//       cityFilter={cityFilter}
//       cardLayout={cardLayout}
//     />
//   </QueryClientProvider>
// );

// export default TopNewsPage;



import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
} from '@tanstack/react-query';

import Navbar from '../Navbar/Navbar';
import Loading from '../Loading/Loading';
import WeatherWidget from '../Weather/WeatherWidget';
import MarketsWidget from '../Markets/MarketsWidget';
import { useTheme } from '../../Context/ThemeContext';
import { getCategoryId, API_CATEGORIES, getLanguageId } from '../../Config/Categories';

import worldIcon from '../../assets/icons/World.svg';
import instagramIcon from '../../assets/icons/Instagram.svg';
import facebookIcon from '../../assets/icons/Facebook.svg';
import twitterIcon from '../../assets/icons/Twitter.svg';
import telegramIcon from '../../assets/icons/Telegram.svg';
import whatsappIcon from '../../assets/icons/Whatsapp.svg';
import inaiLogo from '../../assets/logo/Inai_logo.PNG';
import defaultNewsImage from '../../assets/images/Newspaper_logo.png';
import soundIcon from '../../assets/icons/Sound.svg';
import audioIcon from '../../assets/icons/Audio.svg';
import msgIcon from '../../assets/icons/Msg.svg';
import aiIcon from '../../assets/icons/AI.svg';
import homeIcon from '../../assets/icons/Home.svg';
import videoIcon from '../../assets/icons/Video.svg';
import userIcon from '../../assets/icons/User.svg';
import myProfileIcon from '../../assets/icons/My profile.svg';
import settingsIcon from '../../assets/icons/setting.svg';
import themeIcon from '../../assets/icons/Theme.svg';
import languageIcon from '../../assets/icons/Language.svg';
import logoutIcon from '../../assets/icons/Logout.svg';
import defaultLogo from '../../assets/icons/default_logo.svg';
import inaiLogoLight from '../../assets/images/Group_749.svg';
import StockChart from '../StockChart/StockChart';
import GoogleAd from '../GoogleAd';

import { API_BASE_URL, speakText } from '../../services/api';
const PAGE_SIZE = 30;
const LIVE_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000; // Effectively disabled (24 hours)
const RELATIVE_TIME_TICK_MS = 30 * 1000;
const queryClient = new QueryClient();

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
});

const getAuthToken = () => {
  try {
    const token = localStorage.getItem('authToken');
    if (token) {
      return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    }
  } catch {
    // Ignore storage access issues
  }
  return null; // Return null if no token found - user must login
};


const stripHtml = (html) => {
  if (!html) return '';
  let text = html.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  text = text.replace(/<[^>]*>?/gm, '');
  // Remove residual attributes
  text = text.replace(/(p|span|div|b|i)\s+class\s*=?\s*["'][^"']*["']/gi, '');
  text = text.replace(/(p|span|div|b|i)\s+class["'][^"']*["']/gi, '');
  text = text.replace(/style\s*=?\s*["'][^"']*["']/gi, '');
  text = text.replace(/Mso\w+/gi, '');
  return text.trim();
};

const LiveNewsRail = ({ entries, heading, description, variant = 'live', refreshLabel }) => {
  const navigate = useNavigate();

  const handleNewsClick = (item) => {
    navigate('/news-detail', { state: { newsItem: item } });
  };

  return (
    <section className="rounded-[32px] border border-emerald-300/20 bg-linear-to-r from-emerald-600/30 via-emerald-50 dark:via-[#050505] to-white dark:to-[#050505] p-6 shadow-[0_35px_80px_rgba(0,0,0,0.4) dark:shadow-[0_35px_80px_rgba(0,0,0,0.45)] transition-colors duration-200">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300">
            {variant === 'live' ? 'Live update' : 'Latest update'}
          </p>
          <h3 className="mt-1 text-2xl font-semibold text-black dark:text-white transition-colors duration-200">{heading}</h3>
          <p className="text-sm text-black/70 dark:text-white/70 transition-colors duration-200">{description}</p>
          {refreshLabel && (
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.15em] text-emerald-200/90">
              Auto-refresh · Updated {refreshLabel}
            </p>
          )}
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-emerald-200">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-300" />
          {variant === 'live' ? 'Live feed' : 'Top stories'}
        </span>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {entries.map(({ item, minutesAgo }) => {
          const summary =
            item.ai_summary ||
            item.description ||
            'Detailed report coming soon. Stay tuned for the latest verified update.';
          const publishContext = formatLiveBadge(minutesAgo);
          const category = item.category?.name || 'Top News';
          return (
            <article
              key={item.id ?? item.title}
              onClick={() => handleNewsClick(item)}
              className="flex flex-col gap-3 rounded-3xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/30 p-4 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-black/40 dark:hover:border-white/40 cursor-pointer"
            >
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl">
                <img
                  src={item.image_url || defaultNewsImage}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  onError={(e) => { e.target.src = defaultNewsImage; }}
                />
                <div className="absolute top-2 left-2">
                  <span className="inline-flex items-center rounded-full bg-black/60 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-md border border-white/10">
                    {category}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-semibold text-emerald-200">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
                  {variant === 'live' ? 'Live now' : 'Latest'}
                </span>
                <span className="text-black/70 dark:text-white/70">{publishContext}</span>
              </div>

              <h4 className="text-sm font-bold text-black dark:text-white line-clamp-2 md:text-lg leading-tight mb-1 capitalize">{(item.title || '').replace(/\b\w/g, l => l.toUpperCase())}</h4>
              <p className="text-[10px] leading-relaxed text-black/70 dark:text-white/70 line-clamp-2 md:text-sm">{summary}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
};

const getYouTubeThumbnail = (url) => {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([^&]+)/);
  return match ? `https://img.youtube.com/vi/${match[1]}/mqdefault.jpg` : null;
};

const fetchNewsPage = async ({ pageParam = 0, token, categoryFilter, userState, userCity }) => {
  if (!token) {
    throw new Error('Authentication token missing. Please sign in again.');
  }

  // Determine language ID from localStorage
  const userLang = localStorage.getItem('preferredLanguage') || 'English';
  const langId = getLanguageId(userLang);

  // --- 1. Prepare News Params ---
  const newsParams = {
    page: pageParam,
    skip: pageParam * PAGE_SIZE,
    limit: PAGE_SIZE,
    language_id: langId,
  };

  if (categoryFilter === 'State') {
    if (userState) newsParams.state = userState;
  } else if (categoryFilter === 'Local / City') {
    if (userCity) newsParams.city = userCity;
  } else if (categoryFilter && categoryFilter !== 'all' && categoryFilter !== 'Top News') {
    const catId = getCategoryId(categoryFilter);
    if (catId) newsParams.category_id = catId;
  }

  // --- 2. Execute News Request ONLY (No Videos on News Page) ---
  console.log("🔄 News.jsx: Fetching news page from /news/ endpoint (Fix 307)...");
  const [newsResponse] = await Promise.allSettled([
    apiClient.get('/news/', { params: newsParams, headers: { Authorization: token } })
  ]);

  // --- 3. Process News Items ---
  let newsItems = [];
  let totalNews = 0;

  if (newsResponse.status === 'fulfilled') {
    const data = newsResponse.value.data;
    const rawNews = Array.isArray(data?.news) ? data.news : (Array.isArray(data) ? data : []);
    totalNews = Number.isFinite(Number(data?.total)) ? Number(data?.total) : (Array.isArray(data) ? data.length : 0);

    newsItems = rawNews.map(item => ({
      ...item,
      id: item._id || item.id,
      type: 'news', // Explicit type
      title: (item.clean_title || item.original_title || item.title || 'Breaking News').replace(/\b\w/g, l => l.toUpperCase()),
      description: stripHtml(item.ai_description || item.clean_description || item.description || item.fullContent || item.original_description || 'No description available.'),
      ai_summary: stripHtml(item.ai_description || item.clean_description || item.description || item.fullContent || ''),
      category: item.category || {
        name: item.categoryName || item.category_name || (typeof item.category_id === 'number' && API_CATEGORIES[item.category_id - 1]) || 'Top News'
      },
      image_url: item.image_url || ((item.images && item.images.length > 0) ? item.images[0] : defaultNewsImage),
      pub_date: item.pub_date || item.publishedAt || item.created_at || item.createdAt
    }));
  }

  // --- 4. Sort News by Date ---
  newsItems.sort((a, b) => {
    const dateA = new Date(a.pub_date || 0).getTime();
    const dateB = new Date(b.pub_date || 0).getTime();
    return dateB - dateA;
  });

  const resolvedPage = Number.isFinite(Number(pageParam)) ? Number(pageParam) : 0;
  const consumedItems = (resolvedPage + 1) * PAGE_SIZE;

  // Has more if we haven't consumed all NEWS
  const hasMore = newsItems.length === PAGE_SIZE && (totalNews != null ? consumedItems < totalNews : true);

  return {
    items: newsItems,  // Only news, no videos
    total: totalNews,
    hasMore,
  };
};

const parseTimestamp = (value) => {
  if (!value) {
    return null;
  }
  if (typeof value === 'number') {
    if (value > 1e12) {
      return value;
    }
    if (value > 1e9) {
      return value * 1000;
    }
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    const numeric = Number(trimmed);
    if (!Number.isNaN(numeric)) {
      if (numeric > 1e12) {
        return numeric;
      }
      if (numeric > 1e9) {
        return numeric * 1000;
      }
    }
    const parsed = new Date(trimmed);
    const ms = parsed.getTime();
    return Number.isNaN(ms) ? null : ms;
  }
  const parsed = new Date(value);
  const ms = parsed.getTime();
  return Number.isNaN(ms) ? null : ms;
};

const formatRelativeTime = (value) => {
  const timestamp =
    typeof value === 'number' && Number.isFinite(value) ? value : parseTimestamp(value);
  if (!timestamp) {
    return 'Just now';
  }

  const now = Date.now();
  const diffInMinutes = Math.max(0, Math.floor((now - timestamp) / (1000 * 60)));

  // Localization
  const userLang = localStorage.getItem('preferredLanguage') || 'English';
  const isGujarati = userLang === 'Gujarati' || userLang === 'ગુજરાતી';
  const isHindi = userLang === 'Hindi' || userLang === 'हिंदी';

  if (diffInMinutes < 1) {
    if (isGujarati) return 'હમણા જ';
    if (isHindi) return 'अभी-अभी';
    return 'Just now';
  }
  if (diffInMinutes < 60) {
    if (isGujarati) return `${diffInMinutes} મિનિટ પહેલા`;
    if (isHindi) return `${diffInMinutes} मिनट पहले`;
    return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    if (isGujarati) return `${diffInHours} કલાક પહેલા`;
    if (isHindi) return `${diffInHours} घंटे पहले`;
    return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    if (isGujarati) return `${diffInDays} દિવસ પહેલા`;
    if (isHindi) return `${diffInDays} दिन पहले`;
    return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
  }

  const weeks = Math.floor(diffInDays / 7);
  if (weeks < 5) {
    if (isGujarati) return `${weeks} અઠવાડિયા પહેલા`;
    if (isHindi) return `${weeks} सप्ताह पहले`;
    return `${weeks} week${weeks === 1 ? '' : 's'} ago`;
  }

  const targetDate = new Date(timestamp);
  return targetDate.toLocaleDateString(isGujarati ? 'gu-IN' : (isHindi ? 'hi-IN' : 'en-US'), {
    month: 'short',
    day: 'numeric',
  });
};

// Live Timestamp Component
const LiveTimestamp = ({ item }) => {
  const [timeString, setTimeString] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const timestamp = getPublishTimestamp(item);
      setTimeString(formatRelativeTime(timestamp));
    };

    updateTime(); // Initial run
    const interval = setInterval(updateTime, 60000); // 1 minute

    return () => clearInterval(interval);
  }, [item]);

  return <>{timeString}</>;
};

const publishFieldCandidates = [
  'published_at',
  'publishedAt',
  'pub_date',
  'pubDate',
  'published_on',
  'publishedOn',
  'news_date',
  'newsDate',
  'created_at',
  'createdAt',
  'fetch_date',
  'fetchDate',
  'updated_at',
  'updatedAt',
  'date',
  'timestamp'
];

const getPublishTimestamp = (item) => {
  if (!item || typeof item !== 'object') {
    return 0;
  }

  for (const field of publishFieldCandidates) {
    const val = parseTimestamp(item[field]);
    if (val && typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  }
  return 0;
};

const getMinutesSincePublished = (item) => {
  const timestamp = getPublishTimestamp(item);
  if (!timestamp) {
    return Number.POSITIVE_INFINITY;
  }
  const diffMs = Date.now() - timestamp;
  if (diffMs < 0) {
    return 0;
  }
  return Math.floor(diffMs / (1000 * 60));
};

const formatLiveBadge = (minutesAgo) => {
  if (!Number.isFinite(minutesAgo) || minutesAgo <= 0) {
    return 'Just now';
  }

  if (minutesAgo < 60) {
    return `${minutesAgo} min${minutesAgo === 1 ? '' : 's'} ago`;
  }

  const hours = Math.floor(minutesAgo / 60);
  if (hours < 24) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days} day${days === 1 ? '' : 's'} ago`;
  }

  const weeks = Math.floor(days / 7);
  if (weeks < 5) {
    return `${weeks} week${weeks === 1 ? '' : 's'} ago`;
  }

  const months = Math.floor(days / 30);
  if (months < 12) {
    return `${months} month${months === 1 ? '' : 's'} ago`;
  }

  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? '' : 's'} ago`;
};

const socialLinks = [
  { alt: 'Instagram', icon: instagramIcon },
  { alt: 'Facebook', icon: facebookIcon },
  { alt: 'X', icon: twitterIcon },
  { alt: 'Telegram', icon: telegramIcon },
  { alt: 'WhatsApp', icon: whatsappIcon },
];

const adsInventory = [{ id: 'ad-placeholder' }];

const SkeletonCard = () => (
  <div className="animate-pulse rounded-[28px] border border-black/5 dark:border-white/5 bg-gray-100 dark:bg-[#0A0A0A] p-6 shadow-lg dark:shadow-[0_35px_80px_rgba(0,0,0,0.45)]">
    <div className="mb-4 h-4 w-32 rounded-full bg-black/10 dark:bg-white/10" />
    <div className="mb-3 h-6 w-3/4 rounded-full bg-black/15 dark:bg-white/15" />
    <div className="mb-2 h-4 w-full rounded-full bg-black/10 dark:bg-white/10" />
    <div className="mb-6 h-4 w-5/6 rounded-full bg-black/10 dark:bg-white/10" />
    <div className="flex flex-col gap-4 lg:flex-row">
      <div className="flex-1 space-y-3">
        <div className="h-4 w-24 rounded-full bg-black/10 dark:bg-white/10" />
        <div className="h-4 w-40 rounded-full bg-black/10 dark:bg-white/10" />
        <div className="h-4 w-32 rounded-full bg-black/10 dark:bg-white/10" />
      </div>
      <div className="h-40 w-full rounded-2xl bg-black/5 dark:bg-white/5 lg:w-[260px]" />
    </div>
  </div>
);

const NewsCard = ({ item, categoryName }) => {
  const navigate = useNavigate();

  // Check if this news item has audio playing from sessionStorage
  const audioStateKey = `audio_${item.id}`;
  const savedAudioState = sessionStorage.getItem(audioStateKey);

  const [isLoadingAudio, setIsLoadingAudio] = React.useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = React.useState(savedAudioState === 'playing');
  const [isAudioActive, setIsAudioActive] = React.useState(!!savedAudioState); // Check if audio session exists

  const audioRef = React.useRef(null);
  const welcomeAudioRef = React.useRef(null);
  const newsAudioUrlRef = React.useRef(null); // Store news audio URL for later
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, []);

  const summary = item.ai_summary || item.description;
  const category = (categoryName && categoryName !== 'Top News' && categoryName !== 'all')
    ? categoryName
    : (item.category?.name || 'Top News');

  // Use LiveTimestamp component in JSX instead of static string
  const imageSrc = item.image_url || inaiLogo;

  // Get channel name and logo from API (they come directly in item object)
  const channelNameRaw = item.channel_name || '';

  // Remove domain extensions (.com, .co.in, .org, .net, etc.)
  const sourceName = channelNameRaw
    .replace(/\.(com|co\.in|org|net|in|io|tv)$/i, '')
    .trim();

  // Get location: if city exists, show city; otherwise show state
  const locationName = item.city?.name || item.state?.name || null;

  // Use channel logo if available, otherwise default
  const sourceLogo = item.channel_logo || defaultLogo;

  // Restore audio state on component mount
  React.useEffect(() => {
    const savedAudioUrl = sessionStorage.getItem(`${audioStateKey}_url`);
    const savedCurrentTime = sessionStorage.getItem(`${audioStateKey}_time`);

    if (savedAudioUrl && (savedAudioState === 'playing' || savedAudioState === 'paused')) {
      console.log('🔄 Restoring audio state:', savedAudioState);

      setIsAudioActive(true);

      // Create audio element with saved URL

      audioRef.current = new Audio(savedAudioUrl);

      // Set up event listeners
      audioRef.current.onended = () => {
        console.log('🏁 Audio ended');
        setIsPlayingAudio(false);
        sessionStorage.removeItem(audioStateKey);
        sessionStorage.removeItem(`${audioStateKey}_url`);
        sessionStorage.removeItem(`${audioStateKey}_time`);
      };

      audioRef.current.onerror = (e) => {
        console.error('❌ Audio error:', e);
        setIsPlayingAudio(false);
        sessionStorage.removeItem(audioStateKey);
        sessionStorage.removeItem(`${audioStateKey}_url`);
        sessionStorage.removeItem(`${audioStateKey}_time`);
      };

      // Restore playback position
      if (savedCurrentTime) {
        audioRef.current.currentTime = parseFloat(savedCurrentTime);
      }

      // ALWAYS pause when returning from detail page
      // User can click Resume to continue
      console.log('⏸️ Pausing audio on return from detail page');
      setIsPlayingAudio(false);
      sessionStorage.setItem(audioStateKey, 'paused');
    }
  }, []); // Run only on mount

  const handleClick = () => {
    // Save audio state and position WITHOUT pausing
    // Audio will continue playing in background
    if (audioRef.current && audioRef.current.src) {
      const currentState = isPlayingAudio ? 'playing' : 'paused';
      sessionStorage.setItem(audioStateKey, currentState);
      sessionStorage.setItem(`${audioStateKey}_url`, audioRef.current.src);
      sessionStorage.setItem(`${audioStateKey}_time`, audioRef.current.currentTime.toString());
    }

    // For video items, open source link or handle differently?
    // For now, let's open details page but pass type so details page can handle or simple link
    if (item.type === 'video' && item.source_link) {
      window.open(item.source_link, '_blank');
      return;
    }

    sessionStorage.setItem('isBackNav', 'true');
    navigate('/news-detail', { state: { newsItem: item } });
  };

  // Helper function to generate welcome audio
  const generateWelcomeAudio = async () => {
    try {
      console.log('🎙️ Generating welcome message...');
      const welcomeResponse = await fetch(`${API_BASE_URL}/audio/speak`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (welcomeResponse.ok) {
        const welcomeData = await welcomeResponse.json();
        if (welcomeData.audio_url) {
          const welcomeUrl = `${API_BASE_URL}${welcomeData.audio_url}`;
          console.log('✅ Welcome audio URL:', welcomeUrl);
          return welcomeUrl;
        }
      }
    } catch (error) {
      console.warn('⚠️ Welcome audio generation failed:', error);
    }
    return null;
  };

  const stopAudio = (e) => {
    e.stopPropagation();
    console.log('🛑 Stopping audio');
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlayingAudio(false);
    setIsAudioActive(false);
    sessionStorage.removeItem(audioStateKey);
    sessionStorage.removeItem(`${audioStateKey}_url`);
    sessionStorage.removeItem(`${audioStateKey}_time`);
  };

  const handleAudioClick = async (e) => {
    e.stopPropagation();
    e.preventDefault();

    // If we're starting new audio (from idle state), set active
    if (!isAudioActive && !isPlayingAudio) {
      setIsAudioActive(true);
    }

    // If audio exists and is playing, pause it
    if (isPlayingAudio && audioRef.current) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
      sessionStorage.setItem(audioStateKey, 'paused');
      sessionStorage.setItem(`${audioStateKey}_time`, audioRef.current.currentTime.toString());
      return;
    }

    // If audio exists but is paused, resume it
    if (!isPlayingAudio && audioRef.current && audioRef.current.src) {
      try {
        await audioRef.current.play();
        setIsPlayingAudio(true);
        sessionStorage.setItem(audioStateKey, 'playing');
        return;
      } catch (error) {
        console.error('❌ Resume error:', error);
      }
    }

    // Otherwise, load new audio
    setIsLoadingAudio(true);
    console.log('⏳ Loading new audio...');

    try {
      console.log('🗣️ Calling speakText with newsId:', item.id);

      // Sending both keys ID to be safe
      const data = await speakText({
        newsId: item.id,
        news_id: item.id
      });

      const rawUrl = data.audio_url ? (typeof data.audio_url === 'string' ? data.audio_url : (data.audio_url._url || data.audio_url.url)) : null;

      if (rawUrl) {
        if (!mountedRef.current) return;
        let audioUrl = (rawUrl.startsWith('http') || rawUrl.startsWith('blob:'))
          ? rawUrl
          : `${API_BASE_URL}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;

        // Sync localhost with actual API host for mobile/external access
        try {
          const apiUrl = new URL(API_BASE_URL);
          if (!audioUrl.startsWith('blob:') && audioUrl.includes('localhost') && !API_BASE_URL.includes('localhost')) {
            audioUrl = audioUrl.replace('localhost:8000', apiUrl.host).replace('localhost', apiUrl.hostname);
          }
        } catch (e) { }

        console.log('🔊 Playing Audio:', audioUrl);

        if (!audioRef.current) {
          audioRef.current = new Audio();

          audioRef.current.onended = () => {
            console.log('🏁 Audio ended');
            setIsPlayingAudio(false);
            sessionStorage.removeItem(audioStateKey);
          };

          audioRef.current.onerror = (e) => {
            console.error('❌ Audio playback error:', e);
            setIsPlayingAudio(false);
            setIsLoadingAudio(false);
            alert('Unable to play audio.');
          };
        }

        audioRef.current.src = audioUrl;
        await audioRef.current.play();

        setIsPlayingAudio(true);
        sessionStorage.setItem(audioStateKey, 'playing');
        sessionStorage.setItem(`${audioStateKey}_url`, audioUrl);

      } else {
        throw new Error('No audio URL returned');
      }

    } catch (error) {
      console.error('❌ Failed to play audio:', error);
      alert(`Audio error: ${error.message}`);
    } finally {
      setIsLoadingAudio(false);
    }
  };

  return (
    <article
      onClick={handleClick}
      className="group relative flex cursor-pointer flex-col overflow-hidden bg-transparent mb-8"
    >
      {/* 1. Header Text (Title & Summary) - Above Image */}
      <div className="flex flex-col gap-2 px-1 mb-4">
        <h2 className="text-lg font-bold leading-tight text-black dark:text-white line-clamp-2 md:text-xl capitalize">
          {(item.title || '').replace(/\b\w/g, l => l.toUpperCase())}
        </h2>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
          {summary}
        </p>
      </div>

      {/* 2. Main Image Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl md:aspect-[16/9] shadow-lg">
        {/* Badge (Top Left) */}
        <div className="absolute left-4 top-4 z-20">
          <span className="inline-flex items-center rounded-full bg-white px-4 py-1.5 text-xs font-bold text-black shadow-sm">
            {category}
          </span>
        </div>

        {/* Image */}
        <div className="relative h-full w-full">
          <img
            src={imageSrc}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = defaultNewsImage;
            }}
          />
          {/* Video Play Overlay */}
          {item.type === 'video' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600/90 text-white shadow-lg backdrop-blur-sm transition-transform duration-300 group-hover:scale-110">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6 ml-1">
                  <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Content Overlay (Bottom Gradient) - Supports Light/Dark Mode */}
        <div className="absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-white/95 via-white/60 to-transparent dark:from-black/95 dark:via-black/60 pt-32 pb-6 px-5">
          <div className="flex items-center justify-between">
            {/* Source Info (Bottom Left) */}
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-black/10 dark:bg-white/10 backdrop-blur-md p-1 border border-black/10 dark:border-white/10 flex items-center justify-center">
                <img src={sourceLogo} alt="Source" className="h-full w-full object-contain rounded-md" />
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-bold text-black dark:text-white tracking-wide">{sourceName || 'Unknown Source'}</span>
                <span className="text-[11px] text-black/70 dark:text-white/70 font-medium flex items-center gap-1.5">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                  <LiveTimestamp item={item} />
                </span>
              </div>
            </div>

            {/* Share Button (Black Circle) */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                // Share functionality would go here
                if (navigator.share) {
                  navigator.share({
                    title: item.title,
                    text: summary,
                    url: window.location.href
                  }).catch(() => { });
                }
              }}
              className="h-10 w-10 rounded-full bg-black dark:bg-white flex items-center justify-center text-white dark:text-black shadow-lg transition hover:scale-105 active:scale-95"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3"></circle>
                <circle cx="6" cy="12" r="3"></circle>
                <circle cx="18" cy="19" r="3"></circle>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};


const TopNewsContent = ({
  showGlobalChrome = true,
  scrollContainerClassName = '',
  categoryFilter = null,
  pageTitle = 'Top News',
  cityFilter = null,
  cardLayout = 'vertical'
}) => {
  const navigate = useNavigate();
  const token = useMemo(() => getAuthToken(), []);
  const loaderRef = useRef(null);
  const [hasUserInitiatedScroll, setHasUserInitiatedScroll] = useState(false);
  const [relativeNow, setRelativeNow] = useState(Date.now());
  const [lastRefreshTimestamp, setLastRefreshTimestamp] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      type: 'bot',
      text: 'Type a topic and get the latest updates.......'
    }
  ]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isLoadingCategory, setIsLoadingCategory] = useState(false);
  const chatMessagesEndRef = useRef(null);

  // Profile State
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isProfileDetailsOpen, setIsProfileDetailsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [profileDetails, setProfileDetails] = useState(null);
  const { theme: selectedTheme, setTheme: setSelectedTheme } = useTheme();
  const [selectedLanguage, setSelectedLanguage] = useState('English');

  // Auth State
  const isAuthenticated = useMemo(() => {
    return !!(localStorage.getItem('authToken') || profileDetails);
  }, [profileDetails]);

  // Load profile from local storage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('userData');
    if (storedUser) {
      try {
        setProfileDetails(JSON.parse(storedUser));
      } catch (e) {
        console.error("Error parsing user data", e);
      }
    }
    const storedDetails = localStorage.getItem('profileDetails');
    if (storedDetails) {
      try {
        const parsed = JSON.parse(storedDetails);
        setProfileDetails(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error("Error parsing profile details", e);
      }
    }
  }, []);

  const handleProfileButtonClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!isAuthenticated) {
      navigate('/signin');
      return;
    }
    setShowProfileMenu(prev => !prev);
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
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    localStorage.removeItem('profileDetails');
    setProfileDetails(null);
    setShowProfileMenu(false);
    navigate('/signin');
  };

  // Scroll to bottom of chat when new messages arrive
  useEffect(() => {
    if (chatMessagesEndRef.current) {
      chatMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  // Handle chatbot message send
  const handleSendChatMessage = async () => {
    if (!chatMessage.trim() || isChatLoading) return;

    const userMessage = chatMessage.trim();
    setChatMessage('');

    // Add user message to chat
    setChatMessages(prev => [...prev, { type: 'user', text: userMessage }]);
    setIsChatLoading(true);

    try {
      console.log('🤖 Sending message to chatbot:', userMessage);

      // Use full lowercase language name as per user cURL example (e.g., 'english')
      const apiLanguage = selectedLanguage ? selectedLanguage.toLowerCase() : 'english';
      console.log(`🌐 Language sent: ${apiLanguage}`);

      const response = await fetch(`${API_BASE_URL}/chatbot/ask`, {
        method: 'POST',
        headers: {
          'Authorization': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: userMessage,
          language: apiLanguage
        }),
      });

      console.log('📡 Chatbot response status:', response.status);

      if (!response.ok) {
        throw new Error(`Chatbot API failed: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Chatbot Full Response:', JSON.stringify(data, null, 2));

      // Check if response has news_articles array
      const firstArticle = data.news_articles && data.news_articles.length > 0 ? data.news_articles[0] : null;

      // Add bot response to chat
      // Support multiple response formats (answer/summary/text)
      const botResponse = data.answer || data.summary || data.text || data.response || 'Sorry, I could not process your request.';

      // Extract news card data - prioritize news_articles if available
      let imageUrl = null;
      let title = null;
      let link = null;

      if (firstArticle) {
        // Extract from news_articles[0]
        title = firstArticle.title || firstArticle.clean_title || firstArticle.original_title;
        imageUrl = firstArticle.image || firstArticle.image_url || firstArticle.img;
        link = firstArticle.link || firstArticle.url || firstArticle.source_url;
      } else {
        // Fallback to top-level fields
        title = data.title || data.headline;
        imageUrl = data.image || data.image_url || data.img;
        link = data.link || data.url || data.source_url || data.source;
      }

      // Handle relative URLs
      if (imageUrl && imageUrl.startsWith('/')) {
        imageUrl = `${API_BASE_URL}${imageUrl}`;
      }

      console.log('📊 Parsed Data:');
      console.log('  - Using news_articles:', firstArticle ? 'YES' : 'NO');
      console.log('  - Title:', title || 'NOT FOUND');
      console.log('  - Image URL:', imageUrl || 'NOT FOUND');
      console.log('  - Link:', link || 'NOT FOUND');
      console.log('  - Text:', botResponse);

      const newsData = {
        type: 'bot',
        text: botResponse,
        title: title,
        image: imageUrl,
        link: link,
        category: data.category || (firstArticle && firstArticle.category)
      };

      console.log('💬 Message Object Created:', newsData);
      setChatMessages(prev => [...prev, newsData]);

    } catch (error) {
      console.error('❌ Chatbot error:', error);
      let errorMessage = 'Sorry, I encountered an error. Please try again.';

      if (error.message.includes('Failed to fetch')) {
        errorMessage = 'Network error: Unable to connect to the server. Please check your internet connection or if the server is running.';
      } else if (error.message.includes('Chatbot API failed')) {
        errorMessage = `Server Error: ${error.message}`;
      }

      setChatMessages(prev => [
        ...prev,
        { type: 'bot', text: errorMessage }
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Handle Enter key press in chat input
  const handleChatKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendChatMessage();
    }
  };

  // Disable background scroll when chat is open
  useEffect(() => {
    if (isChatOpen) {
      // Save current scroll position
      const scrollY = window.scrollY;

      // Disable scroll
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';

      return () => {
        // Re-enable scroll and restore position
        document.body.style.overflow = '';
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [isChatOpen]);

  useEffect(() => {
    if (!token) {
      navigate('/signin', { replace: true });
    }
  }, [navigate, token]);

  // Get user's state and city from localStorage
  const userProfile = useMemo(() => {
    try {
      const storedUser = localStorage.getItem('userData') || localStorage.getItem('profileDetails');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        return {
          state: parsedUser?.preferredState || parsedUser?.state || null,
          city: parsedUser?.preferredCity || parsedUser?.city || null,
          stateId: parsedUser?.state_id || null,
          cityId: parsedUser?.city_id || null
        };
      }
    } catch (error) {
      console.error('Failed to parse user profile:', error);
    }
    return { state: null, city: null, stateId: null, cityId: null };
  }, []);

  // Log user profile on mount
  useEffect(() => {
    if (userProfile.state || userProfile.city) {
      console.log('📍 User Location Preferences:');
      console.log('   State:', userProfile.state || 'Not set');
      console.log('   City:', userProfile.city || 'Not set');
      console.log('   News will be filtered based on these preferences');
    } else {
      console.log('📍 No location preferences set - showing all news');
    }
  }, [userProfile]);

  const preferredLanguage = localStorage.getItem('preferredLanguage') || 'English';

  const {
    data,
    error,
    isError,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['news-feed', token, categoryFilter, preferredLanguage, userProfile.state, userProfile.stateId, cityFilter || userProfile.city, userProfile.cityId],
    queryFn: ({ pageParam = 0 }) => fetchNewsPage({
      pageParam,
      token,
      categoryFilter,
      userState: userProfile.state || userProfile.stateId,
      userCity: cityFilter || userProfile.city || userProfile.cityId  // Prioritize Name over ID to avoid mismatch
    }),
    getNextPageParam: (lastPage, pages) =>
      lastPage?.hasMore ? pages.length : undefined,
    enabled: Boolean(token),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000,  // 30 minutes
    refetchOnWindowFocus: false,
    refetchInterval: token ? LIVE_REFRESH_INTERVAL_MS : false,
    refetchIntervalInBackground: true,
  });

  // Add loading delay ONLY on initial load (first time or refresh)
  useEffect(() => {
    // Create a category-specific key to track loading state per category
    const categoryKey = categoryFilter ? `newsLoadCompleted_${categoryFilter.replace(/[^a-zA-Z0-9]/g, '_')}` : 'newsInitialLoadCompleted';
    const hasCompleted = sessionStorage.getItem(categoryKey);

    if (!hasCompleted) {
      // First time loading this category - show loading
      setIsLoadingCategory(true);
      const timer = setTimeout(() => {
        setIsLoadingCategory(false);
        sessionStorage.setItem('newsInitialLoadCompleted', 'true');
      }, 100); // 0.1 seconds loading time

      return () => clearTimeout(timer);
    } else {
      // Already loaded this category in this session - no loading
      setIsLoadingCategory(false);
    }
  }, [categoryFilter]); // Trigger when category changes

  const newsItems = useMemo(() => {
    const items = data?.pages.flatMap((page) => page.items) ?? [];

    // Deduplicate items based on ID to prevent repeated cards
    const uniqueItems = [];
    const seenIds = new Set();

    for (const item of items) {
      if (item.id && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        uniqueItems.push(item);
      }
    }

    return uniqueItems.sort((a, b) => getPublishTimestamp(b) - getPublishTimestamp(a));
  }, [data]);

  const liveNews = useMemo(() => {
    if (!newsItems.length) {
      return [];
    }
    return newsItems
      .map((item) => ({
        item,
        minutesAgo: getMinutesSincePublished(item),
      }))
      .filter(({ minutesAgo }) => Number.isFinite(minutesAgo) && minutesAgo <= 60)
      .sort((a, b) => a.minutesAgo - b.minutesAgo)
      .slice(0, 6);
  }, [newsItems, relativeNow]);

  const fallbackTopStories = useMemo(() => {
    if (liveNews.length > 0) {
      return [];
    }
    return newsItems
      .slice(0, 6)
      .map((item) => ({
        item,
        minutesAgo: getMinutesSincePublished(item),
      }));
  }, [liveNews.length, newsItems, relativeNow]);

  useEffect(() => {
    const tick = setInterval(() => {
      setRelativeNow(Date.now());
    }, RELATIVE_TIME_TICK_MS);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (data?.pages?.length) {
      setLastRefreshTimestamp(Date.now());
    }
  }, [data]);

  useEffect(() => {
    const handleScroll = () => {
      setHasUserInitiatedScroll(true);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const target = loaderRef.current;
    if (!target || !hasNextPage || !hasUserInitiatedScroll) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        });
      },
      { rootMargin: '260px' },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, hasUserInitiatedScroll, isFetchingNextPage]);

  const formattedDate = useMemo(() => {
    const formatter = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
    return formatter.format(new Date());
  }, []);

  if (!token) {
    return null;
  }

  const refreshLabel = lastRefreshTimestamp ? formatRelativeTime(lastRefreshTimestamp) : null;

  const content = (
    <main
      className={`mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-6 md:gap-8 md:px-6 md:py-8 lg:flex-row lg:gap-10 lg:px-12 lg:py-10 xl:gap-12 xl:px-20 ${scrollContainerClassName}`}
    >
      <section className="flex-1 lg:max-w-[75%]">
        <div className="flex flex-col gap-4 md:gap-6">
          {(isLoading || isLoadingCategory) && <Loading />}


          {/* LiveNewsRail only shows on Home page (null categoryFilter) or Top News category */}
          {!isLoading && !isLoadingCategory && (!categoryFilter || categoryFilter === 'Top News' || categoryFilter === 'topnews') && (
            <LiveNewsRail
              entries={liveNews.length > 0 ? liveNews : fallbackTopStories}
              heading={
                liveNews.length > 0
                  ? 'Latest within the last hour'
                  : "Today's freshest headlines"
              }
              description={
                liveNews.length > 0
                  ? 'Stories updated in under 60 minutes appear here first.'
                  : 'No live updates in the last hour, but here are the most recent stories.'
              }
              variant={liveNews.length > 0 ? 'live' : 'latest'}
              refreshLabel={refreshLabel}
            />
          )}

          {/* Stock Chart for Share Marketing Category - Shows in left news content area */}
          {!isLoading && !isLoadingCategory && categoryFilter === 'Share Marketing' && (
            <div className="mb-4">
              <StockChart symbol="NIFTY 50" showHeader={true} />
            </div>
          )}

          {!isLoading && !isLoadingCategory && newsItems.length === 0 && !isError && (
            <div className={`rounded-2xl border p-6 text-center text-sm md:rounded-[32px] md:p-10 md:text-base ${selectedTheme === 'light' ? 'border-black/10 bg-white/50 text-black/70' : 'border-white/10 bg-[#080808] text-white/70'}`}>
              <p className={`mb-2 text-lg font-semibold ${selectedTheme === 'light' ? 'text-black' : 'text-white'}`}>No news found</p>
              <p>No stories available for this category at the moment. Please check back later or try a different category.</p>
            </div>
          )}

          {!isLoading && !isLoadingCategory && newsItems.map((item, index) => {
            const displayCategory = (categoryFilter === 'State' ? (userProfile.state || 'State') :
              (categoryFilter === 'Local / City' ? (userProfile.city || 'City') : categoryFilter));

            const showAd = (index + 1) % 9 === 3 || (index + 1) % 9 === 0;

            return (
              <React.Fragment key={item.id ?? item.title}>
                {cardLayout === 'horizontal' ? (
                  <HorizontalNewsCard item={item} categoryName={displayCategory} />
                ) : (
                  <NewsCard item={item} categoryName={displayCategory} />
                )}
                <div className="mx-auto w-[100%] py-0.5 md:py-1">
                  <div className={`mx-auto mt-0.5 h-px w-[100%] ${selectedTheme === 'light' ? 'bg-black/20' : 'bg-white/20'}`} />
                </div>
                {showAd && (
                  <div className="my-4 flex flex-col items-center justify-center gap-2">
                    <GoogleAd slot="1234567890" className="w-full max-w-4xl h-[100px] md:h-[200px]" />
                  </div>
                )}
              </React.Fragment>
            );
          })}


          {!isLoading && !isLoadingCategory && isError && (
            <div className={`rounded-2xl border bg-red-500/5 p-4 text-center text-xs md:rounded-[28px] md:p-6 md:text-sm ${selectedTheme === 'light' ? 'border-red-500/20 text-red-600' : 'border-red-500/30 text-red-200'}`}>
              <p>{error?.message || 'Unable to load news right now.'}</p>
              <button
                type="button"
                onClick={() => refetch()}
                className={`mt-3 rounded border px-4 py-1.5 text-xs font-semibold transition md:mt-4 md:px-5 md:py-2 md:text-sm ${selectedTheme === 'light' ? 'border-red-500/20 text-red-600 hover:bg-red-500/10' : 'border-white/30 text-white hover:border-white/60'}`}
              >
                Retry loading
              </button>
            </div>
          )}

          <div ref={loaderRef} className="h-2 w-full" />

          {isFetchingNextPage && (
            <div className={`flex items-center justify-center gap-2 py-4 text-xs md:gap-3 md:py-6 md:text-sm ${selectedTheme === 'light' ? 'text-black/70' : 'text-white/70'}`}>
              <span className={`h-4 w-4 animate-spin rounded-full border-2 md:h-5 md:w-5 ${selectedTheme === 'light' ? 'border-black/10 border-t-black' : 'border-white/20 border-t-white'}`} />
              Loading more stories...
            </div>
          )}

          {!hasNextPage && newsItems.length > 0 && (
            <div className={`pb-4 text-center text-xs md:pb-6 md:text-sm ${selectedTheme === 'light' ? 'text-black/40' : 'text-white/40'}`}>
              You&apos;ve reached the end of today's briefings.
            </div>
          )}
        </div>
      </section>



      {/* Sidebar - Hidden on mobile, shown on lg+ */}
      <aside className="hidden w-full lg:block lg:max-w-[25%]">
        <div className="flex h-full min-h-screen flex-col gap-6">
          {(!categoryFilter || categoryFilter === 'all' || categoryFilter === 'Weather') && (
            <div className="w-full">
              <WeatherWidget city={profileDetails?.city || 'Surat'} language={localStorage.getItem('preferredLanguage') || 'English'} />
            </div>
          )}

          {(!categoryFilter || categoryFilter === 'all' || categoryFilter === 'Share Marketing') && (
            <div className="w-full">
              <MarketsWidget />
            </div>
          )}

          {/* Sticky Sidebar Ad */}
          <div className="sticky top-24 flex flex-col items-center justify-center gap-2">
            <GoogleAd slot="1234567890" className="w-full h-[400px] lg:h-[600px]" />
          </div>
        </div>
      </aside>

      {showGlobalChrome && (
        <>
          {/* Floating Comment Icon - Right Side (Global) */}
          <button
            type="button"
            onClick={() => setIsChatOpen(true)}
            className="fixed right-2 bottom-20 z-50 flex h-12 w-12 items-center justify-center rounded-full border border-[rgba(64,65,66,1)] shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition-all hover:scale-110 hover:border-white hover:shadow-[0_12px_48px_rgba(0,0,0,0.6)] xl:right-5 xl:h-14 xl:w-14"
            style={{ background: 'linear-gradient(180deg, #050505 0%, #15191D 100%)' }}
            aria-label="Comments"
          >
            <img
              src={msgIcon}
              alt="Message"
              className="h-6 w-6 xl:h-7 xl:w-7"
            />
          </button>

          {/* Chat Modal (Global) */}
          {isChatOpen && (
            <>
              {/* Blur Overlay */}
              <div
                className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm opacity-93"
                onClick={() => setIsChatOpen(false)}
              />

              <div
                className="fixed right-5 bottom-20 z-[70] w-[400px] rounded-3xl border border-[#404142] shadow-[0_20px_60px_rgba(0,0,0,0.8)]"
                style={{
                  background: 'linear-gradient(180deg, #050505 0%, #15191D 100%)',
                  height: '524px'
                }}
              >
                {/* Header */}
                <div className="flex items-center justify-between rounded-t-3xl border-b border-white/10 bg-white/10 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center">
                      <img src={aiIcon} alt="AI" className="h-8 w-8" />
                    </div>
                    <div>
                      <h3
                        className="font-semibold text-white"
                        style={{
                          fontFamily: 'Bricolage Grotesque, sans-serif',
                          fontWeight: 600,
                          fontSize: '22px',
                          lineHeight: '100%',
                          letterSpacing: '0%'
                        }}
                      >NewsHub AI</h3>
                      <p className="text-xs text-white/60">Ask me about news</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsChatOpen(false)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>

                {/* Chat Messages Area */}
                <div className="h-[376px] overflow-y-auto p-6">
                  {chatMessages.map((msg, index) => (
                    <div key={index} className={`mb-4 ${msg.type === 'user' ? 'text-right' : ''}`}>
                      <div className={`inline-block text-left rounded-2xl overflow-hidden ${msg.type === 'user'
                        ? 'bg-blue-500/20 border border-blue-500/30 px-4 py-3'
                        : msg.image ? 'bg-[#15191D] border border-white/10 p-0 max-w-[280px]' : 'bg-white/10 px-4 py-3 max-w-[85%]'
                        }`}>

                        {msg.image ? (
                          <div className="flex flex-col">
                            {msg.title && (
                              <div className="px-3 pt-3 pb-2">
                                <h4 className="text-white font-bold text-sm leading-snug text-left line-clamp-2">{msg.title}</h4>
                              </div>
                            )}

                            <div className="relative w-full aspect-video mb-2 bg-black">
                              <img
                                src={msg.image}
                                alt="News"
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  console.warn('❌ Chatbot image failed to load:', msg.image);
                                  e.target.onerror = null; // Prevent infinite loop
                                  e.target.src = defaultNewsImage; // Fallback to default image
                                }}
                              />
                            </div>

                            {msg.link && (
                              <div className="px-3 flex justify-end mb-1">
                                <a href={msg.link} target="_blank" rel="noopener noreferrer" className="text-[#3ea6ff] text-[10px] hover:underline flex items-center gap-1">
                                  View Source
                                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                                    <polyline points="15 3 21 3 21 9"></polyline>
                                    <line x1="10" y1="14" x2="21" y2="3"></line>
                                  </svg>
                                </a>
                              </div>
                            )}

                            <div className="px-3 pb-3">
                              <p
                                className="text-white/80 text-left"
                                style={{
                                  fontFamily: 'Bricolage Grotesque, sans-serif',
                                  fontWeight: 300,
                                  fontSize: '13px',
                                  lineHeight: '140%',
                                  letterSpacing: '0%'
                                }}
                              >
                                {msg.text}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <p
                            className="text-white"
                            style={{
                              fontFamily: 'Bricolage Grotesque, sans-serif',
                              fontWeight: 300,
                              fontSize: '16px',
                              lineHeight: '140%',
                              letterSpacing: '0%'
                            }}
                          >
                            {msg.text}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Loading indicator */}
                  {isChatLoading && (
                    <div className="mb-4">
                      <div className="inline-block rounded-2xl bg-white/10 px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-2 animate-bounce rounded-full bg-white/60" style={{ animationDelay: '0ms' }} />
                          <div className="h-2 w-2 animate-bounce rounded-full bg-white/60" style={{ animationDelay: '150ms' }} />
                          <div className="h-2 w-2 animate-bounce rounded-full bg-white/60" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Scroll anchor */}
                  <div ref={chatMessagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="border-t border-white/10 p-4">
                  <div className="flex items-center gap-3">
                    {/* AI Icon */}
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center">
                      <img src={aiIcon} alt="AI" className="h-10 w-10" />
                    </div>

                    {/* Input Field */}
                    <input
                      type="text"
                      value={chatMessage}
                      onChange={(e) => setChatMessage(e.target.value)}
                      onKeyPress={handleChatKeyPress}
                      placeholder="Type A Message"
                      disabled={isChatLoading}
                      className="flex-1 rounded-full bg-white/5 px-6 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none disabled:opacity-50"
                    />

                    {/* Send Button - Circular */}
                    <button
                      type="button"
                      onClick={handleSendChatMessage}
                      disabled={isChatLoading || !chatMessage.trim()}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ background: 'rgba(255, 255, 255, 0.05)' }}
                    >
                      {isChatLoading ? (
                        <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2.01 21L23 12L2.01 3L2 10L17 12L2 14L2.01 21Z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </main>
  );

  if (!showGlobalChrome) {
    return <div className={`${selectedTheme === 'light' ? 'bg-[#F5F5F5] text-black' : 'bg-[#050505] text-white'}`}>{content}</div>;
  }

  return (
    <div className={`min-h-screen ${selectedTheme === 'light' ? 'bg-[#F5F5F5] text-black' : 'bg-[#050505] text-white'}`}>
      <div className={`sticky top-0 z-30 border-b ${selectedTheme === 'light' ? 'border-black/10 bg-[#F5F5F5]/95' : 'border-white/10 bg-[#050505]/95'} backdrop-blur-xl`}>
        {/* Top Bar - Hidden on mobile */}
        <div className="hidden h-12 items-center justify-between px-4 md:flex md:px-8 lg:px-20 xl:px-[150px]">
          <div className={`flex items-center gap-2 text-xs md:text-sm ${selectedTheme === 'light' ? 'text-black/70' : 'text-white/70'}`}>
            <img src={worldIcon} alt="World clock" className="h-3 w-3 md:h-4 md:w-4" />
            <span className="hidden md:inline">{formattedDate}</span>
          </div>
          <div className="flex items-center gap-0">
            {socialLinks.map((item) => (
              <span
                key={item.alt}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-transparent transition hover:border-white/30 md:h-8 md:w-8"
              >
                <img src={item.icon} alt={item.alt} className="h-3 w-3 object-contain md:h-4 md:w-4" />
              </span>
            ))}
          </div>
        </div>

        {/* Main Navigation */}
        <div className={`flex h-16 items-center justify-between border-t ${selectedTheme === 'light' ? 'border-black/10 bg-[#F5F5F5]/95' : 'border-white/10 bg-[#050505]/95'} px-4 md:h-20 md:px-8 lg:h-[90px] lg:px-20 xl:px-[150px]`}>
          {/* Left Navigation */}
          <div className={`flex items-center gap-2 text-xs md:gap-3 md:text-sm ${selectedTheme === 'light' ? 'text-black/80' : 'text-white/80'}`}>
            <button
              type="button"
              className={`rounded-full border px-3 py-1.5 font-semibold transition md:px-4 md:py-2 ${selectedTheme === 'light' ? 'border-black/20 text-black hover:border-black/50' : 'border-white/20 text-white hover:border-white/50'}`}
            >
              Home
            </button>
            <button
              type="button"
              className={`rounded-full border border-transparent px-3 py-1.5 font-semibold transition md:px-4 md:py-2 ${selectedTheme === 'light' ? 'text-black/70 hover:border-black/30 hover:text-black' : 'text-white/70 hover:border-white/30 hover:text-white'}`}
            >
              Video
            </button>
          </div>

          {/* Center Logo */}
          <div className="flex items-center justify-center">
            <img src={inaiLogo} alt="INAI News" className="h-8 object-contain md:h-10 lg:h-12" />
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 md:gap-3">
            <button
              type="button"
              className={`hidden rounded-full border px-3 py-1.5 text-xs font-semibold transition md:inline-block md:px-4 md:py-2 md:text-sm lg:px-5 ${selectedTheme === 'light' ? 'border-black/15 bg-black/5 text-black hover:border-black/50' : 'border-white/15 bg-white/5 text-white hover:border-white/50'}`}
            >
              Profile
            </button>
            <button
              type="button"
              onClick={() => navigate('/signin')}
              className="rounded-full border border-white bg-white px-3 py-1.5 text-xs font-bold text-[#050505] transition hover:opacity-85 md:px-4 md:py-2 md:text-sm lg:px-5"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {content}

      {/* Mobile/Tablet Profile Menu Popup (Centered Box Design) */}
      {showProfileMenu && (
        <div
          className="fixed inset-0 z-[60] lg:hidden flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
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
                            <span className="text-[11px] uppercase font-bold text-white/40 tracking-[0.1em]">Theme</span>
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
                            <span className="text-[11px] uppercase font-bold text-white/40 tracking-[0.1em]">Language</span>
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

      <Navbar className="hidden" showTopBars={false} />
    </div>
  );
};

const TopNewsPage = () => (
  <QueryClientProvider client={queryClient}>
    <TopNewsContent />
  </QueryClientProvider>
);

const HorizontalNewsCard = ({ item, categoryName }) => {
  const navigate = useNavigate();
  const { theme: selectedTheme } = useTheme();

  // Debug: Log the news item data to see what fields are available
  React.useEffect(() => {
    console.log('📰 News Item Data:', {
      id: item.id,
      title: item.title,
      published_at: item.published_at,
      channel_name: item.channel_name,
      channel_logo: item.channel_logo,
      category: item.category,
      category_id: item.category_id,
      image_url: item.image_url,
      all_fields: item
    });
  }, [item]);

  const summary = item.ai_summary || item.description || 'Detailed report coming soon. Stay tuned for the latest verified update.';
  const imageSrc = item.image_url || defaultNewsImage;

  // Use channel data from API, fallback to INAI News
  const channelLogo = item.channel_logo || (selectedTheme === 'light' ? inaiLogoLight : inaiLogo);
  const channelName = item.channel_name || 'INAI News';

  // Audio State
  const audioStateKey = `audio_${item.id}`;
  const savedAudioState = sessionStorage.getItem(audioStateKey);
  const [isPlayingAudio, setIsPlayingAudio] = React.useState(savedAudioState === 'playing');
  const [isLoadingAudio, setIsLoadingAudio] = React.useState(false);
  const audioRef = React.useRef(null);
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, []);

  const publishTime = useMemo(() => {
    // Priority: published_at -> pub_date -> created_at -> fetch_date (fallback only)
    const candidates = [
      item.published_at, item.publishedAt,
      item.pub_date, item.pubDate,
      item.created_at, item.createdAt,
      item.fetch_date, item.fetchDate
    ];
    const dateString = candidates.find(c => c);
    return formatRelativeTime(dateString);
  }, [item, localStorage.getItem('preferredLanguage')]);

  // Check if news is live (published within last 60 minutes)
  const isLive = useMemo(() => {
    const dateString = item.published_at || item.pub_date || item.created_at || item.fetch_date;
    if (!dateString) return false;
    try {
      const diffMs = Date.now() - new Date(dateString).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      return diffMins < 60;
    } catch {
      return false;
    }
  }, [item.published_at, item.pub_date, item.created_at, item.fetch_date]);


  const category = (categoryName && categoryName !== 'Top News' && categoryName !== 'all')
    ? categoryName
    : (item.category?.name || (item.category_id && API_CATEGORIES[item.category_id - 1]) || 'Top News');



  // Restore audio state
  React.useEffect(() => {
    const savedAudioUrl = sessionStorage.getItem(`${audioStateKey}_url`);
    const savedCurrentTime = sessionStorage.getItem(`${audioStateKey}_time`);

    if (savedAudioUrl && (savedAudioState === 'playing' || savedAudioState === 'paused')) {
      audioRef.current = new Audio(savedAudioUrl);

      audioRef.current.onended = () => {
        setIsPlayingAudio(false);
        sessionStorage.removeItem(audioStateKey);
      };

      audioRef.current.onerror = () => {
        setIsPlayingAudio(false);
        sessionStorage.removeItem(audioStateKey);
      };

      if (savedCurrentTime) audioRef.current.currentTime = parseFloat(savedCurrentTime);

      // Pause on mount to avoid auto-play on reload/nav
      setIsPlayingAudio(false);
      audioRef.current.pause();
    }
  }, []);

  const handleAudioClick = async (e) => {
    e.stopPropagation();
    e.preventDefault();

    // Pause if playing
    if (isPlayingAudio && audioRef.current) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
      sessionStorage.setItem(audioStateKey, 'paused');
      sessionStorage.setItem(`${audioStateKey}_time`, audioRef.current.currentTime.toString());
      return;
    }

    // Resume if paused
    if (!isPlayingAudio && audioRef.current && audioRef.current.src) {
      await audioRef.current.play();
      setIsPlayingAudio(true);
      sessionStorage.setItem(audioStateKey, 'playing');
      return;
    }

    // Load new
    setIsLoadingAudio(true);
    try {
      // Sending both keys to ensure backend compatibility
      const data = await speakText({ newsId: item.id, news_id: item.id });

      const rawUrl = data.audio_url ? (typeof data.audio_url === 'string' ? data.audio_url : (data.audio_url._url || data.audio_url.url)) : null;

      if (rawUrl) {
        if (!mountedRef.current) return;
        let audioUrl = (rawUrl.startsWith('http') || rawUrl.startsWith('blob:')) ? rawUrl : `${API_BASE_URL}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;

        // Sync localhost with actual API host for mobile/external access
        try {
          const apiUrl = new URL(API_BASE_URL);
          if (!audioUrl.startsWith('blob:') && audioUrl.includes('localhost') && !API_BASE_URL.includes('localhost')) {
            audioUrl = audioUrl.replace('localhost:8000', apiUrl.host).replace('localhost', apiUrl.hostname);
          }
        } catch (e) { }

        if (!audioRef.current) audioRef.current = new Audio();

        audioRef.current.src = audioUrl;
        audioRef.current.onended = () => {
          setIsPlayingAudio(false);
          sessionStorage.removeItem(audioStateKey);
        };
        audioRef.current.onerror = () => {
          setIsPlayingAudio(false);
          setIsLoadingAudio(false);
          alert('Audio playback error');
        };

        await audioRef.current.play();
        setIsPlayingAudio(true);
        sessionStorage.setItem(audioStateKey, 'playing');
        sessionStorage.setItem(`${audioStateKey}_url`, audioUrl);
      }
    } catch (error) {
      console.error("Audio error", error);
      alert("Failed to play audio");
    } finally {
      setIsLoadingAudio(false);
    }
  };


  const handleClick = () => {
    navigate('/news-detail', { state: { newsItem: item } });
  };

  return (
    <article
      onClick={handleClick}
      className="group relative flex w-full cursor-pointer items-stretch gap-4 overflow-hidden rounded-2xl bg-transparent p-3 transition-colors"
    >
      {/* Left Data Content */}
      <div className="flex flex-1 flex-col justify-between py-1">
        <div className="space-y-2">
          <h3 className={`line-clamp-2 text-base font-bold leading-tight md:text-lg transition-colors group-hover:text-emerald-500 capitalize ${selectedTheme === 'light' ? 'text-black' : 'text-white'}`}>
            {(item.title || '').replace(/\b\w/g, l => l.toUpperCase())}
          </h3>
          <p className={`line-clamp-2 text-xs leading-relaxed md:text-sm whitespace-pre-line ${selectedTheme === 'light' ? 'text-zinc-700' : 'text-zinc-400'}`}>
            {summary}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          {/* Channel Logo + Name */}
          <div className="flex items-center gap-2">
            <div className={`flex h-6 w-6 items-center justify-center rounded ${selectedTheme === 'light' ? 'bg-gray-100' : 'bg- '}`}>
              <img
                src={channelLogo}
                alt={channelName}
                className="h-5 w-5 object-contain"
                onError={(e) => {
                  e.currentTarget.src = selectedTheme === 'light' ? inaiLogoLight : inaiLogo;
                }}
              />
            </div>
            <span className={`text-xs font-semibold ${selectedTheme === 'light' ? 'text-black' : 'text-white'}`}>
              {channelName}
            </span>
          </div>

          {/* Time with LIVE indicator */}
          <div className="flex items-center gap-2">
            {isLive && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-red-500">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse"></span>
                LIVE
              </span>
            )}
            <span className={`flex items-center text-[10px] ${selectedTheme === 'light' ? 'text-zinc-600' : 'text-zinc-500'}`}>
              <svg className="mr-1 h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {publishTime}
            </span>
          </div>

          {/* Audio Button */}
          {/* <button
            onClick={handleAudioClick}
            className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${isPlayingAudio ? 'bg-emerald-500 text-white' : (selectedTheme === 'light' ? 'bg-gray-100 text-black hover:bg-gray-200' : 'bg-white/10 text-white hover:bg-white/20')}`}
          >
            {isPlayingAudio ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            ) : (
              isLoadingAudio ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <img src={soundIcon} alt="Listen" className={`w-4 h-4 ${selectedTheme === 'light' ? '' : 'invert'}`} />
              )
            )}
          </button> */}
        </div>
      </div>

      {/* Right Image Content */}
      <div className="relative h-[110px] w-[130px] shrink-0 overflow-hidden rounded-xl md:h-[130px] md:w-[160px]">
        <img
          src={imageSrc}
          alt={item.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-700"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = defaultNewsImage;
          }}
        />
        {/* Category Badge on Image */}
        <div className="absolute left-2 top-2 z-10">
          <span className="inline-flex items-center rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold text-black backdrop-blur-sm">
            {category}
          </span>
        </div>
      </div>
    </article>
  );
};

export const TopNewsEmbed = ({ scrollContainerClassName = '', categoryFilter = null, pageTitle = 'Top News', cityFilter = null, cardLayout = 'vertical' }) => (
  <QueryClientProvider client={queryClient}>
    <TopNewsContent
      showGlobalChrome={false}
      scrollContainerClassName={scrollContainerClassName}
      categoryFilter={categoryFilter}
      pageTitle={pageTitle}
      cityFilter={cityFilter}
      cardLayout={cardLayout}
    />
  </QueryClientProvider>
);

export default TopNewsPage;

