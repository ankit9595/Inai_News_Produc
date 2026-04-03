// import React, { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';

// const ThemeContext = createContext();

// export const ThemeProvider = ({ children }) => {
//     const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

//     useLayoutEffect(() => {
//         const root = window.document.documentElement;
//         if (theme === 'dark') {
//             root.classList.add('dark');
//             root.style.colorScheme = 'dark';
//         } else {
//             root.classList.remove('dark');
//             root.style.colorScheme = 'light';
//         }
//         localStorage.setItem('theme', theme);
//     }, [theme]);

//     const toggleTheme = () => {
//         setTheme((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'));
//     };

//     return (
//         <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
//             {children}
//         </ThemeContext.Provider>
//     );
// };

// export const useTheme = () => {
//     const context = useContext(ThemeContext);
//     if (!context) {
//         throw new Error('useTheme must be used within a ThemeProvider');
//     }
//     return context;
// };


import React, { createContext, useContext, useLayoutEffect, useState } from 'react';

const ThemeContext = createContext();

// Helper to get initial theme (runs before component mounts)
const getInitialTheme = () => {
    // Check localStorage first
    const storedTheme = localStorage.getItem('theme');
    if (storedTheme === 'dark' || storedTheme === 'light') {
        return storedTheme;
    }
    // Default to dark theme
    return 'dark';
};

// Apply theme to document immediately (before React hydration)
const applyThemeToDOM = (theme) => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
        root.classList.add('dark');
        root.classList.remove('light');
        root.style.colorScheme = 'dark';
    } else {
        root.classList.remove('dark');
        root.classList.add('light');
        root.style.colorScheme = 'light';
    }
};

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState(() => {
        const initialTheme = getInitialTheme();
        // Apply immediately to prevent flash
        applyThemeToDOM(initialTheme);
        return initialTheme;
    });

    // Use useLayoutEffect to apply theme synchronously before paint
    useLayoutEffect(() => {
        applyThemeToDOM(theme);
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'));
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};