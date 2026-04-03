import React from 'react';
import { useNavigate } from 'react-router-dom';
import inaiNewsLogo from '../../assets/logo/Frame 3.svg';

const GuestSignupPopup = ({ isOpen, onClose, theme }) => {
    const navigate = useNavigate();

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className={`w-full max-w-[340px] rounded-[20px] overflow-hidden shadow-2xl ${theme === 'light' ? 'bg-white' : 'bg-[#0a0a0a]'}`}>
                {/* Header */}
                <div className={`relative px-5 py-4 border-b ${theme === 'light' ? 'border-black/10' : 'border-white/10'}`}>
                    <div className="flex items-center justify-center w-full">
                        <img src={inaiNewsLogo} alt="INAI News" className="h-12 w-auto object-contain" />
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className={`absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-lg transition-colors ${theme === 'light' ? 'text-black/40 hover:text-black/60' : 'text-white/40 hover:text-white/60'}`}
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
                {/* Content */}
                <div className="px-5 py-6 text-center">
                    <h3 className={`text-lg font-bold mb-2 ${theme === 'light' ? 'text-black' : 'text-white'}`}>
                        Connect With US
                    </h3>
                    <p className={`text-sm ${theme === 'light' ? 'text-black/60' : 'text-white/60'}`}>
                        Please log in or sign up to access your profile and personalized features.
                    </p>
                </div>
                {/* Actions */}
                <div className={`px-5 pb-5 flex gap-3`}>
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            localStorage.removeItem('isGuestMode');
                            navigate('/signin');
                        }}
                        className={`flex-1 py-3 rounded-full font-bold transition-colors border ${theme === 'light'
                            ? 'bg-transparent border-black/10 text-black hover:bg-black/5'
                            : 'bg-transparent border-white/10 text-white hover:bg-white/5'
                            }`}
                    >
                        Log In
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            localStorage.removeItem('isGuestMode');
                            navigate('/signup');
                        }}
                        className={`flex-1 py-3 rounded-full font-bold transition-colors ${theme === 'light'
                            ? 'bg-black text-white hover:bg-black/80'
                            : 'bg-white text-black hover:bg-white/90'
                            }`}
                    >
                        Sign Up
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GuestSignupPopup;
