import React, { useEffect, useMemo, useState, useRef } from 'react';

import { useNavigate, useLocation } from 'react-router-dom';

import inaiLogo from '../../assets/images/default_news.svg';
import inaiDarkLogo from '../../assets/icons/inai_dark.svg';
import inaiLightLogo from '../../assets/icons/inai_light.svg';
import commentIcon from '../../assets/icons/news_detail_comments.svg';
import detailsIcon from '../../assets/icons/Details.svg';
import inaiNewsLogo from '../../assets/logo/Frame 3.svg';
import { useTheme } from '../../Context/ThemeContext';


// Import API constants

import { API_BASE_URL, API_ENDPOINTS, speakText } from '../../services/api';

import audioIcon from '../../assets/icons/Audio.svg';

import Loading from '../Loading/Loading';
import Navbar from '../Navbar/Navbar';
import GoogleAd from '../GoogleAd';





/* ---------------- HELPERS ---------------- */






const formatDate = (timestamp) => {
    if (!timestamp) return '';
    try {
        let date = new Date(timestamp);

        // FIX: Handle server timestamps that are UTC but missing 'Z' (naive)
        // This prevents the "5.5 hours ago" timezone bug where UTC is treated as Local Time
        if (typeof timestamp === 'string' && !timestamp.endsWith('Z') && !timestamp.includes('+')) {
            // Basic ISO pattern check (YYYY-MM-DDTHH:MM:SS)
            if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(timestamp)) {
                date = new Date(timestamp + 'Z');
            }
        }

        if (isNaN(date.getTime())) return '';

        const now = new Date();
        const diffMs = now - date;
        const diffSeconds = Math.floor(diffMs / 1000);
        const diffMinutes = Math.floor(diffSeconds / 60);
        const diffHours = Math.floor(diffMinutes / 60);
        const diffDays = Math.floor(diffHours / 24);

        // Localization
        const userLang = localStorage.getItem('preferredLanguage') || 'English';
        const isGujarati = userLang === 'Gujarati' || userLang === 'ગુજરાતી';
        const isHindi = userLang === 'Hindi' || userLang === 'हिंदी';

        if (diffSeconds < 60) {
            if (isGujarati) return 'હમણા જ';
            if (isHindi) return 'अभी-अभी';
            return 'Just now';
        }

        if (diffMinutes < 60) {
            if (isGujarati) return `${diffMinutes} મિનિટ પહેલા`;
            if (isHindi) return `${diffMinutes} मिनट पहले`;
            return `${diffMinutes} minutes ago`;
        }

        if (diffHours < 24) {
            if (isGujarati) return `${diffHours} કલાક પહેલા`;
            if (isHindi) return `${diffHours} घंटे पहले`;
            return `${diffHours} hours ago`;
        }

        if (diffDays < 7) {
            if (isGujarati) return `${diffDays} દિવસ પહેલા`;
            if (isHindi) return `${diffDays} दिन पहले`;
            return `${diffDays} days ago`;
        }

        return date.toLocaleDateString(isGujarati ? 'gu-IN' : (isHindi ? 'hi-IN' : 'en-GB'), {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    } catch {
        return '';
    }
};

// JUNK CLEANER: Removes metadata, ads, and scraper artifacts
const cleanJunkContent = (text) => {
    if (!text) return '';
    let clean = text;

    // 1. Remove specific Scraper Tags & Metadata Blocks
    clean = clean.replace(/modification-date[\s\S]*?modification-date/gi, '');
    clean = clean.replace(/- bbc header[\s\S]*?bbc header end -/gi, '');

    // 2. Remove File Paths / Ad Links (e.g. /1031084/WD_GU_ROS...)
    clean = clean.replace(/^\/[0-9]+\/WD_[a-zA-Z0-9_]+/gm, '');
    clean = clean.replace(/.*text link ad.*/gi, '');

    // 3. Remove Social Media / Embed Junk
    clean = clean.replace(/View this post on Instagram/gi, '');
    clean = clean.replace(/A post shared by.*?(\n|$)/gi, '');
    clean = clean.replace(/Highlights/gi, '');
    clean = clean.replace(/The post appeared first on.*?(\n|$)/gi, '');
    clean = clean.replace(/appeared first on.*?(\n|$)/gi, '');

    // 3.1 Remove Tweet/Script artifacts (User reported issue)
    // Matches strings like: " style="position: static..." or data-tweet-id="..."
    clean = clean.replace(/"\s*style="position:\s*static[^"]*"/gi, '');
    clean = clean.replace(/data-tweet-id="[0-9]+"/gi, '');
    clean = clean.replace(/"\s*style="[^"]*"/gi, ''); // Generic style attr removal
    clean = clean.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, ''); // Generic script removal

    // 4. Remove Garbage Lines (Standalone numbers, short garbage)
    clean = clean.replace(/^\s*\d+\s*$/gm, '');

    // 5. Remove "RelatedPosts" and generic list junk
    clean = clean.replace(/\nRelatedPosts.*/gi, ''); // Only remove if on new line
    clean = clean.replace(/\nRelated Posts.*/gi, '');

    return clean;
};

const getNewsContent = (newsItem) => {
    return newsItem?.fullContent ||
        newsItem?.full_content ||
        newsItem?.content ||
        newsItem?.text ||
        newsItem?.ai_summary ||
        newsItem?.ai_description ||
        newsItem?.original_description ||
        newsItem?.description ||
        '';
};

// HELPER: Detect language from text content (Backend fallback)
const detectLanguageFromText = (text) => {
    if (!text) return null;

    // Unicode Ranges
    const gujaratiRegex = /[\u0A80-\u0AFF]/;
    const hindiRegex = /[\u0900-\u097F]/;
    // Add others if needed (Tamil, Bengali, etc.)

    if (gujaratiRegex.test(text)) return 'gu';
    if (hindiRegex.test(text)) return 'hi';

    return null;
};



/* ---------------- COMPONENT ---------------- */



const NewsDetail = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { theme } = useTheme();
    const defaultLogo = theme === 'dark' ? inaiDarkLogo : inaiLightLogo;




    /* ---------- SAFE NEWS ITEM ---------- */

    const storedNews = useMemo(() => {

        try {

            return JSON.parse(localStorage.getItem('currentNewsItem'));

        } catch {

            return null;

        }

    }, []);



    const newsItem = location.state?.newsItem || storedNews;



    /* ---------- REDIRECT IF EMPTY ---------- */

    useEffect(() => {

        if (!newsItem?.id && !newsItem?.title) {

            navigate('/home', { replace: true });

        }

    }, [newsItem, navigate]);



    /* ---------- PERSIST FOR REFRESH ---------- */

    useEffect(() => {

        if (location.state?.newsItem) {

            localStorage.setItem('currentNewsItem', JSON.stringify(location.state.newsItem));

        }

    }, [location.state]);

    // Scroll to top when news item changes
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [newsItem?.id, newsItem?._id]);



    /* ---------- IMAGE LOADING FIX ---------- */

    const [imageLoading, setImageLoading] = useState(true);



    /* ---------- TABS ---------- */

    const [tab, setTab] = useState('details');



    /* ---------- RELATED NEWS ---------- */

    const [relatedNews, setRelatedNews] = useState([]);
    const [loadingRelated, setLoadingRelated] = useState(true);



    /* ---------- COMMENTS ---------- */

    const [comments, setComments] = useState([]);

    const [newComment, setNewComment] = useState('');

    const [loadingComments, setLoadingComments] = useState(false);

    const [postingComment, setPostingComment] = useState(false);



    /* ---------- AUDIO STATE ---------- */

    const [isPlayingAudio, setIsPlayingAudio] = useState(false);

    const [isLoadingAudio, setIsLoadingAudio] = useState(false);

    const audioRef = useRef(null);
    const mountedRef = useRef(true);

    useEffect(() => {
        // Ensure mounted ref is true on mount (handles React Strict Mode)
        mountedRef.current = true;
        console.log("✅ Component mounted, mountedRef set to true");

        return () => {
            mountedRef.current = false;
            console.log("🔻 Component unmounting, cleanup audio");
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.src = "";
            }
        };
    }, []);



    // Get User Language for UI Text

    const userLang = localStorage.getItem('preferredLanguage') || 'English';

    const isGujarati = userLang === 'Gujarati' || userLang === 'ગુજરાતી';

    const isHindi = userLang === 'Hindi' || userLang === 'हिंदी';



    const getAudioButtonText = (playing) => {

        if (playing) {

            if (isGujarati) return ''; // Stop Audio

            if (isHindi) return '';

            return 'Stop Audio';

        } else {

            if (isGujarati) return ''; // Listen Audio

            if (isHindi) return '';

            return '';

        }

    };



    // Cleanup audio on unmount



    // 🚀 BULLETPROOF AUDIO ENGINE
    const audioTaskRef = useRef(null);

    const getProperAudio = async (id, force = false) => {
        console.log("🔊 getProperAudio START - ID:", id, "Force:", force);

        if (!id) {
            console.error("❌ No news ID provided to getProperAudio");
            return null;
        }

        const newsIdStr = String(id);

        if (!force && audioTaskRef.current && audioTaskRef.current.id === newsIdStr) {
            console.log("♻️ Reusing cached audio task");
            return audioTaskRef.current.promise;
        }

        // Abort previous task
        if (audioTaskRef.current && audioTaskRef.current.abortController) {
            console.log("🛑 Aborting previous audio task");
            audioTaskRef.current.abortController.abort();
        }

        const abortController = new AbortController();

        const runTask = async () => {
            try {
                console.log("� Starting TTS API call...");

                const langCodeMap = {
                    'English': 'en',
                    'ગુજરાતી': 'gu',
                    'Gujarati': 'gu',
                    'हिंदी': 'hi',
                    'Hindi': 'hi'
                };

                let lang = newsItem.languageCode ||
                    newsItem.language_code ||
                    langCodeMap[newsItem.language] ||
                    langCodeMap[userLang] ||
                    'gu';

                let rawContent = getNewsContent(newsItem);
                let cleanContent = cleanJunkContent(rawContent);

                console.log(`� Content length: ${cleanContent.length}, Language: ${lang}`);

                if (cleanContent.length < 50) {
                    console.warn("⚠️ Content too short, using title only");
                    cleanContent = newsItem?.title || newsItem?.clean_title || "";
                }

                // Auto-detect language
                const detectedLang = detectLanguageFromText(cleanContent + (newsItem?.title || ""));
                if (detectedLang && lang === 'en') {
                    console.log(`🔄 Language override: ${lang} → ${detectedLang}`);
                    lang = detectedLang;
                }

                console.log("🚀 Calling speakText API...");
                const data = await speakText({
                    newsId: newsIdStr,
                    title: newsItem?.title || newsItem?.clean_title || "",
                    fullContent: cleanContent,
                    languageCode: lang
                }, { signal: abortController.signal });

                console.log("✅ TTS API Response:", data);

                if (data) {
                    let rawUrl = "";
                    if (typeof data === 'string') {
                        rawUrl = data;
                    } else if (data.audio_url) {
                        rawUrl = typeof data.audio_url === 'string'
                            ? data.audio_url
                            : (data.audio_url._url || data.audio_url.url);
                    } else if (data.url) {
                        rawUrl = data.url;
                    }

                    if (rawUrl) {
                        let audioUrl = (rawUrl.startsWith('http') || rawUrl.startsWith('blob:'))
                            ? rawUrl
                            : `${API_BASE_URL}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;

                        console.log("🎵 Audio URL ready:", audioUrl);
                        return { url: audioUrl, id: newsIdStr };
                    } else {
                        console.error("❌ No URL in response:", data);
                    }
                } else {
                    console.error("❌ Empty TTS response");
                }
                return null;
            } catch (err) {
                if (err.name === 'AbortError') {
                    console.log("✋ TTS Request Aborted");
                    return null;
                }
                console.error("❌ TTS Task Error:", err);
                console.error("Error details:", {
                    message: err.message,
                    stack: err.stack,
                    name: err.name
                });
                return null;
            }
        };

        const promise = runTask();
        audioTaskRef.current = { id: newsIdStr, promise, abortController };
        return promise;
    };

    const handleAudioClick = async (e) => {
        console.log("🔊 AUDIO BUTTON CLICKED");
        if (e) { e.stopPropagation(); e.preventDefault(); }
        const currentId = String(newsItem?.id || newsItem?._id || "");
        console.log("🆔 Current News ID:", currentId);

        // Toggle Pause
        if (isPlayingAudio && audioRef.current) {
            console.log("⏸️ Pausing audio");
            audioRef.current.pause();
            setIsPlayingAudio(false);
            return;
        }

        // Resume if already loaded
        if (!isPlayingAudio && audioRef.current && audioRef.current._newsId === currentId && audioRef.current.src) {
            console.log("▶️ Resuming existing audio");
            try {
                await audioRef.current.play();
                setIsPlayingAudio(true);
                return;
            } catch (pErr) { console.warn("Play resume failed, reloading..."); }
        }

        console.log("🚀 Loading new audio...");
        setIsLoadingAudio(true);
        let result = await getProperAudio(currentId);

        // Retry logic: If cached result failed, force refresh
        if (!result || !result.url) {
            console.log("⚠️ Cached audio task returned null. Retrying with force=true...");
            result = await getProperAudio(currentId, true);
        }

        console.log("🖱️ handleAudioClick Result:", result);

        if (result && result.url) {
            console.log("✅ Result has URL, proceeding to play");
            console.log("🔍 mountedRef.current:", mountedRef.current);

            if (!mountedRef.current) {
                console.log("❌ Component unmounted, stopping");
                setIsLoadingAudio(false);
                return;
            }

            console.log("🎯 Creating new Audio object...");
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.src = "";
            }

            const audio = new Audio(result.url);
            console.log("🎵 Audio object created:", audio);

            audio.crossOrigin = "anonymous";
            audio._newsId = result.id;
            audioRef.current = audio;

            audio.onended = () => {
                console.log("🏁 Audio ended");
                setIsPlayingAudio(false);
                setIsLoadingAudio(false);
            };
            audio.onerror = (err) => {
                console.error("❌ Audio playback error:", err);
                setIsPlayingAudio(false);
                setIsLoadingAudio(false);
            };

            console.log("▶️ Attempting to play audio...");
            try {
                await audio.play();
                console.log("🎉 Audio playing successfully!");
                setIsPlayingAudio(true);
                setIsLoadingAudio(false);
            } catch (pErr) {
                console.error("❌ Manual play error:", pErr);
                setIsPlayingAudio(false);
                setIsLoadingAudio(false);
            }
        } else {
            console.log("❌ No audio URL in result");
            setIsLoadingAudio(false);
        }
    };

    // 🚀 SYNC & PRE-FETCH (Manual Play Only)
    useEffect(() => {
        const id = newsItem?.id || newsItem?._id;
        if (!id) return;

        // Pre-fetch audio URL so manual play is instant
        (async () => {
            const currentId = String(id);
            await getProperAudio(currentId);
        })();

        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.src = "";
                audioRef.current = null;
            }
            setIsPlayingAudio(false);
            audioTaskRef.current = null;
        };
    }, [newsItem?.id, newsItem?._id, userLang]);




    useEffect(() => {
        const currentId = newsItem?.id || newsItem?._id;
        if (!currentId) return;

        setLoadingRelated(true);

        const fetchRelated = async () => {
            try {
                // Get user's selected language from localStorage or default
                const langMap = { 'English': 1, 'ગુજરાતી': 2, 'Gujarati': 2, 'हिंदी': 3, 'Hindi': 3 };
                const languageId = langMap[userLang] || 1;

                // Use the dedicated suggestions endpoint (same as cURL)
                const currentId = newsItem.id || newsItem._id;
                const url = `${API_BASE_URL}${API_ENDPOINTS.NEWS}${currentId}/suggestions?limit=19`;

                // console.log("📰 Fetching related news from:", url);
                const res = await fetch(url);

                if (!res.ok) {
                    const errText = await res.text();
                    console.error(`❌ Related news fetch failed: ${res.status}`, errText);
                    setRelatedNews([]);
                    return;
                }

                const data = await res.json();
                // console.log("✅ Related news response:", data);

                // Handle multiple possible response formats
                let newsArray = [];
                if (Array.isArray(data)) {
                    newsArray = data;
                } else if (data.suggestions && Array.isArray(data.suggestions)) {
                    newsArray = data.suggestions;
                } else if (data.related && Array.isArray(data.related)) {
                    newsArray = data.related;
                } else if (data.news && Array.isArray(data.news)) {
                    newsArray = data.news;
                } else if (data.data && Array.isArray(data.data)) {
                    newsArray = data.data;
                } else {
                    console.warn("⚠️ Unexpected related news format", data);
                }

                // console.log(`📊 Found ${newsArray.length} related news items`);
                setRelatedNews(newsArray);

            } catch (err) {
                console.error('❌ Failed to fetch related news:', err);
                setRelatedNews([]);
            } finally {
                setLoadingRelated(false);
            }
        };

        fetchRelated();

    }, [newsItem?.id, newsItem?._id, userLang]);



    /* ---------- FETCH COMMENTS (WITH LIVE POLLING) ---------- */
    useEffect(() => {
        const currentId = newsItem?.id || newsItem?._id;
        if (!currentId || tab !== 'comments') return;

        let isMounted = true;

        const fetchComments = async (isBackground = false) => {
            // Only show loader on first load, not during background polling
            if (!isBackground) setLoadingComments(true);

            try {
                // Public endpoint, no auth required to view
                const authToken = localStorage.getItem('authToken');
                const headers = {};
                if (authToken) {
                    headers['Authorization'] = authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}`;
                }

                const response = await fetch(`${API_BASE_URL}/comments/${currentId}`, {
                    headers
                });

                if (response.ok) {
                    const data = await response.json();

                    if (isMounted) {
                        // Handle diverse API responses (list directly or wrapped in object)
                        const commentsList = Array.isArray(data) ? data : (data.comments || []);
                        setComments(commentsList);
                    }
                } else {
                    if (isMounted) setComments([]);
                }
            } catch (error) {
                console.error('Error fetching comments:', error);
                if (isMounted) setComments([]);
            } finally {
                if (!isBackground && isMounted) {
                    setLoadingComments(false);
                }
            }
        };

        // Initial fetch
        fetchComments(false);

        // Set up polling every 3 seconds
        const intervalId = setInterval(() => {
            fetchComments(true);
        }, 3000);

        // Cleanup
        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };

    }, [newsItem?.id, newsItem?._id, tab]);



    /* ---------- DERIVED DATA ---------- */

    // Standardized Image Logic like DefaultNewsGrid

    /* ---------- IMAGE CAROUSEL LOGIC ---------- */
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    // Reset index when news item changes
    useEffect(() => {
        setCurrentImageIndex(0);
    }, [newsItem?.id]);

    const imageList = useMemo(() => {
        const list = [];

        // Check for array of images (highest priority)
        if (Array.isArray(newsItem?.images) && newsItem.images.length > 0) {
            list.push(...newsItem.images);
        } else if (newsItem?.image_url) {
            list.push(newsItem.image_url);
        } else if (newsItem?.image) {
            list.push(newsItem.image);
        } else if (Array.isArray(newsItem?.media) && newsItem.media.length > 0) {
            list.push(...newsItem.media.map(m => (typeof m === 'object' ? (m.url || m.link || m.image) : m)));
        }

        // If no array found or empty, try single image fields
        if (list.length === 0) {
            const single = newsItem?.image_url || newsItem?.image || newsItem?.media_url || newsItem?.cover_image;
            if (single) list.push(single);
        }

        // Fallback
        if (list.length === 0) list.push(inaiLogo);

        // Filter out any invalid values
        return list.filter(Boolean);
    }, [newsItem]);

    // Auto-scroll images
    useEffect(() => {
        if (imageList.length <= 1) return;

        const interval = setInterval(() => {
            setCurrentImageIndex((prev) => (prev + 1) % imageList.length);
        }, 3000);

        return () => clearInterval(interval);
    }, [imageList]);

    const imageSrc = imageList[currentImageIndex];



    const title =
        newsItem?.title ||
        newsItem?.clean_title ||
        newsItem?.original_title ||
        'News Title';



    let summary = getNewsContent(newsItem);

    // AGGRESSIVE CLEANUP: Remove extra lines, spaces, and repeated gaps
    let formattedSummary = [];
    if (summary) {
        // First Run Junk Cleaner
        summary = cleanJunkContent(summary);

        // Formatting Cleanup
        summary = summary
            .replace(/\r/g, '')             // Remove carriage returns
            .replace(/[ \t]+$/gm, '')       // Remove trailing spaces per line
            .replace(/^[ \t]+/gm, '')       // Remove leading spaces per line
            .replace(/\n{3,}/g, '\n\n')     // Max 1 empty line between paragraphs
            .trim();

        // Split into paragraphs for better rendering
        formattedSummary = summary.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    }



    const channelName =
        newsItem?.channel_name ||
        newsItem?.source ||
        'INAI News';

    /* ---------- SHARE HANDLER ---------- */
    const handleShare = async () => {
        const shareData = {
            title: title,
            text: summary || 'Check out this news article',
            url: newsItem?.news_link || window.location.href,
        };

        try {
            if (navigator.share) {
                await navigator.share(shareData);
            } else {
                await navigator.clipboard.writeText(shareData.url);
                alert('Link copied to clipboard!');
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error sharing:', error);
            }
        }
    };



    /* ---------------- RENDER ---------------- */



    return (

        <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white">

            {/* HEADER */}

            <div className="sticky top-0 z-50 bg-white dark:bg-black border-b border-black/10 dark:border-white/10">



                {/* Category Scrolling Navbar (Tablet/Laptop/Desktop only) */}
                {/* Category Scrolling Navbar (Now visible on Mobile too per user request) */}
                <div className="w-full border-t border-black/5 dark:border-white/5">
                    <Navbar showTopBars={false} className="border-none" />
                </div>

            </div>



            <main className="mx-auto max-w-6xl px-4 py-6 flex flex-col lg:flex-row gap-8">

                {/* ARTICLE */}

                <section className="flex-1">

                    {/* IMAGE */}

                    <div className="relative aspect-video overflow-hidden rounded-xl bg-black/5">

                        {imageLoading && (

                            <div className="absolute inset-0 z-10">

                                <Loading simple className="h-full bg-black/5 dark:bg-white/5 backdrop-blur-sm" />

                            </div>

                        )}



                        <img

                            src={imageSrc}

                            alt={title}

                            className={`h-full w-full object-cover transition-opacity ${imageLoading ? 'opacity-0' : 'opacity-100'

                                }`}

                            onLoadStart={() => setImageLoading(true)}

                            onLoad={() => setImageLoading(false)}

                            onError={(e) => {

                                e.currentTarget.src = inaiLogo;

                                setImageLoading(false);

                            }}

                        />

                        {/* Image Carousel Indicators */}
                        {imageList.length > 1 && (
                            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 z-20 pointer-events-none">
                                {imageList.map((_, idx) => (
                                    <div
                                        key={idx}
                                        className={`h-1.5 rounded-full transition-all duration-300 shadow-sm ${idx === currentImageIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/50'
                                            }`}
                                    />
                                ))}
                            </div>
                        )}

                    </div>



                    {/* HORIZONTAL DIVIDER

                    <div className="mt-6 border-t border-white/10 dark:border-white/10"></div> */}



                    {/* TABS */}

                    <div className="mt-6 flex gap-3">

                        <button

                            onClick={() => setTab('details')}

                            className={`flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-sm border transition-all cursor-pointer ${tab === 'details'

                                ? 'bg-[#DDDDDD] dark:bg-white text-black border-transparent'

                                : 'bg-transparent text-black/60 dark:text-white/60 border-transparent hover:text-black dark:hover:text-white'

                                }`}

                        >

                            <img
                                src={detailsIcon}
                                alt="Details"
                                className={`h-4 w-4 ${tab === 'details' ? '' : 'dark:invert'}`}
                            />

                            Details

                        </button>



                        <button

                            onClick={() => setTab('comments')}

                            className={`flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-sm border transition-all cursor-pointer ${tab === 'comments'

                                ? 'bg-[#DDDDDD] dark:bg-white text-black border-transparent'

                                : 'bg-transparent text-black/60 dark:text-white/60 border-transparent hover:text-black dark:hover:text-white'

                                }`}

                        >

                            <img
                                src={commentIcon}
                                alt="Comments"
                                className={`h-4 w-4 ${tab === 'comments' ? '' : 'dark:invert'}`}
                            />

                            Comments

                        </button>

                    </div>



                    {tab === 'details' && (
                        <>
                            {/* HORIZONTAL DIVIDER */}

                            <div className="mt-6 border-t border-white/90 dark:border-white/90"></div>



                            {/* META BAR - Channel Info */}

                            <div className="mt-6 flex items-center justify-between gap-4 bg-white dark:bg-[#1A1A1A] rounded-2xl px-5 py-3.5  dark:border-white/5">

                                <div className="flex items-center gap-3 text-sm text-gray-900 dark:text-white">

                                    <img src={defaultLogo} alt="Channel" className="h-6 w-6 object-contain hidden md:block" />


                                    <span className="font-bold hidden md:block">{channelName}</span>

                                    <div className="flex items-center gap-2 text-gray-500 dark:text-white/70">

                                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">

                                            <circle cx="12" cy="12" r="10" />

                                            <polyline points="12 6 12 12 16 14" />

                                        </svg>

                                        <span>{formatDate(newsItem?.published_at || newsItem?.publishedAt || newsItem?.pub_date || newsItem?.pubDate || newsItem?.created_at || newsItem?.createdAt || newsItem?.fetch_date || newsItem?.fetchDate)}</span>

                                    </div>

                                </div>



                                <div className="flex items-center gap-3">

                                    {/* Audio Button */}

                                    {/* Audio Button */}

                                    <button

                                        onClick={handleAudioClick}

                                        disabled={isLoadingAudio}

                                        className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer border ${isPlayingAudio

                                            ? 'bg-emerald-500 border-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.4)]'

                                            : 'bg-[#DDDDDD] dark:bg-transparent border-gray-300 dark:border-white/20 hover:border-gray-400 dark:hover:border-white/40 text-gray-700 dark:text-white'

                                            }`}

                                    >

                                        {isLoadingAudio ? (

                                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-400 dark:border-white/30 border-t-gray-700 dark:border-t-white" />

                                        ) : (

                                            <>

                                                {isPlayingAudio ? (

                                                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">

                                                        <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />

                                                    </svg>

                                                ) : (

                                                    <img src={audioIcon} alt="Audio" className="h-4 w-4 dark:invert-0" style={{ filter: 'none' }} />

                                                )}

                                            </>

                                        )}

                                        <span>{getAudioButtonText(isPlayingAudio)}</span>

                                    </button>



                                    {/* Share Button */}

                                    <button

                                        onClick={handleShare}

                                        className="flex items-center justify-center h-9 w-9 bg-white hover:bg-gray-100 text-black rounded-full transition-colors cursor-pointer border border-gray-200 dark:border-transparent">

                                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">

                                            <circle cx="18" cy="5" r="3" />

                                            <circle cx="6" cy="12" r="3" />

                                            <circle cx="18" cy="19" r="3" />

                                            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />

                                            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />

                                        </svg>

                                    </button>

                                </div>

                            </div>

                            {/* Horizontal Divider Line */}
                            <div className="border-t border-black/300 dark:border-white/10"></div>
                        </>
                    )}


                    {/* CONTENT */}

                    {tab === 'details' && (

                        <article className="mt-6 space-y-5">

                            <h1 className="text-2xl font-bold">{title}</h1>



                            {summary && (
                                <div className="text-base leading-relaxed opacity-80 text-black/80 dark:text-white/80">
                                    {formattedSummary.length > 0 ? (
                                        formattedSummary.map((paragraph, index) => (
                                            <React.Fragment key={index}>
                                                <p className="mb-4 text-justify">
                                                    {paragraph}
                                                </p>
                                                <GoogleAd slot="1234567890" className="my-6" />
                                            </React.Fragment>
                                        ))
                                    ) : (
                                        <p>{summary}</p>
                                    )}
                                </div>
                            )}



                            {/* {newsItem?.news_link && (

                                <div className="flex justify-center mt-4">

                                    <a

                                        href={newsItem.news_link}

                                        target="_blank"

                                        rel="noreferrer"

                                        className="inline-block rounded-full border px-6 py-2 text-sm font-semibold hover:bg-black/5 dark:hover:bg-white/10 transition-colors"

                                    >

                                        Read Full News →

                                    </a>

                                </div>

                            )} */}

                        </article>

                    )}



                    {tab === 'comments' && (

                        <div className="mt-6 space-y-6">

                            {/* Comments List */}

                            <div className="space-y-4">

                                <h3 className="text-lg font-bold flex items-center gap-2">

                                    <span className="w-1 h-5 bg-red-500 rounded-full"></span>

                                    Comments

                                </h3>



                                {loadingComments ? (

                                    <div className="text-center py-8 text-white/60">Loading comments...</div>

                                ) : comments.length === 0 ? (

                                    <div className="text-center py-8 text-white/60">No comments yet. Be the first to comment!</div>

                                ) : (

                                    comments.map((comment) => (

                                        <div key={comment.id} className="bg-gray-100 dark:bg-[#1A1A1A] rounded-2xl p-4 space-y-3">

                                            <div className="flex items-start gap-3">

                                                <div className="w-10 h-10 rounded-full bg-linear-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shrink-0">

                                                    {comment.user_name?.charAt(0).toUpperCase() || 'U'}

                                                </div>

                                                <div className="flex-1 min-w-0">

                                                    <div className="flex items-center gap-2 flex-wrap">

                                                        <span className="font-bold text-gray-900 dark:text-white">{comment.user_name || 'Anonymous'}</span>

                                                        <span className="text-xs text-gray-500 dark:text-white/50">{formatDate(comment.created_at)}</span>

                                                    </div>

                                                    <p className="mt-2 text-sm text-gray-700 dark:text-white/80 leading-relaxed whitespace-pre-wrap wrap-break-word">

                                                        {comment.user_comment}

                                                    </p>

                                                </div>

                                            </div>

                                        </div>

                                    ))

                                )}

                            </div>



                            {/* Add Comment Form */}

                            <div className="space-y-4">

                                <h3 className="text-lg font-bold flex items-center gap-2">

                                    <span className="w-1 h-5 bg-red-500 rounded-full"></span>

                                    Add A Comment

                                </h3>



                                <div className="space-y-3">

                                    <div>

                                        <label className="block text-sm font-medium text-gray-700 dark:text-white/80 mb-2">Comment</label>

                                        <textarea

                                            value={newComment}

                                            onChange={(e) => setNewComment(e.target.value)}

                                            placeholder="Write your comment here..."

                                            rows={4}

                                            className="w-full bg-gray-100 dark:bg-[#1A1A1A] border border-gray-300 dark:border-white/10 rounded-xl px-4 py-3 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-white/40 focus:outline-none focus:border-gray-400 dark:focus:border-white/30 transition-colors resize-none"

                                        />

                                    </div>



                                    <div className="flex justify-end">

                                        <button

                                            onClick={async () => {

                                                if (!newComment.trim()) return;

                                                setPostingComment(true);

                                                try {

                                                    const authToken = localStorage.getItem('authToken');

                                                    if (!authToken) {

                                                        alert('Please login to comment');

                                                        return;

                                                    }



                                                    // Robust ID extraction: Handle MongoDB ObjectIds, strings, or integers
                                                    const rawId = newsItem.id || newsItem._id || newsItem.news_id;
                                                    const newsId = rawId ? String(rawId) : null;

                                                    if (!newsId) {
                                                        console.error("News ID missing. Raw Object:", newsItem);
                                                        alert("Error: News ID is missing. Please reload the page.");
                                                        setPostingComment(false);
                                                        return;
                                                    }

                                                    const payload = {
                                                        news_id: newsId,
                                                        user_comment: newComment.trim()
                                                    };
                                                    // console.log('📝 Posting comment payload:', payload);

                                                    const response = await fetch(`${API_BASE_URL}/comments/`, {

                                                        method: 'POST',

                                                        headers: {

                                                            'Authorization': authToken.startsWith('Bearer ') ? authToken : `Bearer ${authToken}`,

                                                            'Content-Type': 'application/json'

                                                        },

                                                        body: JSON.stringify(payload)

                                                    });

                                                    if (response.ok) {

                                                        const newCommentData = await response.json();

                                                        // Ensure new comment has necessary fields for display immediately

                                                        const formattedComment = {

                                                            ...newCommentData,

                                                            user_name: newCommentData.user_name || 'You',

                                                            created_at: newCommentData.created_at || new Date().toISOString()

                                                        };

                                                        setComments(prev => [formattedComment, ...prev]);

                                                        setNewComment('');

                                                    } else {

                                                        const errorText = await response.text();
                                                        console.error('❌ Comment API Error raw:', errorText);

                                                        let errorMessage = 'Failed to post comment';

                                                        try {

                                                            const errorJson = JSON.parse(errorText);

                                                            // Handle Pydantic 422 array
                                                            if (Array.isArray(errorJson.detail)) {
                                                                errorMessage = errorJson.detail.map(err => `${err.loc.join('.')}: ${err.msg}`).join(', ');
                                                            } else {
                                                                errorMessage = errorJson.message || errorJson.detail || errorJson.error || JSON.stringify(errorJson);
                                                            }

                                                        } catch (e) {

                                                            errorMessage = errorText || 'Failed to post comment (Unknown Error)';

                                                        }

                                                        console.error('Comment posting failed:', response.status, errorMessage);

                                                        // Show detailed error for debugging
                                                        if (typeof errorMessage === 'string' && errorMessage.includes('Field required')) {
                                                            alert(`Submission Error: Missing Field. Details: ${errorMessage}`);
                                                        } else {
                                                            alert(`Error: ${errorMessage}`);
                                                        }

                                                    }

                                                } catch (error) {

                                                    console.error('Error posting comment:', error);

                                                    alert('Error posting comment');

                                                } finally {

                                                    setPostingComment(false);

                                                }

                                            }}

                                            disabled={!newComment.trim() || postingComment}

                                            className="px-6 py-2.5 bg-[#333333] text-white hover:bg-[#333333]/90 dark:bg-white dark:text-black font-semibold rounded-lg dark:hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"

                                        >

                                            {postingComment ? 'Sending...' : 'Send Comment'}

                                        </button>

                                    </div>

                                </div>

                            </div>

                        </div>

                    )}

                </section>



                {/* SIDEBAR */}
                <aside className="w-full lg:w-[320px]">
                    <div className="flex h-full min-h-screen flex-col gap-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 content-start gap-4">
                            <div className="col-span-full lg:col-span-1">
                                <h3 className="text-lg font-bold mb-2">Related News</h3>
                            </div>

                            {loadingRelated && (
                                <p className="text-sm opacity-50 col-span-full">Loading…</p>
                            )}

                            {!loadingRelated && relatedNews.length === 0 && (
                                <p className="text-sm opacity-50 col-span-full">No related news found</p>
                            )}

                            {relatedNews.map((item, index) => {
                                const itemImage = (Array.isArray(item.images) && item.images[0]) ||
                                    item.image_url || item.image ||
                                    item.media_url || item.cover_image || item.thumbnail || inaiLogo;

                                const itemTitle = item.title || item.clean_title || item.original_title ||
                                    item.headline || item.name || 'Untitled';

                                const itemId = item.id || item._id || Math.random();

                                return (
                                    <React.Fragment key={itemId}>
                                        <div
                                            onClick={() =>
                                                navigate('/news-detail', {
                                                    state: { newsItem: item },
                                                })
                                            }
                                            className="cursor-pointer space-y-2 group"
                                        >
                                            <div className="aspect-video rounded-lg overflow-hidden bg-black/5">
                                                <img
                                                    src={itemImage}
                                                    alt={itemTitle}
                                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                    onError={(e) => {
                                                        e.target.src = inaiLogo;
                                                    }}
                                                />
                                            </div>
                                            <p className="text-sm font-semibold line-clamp-2 text-black/90 dark:text-white/90 group-hover:text-blue-500 transition-colors">
                                                {itemTitle}
                                            </p>
                                        </div>
                                        {(index + 1) % 2 === 0 && (
                                            <GoogleAd slot="1234567890" className="my-4" />
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </div>

                    </div>
                </aside>

            </main>

        </div>

    );

};



export default NewsDetail;

