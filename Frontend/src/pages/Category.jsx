// import React, { useMemo, useState, useEffect } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';

// import Navbar from '../Components/Navbar/Navbar';
// import { TopNewsEmbed } from '../Components/News/News';
// import { getCategoryConfig, slugToCategory } from '../Config/Categories';
// import { useTheme } from '../Context/ThemeContext';

// // Icons for Category Bar
// import topNewsIcon from '../assets/icons/Top News.svg';
// import stateIcon from '../assets/icons/State.svg';
// import localCityIcon from '../assets/icons/Local City.svg';
// import inaiLogo from '../assets/logo/inai_logo.PNG';

// // Sidebar Menu Icons
// import homeIcon from '../assets/icons/Home.svg';
// import videoIcon from '../assets/icons/Video.svg';
// import veedsIcon from '../assets/icons/veeds.svg';

// // Specific Sidebar Overlay Icons (as per Image 2)
// import myProfileIcon from '../assets/icons/my profile.svg';
// import settingsIcon from '../assets/icons/setting.svg'; // Using settings instead of "Security" generic if not avail, or use security specific
// // Assuming we might not have exact "Security" icon, I'll use settings or generic shield if available, or just settings for now or generic svg.
// // Let's use simple SVGs for the sidebar items to match the "Image 2" look perfectly if icons match, or imports.
// import categoryIcon from '../assets/icons/Category.svg';

// const CategoryPage = () => {
//   const { category: categorySlug = '' } = useParams();
//   const navigate = useNavigate();
//   const { theme: selectedTheme } = useTheme();

//   const categoryConfig = useMemo(() => getCategoryConfig(), []);
//   const categoryEntry = categoryConfig[categorySlug];
//   const resolvedCategory = categoryEntry?.name || slugToCategory(categorySlug);
//   const isValidCategory = Boolean(categoryEntry);

//   const [showProfileMenu, setShowProfileMenu] = useState(false);

//   // City selection state
//   const [selectedCity, setSelectedCity] = useState(() => {
//     try {
//       return localStorage.getItem('preferredCity') || 'Surat';
//     } catch {
//       return 'Surat';
//     }
//   });
//   const [showCityDropdown, setShowCityDropdown] = useState(false);

//   // Available cities
//   const availableCities = ['Surat', 'Gujarat', 'Ahmedabad', 'Rajkot', 'Vadodara', 'Bhavnagar'];

//   // Check if this is the Local/City category
//   const isLocalCityCategory = resolvedCategory === 'Local' ||
//     resolvedCategory === 'Local / City' ||
//     categorySlug === 'local' ||
//     categorySlug === 'local-city';

//   const pageTitle = resolvedCategory ? `${resolvedCategory} News` : 'Top News';

//   const handleCityChange = (city) => {
//     setSelectedCity(city);
//     setShowCityDropdown(false);
//     try {
//       localStorage.setItem('preferredCity', city);
//       const existingProfile = localStorage.getItem('profileDetails') ?? localStorage.getItem('userData');
//       if (existingProfile) {
//         const parsed = JSON.parse(existingProfile);
//         const updatedProfile = { ...parsed, preferredCity: city };
//         localStorage.setItem('profileDetails', JSON.stringify(updatedProfile));
//         localStorage.setItem('userData', JSON.stringify(updatedProfile));
//       }
//     } catch (error) {
//       console.error('Failed to persist city selection:', error);
//     }
//   };

//   // Close dropdown when clicking outside
//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (showCityDropdown && !e.target.closest('.city-dropdown-container')) {
//         setShowCityDropdown(false);
//       }
//     };
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, [showCityDropdown]);

//   // CATEGORY BAR DATA
//   const categoriesList = [
//     { name: 'Top News', icon: topNewsIcon, slug: 'topnews' },
//     { name: 'State', icon: stateIcon, slug: 'state' },
//     { name: 'Local / City', icon: localCityIcon, slug: 'local' },
//   ];

//   // Nav Links for Bottom Bar (Same as Home)
//   const navLinks = [
//     { label: 'Home', icon: homeIcon, path: '/home', variant: 'pill' },
//     { label: 'Video', icon: videoIcon, path: '/video', variant: 'pill' },
//     { label: 'Veeds', icon: veedsIcon, path: '/veeds', variant: 'pill' },
//   ];

//   return (
//     <div className={`min-h-screen ${selectedTheme === 'light' ? 'bg-[#F5F5F5] text-black' : 'bg-[#050505] text-white'}`}>

//       {/* 1. Custom Mobile Header */}
//       <div className={`flex md:hidden items-center justify-between px-4 py-4 border-b ${selectedTheme === 'light' ? 'border-black/10 bg-white' : 'border-white/10 bg-[#050505]'}`}>
//         <div className="flex items-center gap-3">
//           <img src={inaiLogo} alt="INAI News" className="h-8 w-8 object-contain" />
//           <span className={`text-lg font-bold tracking-wide ${selectedTheme === 'light' ? 'text-black' : 'text-white'}`}>INAI News</span>
//         </div>
//         <button
//           className="p-1"
//           onClick={() => setShowProfileMenu(true)}
//         >
//           <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
//             <line x1="3" y1="12" x2="21" y2="12" />
//             <line x1="3" y1="6" x2="21" y2="6" />
//             <line x1="3" y1="18" x2="21" y2="18" />
//           </svg>
//         </button>
//       </div>




//       {/* Desktop Navbar (Hidden on Mobile, but used for bottom nav logic on mobile if not hidden completely) */}
//       {/* We need to render Navbar to show the Bottom Bar on mobile. The Navbar component handles hiding itself on mobile except for bottom bar? 
//           No, the Navbar component code shows:
//           `<div className="fixed bottom-6 ... flex md:hidden ...">`
//           So YES, we MUST render Navbar to get the bottom bar.
//       */}
//       <Navbar showTopBars showProfileMenu={showProfileMenu} onProfileButtonClick={() => setShowProfileMenu(prev => !prev)} navLinks={navLinks} />

//       {/* Sidebar Menu Overlay (Image 2 Style) */}
//       {showProfileMenu && (
//         <div className="fixed inset-0 z-[60] bg-black/95 text-white animate-fade-in">
//           {/* Header of Sidebar */}
//           <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
//             <div className="flex items-center gap-3">
//               <img src={inaiLogo} alt="INAI News" className="h-8 w-8 object-contain" />
//               <span className="text-lg font-bold tracking-wide text-white">INAI News</span>
//             </div>
//             <button
//               onClick={() => setShowProfileMenu(false)}
//               className="p-1 text-white/70 hover:text-white"
//             >
//               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
//                 <line x1="3" y1="12" x2="21" y2="12" />
//                 <line x1="3" y1="6" x2="21" y2="6" />
//                 <line x1="3" y1="18" x2="21" y2="18" />
//               </svg>
//             </button>
//           </div>

//           {/* Menu Items List */}
//           <div className="p-4 space-y-2 mt-4">
//             {/* Profile */}
//             <button onClick={() => navigate('/profile')} className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-white/5 transition-colors group border-b border-white/5">
//               <div className="flex items-center gap-4">
//                 <div className="w-6 h-6 flex items-center justify-center opacity-70 group-hover:opacity-100">
//                   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z" /></svg>
//                 </div>
//                 <span className="text-base font-medium text-white/80 group-hover:text-white">Profile</span>
//               </div>
//               <svg className="w-5 h-5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
//             </button>

//             {/* Security */}
//             <button className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-white/5 transition-colors group border-b border-white/5">
//               <div className="flex items-center gap-4">
//                 <div className="w-6 h-6 flex items-center justify-center opacity-70 group-hover:opacity-100">
//                   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
//                 </div>
//                 <span className="text-base font-medium text-white/80 group-hover:text-white">Security</span>
//               </div>
//               <svg className="w-5 h-5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
//             </button>

//             {/* Notification */}
//             <button className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-white/5 transition-colors group border-b border-white/5">
//               <div className="flex items-center gap-4">
//                 <div className="w-6 h-6 flex items-center justify-center opacity-70 group-hover:opacity-100">
//                   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
//                 </div>
//                 <span className="text-base font-medium text-white/80 group-hover:text-white">Notification</span>
//               </div>
//               <svg className="w-5 h-5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
//             </button>

//             {/* Category */}
//             <button onClick={() => { setShowProfileMenu(false); /* Maybe toggle top bar? */ }} className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-white/5 transition-colors group border-b border-white/5">
//               <div className="flex items-center gap-4">
//                 <div className="w-6 h-6 flex items-center justify-center opacity-70 group-hover:opacity-100">
//                   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
//                 </div>
//                 <span className="text-base font-medium text-white/80 group-hover:text-white">Category</span>
//               </div>
//               <svg className="w-5 h-5 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
//             </button>
//           </div>
//         </div>
//       )}


//       {/* Main Content Area */}
//       <div className={`mt-2 ${selectedTheme === 'light' ? 'bg-[#F5F5F5]' : 'bg-[#050505]'}`}>

//         {/* City Selection UI - Only for Local/City Category (Keep existing logic) */}
//         {isValidCategory && isLocalCityCategory && (
//           <div className={`w-full max-w-[1920px] mx-auto border-b ${selectedTheme === 'light' ? 'border-black/10 bg-[#F5F5F5]' : 'border-white/10 bg-[#050505]'}`}>
//             <div className="px-6 py-4 lg:px-[150px] lg:py-6">
//               <div className="flex items-center justify-between">
//                 <div className="relative city-dropdown-container">
//                   <button
//                     type="button"
//                     onClick={() => setShowCityDropdown(!showCityDropdown)}
//                     className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors border ${selectedTheme === 'light' ? 'border-black/20 text-black' : 'border-white/20 text-white'}`}
//                   >
//                     <span>{selectedCity || 'Select City'}</span>
//                     <svg className={`w-4 h-4 transition-transform ${showCityDropdown ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
//                     </svg>
//                   </button>
//                   {/* City Dropdown Menu (Same as before) */}
//                   {showCityDropdown && (
//                     <div className={`absolute top-full mt-2 left-0 w-56 ${selectedTheme === 'light' ? 'bg-white border-black/20' : 'bg-[#1A1A1A] border-white/20'} border rounded-xl shadow-xl z-50 overflow-hidden`}>
//                       {availableCities.map((city) => (
//                         <button
//                           key={city}
//                           type="button"
//                           onClick={() => handleCityChange(city)}
//                           className={`w-full text-left px-4 py-3 text-sm border-b last:border-0 ${selectedTheme === 'light' ? 'border-gray-100 hover:bg-gray-50' : 'border-white/10 hover:bg-white/5'} ${selectedCity === city ? 'font-bold' : ''}`}
//                         >
//                           {city}
//                         </button>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               </div>
//             </div>
//           </div>
//         )}

//         {isValidCategory ? (
//           <TopNewsEmbed
//             categoryFilter={resolvedCategory}
//             pageTitle={pageTitle}
//             scrollContainerClassName="pb-20"
//             cityFilter={isLocalCityCategory ? selectedCity : undefined}
//             cardLayout="horizontal"
//           />
//         ) : (
//           <section className="mx-auto my-10 w-full max-w-3xl rounded-3xl border border-white/10 bg-white/5 p-8 text-center space-y-4">
//             {/* Error state */}
//             <h2 className="text-2xl font-semibold">Category unavailable</h2>
//             <button onClick={() => navigate('/home')} className="mt-4 rounded-full bg-white px-6 py-2 text-black">Go to Home</button>
//           </section>
//         )}
//       </div>
//     </div>
//   );
// };

// export default CategoryPage;



import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar/Navbar';
import { TopNewsEmbed } from '../Components/News/News';
import { getCategoryConfig, slugToCategory } from '../Config/Categories';
import { useTheme } from '../Context/ThemeContext';
// Icons for Category Bar
import topNewsIcon from '../assets/icons/Top News.svg';
import stateIcon from '../assets/icons/State.svg';
import localCityIcon from '../assets/icons/Local City.svg';
import inaiLogo from '../assets/logo/Inai_logo.PNG';
import inaiNewsLogo from '../assets/logo/Frame 3.svg';
// Sidebar Menu Icons
import homeIcon from '../assets/icons/Home.svg';
import videoIcon from '../assets/icons/Video.svg';
import veedsIcon from '../assets/icons/veeds.svg';


import Chatbot from '../Components/Chatbot/Chatbot';

const CategoryPage = () => {
  const { category: categorySlug = '' } = useParams();
  const navigate = useNavigate();
  const { theme: selectedTheme, setTheme } = useTheme();
  const categoryConfig = useMemo(() => getCategoryConfig(), []);
  const categoryEntry = categoryConfig[categorySlug];
  const resolvedCategory = categoryEntry?.name || slugToCategory(categorySlug);
  const isValidCategory = Boolean(categoryEntry);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleThemeChange = (value) => {
    if (setTheme) {
      setTheme(value);
    }
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('authToken');
      localStorage.removeItem('userData');
      localStorage.removeItem('profileName');
      localStorage.removeItem('profileDetails');
      sessionStorage.removeItem('newsInitialLoadCompleted');
    } catch (error) {
      console.error('Failed to clear session during logout:', error);
    }

    setShowProfileMenu(false);
    navigate('/signin', { replace: true });
  };
  // City selection state
  const [selectedCity, setSelectedCity] = useState(() => {
    try {
      return localStorage.getItem('preferredCity') || 'Surat';
    } catch {
      return 'Surat';
    }
  });
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  // Available cities
  const availableCities = ['Surat', 'Gujrat', 'Ahmedabad', 'Rajkot', 'Vadodara', 'Bhavnagar'];
  // Check if this is the Local/City category
  const isLocalCityCategory = resolvedCategory === 'Local' ||
    resolvedCategory === 'Local / City' ||
    categorySlug === 'local' ||
    categorySlug === 'local-city';

  const pageTitle = resolvedCategory ? `${resolvedCategory} News` : 'Top News';
  const handleCityChange = (city) => {
    setSelectedCity(city);
    setShowCityDropdown(false);
    try {
      localStorage.setItem('preferredCity', city);
      const existingProfile = localStorage.getItem('profileDetails') ?? localStorage.getItem('userData');
      if (existingProfile) {
        const parsed = JSON.parse(existingProfile);
        const updatedProfile = { ...parsed, preferredCity: city };
        localStorage.setItem('profileDetails', JSON.stringify(updatedProfile));
        localStorage.setItem('userData', JSON.stringify(updatedProfile));
      }
    } catch (error) {
      console.error('Failed to persist city selection:', error);
    }
  };

  // Scroll to top when category changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [categorySlug]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showCityDropdown && !e.target.closest('.city-dropdown-container')) {
        setShowCityDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showCityDropdown]);

  // Logic to reopen settings menu after returning from profile
  useEffect(() => {
    const shouldOpen = sessionStorage.getItem('shouldOpenSettings') === 'true';
    if (shouldOpen) {
      setShowProfileMenu(true);
      setIsSettingsOpen(true);
      sessionStorage.removeItem('shouldOpenSettings');
    }
  }, []);
  // CATEGORY BAR DATA
  const categoriesList = [
    { name: 'Top News', icon: topNewsIcon, slug: 'topnews' },
    { name: 'State', icon: stateIcon, slug: 'state' },
    { name: 'Local / City', icon: localCityIcon, slug: 'local' },
  ];
  // Nav Links for Bottom Bar (Same as Home)
  const navLinks = [
    { label: 'Home', icon: homeIcon, path: '/home', variant: 'pill' },
    { label: 'Video', icon: videoIcon, path: '/video', variant: 'pill' },
    { label: 'Veeds', icon: veedsIcon, path: '/veeds', variant: 'pill' },
  ];
  return (
    <div className="min-h-screen bg-[#F5F5F5] dark:bg-[#050505] text-black dark:text-white transition-colors duration-200">
      <div className="sticky top-0 z-50 bg-white dark:bg-[#050505]">
        {/* 1. Custom Mobile Header */}
        {/* <div className="flex md:hidden items-center justify-between px-4 py-4 border-b border-black/10 dark:border-white/10 bg-white dark:bg-[#050505] transition-colors duration-200">
          <div className="flex items-center gap-3">
            <img src={inaiLogo} alt="INAI News" className="h-8 w-8 object-contain" />
            <span className="text-lg font-bold tracking-wide text-black dark:text-white">INAI News</span>
          </div>
          <button
            className="p-1"
            onClick={() => setShowProfileMenu(true)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div> */}
        <div className="flex md:hidden items-center justify-between px-3 xxs:px-4 py-2 xxs:py-3 border-b border-black/10 dark:border-white/10 bg-white dark:bg-[#050505] transition-colors duration-200">

          <div className="flex items-center gap-1.5 xxs:gap-2" onClick={() => navigate('/home')}>

            <img src={inaiNewsLogo} alt="INAI News" className="h-8 xxs:h-9 w-auto object-contain cursor-pointer" />

          </div>

          <button
            className="xs:hidden text-black dark:text-white p-0.5 xxs:p-1 transition-colors duration-200"
            onClick={() => { setIsSettingsOpen(false); setShowProfileMenu(true); }}
            aria-label="Open menu"
          >

            <svg className="w-5 h-5 xxs:w-6 xxs:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">

              <line x1="3" y1="12" x2="21" y2="12"></line>

              <line x1="3" y1="6" x2="21" y2="6"></line>

              <line x1="3" y1="18" x2="21" y2="18"></line>

            </svg>

          </button>

        </div>

        {/* Desktop Navbar (Hidden on Mobile, but used for bottom nav logic on mobile if not hidden completely) */}
        {/* We need to render Navbar to show the Bottom Bar on mobile. The Navbar component handles hiding itself on mobile except for bottom bar? 
          No, the Navbar component code shows:
          `<div className="fixed bottom-6 ... flex md:hidden ...">`
          So YES, we MUST render Navbar to get the bottom bar.
      */}
        <Navbar showTopBars showProfileMenu={showProfileMenu} onProfileButtonClick={() => setShowProfileMenu(prev => !prev)} navLinks={navLinks} />
      </div>
      {showProfileMenu && (
        <div
          className="fixed inset-0 z-60 md:hidden flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => { setShowProfileMenu(false); setIsSettingsOpen(false); }}
        >
          <div
            className={`w-full max-w-[340px] rounded-[24px] overflow-hidden shadow-2xl border ${selectedTheme === 'light' ? 'bg-white text-black border-black/10' : 'bg-[#0a0a0a] text-white border-white/10'}`}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between px-5 py-4 border-b ${selectedTheme === 'light' ? 'border-black/10' : 'border-white/10'}`}>
              <button
                type="button"
                onClick={() => setIsSettingsOpen((prev) => !prev)}
                className="flex items-center gap-3"
              >
                <div className={`w-9 h-9 rounded-full flex items-center justify-center ${selectedTheme === 'light' ? 'bg-black/5' : 'bg-white/5'}`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 15.5A3.5 3.5 0 1 0 12 8.5a3.5 3.5 0 0 0 0 7z" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09a1.65 1.65 0 0 0-1.51-1 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51.35.15.74.22 1.12.2H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </div>
                <span className="text-lg font-bold">Settings</span>
                <svg
                  className={`w-5 h-5 opacity-50 transition-transform ${isSettingsOpen ? 'rotate-90' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => { setShowProfileMenu(false); setIsSettingsOpen(false); }}
                className={`p-1 rounded-lg transition-colors ${selectedTheme === 'light' ? 'text-black/40 hover:text-black/60' : 'text-white/40 hover:text-white/60'}`}
                aria-label="Close"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {isSettingsOpen ? (
              <div className={`p-2 ${selectedTheme === 'light' ? 'bg-[#F5F5F5]' : 'bg-[#0a0a0a]'}`}>
                {[{ key: 'profile', label: 'Profile' }, { key: 'security', label: 'Security' }, { key: 'notification', label: 'Notification' }].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      setIsSettingsOpen(false);
                      navigate('/profile', { state: { activeTab: item.key } });
                    }}
                    className={`w-full flex items-center justify-between px-4 py-4 rounded-xl ${selectedTheme === 'light' ? 'bg-white text-black' : 'bg-[#141414] text-white'} transition-colors`}
                  >
                    <span className="text-sm font-semibold">{item.label}</span>
                    <svg className="w-5 h-5 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                  </button>
                ))}
              </div>
            ) : (
              <div className={`p-5 ${selectedTheme === 'light' ? 'bg-white' : 'bg-[#0a0a0a]'}`}>
                <div className={`${selectedTheme === 'light' ? 'bg-[#F2F2F2]' : 'bg-[#141414]'} rounded-[20px] p-4 mb-5`}>
                  <div className={`flex items-center gap-2.5 mb-3 ${selectedTheme === 'light' ? 'text-black/80' : 'text-white/80'}`}>
                    <span className="text-[16px] font-bold">Theme</span>
                  </div>
                  <div className={`flex rounded-lg p-1 gap-1 ${selectedTheme === 'light' ? 'bg-white' : 'bg-[#0a0a0a]'}`}>
                    <button
                      type="button"
                      onClick={() => handleThemeChange('light')}
                      className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all ${selectedTheme === 'light' ? 'bg-black text-white shadow-md' : 'text-white/50 hover:text-white'}`}
                    >
                      Light
                    </button>
                    <button
                      type="button"
                      onClick={() => handleThemeChange('dark')}
                      className={`flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all ${selectedTheme === 'dark' ? 'bg-white text-black shadow-md' : 'text-black/50 hover:text-black'}`}
                    >
                      Dark
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-3 rounded-full font-bold bg-red-600 text-white hover:bg-red-700 transition-colors"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Main Content Area */}
      <div className="mt-2 bg-[#F5F5F5] dark:bg-[#050505] transition-colors duration-200">
        {/* City Selection UI - Only for Local/City Category (Keep existing logic) */}


        {isValidCategory ? (
          <TopNewsEmbed
            categoryFilter={resolvedCategory}
            pageTitle={pageTitle}
            scrollContainerClassName="pb-20"
            cityFilter={isLocalCityCategory ? selectedCity : undefined}
            cardLayout="horizontal"
          />
        ) : (
          <section className="mx-auto my-10 w-full max-w-3xl rounded-3xl border border-white/10 bg-white/5 p-8 text-center space-y-4">
            {/* Error state */}
            <h2 className="text-2xl font-semibold">Category unavailable</h2>
            <button onClick={() => navigate('/home')} className="mt-4 rounded-full bg-white px-6 py-2 text-black">Go to Home</button>
          </section>
        )}
      </div>

      {/* Chatbot */}
      <Chatbot />
    </div >
  );
};
export default CategoryPage;
