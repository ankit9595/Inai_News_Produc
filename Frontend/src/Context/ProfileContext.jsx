import React, { createContext, useContext, useState, useEffect } from 'react';

const ProfileContext = createContext();

export const useProfile = () => {
    const context = useContext(ProfileContext);
    if (!context) {
        throw new Error('useProfile must be used within a ProfileProvider');
    }
    return context;
};

export const ProfileProvider = ({ children }) => {
    const [profileDetails, setProfileDetails] = useState(() => {
        try {
            // Prioritize profileDetails as it contains the most recent updates
            const storedDetails = localStorage.getItem('profileDetails');
            if (storedDetails) {
                return JSON.parse(storedDetails);
            }
            const storedUser = localStorage.getItem('userData');
            if (storedUser) {
                return JSON.parse(storedUser);
            }
            return null;
        } catch {
            return null;
        }
    });

    // Listen for localStorage changes from other tabs/windows
    useEffect(() => {
        const handleStorageChange = (e) => {
            if (e.key === 'profileDetails' || e.key === 'userData') {
                try {
                    const storedDetails = localStorage.getItem('profileDetails');
                    if (storedDetails) {
                        setProfileDetails(JSON.parse(storedDetails));
                    } else {
                        const storedUser = localStorage.getItem('userData');
                        if (storedUser) {
                            setProfileDetails(JSON.parse(storedUser));
                        }
                    }
                } catch (error) {
                    console.error('Error parsing profile data:', error);
                }
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    const updateProfile = (newProfileData) => {
        setProfileDetails(newProfileData);
        try {
            localStorage.setItem('profileDetails', JSON.stringify(newProfileData));
        } catch (error) {
            console.error('Error saving profile data:', error);
        }
    };

    const refreshProfile = () => {
        try {
            const storedDetails = localStorage.getItem('profileDetails');
            if (storedDetails) {
                setProfileDetails(JSON.parse(storedDetails));
            } else {
                const storedUser = localStorage.getItem('userData');
                if (storedUser) {
                    setProfileDetails(JSON.parse(storedUser));
                }
            }
        } catch (error) {
            console.error('Error refreshing profile data:', error);
        }
    };

    return (
        <ProfileContext.Provider value={{ profileDetails, updateProfile, refreshProfile }}>
            {children}
        </ProfileContext.Provider>
    );
};
