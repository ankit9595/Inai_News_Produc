/**
 * Browser Notification Service for INAI News
 * Handles permission requests and displaying news notifications
 */

import logoSvg from '../assets/logo/Frame 3.svg';

/**
 * Request notification permission from user
 * @returns {Promise<boolean>} True if permission granted
 */
export const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
        console.warn("This browser does not support notifications");
        return false;
    }

    if (Notification.permission === "granted") {
        return true;
    }

    if (Notification.permission !== "denied") {
        const permission = await Notification.requestPermission();
        return permission === "granted";
    }

    return false;
};

/**
 * Show a news notification
 * @param {Object} newsData - News data from API
 * @param {string} newsData.id - News ID
 * @param {string} newsData.title - News title/headline
 * @param {string} newsData.image - News thumbnail URL
 * @param {string} newsData.channel - News source/channel
 * @param {string} newsData.published_at - Publication timestamp
 */
export const showNewsNotification = (newsData) => {
    if (Notification.permission !== "granted") {
        console.warn("Notification permission not granted");
        return;
    }

    try {
        const notification = new Notification("INAI News", {
            body: newsData.title,
            icon: logoSvg, // INAI News logo
            image: newsData.image, // News thumbnail
            badge: logoSvg,
            tag: newsData.id, // Prevents duplicate notifications
            requireInteraction: false,
            renotify: false,
            data: {
                newsId: newsData.id,
                url: `/news/${newsData.id}`
            }
        });

        // Handle notification click
        notification.onclick = (event) => {
            event.preventDefault();
            window.focus();

            // Navigate to news detail page
            const newsUrl = `/news/${newsData.id}`;
            window.location.href = newsUrl;

            notification.close();
        };

        // Auto-close after 10 seconds
        setTimeout(() => {
            notification.close();
        }, 10000);

        console.log("✅ News notification shown:", newsData.title);
    } catch (error) {
        console.error("❌ Error showing notification:", error);
    }
};

/**
 * Check if notifications are supported
 * @returns {boolean}
 */
export const areNotificationsSupported = () => {
    return "Notification" in window;
};

/**
 * Get current notification permission status
 * @returns {string} "granted" | "denied" | "default"
 */
export const getNotificationPermission = () => {
    if (!areNotificationsSupported()) {
        return "unsupported";
    }
    return Notification.permission;
};
