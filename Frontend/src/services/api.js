// API service for fetching videos with token refresh mechanism

// Base URL from environment variable - All APIs use the same server
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
export const VIDEO_API_BASE_URL = import.meta.env.VITE_API_BASE_URL
export const CHATBOT_API_BASE_URL = import.meta.env.VITE_API_BASE_URL

// API Endpoints (defined here, not in .env)
export const API_ENDPOINTS = {
    // Auth
    AUTH_LOGIN: '/auth/login',
    AUTH_SIGNUP: '/auth/signup',
    AUTH_REFRESH: '/auth/refresh',
    AUTH_GOOGLE: '/auth/google',
    AUTH_CHANGE_PASSWORD: '/auth/change-password',
    AUTH_LOGOUT: '/auth/logout',

    // Profile
    PROFILE: '/profile',
    PROFILE_ME: '/profile/me',
    PROFILE_LOCATION: '/profile/location',
    PROFILE_UPDATE: '/profile/update',

    // States and Cities
    STATES: '/states',
    CITIES: '/cities',

    // News
    NEWS: '/news/',
    LANGUAGES: '/news/languages/',
    CATEGORIES: '/categories/',

    // Videos
    VIDEOS: '/videos',
    VIDEOS_MY_FEED: '/videos/my-feed',

    // Veeds
    VEEDS: '/veeds',

    // Chatbot
    CHAT: '/chat',

    // Audio
    AUDIO_SPEAK: '/api/audio/tts',

    // Weather
    WEATHER: '/api/v1/weather/',

    // Notifications
    NOTIFICATIONS_USER: '/notifications/user',
    NOTIFICATIONS_DELETE: '/notifications/',
    NOTIFICATIONS_LATEST_NEWS: '/notifications/latest-news-check',
};

// ... existing code ...


const extractErrorMessage = (rawText, fallbackMessage) => {
    if (!rawText) {
        return fallbackMessage;
    }

    try {
        const parsed = JSON.parse(rawText);

        if (!parsed) {
            return fallbackMessage;
        }

        if (typeof parsed === 'string') {
            return parsed;
        }

        if (Array.isArray(parsed)) {
            return parsed.join(', ');
        }

        const candidateKeys = ['message', 'detail', 'error', 'errors'];
        for (const key of candidateKeys) {
            if (parsed[key]) {
                return Array.isArray(parsed[key]) ? parsed[key].join(', ') : parsed[key];
            }
        }

        const firstStringValue = Object.values(parsed).find((value) => typeof value === 'string');
        if (firstStringValue) {
            return firstStringValue;
        }

        return fallbackMessage;
    } catch {
        return rawText.length < 180 ? rawText : fallbackMessage;
    }
};

/**
 * Login user
 * @param {string} email
 * @param {string} password
 * @returns {Promise<Object>} Login response data
 */
export const login = async (email, password) => {
    try {
        const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH_LOGIN}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            const errorMessage = extractErrorMessage(errorText, `Login failed: ${response.status}`);
            throw new Error(errorMessage);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Login error:', error);
        throw error;
    }
};

/**
 * Signup user
 * @param {Object} userData
 * @returns {Promise<Object>} Signup response data
 */
export const signup = async (userData) => {
    try {
        const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH_SIGNUP}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                first_name: userData.firstName,
                last_name: userData.lastName,
                email: userData.email,
                password: userData.password,
                confirm_password: userData.confirmPassword
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            const errorMessage = extractErrorMessage(errorText, `Signup failed: ${response.status}`);
            throw new Error(errorMessage);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Signup error:', error);
        throw error;
    }
};

/**
 * Refresh the access token using refresh token
 * @returns {Promise<string>} New access token
 */
const refreshAccessToken = async () => {
    try {
        const refreshToken = localStorage.getItem('refreshToken') || localStorage.getItem('refresh_token');

        if (!refreshToken) {
            throw new Error('No refresh token found');
        }

        const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH_REFRESH}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                refreshToken: refreshToken,
            }),
        });

        if (!response.ok) {
            throw new Error('Token refresh failed');
        }

        const data = await response.json();

        // Extract new access token from response
        const newAccessToken = data.accessToken || data.access_token || data.token;

        if (!newAccessToken) {
            throw new Error('No access token in refresh response');
        }

        // Save new access token
        const bearerToken = newAccessToken.startsWith('Bearer ') ? newAccessToken : `Bearer ${newAccessToken}`;
        localStorage.setItem('authToken', bearerToken);

        console.log('✅ Access token refreshed successfully');

        return bearerToken;
    } catch (error) {
        console.error('❌ Token refresh failed:', error);

        // Don't automatically logout - let the calling code decide
        // This prevents unexpected logouts when navigating to profile/settings

        throw error;
    }
};

/**
 * Make API request with automatic token refresh on 401
 * @param {string} url - API endpoint URL
 * @param {object} options - Fetch options
 * @returns {Promise<Response>} Fetch response
 */
const fetchWithTokenRefresh = async (url, options = {}) => {
    const token = localStorage.getItem('authToken');
    const isGuest = localStorage.getItem('isGuestMode') === 'true';

    if (!token && !isGuest) {
        throw new Error('No authentication token found');
    }

    // Add authorization header if token exists
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    };

    if (token) {
        const bearerToken = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
        headers['Authorization'] = bearerToken;
    }

    // First attempt
    let response = await fetch(url, {
        ...options,
        headers,
    });

    // If 401, try to refresh token and retry
    if (response.status === 401) {
        console.warn('⚠️ 401 Unauthorized - Attempting token refresh...');

        try {
            // Refresh the token
            const newToken = await refreshAccessToken();

            // Retry the request with new token
            const newHeaders = {
                ...headers,
                'Authorization': newToken,
            };

            response = await fetch(url, {
                ...options,
                headers: newHeaders,
            });

            if (response.ok) {
                console.log('✅ Request successful after token refresh');
            }
        } catch (refreshError) {
            console.error('❌ Token refresh failed, redirecting to login');
            throw refreshError;
        }
    }

    return response;
};

/**
 * Fetch videos from the API with pagination
 * @param {number} limit - Number of videos to fetch (default: 50)
 * @param {number} offset - Offset for pagination (default: 0)
 * @param {string} sortBy - Sort field (default: 'created_at')
 * @param {string} sortOrder - Sort order 'desc' or 'asc' (default: 'desc' for latest first)
 * @returns {Promise<Array>} Array of video objects
 */
export const fetchVideos = async (limit = 50, offset = 0, sortBy = 'created_at', sortOrder = 'desc') => {
    try {
        // Build query parameters
        const params = new URLSearchParams({
            limit: limit.toString(),
            offset: offset.toString(),
            sort_by: sortBy,
            sort_order: sortOrder
        });

        const response = await fetchWithTokenRefresh(`${API_BASE_URL}${API_ENDPOINTS.VIDEOS_MY_FEED}?${params.toString()}`, {
            method: 'GET',
        });

        if (!response.ok) {
            throw new Error(`API request failed: ${response.status}`);
        }

        const data = await response.json();

        // Handle different response formats
        if (data.videos) {
            return data.videos;
        } else if (Array.isArray(data)) {
            return data;
        } else if (data.data) {
            return Array.isArray(data.data) ? data.data : [data.data];
        }

        return [];
    } catch (error) {
        console.error('Error fetching videos:', error);
        throw error;
    }
};

/**
 * Fetch all videos from the API with pagination and language filter
 * @param {number} skip - Number of videos to skip (default: 0)
 * @param {number} limit - Number of videos to fetch (default: 50)
 * @param {string|number} languageParam - Language name or ID
 * @returns {Promise<Array>} Array of video objects
 */
export const fetchAllVideos = async (skip = 0, limit = 50, languageParam = null) => {
    try {
        const token = localStorage.getItem('authToken');
        const isGuest = localStorage.getItem('isGuestMode') === 'true';

        if (!token && !isGuest) {
            console.error('❌ No auth token found in localStorage');
            throw new Error('No authentication token found');
        }

        const headers = {
            'Content-Type': 'application/json'
        };

        if (token) {
            const bearerToken = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
            headers['Authorization'] = bearerToken;
        }

        // Convert language name to ID if needed
        let languageId = languageParam;

        // If languageParam is a string (name), convert to ID
        if (typeof languageParam === 'string') {
            const { getLanguageId } = await import('../Config/Categories');
            languageId = getLanguageId(languageParam);
        }

        // Default to English if not provided
        if (!languageId) {
            languageId = 1; // English
        }

        // console.log('📺 Fetching videos for language ID:', languageId, '(param:', languageParam, ')');
        // console.log('📍 API Endpoint:', `${VIDEO_API_BASE_URL}${API_ENDPOINTS.VIDEOS}`);

        // Build query parameters with language_id (numeric)
        const params = new URLSearchParams({
            skip: skip.toString(),
            limit: limit.toString(),
            language_id: languageId.toString()  // ✅ Send language_id instead of language name
        });

        const fullUrl = `${VIDEO_API_BASE_URL}${API_ENDPOINTS.VIDEOS}?${params.toString()}`;
        // console.log('🌐 Full URL:', fullUrl);

        const response = await fetch(fullUrl, {
            method: 'GET',
            headers: headers
        });

        // console.log('📡 Response status:', response.status, response.statusText);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ API Error Response:', errorText);
            throw new Error(`API request failed: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        // console.log('✅ API Response data type:', Array.isArray(data) ? 'Array' : typeof data);
        // console.log('✅ API Response data:', data);

        // Handle different response formats
        if (Array.isArray(data)) {
            console.log(`✅ Returning ${data.length} videos (direct array)`);
            return data;
        } else if (data.videos) {
            console.log(`✅ Returning ${data.videos.length} videos (from data.videos)`);
            return data.videos;
        } else if (data.data) {
            const videos = Array.isArray(data.data) ? data.data : [data.data];
            console.log(`✅ Returning ${videos.length} videos (from data.data)`);
            return videos;
        }

        console.warn('⚠️ No videos found in response, returning empty array');
        return [];
    } catch (error) {
        console.error('❌ Error fetching all videos:', {
            message: error.message,
            stack: error.stack,
            name: error.name
        });
        throw error;
    }
};

/**
 * Fetch a single video by ID
 * @param {string} videoId - The ID of the video
 * @returns {Promise<Object>} Video object
 */
export const fetchVideoById = async (videoId) => {
    try {
        const response = await fetchWithTokenRefresh(`${API_BASE_URL}/videos/${videoId}`, {
            method: 'GET',
        });

        if (!response.ok) {
            throw new Error(`API request failed: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching video:', error);
        throw error;
    }
};

/**
 * Fetch veeds videos with pagination support
 * @param {number} languageId - Language ID to filter by
 * @param {Object} options - Pagination options
 * @param {number} options.limit - Number of veeds to fetch (default: 19, max: 100)
 * @param {number} options.skip - Number of veeds to skip (for offset pagination)
 * @param {string} options.last_published_at - Cursor: Last veed's published_at timestamp
 * @param {string} options.last_id - Cursor: Last veed's ID
 * @param {AbortSignal} options.signal - Optional abort signal
 * @returns {Promise<Array>} Array of veed objects
 */
export const fetchVeeds = async (languageId = 1, options = {}) => {
    try {
        const {
            limit = 19,
            skip = 0,
            last_published_at = null,
            last_id = null,
            signal = null
        } = options;

        // Build query parameters
        const params = new URLSearchParams({
            language_id: languageId.toString(),
            limit: Math.min(limit, 100).toString(), // Ensure max 100
        });

        // Add skip only if not using cursor pagination
        if (!last_published_at && !last_id) {
            params.append('skip', skip.toString());
        }

        // Add cursor parameters for infinite scroll
        if (last_published_at) {
            params.append('last_published_at', last_published_at);
        }
        if (last_id) {
            params.append('last_id', last_id.toString());
        }

        const url = `${API_BASE_URL}${API_ENDPOINTS.VEEDS}?${params.toString()}`;
        console.log('🎬 Fetching veeds from:', url);

        const fetchOptions = {
            method: 'GET',
        };
        if (signal) {
            fetchOptions.signal = signal;
        }

        const response = await fetchWithTokenRefresh(url, fetchOptions);

        if (!response.ok) {
            throw new Error(`Veeds fetch failed: ${response.status}`);
        }

        const data = await response.json();

        // Handle various response formats
        const resolvedVeeds = Array.isArray(data)
            ? data
            : Array.isArray(data?.data)
                ? data.data
                : Array.isArray(data?.veeds)
                    ? data.veeds
                    : data?.results || [];

        console.log(`✅ Resolved ${resolvedVeeds.length} veeds`);
        return resolvedVeeds;
    } catch (error) {
        console.error('❌ Error fetching veeds:', error);
        console.error('❌ Error name:', error.name);
        console.error('❌ Error message:', error.message);
        throw error;
    }
};

/**
 * Toggle like status for a veed
 * @param {string} veedId - ID of the veed
 * @returns {Promise<Object>} Response containing new like status and count
 */
export const toggleVeedLike = async (veedId) => {
    try {
        const response = await fetchWithTokenRefresh(`${API_BASE_URL}${API_ENDPOINTS.VEEDS}/${veedId}/like`, {
            method: 'POST',
        });

        if (!response.ok) {
            throw new Error(`Like toggle failed: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('❌ Error toggling like:', error);
        throw error;
    }
};

/**
 * Fetch user profile data
 * @returns {Promise<Object>} User profile data
 */
export const fetchProfileData = async () => {
    try {
        const response = await fetchWithTokenRefresh(`${API_BASE_URL}${API_ENDPOINTS.PROFILE}`, {
            method: 'GET',
        });

        if (!response.ok) {
            const errorText = await response.text();
            const errorMessage = extractErrorMessage(errorText, `Profile fetch failed: ${response.status}`);
            throw new Error(errorMessage);
        }

        const data = await response.json();
        console.log('✅ Profile data fetched successfully:', data);
        return data;
    } catch (error) {
        console.error('❌ Error fetching profile data:', error);
        throw error;
    }
};

/**
 * Update user location (state and city)
 * @param {string} stateName - State name
 * @param {string} cityName - City name
 * @returns {Promise<Object>} Response data
 */
export const updateUserLocation = async (stateName, cityName) => {
    try {
        const response = await fetchWithTokenRefresh(`${API_BASE_URL}${API_ENDPOINTS.PROFILE_LOCATION}`, {
            method: 'PUT',
            body: JSON.stringify({
                state_name: stateName,
                city_name: cityName,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            const errorMessage = extractErrorMessage(errorText, `Location update failed: ${response.status}`);
            throw new Error(errorMessage);
        }

        const data = await response.json();
        console.log('✅ Location updated successfully:', data);
        return data;
    } catch (error) {
        console.error('❌ Error updating location:', error);
        throw error;
    }
};

/**
 * Send a query to the chatbot API
 * @param {string} query - The user's query/question
 * @param {string} language - Language code (e.g., 'en', 'hi', 'gu')
 * @returns {Promise<Object>} Chatbot response data
 */
export const sendChatbotQuery = async (query, language = 'en') => {
    try {
        const fullUrl = `${CHATBOT_API_BASE_URL}${API_ENDPOINTS.CHAT}`;

        const response = await fetch(fullUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                query: query,
                language: language,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            const errorMessage = extractErrorMessage(errorText, `Chatbot request failed: ${response.status}`);
            throw new Error(errorMessage);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error sending chatbot query:', error);

        // Better error messages
        if (error.message.includes('Failed to fetch') || error.name === 'TypeError') {
            throw new Error('Network error: Unable to connect to the server. Please check your internet connection or if the server is running.');
        }

        throw error;
    }
};

/**
 * Update user profile data
 * @param {Object} profileData - Object containing fields to update (firstName, lastName, etc.)
 * @returns {Promise<Object>} Updated profile data
 */
export const updateProfile = async (profileData) => {
    try {
        const response = await fetchWithTokenRefresh(`${API_BASE_URL}${API_ENDPOINTS.PROFILE_UPDATE}`, {
            method: 'PUT',
            body: JSON.stringify(profileData),
        });

        if (!response.ok) {
            const errorText = await response.text();
            const errorMessage = extractErrorMessage(errorText, `Profile update failed: ${response.status}`);
            throw new Error(errorMessage);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error updating profile:', error);
        throw error;
    }
};

/**
 * Change user password
 * @param {string} currentPassword
 * @param {string} newPassword
 * @returns {Promise<Object>} Response data
 */
export const changePassword = async (currentPassword, newPassword) => {
    try {
        const response = await fetchWithTokenRefresh(`${API_BASE_URL}${API_ENDPOINTS.AUTH_CHANGE_PASSWORD}`, {
            method: 'POST',
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            const errorMessage = extractErrorMessage(errorText, `Password change failed: ${response.status}`);
            throw new Error(errorMessage);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error changing password:', error);
        throw error;
    }
};

/**
 * Convert text to speech
 * @param {string} text - Text to speak
 * @param {string} lang - Language code (e.g., 'gu', 'en')
 * @param {string} newsId - Optional news ID for caching
 * @returns {Promise<Object>} Response containing audio_url
 */
export const speakText = async ({ newsId, title, fullContent, languageCode }, options = {}) => {
    try {
        const fullUrl = `${API_BASE_URL}/api/audio/tts/stream`;

        // Safety: If content is too large, backend might crash and generation takes too long. 
        // 1500 chars is ~2.5 minutes of speech - plenty for news summaries.
        const safeContent = fullContent ? fullContent.substring(0, 1500) : "";

        // POST request for streaming audio
        const response = await fetch(fullUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                newsId: String(newsId),
                title: title || "",
                fullContent: safeContent,
                languageCode: languageCode || "gu"
            }),
            signal: options.signal // Support for AbortController
        });

        if (!response.ok) {
            const errorBody = await response.text();
            throw new Error(`Server Error ${response.status}: ${errorBody}`);
        }

        // Handle binary stream (blob)
        const audioBlob = await response.blob();

        // Create Object URL for playback
        const audioUrl = URL.createObjectURL(audioBlob);

        // Return object structure expected by AudioContext (audio_url property)
        return { audio_url: audioUrl, is_stream: true };

    } catch (error) {
        console.error('❌ speakText Backend Error:', error.message);
        throw error;
    }
};

/**
 * Fetch all notifications for the authenticated user
 * @returns {Promise<Object>} Notifications data
 */
export const fetchUserNotifications = async () => {
    try {
        const response = await fetchWithTokenRefresh(`${API_BASE_URL}${API_ENDPOINTS.NOTIFICATIONS_USER}`, {
            method: 'GET',
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Notifications fetch failed: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching notifications:', error);
        throw error;
    }
};

/**
 * Delete a specific notification
 * @param {number} notificationId - ID of the notification to delete
 * @returns {Promise<Object>} Response data
 */
export const deleteNotification = async (notificationId) => {
    try {
        const response = await fetchWithTokenRefresh(`${API_BASE_URL}${API_ENDPOINTS.NOTIFICATIONS_DELETE}${notificationId}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Notification delete failed: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error deleting notification:', error);
        throw error;
    }
};

/**
 * Check for latest news since last checked timestamp
 * @param {string} lastChecked - ISO timestamp of last check
 * @param {number} languageId - Language ID to filter news
 * @returns {Promise<Object>} Latest news data if available
 */
export const checkLatestNews = async (lastChecked, languageId) => {
    try {
        const params = new URLSearchParams({
            last_checked: lastChecked,
            language_id: languageId.toString()
        });

        const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.NOTIFICATIONS_LATEST_NEWS}?${params.toString()}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Latest news check failed: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error checking latest news:', error);
        throw error;
    }
};

/**
 * Fetch weather data based on user's location
 * @returns {Promise<Object>} Weather data
 */
export const fetchWeatherData = async () => {
    try {
        const response = await fetchWithTokenRefresh(`${API_BASE_URL}${API_ENDPOINTS.WEATHER}`, {
            method: 'GET',
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Weather fetch failed: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching weather:', error);
        throw error;
    }
};

/**
 * Delete a broken veed from the database
 * @param {string} veedId - ID of the broken veed
 * @returns {Promise<Object>} Response data
 */
export const deleteBrokenVeed = async (veedId) => {
    try {
        console.log(`🗑️ Deleting broken veed: ${veedId}`);

        const response = await fetchWithTokenRefresh(
            `${API_BASE_URL}/veeds/${veedId}`,
            {
                method: 'DELETE',
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Delete veed failed: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        console.log(`✅ Veed deleted successfully:`, data);
        return data;
    } catch (error) {
        console.error('❌ Error deleting broken veed:', error);
        throw error;
    }
};

/**
 * Delete a broken video from the database
 * @param {string} videoId - ID of the broken video
 * @returns {Promise<Object>} Response data
 */
export const deleteBrokenVideo = async (videoId) => {
    try {
        console.log(`🗑️ Deleting broken video: ${videoId}`);

        const response = await fetchWithTokenRefresh(
            `${API_BASE_URL}/videos/${videoId}`,
            {
                method: 'DELETE',
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Delete video failed: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        console.log(`✅ Video deleted successfully:`, data);
        return data;
    } catch (error) {
        console.error('❌ Error deleting broken video:', error);
        throw error;
    }
};

export default {
    login,
    signup,
    fetchVideos,
    fetchVeeds,
    fetchAllVideos,
    fetchVideoById,
    fetchProfileData,
    updateUserLocation,
    sendChatbotQuery,
    updateProfile,
    changePassword,
    refreshAccessToken,
    fetchWeatherData,
    speakText,
    fetchUserNotifications,
    deleteNotification,
    checkLatestNews,
    deleteBrokenVeed,
    deleteBrokenVideo,
    API_BASE_URL,
};