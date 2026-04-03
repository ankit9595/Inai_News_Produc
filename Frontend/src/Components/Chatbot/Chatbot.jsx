import React, { useState, useEffect, useRef } from 'react';
import msgIcon from '../../assets/icons/Msg.svg';
import aiIcon from '../../assets/icons/AI.svg';

import { CHATBOT_API_BASE_URL, API_ENDPOINTS, fetchProfileData } from '../../services/api';

const Chatbot = ({ hideChatbot }) => {
    // Chatbot state
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatMessage, setChatMessage] = useState('');
    const [chatMessages, setChatMessages] = useState([
        {
            type: 'bot',
            text: 'Type a topic and get the latest updates.......'
        }
    ]);
    const [isChatLoading, setIsChatLoading] = useState(false);
    // Note: selectedLanguage was in DefaultNewsGrid state, defaulting to 'English'. 
    // If the chatbot needs to be aware of the global language, it should probably overlap with the app context or receive it as a prop.
    // For now, I will keep the local state default as it was in the original file to ensure it works autonomously.
    const [selectedLanguage, setSelectedLanguage] = useState(() => {
        try {
            return localStorage.getItem('preferredLanguage') || 'English';
        } catch {
            return 'English';
        }
    });
    const [isListening, setIsListening] = useState(false);
    const chatMessagesEndRef = useRef(null);
    const recognitionRef = useRef(null);

    // ✅ Session ID for result rotation (different results on repeat queries)
    const [sessionId] = useState(() => {
        try {
            let sid = localStorage.getItem('chatbot_session_id');
            if (!sid) {
                // Generate unique session ID
                sid = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                localStorage.setItem('chatbot_session_id', sid);
            }
            return sid;
        } catch {
            return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
    });

    // Sync language from localStorage and Profile
    useEffect(() => {
        const fetchUserLanguage = async () => {
            try {
                // 1. Initial check from Local Storage
                const localLang = localStorage.getItem('preferredLanguage');
                if (localLang) setSelectedLanguage(localLang);

                // 2. Check if user is logged in before fetching profile
                const accessToken = localStorage.getItem('access_token');
                if (!accessToken) {
                    // ✅ Guest user - skip profile fetch, use local storage only
                    console.log('👤 Guest mode - using default language:', localLang || 'English');
                    return;
                }

                // 3. Fetch fresh profile data only if logged in
                try {
                    const userProfile = await fetchProfileData();
                    if (userProfile && userProfile.language) {
                        const profileLang = userProfile.language;
                        if (profileLang !== localLang) {
                            console.log('🔄 Synced Chatbot language from Profile:', profileLang);
                            setSelectedLanguage(profileLang);
                            localStorage.setItem('preferredLanguage', profileLang);
                        }
                    }
                } catch (apiError) {
                    // Silently ignore API errors (expired token, network issues)
                    console.log('ℹ️ Using cached language preference');
                }
            } catch (e) {
                console.error("Failed to sync language:", e);
            }
        };

        fetchUserLanguage();

        const handleStorageChange = () => {
            try {
                const lang = localStorage.getItem('preferredLanguage');
                if (lang) setSelectedLanguage(lang);
            } catch (e) {
                console.error("Failed to sync language:", e);
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    // Scroll to bottom of chat when new messages arrive
    useEffect(() => {
        if (chatMessagesEndRef.current) {
            chatMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [chatMessages]);

    // Disable background scroll when chat is open
    useEffect(() => {
        if (isChatOpen) {
            const scrollY = window.scrollY;
            document.body.style.overflow = 'hidden';
            document.body.style.position = 'fixed';
            document.body.style.top = `-${scrollY}px`;
            document.body.style.width = '100%';

            return () => {
                document.body.style.overflow = '';
                document.body.style.position = '';
                document.body.style.top = '';
                document.body.style.width = '';
                window.scrollTo(0, scrollY);
            };
        }
    }, [isChatOpen]);

    // Handle chatbot message send
    const handleSendChatMessage = async () => {
        if (!chatMessage.trim() || isChatLoading) return;

        const userMessage = chatMessage.trim();
        setChatMessage('');

        // Add user message to chat
        setChatMessages(prev => [...prev, { type: 'user', text: userMessage }]);
        setIsChatLoading(true);

        try {
            console.log('🤖 Sending message to chatbot through proxy ...');

            const langMap = {
                'English': 'en',
                'Hindi': 'hi',
                'Gujarati': 'gu',
                'Assamese': 'as'
            };

            const apiLanguage = langMap[selectedLanguage] || selectedLanguage.toLowerCase().substring(0, 2);
            console.log(`🌐 Language sent: ${apiLanguage}`);

            const response = await fetch(`${CHATBOT_API_BASE_URL}/chatbot/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    // 'Authorization': 'Bearer YOUR_TOKEN' // If needed later
                },
                body: JSON.stringify({
                    query: userMessage,
                    language: apiLanguage,
                    session_id: sessionId,  // ✅ For result rotation
                    user_id: localStorage.getItem('user_id') || null  // ✅ Optional user tracking
                })
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.status}`);
            }

            const data = await response.json();
            console.log('✅ Chatbot Full Response:', JSON.stringify(data, null, 2));

            let title = data.title || null;
            let description = data.description || data.summary || data.answer || data.response || data.message || null;
            let imageUrl = data.image || data.img || data.image_url || null;
            let link = data.link || data.url || data.source || null;

            if (typeof data === 'string') {
                description = data;
            }

            if (!title && !description && data.news_articles && data.news_articles.length > 0) {
                const first = data.news_articles[0];
                title = first.title;
                description = first.summary || first.description;
                imageUrl = first.image;
                link = first.link;
            }

            if (!description && !title) {
                description = "I received a response but couldn't understand the format.";
            }

            // Fix image URL if relative
            if (imageUrl && imageUrl.startsWith('/') && !imageUrl.startsWith('//')) {
                // It's likely relative to the backend. We can't easily proxy images this way usually
                // unless we have an image proxy. Assume it needs the backend host.
                // Ideally we'd valid URL check here.
                // For now, let's leave as is or try to prepend backend URL if we knew it.
            }

            const newsData = {
                type: 'bot',
                text: description,
                title: title,
                image: imageUrl,
                link: link,
                category: data.category || 'News'
            };

            console.log('💬 Message Object Created:', newsData);
            setChatMessages(prev => [...prev, newsData]);

        } catch (error) {
            console.error('❌ Chatbot error:', error);
            let errorMessage = 'Sorry, I encountered an error. Please try again.';

            if (error.message.includes('Failed to fetch')) {
                errorMessage = 'Network error: Unable to connect to the server (Proxy). Please check if the backend is running.';
            } else if (error.message.includes('Chatbot API failed')) {
                errorMessage = `Server Error: ${error.message}`;
            }

            setChatMessages(prev => [
                ...prev,
                { type: 'bot', text: errorMessage }
            ]);
        } finally {
            setIsChatLoading(false);
        }
    };

    // Handle Enter key press in chat input
    const handleChatKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendChatMessage();
        }
    };

    // Toggle Voice Listening
    const toggleListening = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            alert("Speech recognition is not supported in your browser.");
            return;
        }

        if (isListening) {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
            setIsListening(false);
            return;
        }

        try {
            const recognition = new SpeechRecognition();
            recognitionRef.current = recognition;

            const langMap = {
                'English': 'en-US',
                'Hindi': 'hi-IN',
                'Gujarati': 'gu-IN',
                'Assamese': 'as-IN'
            };

            recognition.lang = langMap[selectedLanguage] || 'en-US';
            recognition.interimResults = true;
            recognition.continuous = true;

            recognition.onstart = () => {
                setIsListening(true);
            };

            recognition.onresult = (event) => {
                let interimTranscript = '';
                let finalTranscript = '';

                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }

                if (finalTranscript) {
                    setChatMessage(prev => prev + (prev ? ' ' : '') + finalTranscript);
                }
            };

            recognition.onerror = (event) => {
                console.error("Speech recognition error:", event.error);
                setIsListening(false);
            };

            recognition.onend = () => {
                setIsListening(false);
            };

            recognition.start();
        } catch (error) {
            console.error("Error starting speech recognition:", error);
            setIsListening(false);
        }
    };

    // return (
    //     <>
    //         {/* Floating Chatbot Button - Right Side (Global) */}
    //         {!isChatOpen && (
    //             <button
    //                 type="button"
    //                 onClick={() => setIsChatOpen(true)}
    //                 className={`fixed right-2 bottom-20 z-50 flex h-12 w-12 items-center justify-center rounded-full border border-black/10 dark:border-[#404142] shadow-[0_8px_32px_rgba(0,0,0,0.1)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition-all duration-300 xl:right-5 xl:h-14 xl:w-14 hover:scale-110 hover:border-black/30 dark:hover:border-white hover:shadow-[0_12px_48px_rgba(0,0,0,0.2)] dark:hover:shadow-[0_12px_48px_rgba(0,0,0,0.6)] ${hideChatbot ? 'opacity-0 translate-y-4 pointer-events-none' : 'opacity-100 translate-y-0'} bg-white dark:bg-black transition-colors duration-200`}
    //                 aria-label="Chatbot"
    //             >
    //                 <img
    //                     src={msgIcon}
    //                     alt="Message"
    //                     className="h-6 w-6 xl:h-6 xl:w-6 dark:invert-0 invert"
    //                 />
    //             </button>
    //         )}

    //         {/* Chat Modal (Global) */}
    //         {isChatOpen && (
    //             <>
    //                 {/* Blur Overlay */}
    //                 <div
    //                     className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm opacity-93"
    //                     onClick={() => setIsChatOpen(false)}
    //                 />

    //                 <div
    //                     className="fixed z-[70] flex flex-col border border-black/10 dark:border-[#404142] shadow-[0_20px_60px_rgba(0,0,0,0.2)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.8)] bg-white dark:bg-[#050505] transition-colors duration-200 left-1/2 -translate-x-1/2 bottom-24 w-[90%] max-w-[340px] h-[70vh] rounded-3xl sm:left-auto sm:right-5 sm:bottom-20 sm:translate-x-0 sm:w-[400px] sm:h-[524px]"
    //                 >
    //                     {/* Header */}
    //                     <div className="flex items-center justify-between rounded-t-3xl border-b border-black/5 dark:border-white/10 bg-black/5 dark:bg-white/10 px-6 py-4 transition-colors duration-200">
    //                         <div className="flex items-center gap-3">
    //                             <div className="flex h-10 w-10 items-center justify-center">
    //                                 <img src={aiIcon} alt="AI" className="h-8 w-8 dark:invert-0 invert" />
    //                             </div>
    //                             <div>
    //                                 <h3
    //                                     className="font-semibold text-black dark:text-white transition-colors duration-200"
    //                                     style={{
    //                                         fontFamily: 'Bricolage Grotesque, sans-serif',
    //                                         fontWeight: 600,
    //                                         fontSize: '22px',
    //                                         lineHeight: '100%',
    //                                         letterSpacing: '0%'
    //                                     }}
    //                                 >NewsHub AI</h3>
    //                                 <p className="text-xs text-black/60 dark:text-white/60 transition-colors duration-200">Ask me about news</p>
    //                             </div>
    //                         </div>
    //                         <button
    //                             type="button"
    //                             onClick={() => setIsChatOpen(false)}
    //                             className="flex h-8 w-8 items-center justify-center rounded-full text-black/60 dark:text-white/60 transition hover:bg-black/5 dark:hover:bg-white/10 hover:text-black dark:hover:text-white"
    //                         >
    //                             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    //                                 <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    //                             </svg>
    //                         </button>
    //                     </div>

    //                     {/* Chat Messages Area */}
    //                     <div className="flex-1 overflow-y-auto p-6 transition-colors duration-200">
    //                         {chatMessages.map((msg, index) => (
    //                             <div key={index} className={`mb-4 ${msg.type === 'user' ? 'text-right' : ''}`}>
    //                                 <div className={`inline-block text-left rounded-2xl overflow-hidden ${msg.type === 'user'
    //                                     ? 'bg-blue-500/20 border border-blue-500/30 px-4 py-3 text-black dark:text-white'
    //                                     : (msg.title || msg.image) ? 'bg-gray-100 dark:bg-[#15191D] border border-black/5 dark:border-white/10 p-0 max-w-[280px]' : 'bg-black/5 dark:bg-white/10 px-4 py-3 max-w-[85%] text-black dark:text-white'
    //                                     }`}>

    //                                     {(msg.title || msg.image) ? (
    //                                         <div className="flex flex-col">
    //                                             {msg.title && (
    //                                                 <div className="px-3 pt-3 pb-2">
    //                                                     <h4 className="text-black dark:text-white font-bold text-sm leading-snug text-left transition-colors duration-200">{msg.title}</h4>
    //                                                 </div>
    //                                             )}

    //                                             {msg.image && (
    //                                                 <div className="relative w-full aspect-video mb-2 bg-black">
    //                                                     <img
    //                                                         src={msg.image}
    //                                                         alt="News"
    //                                                         className="w-full h-full object-cover"
    //                                                         onError={(e) => {
    //                                                             console.warn('❌ Chatbot image failed to load:', msg.image);
    //                                                             e.target.style.display = 'none';
    //                                                         }}
    //                                                     />
    //                                                 </div>
    //                                             )}

    //                                             {msg.link && (
    //                                                 <div className="px-3 flex justify-end mb-1">
    //                                                     <a href={msg.link} target="_blank" rel="noopener noreferrer" className="text-[#3ea6ff] text-[10px] hover:underline flex items-center gap-1">
    //                                                         View Source
    //                                                         <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    //                                                             <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
    //                                                             <polyline points="15 3 21 3 21 9"></polyline>
    //                                                             <line x1="10" y1="14" x2="21" y2="3"></line>
    //                                                         </svg>
    //                                                     </a>
    //                                                 </div>
    //                                             )}

    //                                             <div className="px-3 pb-3">
    //                                                 <p
    //                                                     className="text-black/80 dark:text-white/80 text-left transition-colors duration-200"
    //                                                     style={{
    //                                                         fontFamily: 'Bricolage Grotesque, sans-serif',
    //                                                         fontWeight: 300,
    //                                                         fontSize: '13px',
    //                                                         lineHeight: '140%',
    //                                                         letterSpacing: '0%'
    //                                                     }}
    //                                                 >
    //                                                     {msg.text}
    //                                                 </p>
    //                                             </div>
    //                                         </div>
    //                                     ) : (
    //                                         <p
    //                                             className="text-black dark:text-white transition-colors duration-200"
    //                                             style={{
    //                                                 fontFamily: 'Bricolage Grotesque, sans-serif',
    //                                                 fontWeight: 300,
    //                                                 fontSize: '16px',
    //                                                 lineHeight: '140%',
    //                                                 letterSpacing: '0%'
    //                                             }}
    //                                         >
    //                                             {msg.text}
    //                                         </p>
    //                                     )}
    //                                 </div>
    //                             </div>
    //                         ))}

    //                         {/* Loading indicator */}
    //                         {isChatLoading && (
    //                             <div className="mb-4">
    //                                 <div className="inline-block rounded-2xl bg-black/5 dark:bg-white/10 px-4 py-3 transition-colors duration-200">
    //                                     <div className="flex items-center gap-2">
    //                                         <div className="h-2 w-2 animate-bounce rounded-full bg-black/30 dark:bg-white/60" style={{ animationDelay: '0ms' }} />
    //                                         <div className="h-2 w-2 animate-bounce rounded-full bg-black/30 dark:bg-white/60" style={{ animationDelay: '150ms' }} />
    //                                         <div className="h-2 w-2 animate-bounce rounded-full bg-black/30 dark:bg-white/60" style={{ animationDelay: '300ms' }} />
    //                                     </div>
    //                                 </div>
    //                             </div>
    //                         )}

    //                         {/* Scroll anchor */}
    //                         <div ref={chatMessagesEndRef} />
    //                     </div>

    //                     {/* Input Area - Integrated Voice & Send */}
    //                     <div className="border-t border-black/5 dark:border-white/10 px-4 py-3 transition-colors duration-200">
    //                         <div className="flex items-center gap-2">
    //                             {/* AI Icon */}
    //                             <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/5 dark:bg-[#1A1A1A]">
    //                                 <img src={aiIcon} alt="AI" className="h-5 w-5 dark:invert-0 invert" />
    //                             </div>

    //                             {/* Input Capsule */}
    //                             <div className="flex-1 flex items-center bg-black/5 dark:bg-[#1A1A1A] rounded-full pl-4 pr-1.5 py-1 transition-all duration-200 border border-transparent focus-within:border-white/10 min-w-0">
    //                                 <input
    //                                     type="text"
    //                                     value={chatMessage}
    //                                     onChange={(e) => setChatMessage(e.target.value)}
    //                                     onKeyPress={handleChatKeyPress}
    //                                     placeholder="Type A Message"
    //                                     disabled={isChatLoading}
    //                                     className="flex-1 bg-transparent py-1.5 text-sm text-black dark:text-gray-300 placeholder:text-black/40 dark:placeholder:text-gray-500 focus:outline-none disabled:opacity-50 min-w-0"
    //                                 />

    //                                 {/* Voice Button (Inside End) - Styled as a circle */}
    //                                 <button
    //                                     type="button"
    //                                     onClick={toggleListening}
    //                                     title={isListening ? "Stop listening" : "Voice input"}
    //                                     className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ml-1 ${isListening
    //                                         ? 'text-red-500 border-red-500/50 bg-red-500/10 animate-pulse'
    //                                         : 'text-black/40 dark:text-gray-400 border-black/10 dark:border-white/10 bg-transparent hover:bg-black/5 dark:hover:bg-white/5'}`}
    //                                 >
    //                                     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    //                                         <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" fill={isListening ? "currentColor" : "none"} />
    //                                         <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
    //                                         <line x1="12" y1="19" x2="12" y2="22" />
    //                                     </svg>
    //                                 </button>
    //                             </div>

    //                             {/* Send Button */}
    //                             <button
    //                                 type="button"
    //                                 onClick={handleSendChatMessage}
    //                                 disabled={isChatLoading || !chatMessage.trim()}
    //                                 className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-black/40 dark:text-gray-400 transition hover:text-black dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
    //                             >
    //                                 {isChatLoading ? (
    //                                     <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
    //                                         <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
    //                                         <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    //                                     </svg>
    //                                 ) : (
    //                                     <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    //                                         <path d="M2.01 21L23 12L2.01 3L2 10L17 12L2 14L2.01 21Z" />
    //                                     </svg>
    //                                 )}
    //                             </button>
    //                         </div>
    //                     </div>
    //                 </div>
    //             </>
    //         )}
    //     </>
    // );
};

export default Chatbot;