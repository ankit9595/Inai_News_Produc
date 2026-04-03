import React from 'react';
import inaiLogo from '../../assets/logo/Inai_logo.PNG';
import darkIcon from '../../assets/images/Group_749.svg';
import { useTheme } from '../../Context/ThemeContext';

const Loading = ({ className = "min-h-[600px]", simple = false, themeMode }) => {
    const { theme: contextTheme } = useTheme();
    // Use provided themeMode if available, otherwise fallback to context theme
    const currentTheme = themeMode || contextTheme;

    // Determine which logo to use
    // If light mode -> use darkIcon (Group_749.svg)
    // If dark mode -> use inaiLogo
    const logoSrc = currentTheme === 'light' ? darkIcon : inaiLogo;

    // Check if className implies transparency to avoid default bg conflict
    const isTransparent = className.includes('bg-transparent');
    const defaultBg = isTransparent ? '' : 'bg-[#F5F5F5] dark:bg-[#050505]';

    return (
        <div className={`relative flex flex-col items-center justify-center w-full overflow-hidden transition-colors duration-200 ${defaultBg} ${className}`}>
            {/* Background Decorations for non-simple mode */}
            {!simple && !isTransparent && (
                <>
                    <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-transparent via-black/10 dark:via-white/20 to-transparent"></div>
                    <div className="absolute -left-20 top-20 w-72 h-72 bg-purple-500/5 rounded-full blur-[100px] animate-pulse"></div>
                    <div className="absolute -right-20 bottom-20 w-72 h-72 bg-blue-500/5 rounded-full blur-[100px] animate-pulse delay-700"></div>
                </>
            )}

            <div className="relative z-10 flex flex-col items-center gap-10">
                {/* Logo Container with Orbit Animation */}
                <div className="relative">
                    {/* Ring Animations - Hidden in simple mode */}
                    {!simple && (
                        <>
                            <div className="absolute inset-[-20px] border border-black/5 dark:border-white/10 rounded-full animate-[spin_8s_linear_infinite]"></div>
                            <div className="absolute inset-[-40px] border border-black/5 dark:border-white/5 rounded-full animate-[spin_12s_linear_infinite_reverse]"></div>

                            {/* Orbiting Dot 1 */}
                            <div className="absolute inset-[-20px] animate-[spin_8s_linear_infinite]">
                                <div className="absolute top-1/2 -right-[2px] w-1.5 h-1.5 bg-black/40 dark:bg-white/40 rounded-full"></div>
                            </div>
                        </>
                    )}

                    {/* Logo Circle */}
                    <div className={`relative z-20 ${simple ? 'w-8 h-8' : 'w-12 h-12 sm:w-14 sm:h-14'} bg-white dark:bg-black rounded-full flex items-center justify-center shadow-sm`}>
                        <img
                            src={logoSrc}
                            alt="Loading"
                            className={`${simple ? 'w-5 h-5' : 'w-8 h-8 sm:w-10 sm:h-10'} object-contain opacity-100`}
                        />
                    </div>

                    {/* Pulse Effect behind logo */}
                    <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${simple ? 'w-8 h-8' : 'w-12 h-12 sm:w-14 sm:h-14'} bg-black/5 dark:bg-white/10 rounded-full animate-ping`}></div>
                </div>

                {/* Text Content - Hidden in simple mode */}
                {!simple && (
                    <div className="flex flex-col items-center gap-3 text-center">
                        <h2 className="text-xl font-bold tracking-[0.2em] text-black dark:text-white uppercase animate-fade-in">
                            INAI NEWS
                        </h2>
                        <div className="flex gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-black/40 dark:bg-white/40 animate-bounce [animation-delay:-0.3s]"></div>
                            <div className="w-1.5 h-1.5 rounded-full bg-black/40 dark:bg-white/40 animate-bounce [animation-delay:-0.15s]"></div>
                            <div className="w-1.5 h-1.5 rounded-full bg-black/40 dark:bg-white/40 animate-bounce"></div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Loading;
