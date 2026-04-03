import re
import nltk
from langdetect import detect, DetectorFactory
from bs4 import BeautifulSoup

# Ensure deterministic language detection
DetectorFactory.seed = 0

class NLPProcessor:
    @staticmethod
    def clean_text(text: str) -> str:
        if not text:
            return ""
        
    JUNK_PHRASES = [
        "whatsapp", "pib fact check", "click here", "read more", 
        "subscribe", "follow us", "share this", "advertisement",
        "sponsored", "promoted", "also read", "this message",
        "fake news", "viral message", "fact check", "fake claim"
    ]

    @staticmethod
    def check_script(text: str, expected_lang: str) -> bool:
        """
        Checks if the text contains characters from the expected language's script.
        """
        if not text:
            return False
            
        # Unicode Ranges
        SCRIPTS = {
            'gu': (0x0A80, 0x0AFF), # Gujarati
            'hi': (0x0900, 0x097F), # Devanagari (Hindi, Marathi)
            'mr': (0x0900, 0x097F), # Devanagari
            'bn': (0x0980, 0x09FF), # Bengali
        }
        
        if expected_lang not in SCRIPTS:
            return False
            
        start, end = SCRIPTS[expected_lang]
        
        # Check if a significant portion of characters fall in the range
        # We count legitimate script characters
        count = sum(1 for char in text if start <= ord(char) <= end)
        
        # If > 15% of the text is in the target script, we consider it valid 
        # (This accounts for English words, links, numbers mixed in)
        return count > (len(text) * 0.15)


    @staticmethod
    def extract_images_from_html(text: str) -> list:
        """
        Extracts all image URLs (src) from <img> tags in the HTML text.
        """
        if not text:
            return []
        
        images = []
        try:
             # Basic check to avoid overhead if no images
            if '<img' in text.lower():
                from bs4 import BeautifulSoup
                soup = BeautifulSoup(text, 'html.parser')
                for img in soup.find_all('img'):
                    src = img.get('src')
                    if src:
                        images.append(src)
        except:
            pass
        return images

    @staticmethod
    def clean_text(text: str) -> str:
        if not text:
            return ""
        
        # 1. Decode HTML entities (e.g., &lt;p&gt; -> <p>, &amp; -> &)
        import html
        text = html.unescape(text)
        
        # 2. Strip HTML tags if any remain (e.g., <p>text</p> -> text)
        # We use BS4 to safely extract text while preserving some structure
        if '<' in text and '>' in text:
             try:
                 soup = BeautifulSoup(text, 'html.parser')
                 
                 # Remove all anchor tags (Links) entirely
                 # User request: "lonk aave se... te no aavi joae"
                 for a in soup.find_all('a'):
                     a.decompose()
                     
                 text = soup.get_text(separator='\n\n')
             except:
                 pass

        # 3. Regex Cleaning for Raw Links and Social Media Noise
        # Remove URLs (http, https, www, pic.twitter)
        text = re.sub(r'https?://\S+|www\.\S+|pic\.twitter\.com/\S+', '', text)
        
        # Remove Social Media Handles and Hashtags common in news feeds
        # e.g. @ANI, #WATCH
        text = re.sub(r'(@\w+|#\w+)', '', text)
        
        # Remove specific reporting signatures like "— ANI"
        text = re.sub(r'—\s*ANI\s*(\(@ANI\))?', '', text)
        
        # Remove "Video :" prefix if it appears at start of lines
        text = re.sub(r'(?m)^Video\s*:', '', text)

        # Treat text as blocks separated by double newlines (from scraper)
        # We split by \n\n to preserve the paragraph structure found by the scraper
        paragraphs = text.split('\n\n')
        cleaned_paragraphs = []
        
        for p in paragraphs:
            p_clean = p.strip()
            if not p_clean:
                continue

            # Check for junk phrases (case insensitive)
            p_lower = p_clean.lower()
            if any(phrase in p_lower for phrase in NLPProcessor.JUNK_PHRASES):
                continue

            # Additional checks for "texty" non-content
            # Discard if it looks like a navigation item or very short metadata
            # Exception: valid short text usually doesn't have "click here" etc.
            # But we must be careful not to delete short quotes or subheaders.
            # Heuristic: if it's < 20 chars and contains specific noise words, toss it.
            if len(p_clean) < 20 and any(w in p_lower for w in ['share', 'link', 'follow', 'subscribe', 'read', 'more']):
                continue
            
            # Remove "Read Also" lines / Separators (User Request)
            # Matches: --------------------------, ये खबर भी पढ़ें, etc.
            if re.search(r'^-{5,}', p_clean): # Dashed lines
                continue
            if re.search(r'(read also|also read|खबर भी पढ़ें|આ પણ વાંચો|पूरी खबर पढ़ें)', p_lower):
                continue

            cleaned_paragraphs.append(p_clean)
        
        # Re-join with double newlines to maintain structure for the UI
        return "\n\n".join(cleaned_paragraphs)

    @staticmethod
    def is_junk_article(title: str, content: str) -> bool:
        """
        Determines if an article is 'junk' (Fact Check, Fake News report, etc.)
        """
        combined = (title + " " + content).lower()
        
        # Immediate disqualifiers for News App
        disqualifiers = [
            "fact check", "fake news", "viral video", "viral message", 
            "fake claim", "false claim", "debunked", "social media post",
            "fake image", "edited image", "misleading",
            "video पर क्लिक करें", "click on video", "watch video",
            "ऊपर video", "video above", "देखें...",
            "तसवीर क्लिक", "તસવીર ક્લિક", "click the image", "click picture"
        ]
        
        if any(d in title.lower() for d in disqualifiers):
            return True
            
        # Count occurrences in body if not in title (heuristic)
        hits = sum(1 for d in disqualifiers if d in combined)
        if hits >= 2:
            return True

        # Check for UI Artifacts / Link Dumps (User Request: "Link CopiedRecommended")
        if "link copied" in combined:
            return True
        
        # Check for "Recommended" lists (often followed by many headlines)
        if "recommended" in combined and (combined.count("video") > 2 or combined.count("news:") > 2):
            return True

        # Check for excessive "VIDEO" tokens which implies a video gallery/list
        if combined.upper().count("VIDEO") > 3:
            return True
            
        return False

    @staticmethod
    def detect_language(text: str) -> str:
        """
        Detects language code (en, hi, gu).
        Returns ISO code or 'unknown'.
        """
        try:
            if not text or len(text) < 10:
                return "unknown"
            lang = detect(text)
            return lang
        except:
            return "unknown"
            
    @staticmethod
    def validate_language(text: str, expected_lang_code: str) -> bool:
        """
        Validates if text matches expected language.
        Handles mapping like 'en' -> 'en', 'gu' -> 'gu'.
        """
        detected = NLPProcessor.detect_language(text)
        
        # Simple mapping fix if needed (langdetect returns iso codes)
        # 'gu' is Gujarati, 'hi' is Hindi, 'en' is English.
        # Check mismatch
        if detected != expected_lang_code:
            # Fallback: Check Script directly
            # This fixes issues where 'langdetect' sees too much English or fails on short text
            if NLPProcessor.check_script(text, expected_lang_code):
                # print(f"DEBUG: Lang mismatch {detected}!={expected_lang_code} but script validation passed.")
                return True
                
            # If script check also fails, then it's likely a mismatch
            return False
            
        return True
