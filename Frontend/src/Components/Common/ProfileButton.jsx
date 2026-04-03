import React, { useEffect, useRef, useState, useMemo, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../Context/ThemeContext';
import { API_BASE_URL, API_ENDPOINTS } from '../../services/api';

import userIcon from '../../assets/icons/User.svg';
import myProfileIcon from '../../assets/icons/My profile.svg';
import settingsIcon from '../../assets/icons/setting.svg';
import themeIcon from '../../assets/icons/Theme.svg';
import languageIcon from '../../assets/icons/Language.svg';
import logoutIcon from '../../assets/icons/Logout.svg';

const PROFILE_ENDPOINT = `${API_BASE_URL}${API_ENDPOINTS.PROFILE_ME}`;

const deriveProfileName = (payload) => {
    if (!payload || typeof payload !== 'object') {
        return undefined;
    }

    const directMatch =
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

const ProfileButton = () => {
    const navigate = useNavigate();
    const { theme, setTheme } = useTheme();
    const [profileName, setProfileName] = useState('Profile');
    const [isFetchingProfile, setIsFetchingProfile] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [selectedLanguage, setSelectedLanguage] = useState('English');
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [profileDetails, setProfileDetails] = useState(null);
    const [isProfileDetailsOpen, setIsProfileDetailsOpen] = useState(false);

    const profileMenuRef = useRef(null);

    useEffect(() => {
        try {
            const storedUser = localStorage.getItem('userData');
            if (storedUser) {
                const parsedUser = JSON.parse(storedUser);
                setProfileDetails((prev) => prev || parsedUser);
                const derivedName =
                    parsedUser?.name ||
                    parsedUser?.fullName ||
                    parsedUser?.username ||
                    parsedUser?.email ||
                    'Profile';
                setProfileName(derivedName);
                return;
            }

            const storedName = localStorage.getItem('profileName');
            if (storedName) {
                setProfileName(storedName);
            }

            const storedDetails = localStorage.getItem('profileDetails');
            if (storedDetails) {
                setProfileDetails(JSON.parse(storedDetails));
            }
        } catch (error) {
            console.error('Failed to load profile name:', error);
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

    const handleProfileIconClick = async () => {
        if (isFetchingProfile) {
            return;
        }

        setIsFetchingProfile(true);
        try {
            const storedToken = localStorage.getItem('authToken');
            if (!storedToken) {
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
        } catch (error) {
            console.error('Profile icon click failed:', error);
        } finally {
            setIsFetchingProfile(false);
        }
    };

    const handleProfileButtonClick = () => {
        setShowProfileMenu((prev) => {
            const next = !prev;
            if (!prev) {
                handleProfileIconClick();
            } else {
                setIsProfileDetailsOpen(false);
            }
            return next;
        });
    };

    useEffect(() => {
        if (!showProfileMenu) {
            setIsProfileDetailsOpen(false);
        }
    }, [showProfileMenu]);

    const handleProfileDetailsToggle = () => {
        setIsProfileDetailsOpen((prev) => !prev);
    };

    const handleLogout = () => {
        try {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
            localStorage.removeItem('profileName');
            localStorage.removeItem('profileDetails');
            localStorage.removeItem('preferredLanguage');
        } catch (error) {
            console.error('Failed to clear session during logout:', error);
        }

        setProfileDetails(null);
        setProfileName('Profile');
        setShowProfileMenu(false);
        setIsProfileDetailsOpen(false);
        navigate('/signin', { replace: true });
    };

    const renderThemeOption = (value, label) => {
        const isActive = theme === value;
        return (
            <button
                type="button"
                onClick={() => setTheme(value)}
                className={`flex-1 rounded-full px-3 py-1 text-sm font-semibold transition ${isActive
                    ? 'bg-black dark:bg-white text-white dark:text-black shadow-[0_4px_16px_rgba(0,0,0,0.1)] dark:shadow-[0_4px_16px_rgba(255,255,255,0.2)]'
                    : 'text-black/60 dark:text-white/60 hover:text-black dark:hover:text-white'
                    }`}
            >
                {label}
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

    return (
        <div className="relative" ref={profileMenuRef}>
            <button
                type="button"
                onClick={handleProfileButtonClick}
                className="flex h-[43px] min-w-[125px] max-w-[200px] items-center justify-center gap-2 rounded-full border border-black/10 dark:border-white/10 bg-black dark:bg-white px-5 text-sm font-semibold text-white dark:text-[#050505] hover:opacity-90 transition-colors duration-200"
            >
                <img src={userIcon} alt="Profile" className="w-5 h-5 shrink-0 dark:invert-0 invert" />
                <span className="truncate">{profileName}</span>
            </button>

            {showProfileMenu && (
                <div className="absolute right-0 z-50 mt-3 flex gap-3 rounded-3xl border border-black/5 dark:border-white/15 bg-white dark:bg-[#080808]/95 text-black dark:text-white shadow-[0_30px_80px_rgba(0,0,0,0.1)] dark:shadow-[0_30px_80px_rgba(0,0,0,0.65)] backdrop-blur transition-colors duration-200">
                    <div className="flex w-64 flex-col divide-y divide-black/5 dark:divide-white/5 rounded-3xl">
                        <button
                            type="button"
                            onClick={handleProfileDetailsToggle}
                            className="group flex items-center justify-between gap-3 rounded-t-3xl px-5 py-3 text-sm font-semibold transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                            aria-expanded={isProfileDetailsOpen}
                        >
                            <span className="flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center">
                                    <img
                                        src={myProfileIcon}
                                        alt="My profile icon"
                                        className="h-5 w-5 object-contain dark:invert-0 invert"
                                    />
                                </span>
                                <span className="text-left text-sm font-semibold">My profile</span>
                            </span>
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                className={`h-5 w-5 transition-transform ${isProfileDetailsOpen ? 'rotate-180' : ''}`}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <polyline points="6 9 12 15 18 9" />
                            </svg>
                        </button>

                        <div className="px-3 py-2">
                            <button
                                type="button"
                                onClick={() => setIsSettingsOpen((prev) => !prev)}
                                className="flex w-full items-center justify-between rounded-2xl px-2 py-2 text-sm font-semibold text-black dark:text-white transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                                aria-expanded={isSettingsOpen}
                            >
                                <span className="flex items-center gap-3">
                                    <span className="flex h-10 w-10 items-center justify-center">
                                        <img
                                            src={settingsIcon}
                                            alt="Settings icon"
                                            className="h-5 w-5 object-contain dark:invert-0 invert"
                                        />
                                    </span>
                                    Settings
                                </span>
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    className={`h-5 w-5 text-black/50 dark:text-white/50 transition-transform ${isSettingsOpen ? 'rotate-180' : ''}`}
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="6 9 12 15 18 9" />
                                </svg>
                            </button>

                            {isSettingsOpen && (
                                <div className="mt-4 space-y-4 rounded-2xl border border-black/5 dark:border-white/10 bg-black/5 dark:bg-white/5 p-4 transition-colors duration-200">
                                    <div>
                                        <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60 transition-colors duration-200">
                                            <span className="flex h-8 w-8 items-center justify-center">
                                                <img
                                                    src={themeIcon}
                                                    alt="Theme icon"
                                                    className="h-4 w-4 object-contain dark:invert-0 invert"
                                                />
                                            </span>
                                            Theme
                                        </p>
                                        <div className="flex gap-2 rounded-2xl border border-black/10 dark:border-white/10 bg-gray-100 dark:bg-black/40 p-1 transition-colors duration-200">
                                            {renderThemeOption('light', 'Light')}
                                            {renderThemeOption('dark', 'Dark')}
                                        </div>
                                    </div>

                                    <div>
                                        <p className="mb-0 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60 transition-colors duration-200">
                                            <span className="flex h-8 w-8 items-center justify-center">
                                                <img
                                                    src={languageIcon}
                                                    alt="Language icon"
                                                    className="h-4 w-4 object-contain dark:invert-0 invert"
                                                />
                                            </span>
                                            Language
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="group flex items-center gap-3 rounded-b-3xl px-5 py-3 text-sm font-semibold text-[#FF7A7A] transition-colors hover:bg-[#FF5E5E]/10"
                        >
                            <span className="flex h-10 w-10 items-center justify-center">
                                <img
                                    src={logoutIcon}
                                    alt="Logout icon"
                                    className="h-5 w-5 object-contain dark:invert-0 invert"
                                />
                            </span>
                            Logout
                        </button>
                    </div>

                    {isProfileDetailsOpen && (
                        <div className="w-64 rounded-3xl border-l border-black/5 dark:border-white/10 bg-black/5 dark:bg-black/60 px-5 py-6 backdrop-blur-md transition-colors duration-200">
                            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-black/60 dark:text-white/60 transition-colors duration-200">
                                Profile details
                            </h4>
                            <dl className="space-y-4 text-sm">
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-black/40 dark:text-white/40">Email</dt>
                                    <dd className="font-semibold text-black dark:text-white transition-colors duration-200">
                                        {profileInfo.email || 'Not provided'}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-black/40 dark:text-white/40">Language</dt>
                                    <dd className="font-semibold text-black dark:text-white transition-colors duration-200">{profileInfo.language}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-black/40 dark:text-white/40">State</dt>
                                    <dd className="font-semibold text-black dark:text-white transition-colors duration-200">{profileInfo.state}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs uppercase tracking-wide text-black/40 dark:text-white/40">City</dt>
                                    <dd className="font-semibold text-black dark:text-white transition-colors duration-200">{profileInfo.city}</dd>
                                </div>
                            </dl>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ProfileButton;
