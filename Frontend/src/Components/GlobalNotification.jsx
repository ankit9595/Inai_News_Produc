
import React, { useEffect } from 'react';
import { checkLatestNews } from '../services/api';
import { showNewsNotification } from '../services/notificationService';

const GlobalNotification = () => {
    // Browser notification state
    const [permission, setPermission] = React.useState(Notification.permission);
    const [showModal, setShowModal] = React.useState(false);

    // Check permission on mount
    useEffect(() => {
        if (Notification.permission === 'default') {
            const timer = setTimeout(() => {
                setShowModal(true);
            }, 3000); // Show after 3 seconds
            return () => clearTimeout(timer);
        }
    }, []);

    const requestPermission = async () => {
        try {
            const result = await Notification.requestPermission();
            setPermission(result);
            setShowModal(false);
            if (result === 'granted') {
                localStorage.setItem('browserNotificationsEnabled', 'true');
            }
        } catch (error) {
            console.error('Error requesting permission:', error);
        }
    };

    const handleLater = () => {
        setShowModal(false);
    }

    useEffect(() => {
        // Only run if permission is granted
        if (permission !== 'granted') {
            console.log('🔕 Browser notifications not granted, skipping news check');
            return;
        }

        const pollInterval = 30000; // 30 seconds
        let intervalId;

        const checkForNewNews = async () => {
            try {
                // Get last checked timestamp from localStorage
                const lastChecked = localStorage.getItem('lastNewsCheck') || new Date().toISOString();

                // Get user's language preference from userData in localStorage
                // This ensures we respect the "signup vakhte language select kare" requirement
                const userDataStr = localStorage.getItem('userData');
                let languageId = 4; // Default to Gujarati

                if (userDataStr) {
                    try {
                        const userData = JSON.parse(userDataStr);
                        if (userData.language) {
                            const parsedLanguage = parseInt(userData.language, 10);
                            // Only use parsed value if it's a valid number
                            if (!isNaN(parsedLanguage) && parsedLanguage > 0) {
                                languageId = parsedLanguage;
                            }
                        }
                    } catch (e) {
                        console.error('Error parsing userData for language:', e);
                    }
                }

                console.log(`🔍 Using language ID: ${languageId} for notification check`);

                console.log(`🔔 Global Polling: Checking for news in language ${languageId} since ${lastChecked}`);

                const response = await checkLatestNews(lastChecked, languageId);

                if (response.has_new && response.news) {
                    console.log('✅ Global Polling: New news found:', response.news.title);

                    // Show browser notification
                    showNewsNotification(response.news);

                    // Update last checked timestamp
                    localStorage.setItem('lastNewsCheck', new Date().toISOString());
                } else {
                    console.log('zz Global Polling: No new news found');
                }
            } catch (error) {
                console.error('Error in global news check:', error);
            }
        };

        // Check continuously
        checkForNewNews(); // Initial check
        intervalId = setInterval(checkForNewNews, pollInterval);

        return () => {
            if (intervalId) {
                clearInterval(intervalId);
            }
        };
    }, [permission]);

    if (!showModal) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 max-w-sm w-full transform transition-all scale-100">
                <div className="text-center">
                    <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 dark:bg-blue-900 mb-4">
                        <span className="text-3xl">🔔</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                        Get Latest News Alerts?
                    </h3>
                    <p className="text-gray-500 dark:text-gray-300 mb-6">
                        Stay updated with breaking news and stories in your preferred language.
                    </p>
                    <div className="flex gap-3">
                        <button
                            onClick={handleLater}
                            className="flex-1 px-4 py-2 border border-blue-600 rounded-lg text-blue-600 hover:bg-blue-50 font-semibold transition-colors"
                        >
                            Later
                        </button>
                        <button
                            onClick={requestPermission}
                            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-md transition-all transform hover:scale-105"
                        >
                            Allow
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GlobalNotification;
