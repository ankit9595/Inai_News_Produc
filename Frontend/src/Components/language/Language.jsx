import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import inai_logo from '../../assets/logo/Inai_logo.PNG';
import newspaper_logo from '../../assets/images/Newspaper_logo.png';
import { API_BASE_URL, API_ENDPOINTS, updateProfile } from '../../services/api';
import { useProfile } from '../../Context/ProfileContext';
import { getLanguageId } from '../../Config/Categories';
import Loading from '../Loading/Loading';

const PREFERRED_LANGUAGE_KEY = 'preferredLanguage';

const Language = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { updateProfile: updateProfileContext } = useProfile();
  const [selectedLanguage, setSelectedLanguage] = useState(() => {
    try {
      return localStorage.getItem(PREFERRED_LANGUAGE_KEY) || null; // No default until loaded
    } catch {
      return null;
    }
  });

  const [availableLanguages, setAvailableLanguages] = useState([]);
  const [isLoadingLanguages, setIsLoadingLanguages] = useState(true);

  // Still fetching news for background/pre-load if needed, but primary focus is showing language options
  const [isNavigating, setIsNavigating] = useState(false);

  const handleContinue = async () => {
    if (!selectedLanguage) return;

    try {
      // Convert language name to ID
      const languageId = getLanguageId(selectedLanguage);
      console.log(`🌐 Converting "${selectedLanguage}" to ID: ${languageId}`);

      // 1. Save to Local Storage (Immediate UI feedback)
      localStorage.setItem(PREFERRED_LANGUAGE_KEY, selectedLanguage);

      // 2. Update Local User Data
      const existingProfile =
        localStorage.getItem('profileDetails') ?? localStorage.getItem('userData');
      if (existingProfile) {
        const parsed = JSON.parse(existingProfile);
        const updatedProfile = {
          ...parsed,
          language: languageId, // ✅ Store numeric ID, not name
          preferredLanguage: selectedLanguage, // Keep name for UI display
        };
        localStorage.setItem('profileDetails', JSON.stringify(updatedProfile));
        localStorage.setItem('userData', JSON.stringify(updatedProfile));

        // Update global context immediately
        updateProfileContext(updatedProfile);
      }

      // 3. Persist to Backend (Only if not guest)
      const isGuestMode = localStorage.getItem('isGuestMode') === 'true';
      if (!isGuestMode) {
        try {
          await updateProfile({ language: languageId }); // ✅ Send numeric ID to backend
          console.log('✅ Language persisted to backend profile');
        } catch (apiError) {
          console.error('❌ Failed to update profile language on backend:', apiError);
          // We continue anyway since local storage is set
        }
      }

      // 4. Dispatch custom event so other components can detect language change
      window.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: selectedLanguage } }));
      console.log('🌐 Language changed event dispatched in Language.jsx:', selectedLanguage);

    } catch (error) {
      console.error('Failed to persist preferred language:', error);
    }

    // Navigate to State selection page
    setIsNavigating(true);
    setTimeout(() => {
      navigate('/state', {
        replace: true,
        state: {
          preferredLanguage: selectedLanguage,
        },
      });
    }, 1000); // Reduced delay for better UX
  };

  // Fetch Languages on Mount
  useEffect(() => {
    const fetchLanguages = async () => {
      setIsLoadingLanguages(true);
      try {
        const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.LANGUAGES}`);
        if (!response.ok) throw new Error('Failed to fetch languages');

        const data = await response.json();
        // Assume data is array of objects { name: 'English', ... }
        // We only need names for buttons, but keeping full object is useful

        if (Array.isArray(data)) {
          // Sort logic: English first, then others alphabetically or by priority if available
          // For now, simpler map
          const langs = data.map(l => l.name);


          setAvailableLanguages(langs);

          // If selected language from local storage is not in the new list, clear it? 
          // Or keep it. User said "no default set". We will leaving existing selection if it exists.
        }
      } catch (error) {
        console.error('Error fetching languages:', error);
      } finally {
        setIsLoadingLanguages(false);
      }
    };

    fetchLanguages();
  }, []);

  return (
    <>
      {isNavigating && (
        <div className="fixed inset-0 z-50 bg-[#050505] flex items-center justify-center">
          <Loading />
        </div>
      )}
      <div className="flex min-h-screen bg-[#050505]">
        {/* Left Side Panel - 40% on large screens */}
        <div className="hidden lg:flex lg:w-[30%] bg-linear-to-b from-[#050505] to-[#15191D] flex-col justify-center items-center p-[20px] text-center h-screen sticky top-0">
          {/* Logo + Text Horizontal Layout */}
          <div className="flex items-center gap-0 mb-8">
            <img
              src={inai_logo}
              alt="INAI Logo"
              className="object-contain w-[80px] h-[80px]"
            />
            <h1 className="text-white text-[32px] font-bold tracking-wide p-0 m-0">
              INAI News
            </h1>
          </div>

          {/* Image Carousel - 3 Images with Hidden Scroll */}
          <div className="w-full mb-8 overflow-hidden">
            <div
              className="flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-2"
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                WebkitOverflowScrolling: 'touch'
              }}
            >
              <div className="shrink-0 snap-center w-full">
                <img
                  src={newspaper_logo}
                  alt="News 1"
                  className="w-full h-64 object-contain rounded-lg"
                />
              </div>
              <div className="shrink-0 snap-center w-full">
                <img
                  src={newspaper_logo}
                  alt="News 2"
                  className="w-full h-64 object-contain rounded-lg"
                />
              </div>
              <div className="shrink-0 snap-center w-full">
                <img
                  src={newspaper_logo}
                  alt="News 3"
                  className="w-full h-64 object-contain rounded-lg"
                />
              </div>
            </div>
          </div>

          <h1
            className="text-white text-center text-[29px] font-bold leading-[100%] mb-4"
            style={{
              fontFamily: '"Bricolage Grotesque", sans-serif',
              letterSpacing: '0%',
              verticalAlign: 'middle',
            }}
          >
            News crafted with <br /> responsibility delivered <br /> with integrity.
          </h1>
          <p className="text-gray-400 text-base text-[16px] max-w-xs">
            Stay Informed with Trusted News, Anytime.
          </p>
        </div>

        {/* Language selection panel */}
        <div className="w-full lg:w-[70%] bg-[#050505] flex flex-col px-5 sm:px-12 lg:px-20 py-8 sm:py-10 lg:py-12 overflow-y-auto h-screen">
          <div className="mx-auto w-full max-w-2xl flex flex-col h-full">
            <h2 className="text-[30px] font-semibold text-white text-center mb-6">Language</h2>

            {/* Languages Grid - Scrollable */}
            <section className="grid gap-5 sm:grid-cols-3 flex-1 overflow-y-auto mb-6 content-start">
              {isLoadingLanguages ? (
                <div className="col-span-3 flex flex-col items-center justify-center py-12">
                  <Loading simple={true} themeMode="dark" className="bg-transparent min-h-0" />
                  <p className="text-white/60 text-sm mt-4">Loading languages...</p>
                </div>
              ) : (
                availableLanguages.map((language) => {
                  const isSelected = selectedLanguage === language;
                  return (
                    <button
                      key={language}
                      type="button"
                      onClick={() => setSelectedLanguage(language)}
                      className={`flex h-[68px] w-full min-w-[180px] items-center justify-center rounded-[7px] border text-[17px] font-semibold tracking-wide transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 cursor-pointer ${isSelected
                        ? 'border-white/75 bg-[#121212] text-white shadow-[0_12px_28px_rgba(0,0,0,0.45),0_0_32px_rgba(255,255,255,0.28)]'
                        : 'border-white/18 bg-[#0E0E0E] text-white/75 hover:text-white hover:border-white/45 hover:shadow-[0_12px_26px_rgba(0,0,0,0.5),0_0_24px_rgba(255,255,255,0.18)]'
                        }`}
                    >
                      {language}
                    </button>
                  );
                })
              )}
            </section>

            {/* Continue Button - Fixed at Bottom */}
            <footer className="flex flex-col items-center gap-5 pt-4 border-t border-white/10">
              <div className="relative w-full max-w-[682px]">
                <button
                  type="button"
                  onClick={handleContinue}
                  className={`group relative w-full overflow-hidden rounded-[7px] border border-transparent px-8 py-[15px] text-lg font-semibold text-white shadow-[0_18px_38px_rgba(0,0,0,0.55)] transition-all duration-300 ${selectedLanguage
                    ? 'bg-[linear-gradient(180deg,#050505_0%,#15191D_100%)] [border-image-source:linear-gradient(180deg,#404142_0%,#050505_100%)] [border-image-slice:1] hover:-translate-y-px cursor-pointer'
                    : 'bg-[linear-gradient(180deg,#050505_0%,#15191D_100%)] opacity-60 cursor-not-allowed [border-image-source:linear-gradient(180deg,#404142_0%,#050505_100%)] [border-image-slice:1] hover:translate-y-0'
                    }`}
                  disabled={!selectedLanguage}
                >
                  <span className="relative z-10">Continue</span>
                  <span
                    className={`pointer-events-none absolute inset-0 bg-linear-to-b from-transparent via-white to-transparent opacity-0 transition-all duration-700 -skew-y-12 -translate-y-full ${selectedLanguage ? 'group-hover:opacity-20 group-hover:translate-y-full' : ''
                      }`}
                    aria-hidden
                  />
                </button>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </>
  );
};

export default Language;



