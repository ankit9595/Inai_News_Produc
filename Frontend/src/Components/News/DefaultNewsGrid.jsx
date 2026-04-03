import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import inaiDarkLogo from '../../assets/icons/inai_dark.svg';
import inaiLightLogo from '../../assets/icons/inai_light.svg';
import defaultNewsImage from '../../assets/images/default_news.svg';
import localCityIcon from '../../assets/icons/Local City.svg';
import originalsIcon from '../../assets/icons/Orignals Technology.svg';
import { getLanguageId, categoryToSlug } from '../../Config/Categories';
import Loading from '../Loading/Loading';
import { API_BASE_URL, API_ENDPOINTS, speakText } from '../../services/api';
import { useTheme } from '../../Context/ThemeContext';
import GoogleAd from '../GoogleAd';






const formatTimeAgo = (timestamp) => {
    if (!timestamp) return 'Just now';
    try {
        const date = new Date(timestamp);
        if (isNaN(date.getTime())) return 'Just now';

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
            month: 'short'
        });
    } catch {
        return 'Just now';
    }
};

const formatTechDate = (timestamp) => {
    if (!timestamp) return '';
    try {
        const date = new Date(timestamp);
        if (isNaN(date.getTime())) return '';

        const userLang = localStorage.getItem('preferredLanguage') || 'English';
        const isGujarati = userLang === 'Gujarati' || userLang === 'ગુજરાતી';
        const isHindi = userLang === 'Hindi' || userLang === 'हिंदी';
        const locale = isGujarati ? 'gu-IN' : (isHindi ? 'hi-IN' : 'en-US');

        const weekday = date.toLocaleDateString(locale, { weekday: 'long' });
        const dateStr = date.toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' });
        return `${weekday} | ${dateStr}`.toUpperCase();
    } catch {
        return '';
    }
};

const stripHtml = (html) => {
    if (!html) return '';
    let text = html;

    // 1. Replace block tags & breaks with SPACE
    text = text.replace(/<br\s*\/?>/gi, ' ');
    text = text.replace(/<\/(p|div|article|section|h[1-6]|li|tr)>/gi, ' ');

    // 2. Unescape entities
    text = text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

    // 3. Remove all ID/Class/Style attributes completely
    text = text.replace(/\s(class|id|style|width|height|src|href)="[^"]*"/gi, '');
    text = text.replace(/\s(class|id|style|width|height|src|href)='[^']*'/gi, '');

    // 4. Remove all remaining tags
    text = text.replace(/<[^>]*>?/gm, '');

    // 5. Remove Mso/Office junk
    text = text.replace(/Mso\w+/gi, '');

    // 6. WHITESPACE & ARTIFACT CLEANUP (Aggressive)
    text = text.replace(/[\r\n\t\v\f\u2028\u2029]+/g, ' '); // Visible & Invisible Newlines
    text = text.replace(/\s+/g, ' ');                      // Collapse generic spaces

    // 7. Remove literal "..." artifacts from backend truncation
    text = text.replace(/^\s*\.+\s*/, '');  // Remove leading dots
    text = text.replace(/\s*\.+\s*$/, '');  // Remove trailing dots

    return text.trim();
};

// --- COMPONENTS ---

// 1. Top Section Components
const FeaturedTopCard = ({ item, onClick, onMouseEnter }) => {
    const [imgLoading, setImgLoading] = useState(true);
    const { theme } = useTheme();
    const defaultLogo = theme === 'dark' ? inaiDarkLogo : inaiLightLogo;

    // Standardized Image Logic
    const imageSrc = item.image_url || item.image || item.media_url || item.cover_image || defaultNewsImage;


    return (
        <article
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            className="group cursor-pointer transition-all duration-300"
        >
            {/* Title and Description ABOVE the image */}
            <div className="mb-4 space-y-2">
                <h2 className="text-xl font-bold text-black dark:text-white md:text-2xl lg:text-3xl leading-tight">
                    {item.title || item.original_title || 'Untitled'}
                </h2>
                <p className="text-sm text-black/60 dark:text-white/60 line-clamp-2 md:text-base">
                    {stripHtml(item.fullContent || item.ai_description || item.description || item.original_description)}
                </p>
            </div>

            {/* Image Container with overlay elements */}
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-gray-100 dark:bg-gray-900">
                {imgLoading && (
                    <div className="absolute inset-0 z-10">
                        <Loading simple className="h-full bg-black/5 dark:bg-white/5 backdrop-blur-sm" />
                    </div>
                )}
                <img
                    src={(Array.isArray(item.images) && item.images[0]) || item.image_url || item.image || item.media_url || item.cover_image || defaultNewsImage}
                    alt={item.title || item.original_title}
                    className={`h-full w-full object-cover transition-all duration-700 group-hover:scale-105 ${imgLoading ? 'opacity-0' : 'opacity-100'}`}
                    onLoad={() => setImgLoading(false)}
                    onError={(e) => {
                        e.target.src = defaultNewsImage;
                        setImgLoading(false);
                    }}
                />

                {/* Subtle gradient overlay at bottom for text readability */}
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent" />

                {/* Category Badge - Top Left */}
                <span className="absolute left-4 top-4 z-20 inline-block rounded-full bg-white px-4 py-1.5 text-xs font-bold text-black shadow-md">
                    {item.category_name || 'News'}
                </span>

                {/* Bottom Bar - Source Left, Time Right */}
                <div className="absolute bottom-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-3">
                    {/* Source - Left */}
                    <div className="flex items-center gap-2">
                        <div className="h-6 w-6 overflow-hidden flex items-center justify-center">
                            <img src={defaultLogo} alt="" className="h-full w-full object-cover" />
                        </div>
                        <span className="text-sm font-semibold text-white">INAI News</span>
                    </div>

                    {/* Timestamp - Right */}
                    <div className="flex items-center gap-1.5 text-xs text-white/90">
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <span>{formatTimeAgo(item.published_at || item.publishedAt || item.pub_date || item.pubDate || item.created_at || item.createdAt || item.fetch_date || item.fetchDate)}</span>
                    </div>
                </div>
            </div>
        </article>
    );
};

const RegularListCard = ({ item, onClick, onMouseEnter }) => {
    const [imgLoading, setImgLoading] = useState(true);
    const { theme } = useTheme();
    const defaultLogo = theme === 'dark' ? inaiDarkLogo : inaiLightLogo;

    // Standardized Image Logic
    const imageSrc = item.image_url || item.image || item.media_url || item.cover_image || defaultNewsImage;

    // Priority: published_at -> pub_date -> created_at -> fetch_date (fallback only)
    const displayTime = formatTimeAgo(item.published_at || item.publishedAt || item.pub_date || item.pubDate || item.created_at || item.createdAt || item.fetch_date || item.fetchDate);

    return (
        <article
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            className="group flex cursor-pointer gap-3 xxs:gap-4 border-b border-black/10 dark:border-white/10 py-4 xxs:py-5 transition-all last:border-0 hover:border-black/20 dark:hover:border-white/20 lg:gap-6"
        >
            <div className="flex flex-1 flex-col justify-start gap-1.5 xxs:gap-2">
                <h3 className="text-base xxs:text-lg font-bold leading-snug text-black dark:text-white group-hover:text-emerald-500 font-sans transition-colors duration-200">
                    {item.title || item.original_title || 'Untitled'}
                </h3>
                <p className="line-clamp-3 text-xs xxs:text-sm leading-relaxed text-black/60 dark:text-white/60 transition-colors duration-200">
                    {stripHtml(item.fullContent || item.ai_description || item.description || item.original_description)}
                </p>
                <div className="mt-auto flex items-center gap-3 pt-1">
                    <div className="flex items-center gap-2">
                        <div className="h-5 w-5 overflow-hidden ">
                            <img src={defaultLogo} alt="" className="h-full w-full object-cover" />
                        </div>
                        <span className="text-xs font-medium text-black/80 dark:text-white">
                            INAI News
                        </span>
                    </div>


                    {/* Timestamp - Right with clock icon */}
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-white/60">
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <span>{displayTime}</span>
                    </div>
                </div>
            </div>
            <div className="relative h-20 w-20 xxs:h-24 xxs:w-24 xs:h-28 xs:w-28 shrink-0 overflow-hidden rounded-lg bg-gray-200 dark:bg-gray-800 md:h-32 md:w-32 transition-colors duration-200">
                <span className="absolute left-1 top-1 xxs:left-1.5 xxs:top-1.5 z-10 rounded-full bg-white dark:bg-zinc-800 px-1.5 py-0.5 text-[7px] xxs:text-[8px] font-bold uppercase tracking-wide text-black dark:text-white shadow-sm">
                    {item.category_name || 'News'}
                </span>

                {imgLoading && (
                    <div className="absolute inset-0 z-10">
                        <Loading simple className="h-full bg-black/5 dark:bg-white/5 backdrop-blur-sm" />
                    </div>
                )}
                <img
                    src={(Array.isArray(item.images) && item.images[0]) || item.image_url || item.image || item.media_url || item.cover_image || defaultNewsImage}
                    alt={item.title || item.original_title}
                    className={`h-full w-full object-cover transition-all duration-500 group-hover:scale-105 ${imgLoading ? 'opacity-0' : 'opacity-100'}`}
                    onLoad={() => setImgLoading(false)}
                    onError={(e) => {
                        e.target.src = defaultNewsImage;
                        setImgLoading(false);
                    }}
                />
            </div>
        </article>
    );
};






// 3. New Design Components for State Section
const StateFeaturedCard = ({ item, onClick, onMouseEnter }) => {
    const [imgLoading, setImgLoading] = useState(true);
    const { theme } = useTheme();
    const defaultLogo = theme === 'dark' ? inaiDarkLogo : inaiLightLogo;
    // Use fallback image if none provided
    const imageSrc = (Array.isArray(item.images) && item.images[0]) || item.image_url || item.image || item.media_url || item.cover_image || defaultNewsImage;

    return (
        <div
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            className="group relative w-full h-[450px] xs:h-[500px] lg:h-[600px] xl:h-[650px] overflow-hidden rounded-2xl cursor-pointer"
        >
            {imgLoading && (
                <div className="absolute inset-0 z-10 bg-gray-200 dark:bg-gray-800 animate-pulse" />
            )}
            <img
                src={imageSrc}
                alt=""
                className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${imgLoading ? 'opacity-0' : 'opacity-100'}`}
                onLoad={() => setImgLoading(false)}
                onError={(e) => { e.target.src = defaultNewsImage; setImgLoading(false); }}
            />
            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

            {/* Top Left generic Pill */}
            <span className="absolute top-6 left-6 bg-white text-black text-xs font-bold px-4 py-1.5 rounded-full shadow-lg z-20">
                {item.category_name || 'State'}
            </span>

            {/* Bottom Content */}
            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 flex flex-col gap-4 z-20">
                {/* Metadata Line */}
                <div className="flex items-center justify-between text-white/90 text-xs md:text-sm font-medium">
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full overflow-hidden bg-white/10 backdrop-blur-sm p-0.5">
                            <img src={defaultLogo} className="w-full h-full object-cover" alt="Source" />
                        </div>
                        <span>INAI News</span>
                    </div>

                    <div className="flex items-center gap-1.5 bg-black/30 px-2 py-1 rounded-full backdrop-blur-sm">
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                        <span>{formatTimeAgo(item.published_at || item.publishedAt || item.pub_date || item.pubDate || item.created_at || item.createdAt || item.fetch_date || item.fetchDate)}</span>
                    </div>
                </div>

                <div className="space-y-3">
                    <h3 className="text-xl md:text-3xl lg:text-3xl font-bold text-white leading-tight font-sans drop-shadow-md line-clamp-3">
                        {item.title || item.original_title}
                    </h3>
                    <p className="text-white/80 text-sm md:text-base line-clamp-2 md:line-clamp-2 leading-relaxed max-w-4xl drop-shadow-sm">
                        {stripHtml(item.fullContent || item.description)}
                    </p>
                </div>
            </div>
        </div>
    );
};

const StateSideCard = ({ item, onClick, onMouseEnter }) => {
    const [imgLoading, setImgLoading] = useState(true);
    const { theme } = useTheme();
    const defaultLogo = theme === 'dark' ? inaiDarkLogo : inaiLightLogo;
    const imageSrc = (Array.isArray(item.images) && item.images[0]) || item.image_url || item.image || item.media_url || item.cover_image || defaultNewsImage;

    return (
        <div
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            className="flex flex-col gap-4 group cursor-pointer"
        >
            {/* Image with internal overlay for meta */}
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-gray-100 dark:bg-gray-900 shadow-sm border border-black/5 dark:border-white/5">
                {imgLoading && <div className="absolute inset-0 z-10 bg-gray-200 dark:bg-gray-800 animate-pulse" />}
                <img
                    src={imageSrc}
                    alt={item.title || item.original_title || "News"}
                    className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${imgLoading ? 'opacity-0' : 'opacity-100'}`}
                    onLoad={() => setImgLoading(false)}
                    onError={(e) => { e.target.src = defaultNewsImage; setImgLoading(false); }}
                />

                {/* Category Pill */}
                <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-black text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm z-20">
                    {item.category_name || 'News'}
                </span>

                {/* Overlay Metadata at bottom of image */}
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/60 to-transparent flex items-center justify-between text-white/90 text-[11px] font-medium z-20">
                    <div className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full overflow-hidden bg-white/10 p-0.5">
                            <img src={defaultLogo} className="w-full h-full object-cover" alt="" />
                        </div>
                        <span>INAI News</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-90">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                        <span>{formatTimeAgo(item.published_at || item.publishedAt || item.pub_date || item.pubDate || item.created_at || item.createdAt || item.fetch_date || item.fetchDate)}</span>
                    </div>
                </div>
            </div>

            {/* Content Below */}
            <div className="space-y-1.5 px-0.5">
                <h3 className="text-lg font-bold text-black dark:text-white leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-500 transition-colors line-clamp-2">
                    {item.title || item.original_title}
                </h3>
                <p className="text-sm text-black/60 dark:text-white/60 line-clamp-2 leading-relaxed">
                    {stripHtml(item.fullContent || item.description)}
                </p>
            </div>
        </div>
    );
};

const EntertainmentGridCard = ({ item, onClick, onMouseEnter }) => {
    const [imgLoading, setImgLoading] = useState(true);
    const { theme } = useTheme();
    const defaultLogo = theme === 'dark' ? inaiDarkLogo : inaiLightLogo;
    const imageSrc = (Array.isArray(item.images) && item.images[0]) || item.image_url || item.image || item.media_url || item.cover_image || defaultNewsImage;

    return (
        <article
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            className="flex group cursor-pointer bg-black/5 dark:bg-white/5 p-3 rounded-2xl hover:bg-black/10 dark:hover:bg-white/10 transition-colors duration-200"
        >
            {/* Image Left */}
            <div className="w-24 h-24 xs:w-32 xs:h-32 shrink-0 overflow-hidden rounded-xl bg-gray-200 dark:bg-zinc-800">
                {imgLoading && <div className="absolute inset-0 z-10 animate-pulse bg-gray-200 dark:bg-zinc-800" />}
                <img
                    src={imageSrc}
                    alt={item.title || item.original_title || "News"}
                    className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${imgLoading ? 'opacity-0' : 'opacity-100'}`}
                    onLoad={() => setImgLoading(false)}
                    onError={(e) => { e.target.src = defaultNewsImage; setImgLoading(false); }}
                />
            </div>

            {/* Content Right */}
            <div className="flex flex-col justify-between ml-4 flex-1 py-1">
                <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-black dark:text-white leading-snug line-clamp-2 font-sans">
                        {item.title || item.original_title}
                    </h3>
                    <p className="text-xs text-black/60 dark:text-white/60 line-clamp-2 leading-relaxed">
                        {stripHtml(item.fullContent || item.description)}
                    </p>
                </div>

                <div className="flex items-center justify-between mt-2 text-[10px] xs:text-xs font-medium text-black/50 dark:text-white/50">
                    <div className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full overflow-hidden bg-white/10 p-0.5">
                            <img src={defaultLogo} className="w-full h-full object-cover grayscale opacity-70" alt="Source" />
                        </div>
                        <span>INAI News</span>
                    </div>

                    <div className="flex items-center gap-1">
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                        <span>{formatTimeAgo(item.published_at || item.publishedAt || item.pub_date || item.pubDate || item.created_at || item.createdAt || item.fetch_date || item.fetchDate)}</span>
                    </div>
                </div>
            </div>
        </article>
    );
};

const TechnologyCard = ({ item, onClick, onMouseEnter }) => {
    const [imgLoading, setImgLoading] = useState(true);
    const imageSrc = (Array.isArray(item.images) && item.images[0]) || item.image_url || item.image || item.media_url || item.cover_image || defaultNewsImage;
    const dateStr = formatTechDate(item.published_at || item.publishedAt || item.pub_date || item.pubDate || item.created_at || item.createdAt || item.fetch_date || item.fetchDate);

    return (
        <article
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            className="group cursor-pointer flex flex-col gap-4"
        >
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-gray-200 dark:bg-zinc-800">
                {imgLoading && <div className="absolute inset-0 z-10 animate-pulse bg-gray-200 dark:bg-zinc-800" />}
                <img
                    src={imageSrc}
                    alt={item.title || item.original_title}
                    className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${imgLoading ? 'opacity-0' : 'opacity-100'}`}
                    onLoad={() => setImgLoading(false)}
                    onError={(e) => { e.target.src = defaultNewsImage; setImgLoading(false); }}
                />
            </div>

            <div className="flex flex-col gap-2">
                <span className="text-[11px] font-bold tracking-widest text-gray-500 dark:text-gray-400 uppercase">
                    {dateStr}
                </span>
                <h3 className="text-xl font-bold text-black dark:text-white leading-tight line-clamp-2 font-sans group-hover:text-blue-600 dark:group-hover:text-blue-500 transition-colors">
                    {item.title || item.original_title}
                </h3>
                <p className="text-sm text-black/60 dark:text-white/60 line-clamp-3 leading-relaxed">
                    {stripHtml(item.fullContent || item.description)}
                </p>
            </div>
        </article>
    );
};

const DefaultNewsGrid = ({ hideChatbot }) => {
    const navigate = useNavigate();
    const [newsByCategory, setNewsByCategory] = useState(() => {
        const cached = sessionStorage.getItem('newsByCategory');
        return cached ? JSON.parse(cached) : {};
    });
    const [categories, setCategories] = useState(() => {
        const cached = sessionStorage.getItem('categoriesMap');
        return cached ? JSON.parse(cached) : {};
    });
    const [loading, setLoading] = useState(() => {
        const cachedNews = sessionStorage.getItem('newsByCategory');
        const cachedCats = sessionStorage.getItem('categoriesMap');
        return !(cachedNews && cachedCats);
    });
    const [error, setError] = useState(null);
    const audioPrefetchCache = useRef(new Set());

    // 🚀 SMART PRE-FETCH: Trigger audio generation on hover
    const handleNewsHover = async (item) => {
        const id = item.id || item._id;
        if (!id || audioPrefetchCache.current.has(id)) return;

        try {
            audioPrefetchCache.current.add(id); // Only pre-fetch once
            const userLang = localStorage.getItem('preferredLanguage') || 'English';
            const langCodeMap = { 'English': 'en', 'ગુજરાતી': 'gu', 'Gujarati': 'gu', 'हिंदी': 'hi', 'Hindi': 'hi' };
            const lang = langCodeMap[userLang] || 'gu';

            console.log("🕒 Speed Hack: Pre-fetching audio for", id);
            await speakText({
                newsId: String(id),
                title: item.title || item.clean_title || "",
                fullContent: item.fullContent || item.description || "",
                languageCode: lang
            });
        } catch (err) {
            console.warn("Silent pre-fetch failed:", err);
        }
    };

    const handleNewsClick = (item) => {
        sessionStorage.setItem('isBackNav', 'true');
        navigate('/news-detail', { state: { newsItem: item } });
    };

    const handleViewMore = (categoryName) => {
        if (!categoryName) return;

        // Convert category name to slug for URL
        const slug = categoryToSlug(categoryName);

        console.log(`🔗 Navigating to category: ${categoryName} -> ${slug}`);
        navigate(`/category/${slug}`);
    };

    useEffect(() => {
        const fetchNewsData = async () => {
            // Check session storage first
            const cachedNews = sessionStorage.getItem('newsByCategory');
            const cachedCats = sessionStorage.getItem('categoriesMap');

            if (cachedNews && cachedCats) {
                try {
                    console.log('📦 Loading news from session cache...');
                    setNewsByCategory(JSON.parse(cachedNews));
                    setCategories(JSON.parse(cachedCats));
                    setLoading(false);
                } catch (e) {
                    console.error('❌ Failed to parse cached news:', e);
                    sessionStorage.removeItem('newsByCategory');
                    sessionStorage.removeItem('categoriesMap');
                    setLoading(true);
                }
            } else {
                setLoading(true);
            }

            try {
                const token = localStorage.getItem('authToken');
                const userLang = localStorage.getItem('preferredLanguage') || 'English';
                const langId = getLanguageId(userLang);

                const headers = {
                    'Content-Type': 'application/json'
                };
                if (token) {
                    headers['Authorization'] = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
                }

                // Step 1: Fetch all categories from /categories endpoint
                console.log('📂 Fetching categories from /categories/ endpoint (Hardcoded Fix)...');
                const categoriesResponse = await fetch(`${API_BASE_URL}/categories/`, {
                    headers: headers
                });

                if (!categoriesResponse.ok) {
                    throw new Error(`Categories API failed with status ${categoriesResponse.status}`);
                }

                const categoriesData = await categoriesResponse.json();
                console.log('📂 Categories API response:', categoriesData);

                // Extract categories (could be in 'categories' or directly as array)
                const categoriesArray = categoriesData.categories || categoriesData || [];

                if (!Array.isArray(categoriesArray)) {
                    console.error('❌ Categories is not an array:', categoriesData);
                    setNewsByCategory({});
                    setCategories({});
                    return;
                }

                // console.log(`✅ Found ${categoriesArray.length} categories from API`);

                // Build category map (id -> name)
                const categoryMap = {};
                categoriesArray.forEach(cat => {
                    categoryMap[cat.id] = cat.name;
                    console.log(`  - Category ID ${cat.id}: ${cat.name}`);
                });

                setCategories(categoryMap);
                sessionStorage.setItem('categoriesMap', JSON.stringify(categoryMap));
                console.log('✅ Category map created with', Object.keys(categoryMap).length, 'categories');

                // Step 2: Fetch all news
                console.log(`📰 Fetching news for language ID: ${langId}...`);
                // Step 2: Fetch News
                // Fetch more items to ensure we get news from ALL categories
                const newsResponse = await fetch(`${API_BASE_URL}${API_ENDPOINTS.NEWS}?language_id=${langId}&limit=1000`, {
                    headers: headers
                });

                if (!newsResponse.ok) {
                    throw new Error(`News API failed with status ${newsResponse.status}`);
                }

                const newsData = await newsResponse.json();
                const newsItems = newsData.news || newsData.data || newsData.results || [];

                console.log(`📊 Fetched ${newsItems.length} news items`);

                // 🔍 DEBUG: Show first 5 news items with their category_id
                console.log('🔍 Sample news items with category_id:');
                newsItems.slice(0, 5).forEach((item, idx) => {
                    console.log(`  ${idx + 1}. "${item.title?.substring(0, 40)}" - category_id: ${item.category_id}, category_name: ${item.category_name}`);
                });

                // 🔍 DEBUG: Show all fields from first news item
                if (newsItems.length > 0) {
                    console.log('🔍 All fields in first news item:', Object.keys(newsItems[0]));
                    console.log('🔍 First news item full data:', newsItems[0]);
                }

                // Step 3: Group news by categoryId (backend uses camelCase!)
                const grouped = {};
                newsItems.forEach(item => {
                    // Backend sends 'categoryId' not 'category_id'!
                    let catId = item.categoryId || item.category_id;

                    // Default to Top News category if missing
                    if (!catId) {
                        catId = '69775e2d3498901cf975dbb3'; // Top News ID
                    }

                    // Enrich with category_name from our map
                    if (!item.category_name && categoryMap[catId]) {
                        item.category_name = categoryMap[catId];
                    }

                    if (!grouped[catId]) {
                        grouped[catId] = [];
                    }
                    grouped[catId].push(item);
                });

                setNewsByCategory(grouped);
                sessionStorage.setItem('newsByCategory', JSON.stringify(grouped));

                // Debug: Show distribution
                console.log('📊 News distribution across categories:');
                Object.keys(grouped).forEach(id => {
                    console.log(`  - ${categoryMap[id] || `Category ${id}`}: ${grouped[id].length} news items`);
                });

                // 🏎️ MEGA SPEED HACK: Pre-generate audio for top 5 news items in background
                // This uses the hover logic to trigger backend TTS generation
                setTimeout(() => {
                    console.log("⚡ Starting background TTS pre-generation for top items...");
                    const topItems = newsItems.slice(0, 5);
                    topItems.forEach((item, index) => {
                        // Stagger the calls by 1.5 seconds to avoid overwhelming the server
                        setTimeout(() => {
                            const id = item.id || item._id;
                            if (id && !audioPrefetchCache.current.has(id)) {
                                console.log(`⚡ Pre-generating audio for item ${index + 1}:`, id);
                                handleNewsHover(item);
                            }
                        }, index * 1500);
                    });
                }, 1500);

            } catch (err) {
                console.error('Error fetching news:', err);
                if (!sessionStorage.getItem('newsByCategory')) {
                    setError(err.message);
                }
            } finally {
                setLoading(false);
            }
        };

        fetchNewsData();
    }, []);

    if (loading) {
        return <Loading />;
    }

    if (error) {
        // Fallback basic UI for error
        return (
            <div className="text-center py-20 text-gray-500 dark:text-white/50">
                <p>Unable to load news feed at this moment.</p>
                <p className="text-xs mt-2 opacity-50">{error}</p>
            </div>
        );
    }

    // Flatten all news from all categories into a single array
    const allNewsItems = [];
    Object.keys(newsByCategory).forEach(catId => {
        const items = newsByCategory[catId] || [];
        allNewsItems.push(...items);
    });

    console.log(`📰 Total news items across all categories: ${allNewsItems.length}`);

    // Helper function to find category ID by name (case-insensitive, partial match)
    const findCategoryId = (searchName) => {
        const lowerSearch = searchName.toLowerCase();
        for (const [id, name] of Object.entries(categories)) {
            const lowerName = name.toLowerCase();
            if (lowerName.includes(lowerSearch) || lowerSearch.includes(lowerName)) {
                return id;
            }
        }
        return null;
    };

    // Helper function to get news items by category name
    const getNewsByCategory = (categoryName, limit = 10) => {
        const categoryId = findCategoryId(categoryName);
        if (!categoryId) {
            console.warn(`⚠️ Category "${categoryName}" not found`);
            return [];
        }
        const items = newsByCategory[categoryId] || [];
        console.log(`✅ Found ${items.length} items for category "${categoryName}" (ID: ${categoryId})`);
        return items.slice(0, limit);
    };

    // Top News Section - First 4 items from all news
    const featuredItem = allNewsItems[0];
    const listItems = allNewsItems.slice(1, 4);

    // State Section - Get news from "State" or "Gujarat" category
    const stateNewsItems = getNewsByCategory('State', 3);
    const stateFeatured = stateNewsItems[0];
    const stateSide = stateNewsItems[1];
    const stateSide2 = stateNewsItems[2];
    console.log('🏛️ State Section:', {
        total: stateNewsItems.length,
        hasFeatured: !!stateFeatured,
        hasSide: !!stateSide,
        hasSide2: !!stateSide2
    });

    // Local / City Section - Get news from "Local / City" category
    const entertainmentItems = getNewsByCategory('Local / City', 4);
    console.log('🏙️ Local Section:', {
        total: entertainmentItems.length,
        items: entertainmentItems.map(i => i.title?.substring(0, 30))
    });

    // Technology Section - Get news from "Originals / Technology" category
    const technologyItems = getNewsByCategory('Originals / Technology', 3);
    console.log('💻 Technology Section:', {
        total: technologyItems.length,
        items: technologyItems.map(i => i.title?.substring(0, 30))
    });


    return (
        <div className="w-full bg-transparent py-0 transition-colors duration-200">
            <div className="mx-auto w-full max-w-[1600px] lg:max-w-[1300px] px-3.5 xxs:px-4 xs:px-5 md:px-8">



                <main className="w-full space-y-12 xxs:space-y-16 xs:space-y-20">

                    {/* 1. FEATURED NEWS (First item from all news) */}
                    {featuredItem && (
                        <section className="space-y-6 xxs:space-y-8 xs:space-y-10">
                            <div className="flex items-center justify-between mb-5 xxs:mb-6 xs:mb-8 border-b border-black/5 dark:border-white/5 pb-2">
                                <h2 className="text-lg xxs:text-xl xs:text-2xl font-bold text-black dark:text-white transition-colors duration-200">
                                    Top News
                                </h2>
                                {/* <button
                                    onClick={() => handleViewMore('Top News')}
                                    className="text-sm font-bold text-red-600 hover:text-red-700 transition-colors"
                                >
                                    View More
                                </button> */}
                            </div>

                            <FeaturedTopCard
                                item={featuredItem}
                                onClick={() => handleNewsClick(featuredItem)}
                                onMouseEnter={() => handleNewsHover(featuredItem)}
                            />

                            {/* Next 3 items as list */}
                            <div className="flex flex-col">
                                {listItems.map((item, index) => (
                                    <RegularListCard
                                        key={item.id || item._id || index}
                                        item={item}
                                        onClick={() => handleNewsClick(item)}
                                        onMouseEnter={() => handleNewsHover(item)}
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {/* 2. STATE SECTION (New Design) */}
                    {(stateFeatured || stateSide) && (
                        <section className="animate-fade-in w-full">
                            {/* Header */}
                            <div className="flex items-center justify-between mb-6 pb-2 border-b border-black/5 dark:border-white/5">
                                <h2 className="text-2xl font-bold text-black dark:text-white tracking-tight">
                                    State
                                </h2>
                                {/* <button
                                    onClick={() => handleViewMore('State')}
                                    className="text-sm font-bold text-red-600 hover:text-red-700 transition-colors"
                                >
                                    View More
                                </button> */}
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8">
                                {/* Left Column: Large Featured Card (Span 7 to allow more space for right column) */}
                                <div className="lg:col-span-7 xl:col-span-7">
                                    {stateFeatured ? (
                                        <StateFeaturedCard
                                            item={stateFeatured}
                                            onClick={() => handleNewsClick(stateFeatured)}
                                            onMouseEnter={() => handleNewsHover(stateFeatured)}
                                        />
                                    ) : (
                                        <div className="w-full h-full min-h-[400px] flex items-center justify-center bg-gray-100 dark:bg-zinc-900 rounded-2xl text-black/20 dark:text-white/20 font-bold text-xl uppercase tracking-widest">
                                            No State News
                                        </div>
                                    )}
                                </div>

                                {/* Right Column: Side News + Horoscope */}
                                <div className="lg:col-span-5 xl:col-span-5 flex flex-col gap-6 h-full">
                                    {/* Top: Side News Card */}
                                    {stateSide && (
                                        <StateSideCard
                                            item={stateSide}
                                            onClick={() => handleNewsClick(stateSide)}
                                            onMouseEnter={() => handleNewsHover(stateSide)}
                                        />
                                    )}

                                    {/* Bottom: Additional News Card (Replaces Horoscope) */}
                                    {stateSide2 && (
                                        <div className="w-full flex-1 min-h-[280px]">
                                            <StateSideCard
                                                item={stateSide2}
                                                onClick={() => handleNewsClick(stateSide2)}
                                                onMouseEnter={() => handleNewsHover(stateSide2)}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </section>
                    )}

                    <div className="flex flex-col items-center justify-center gap-2 py-4">
                        <GoogleAd slot="1234567890" className="w-full max-w-4xl" />
                    </div>

                    {/* 3. LOCAL / CITY SECTION (Formerly Entertainment) */}
                    {entertainmentItems.length > 0 && (
                        <section className="animate-fade-in w-full">
                            {/* Header */}
                            <div className="flex items-center justify-between mb-6 pb-2 border-b border-black/5 dark:border-white/5">
                                <div className="flex items-center gap-3">
                                    <img
                                        src={localCityIcon}
                                        alt="Local / City"
                                        className="w-8 h-8 object-contain"
                                    />
                                    <h2 className="text-2xl font-bold text-black dark:text-white tracking-tight">
                                        Local / City
                                    </h2>
                                </div>
                                {/* <button
                                    onClick={() => handleViewMore('Local / City')}
                                    className="text-sm font-bold text-red-600 hover:text-red-700 transition-colors"
                                >
                                    View More
                                </button> */}
                            </div>

                            {/* 2x2 Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 lg:gap-6">
                                {entertainmentItems.map((item, index) => (
                                    <EntertainmentGridCard
                                        key={item.id || index}
                                        item={item}
                                        onClick={() => handleNewsClick(item)}
                                        onMouseEnter={() => handleNewsHover(item)}
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {/* 4. TECHNOLOGY SECTION */}
                    {technologyItems.length > 0 && (
                        <section className="animate-fade-in w-full">
                            {/* Header */}
                            <div className="flex items-center justify-between mb-6 pb-2 border-b border-black/5 dark:border-white/5">
                                <div className="flex items-center gap-3">
                                    <img
                                        src={originalsIcon}
                                        alt="Originals / Technology"
                                        className="w-8 h-8 object-contain"
                                    />
                                    <h2 className="text-2xl font-bold text-black dark:text-white tracking-tight">
                                        Originals / Technology
                                    </h2>
                                </div>
                                {/* <button
                                    onClick={() => handleViewMore('Originals / Technology')}
                                    className="text-sm font-bold text-red-600 hover:text-red-700 transition-colors"
                                >
                                    View More
                                </button> */}
                            </div>

                            {/* 3 Column Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
                                {technologyItems.map((item, index) => (
                                    <TechnologyCard
                                        key={item.id || index}
                                        item={item}
                                        onClick={() => handleNewsClick(item)}
                                        onMouseEnter={() => handleNewsHover(item)}
                                    />
                                ))}
                            </div>
                        </section>
                    )}




                    {/* 5. DYNAMIC CATEGORY SECTIONS - Show all other categories */}
                    {Object.keys(newsByCategory).map(categoryId => {
                        const categoryName = categories[categoryId] || `Category ${categoryId}`;
                        const categoryItems = newsByCategory[categoryId] || [];

                        // Skip if no items
                        if (categoryItems.length === 0) return null;

                        // Identify IDs of sections we already rendered to avoid duplicates
                        const topNewsId = findCategoryId('Top News');
                        const stateId = findCategoryId('State');
                        const localId = findCategoryId('Local');
                        const techId = findCategoryId('Technology');

                        // Skip if this category is already shown in a main section
                        if (categoryId === topNewsId) return null; // Top News ID (usually ending in ...dbb3)
                        if (categoryId === stateId) return null;
                        if (categoryId === localId) return null;
                        if (categoryId === techId) return null;
                        if (categoryId === '1') return null; // Hardcoded fallback skip

                        console.log(`🎨 Rendering dynamic category: ${categoryName} (ID: ${categoryId}) with ${categoryItems.length} items`);

                        return (
                            <section key={categoryId} className="animate-fade-in w-full">
                                {/* Header */}
                                <div className="flex items-center justify-between mb-6 pb-2 border-b border-black/5 dark:border-white/5">
                                    <h2 className="text-2xl font-bold text-black dark:text-white tracking-tight">
                                        {categoryName}
                                    </h2>
                                    {/* <button
                                        onClick={() => handleViewMore(categoryName)}
                                        className="text-sm font-bold text-red-600 hover:text-red-700 transition-colors"
                                    >
                                        View More
                                    </button> */}
                                </div>

                                {/* Grid Layout - 3 columns */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
                                    {categoryItems.slice(0, 3).map((item, index) => (
                                        <TechnologyCard
                                            key={item.id || item._id || index}
                                            item={item}
                                            onClick={() => handleNewsClick(item)}
                                            onMouseEnter={() => handleNewsHover(item)}
                                        />
                                    ))}
                                </div>
                            </section>
                        );
                    })}

                    {/* Empty State if no news */}
                    {allNewsItems.length === 0 && (
                        <div className="text-center py-20 text-gray-500 dark:text-white/50">
                            <p>No news items found.</p>
                        </div>
                    )}

                </main>
            </div>


            <div className="fixed bottom-0 left-0 right-0 h-1 bg-transparent pointer-events-none" />

        </div >
    );
};

export default DefaultNewsGrid;
