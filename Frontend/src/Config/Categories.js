
// API categories mapping - based on actual API response
// ⚠️ CRITICAL: These names MUST match EXACTLY with backend database category names
// These are the EXACT names from your database in lowercase format

export const API_CATEGORIES = [
    'Top News',
    'State',
    'Local / City',
    'Entertainment',
    'India / National',
    'International',
    'Originals / Technology',
    'Business',
    'Share Marketing',
    'IT & AI News',
    'Career',
    'Job',
    'Sports',
    'Cricket',
    'Magazine',
    'History',
    'Lifestyle',
    'Health',
    'Weather',
    'Education',
    'Politics',
    'Spiritual',
    'Utility',
    'Astrology',
    'Festival',
    'Crime',
    'Agriculture',
    'Celebrities',
];

// Map Name to ID (Assuming array index + 1 matches DB ID)
export const CATEGORY_IDS = API_CATEGORIES.reduce((acc, cat, index) => {
    acc[cat] = index + 1;
    return acc;
}, {});

export const getCategoryId = (name) => CATEGORY_IDS[name];

export const LANGUAGE_IDS = {
    'English': 1,
    'Hindi': 2,
    'Bengali': 3,
    'Gujarati': 4,
    'Marathi': 5,
    'Tamil': 6,
    'Telugu': 7,
    'Kannada': 8,
    'Malayalam': 9,
    'Punjabi': 10,
    'Odia': 11,
    'Assamese': 12,
    'Urdu': 13,
    'Nepali': 14,
};

export const getLanguageId = (name) => {
    if (!name) return 1;
    // Normalize: "gujarati" -> "Gujarati"
    const normalized = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
    return LANGUAGE_IDS[normalized] || 1;
};


// Convert category name to URL slug
export const categoryToSlug = (categoryName) => {
    return categoryName
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/&/g, 'and')
        .replace(/\//g, '-')
        .replace(/--+/g, '-')
        .trim();
};

// Convert slug back to category name for API
export const slugToCategory = (slug) => {
    // Find matching category from API_CATEGORIES
    const category = API_CATEGORIES.find(
        cat => categoryToSlug(cat) === slug
    );
    return category || slug;
};

// Category configuration for routing
export const getCategoryConfig = () => {
    const config = {};

    API_CATEGORIES.forEach(category => {
        const slug = categoryToSlug(category);
        config[slug] = {
            name: category,
            apiCategory: category === 'Top News' ? undefined : category,
        };
    });

    return config;
};

export default {
    API_CATEGORIES,
    categoryToSlug,
    slugToCategory,
    getCategoryConfig,
};
