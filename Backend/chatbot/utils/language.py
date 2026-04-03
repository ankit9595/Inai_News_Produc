"""Language utilities for normalization, detection, and intent cues."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Dict, Iterable, List, Literal, Optional, Sequence, Set

try:  # pragma: no cover - optional dependency
    from unidecode import unidecode as _romanizer
except ImportError:  # pragma: no cover - graceful fallback
    _romanizer = None

SUPPORTED_LANGUAGES: Dict[str, str] = {
    "en": "English",
    "gu": "Gujarati",
    "hi": "Hindi",
    "ta": "Tamil",
    "te": "Telugu",
    "kn": "Kannada",
    "ml": "Malayalam",
    "bn": "Bengali",
    "mr": "Marathi",
    "pa": "Punjabi",
    "or": "Odia",
    "as": "Assamese",
    "ur": "Urdu",
    "ne": "Nepali",
}

DEFAULT_LANGUAGE = "en"
ScriptStyle = Literal["native", "roman"]


@dataclass(frozen=True)
class TextProfile:
    language: str
    script: ScriptStyle

_NORMALIZATION_MAP: Dict[str, str] = {
    "helo": "hello",
    "helloo": "hello",
    "hellooo": "hello",
    "hii": "hi",
    "hiii": "hi",
    "gud": "good",
    "gudmrng": "good morning",
    "mornin": "morning",
    "mrng": "morning",
    "gm": "good morning",
    "ga": "good afternoon",
    "ge": "good evening",
    "gn": "good night",
    "pls": "please",
    "plz": "please",
    "u": "you",
    "ur": "your",
    "r": "are",
    "thx": "thanks",
    "tq": "thanks",
    "wats": "what is",
    "wat": "what",
    "wut": "what",
    "dis": "this",
    "diz": "this",
}

_REPEATED_CHAR_RE = re.compile(r"(.)\\1{2,}", re.UNICODE)

_SCRIPT_GROUPS = [
    {
        "code": "devanagari",
        "ranges": ((0x0900, 0x097F),),
        "languages": ("hi", "mr", "ne"),
    },
    {
        "code": "bengali",
        "ranges": ((0x0980, 0x09FF),),
        "languages": ("bn", "as"),
    },
    {
        "code": "gurmukhi",
        "ranges": ((0x0A00, 0x0A7F),),
        "languages": ("pa",),
    },
    {
        "code": "gujarati",
        "ranges": ((0x0A80, 0x0AFF),),
        "languages": ("gu",),
    },
    {
        "code": "odia",
        "ranges": ((0x0B00, 0x0B7F),),
        "languages": ("or",),
    },
    {
        "code": "tamil",
        "ranges": ((0x0B80, 0x0BFF),),
        "languages": ("ta",),
    },
    {
        "code": "telugu",
        "ranges": ((0x0C00, 0x0C7F),),
        "languages": ("te",),
    },
    {
        "code": "kannada",
        "ranges": ((0x0C80, 0x0CFF),),
        "languages": ("kn",),
    },
    {
        "code": "malayalam",
        "ranges": ((0x0D00, 0x0D7F),),
        "languages": ("ml",),
    },
    {
        "code": "urdu",
        "ranges": ((0x0600, 0x06FF), (0x0750, 0x077F), (0x08A0, 0x08FF)),
        "languages": ("ur",),
    },
]

_LANGUAGE_KEYWORDS: Dict[str, Sequence[str]] = {
    "hi": ("नमस्ते", "समाचार", "कैसे", "क्या", "भारत", "namaste", "aap"),
    "mr": ("नमस्कार", "बातम्या", "तुम्ही", "काय", "maharashtra"),
    "ne": ("नेपाल", "तपाईं", "कस्तो", "छ", "nepali"),
    "bn": ("নমস্কার", "খবর", "বাংলা", "আপনি"),
    "as": ("নমস্কাৰ", "খবৰ", "অসম", "আপুনি"),
    "gu": ("નમસ્તે","સમાચાર","તમે","gujarati","gujrati","kem cho","tame","mane","shu","khabar","aapo","aapjo","joye","nathi","aa","hat","gayo","che","banav","janavo","ma","aap","ne","bhai","kaam","vat","evu","kai"),
    "pa": ("ਸਤ ਸ੍ਰੀ ਅਕਾਲ", "ਪੰਜਾਬ", "ਤੁਸੀਂ", "sat sri"),
    "or": ("ନମସ୍କାର", "ଖବର", "ତୁମେ"),
    "ta": ("வணக்கம்", "செய்தி", "நீங்கள்"),
    "te": ("నమస్తే", "వార్తలు", "మీరు"),
    "kn": ("ನಮಸ್ಕಾರ", "ಸುದ್ದಿ", "ನೀವು"),
    "ml": ("നമസ്കാരം", "വാർത്ത", "നിങ്ങൾ"),
    "ur": ("السلام", "خبریں", "آپ", "urdu"),
    "en": ("hello", "news", "who", "chatbot"),
}

_GREETING_PHRASES = {
    "en": {"hi","hii","hello","hey","good morning","good afternoon","good evening","hiya","greetings","hey there",""},
    "gu": {"નમસ્તે", "હેલો", "હાય", "કેમ છો", "સુપ્રભાત", "શુભ સાંજ"},
    "hi": {"नमस्ते", "हाय", "हैलो", "सुप्रभात", "शुभ संध्या", "सलाम"},
    "ta": {"வணக்கம்", "ஹாய்", "நமஸ்காரம்", "காலை வணக்கம்"},
    "te": {"నమస్తే", "హాయ్", "శుభోదయం", "శుభ సాయంత్రం"},
    "kn": {"ನಮಸ್ಕಾರ", "ಹಲೋ", "ಹಾಯ್", "ಶುಭೋದಯ", "ಶುಭ ಸಂಜೆ"},
    "ml": {"നമസ്കാരം", "ഹായ്", "ഹലോ", "സുപ്രഭാതം", "ശുഭ സായാഹ്നം"},
    "bn": {"নমস্কার", "হ্যালো", "হাই", "সুপ্রভাত", "শুভ সন্ধ্যা"},
    "mr": {"नमस्कार", "हॅलो", "हाय", "शुभ सकाळ", "शुभ संध्या"},
    "pa": {"ਸਤ ਸ੍ਰੀ ਅਕਾਲ", "ਨਮਸਤੇ", "ਹੈਲੋ", "ਹਾਇ", "ਸ਼ੁਭ ਸਵੇਰ"},
    "or": {"ନମସ୍କାର", "ହାଇ", "ହେଲୋ", "ସୁପ୍ରଭାତ"},
    "as": {"নমস্কাৰ", "হেল্লো", "হাই", "শুভ প্ৰভাত"},
    "ur": {"السلام علیکم", "ہیلو", "ہائے", "صبح بخیر", "شام بخیر"},
    "ne": {"नमस्ते", "नमस्कार", "हाय", "शुभ प्रभात"},
}

_GOODBYE_PHRASES = {
    "en": {"bye", "goodbye", "see you", "see ya", "later", "take care", "bye bye","good night"},
    "gu": {"આવજો", "ફરી મળીએ", "પછી મળીએ", "આવતા રહેજો", "શુભરાત્રિ"},
    "hi": {"अलविदा", "फिर मिलेंगे", "शुभ रात्रि", "चलता हूँ", "फिर बात करेंगे"},
    "ta": {"பிரியாவிடை", "பின்பு பார்க்கலாம்", "நன்றி வணக்கம்"},
    "te": {"వీడ్కోలు", "తర్వాత కలుద్దాం", "శుభ రాత్రి"},
    "kn": {"ವಿದಾಯ", "ಮತ್ತೆ ಭೇಟಿಯಾಗೋಣ", "ಶುಭ ರಾತ್ರಿ"},
    "ml": {"വിട", "വീണ്ടും കാണാം", "ശുഭ രാത്രി"},
    "bn": {"বিদায়", "আবার দেখা হবে", "শুভ রাত্রি"},
    "mr": {"अलविदा", "पुन्हा भेटू", "शुभ रात्री"},
    "pa": {"ਫਿਰ ਮਿਲਾਂਗੇ", "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ", "ਅਲਵਿਦਾ"},
    "or": {"ବିଦାୟ", "ପୁଣି ଦେଖା ହେବ", "ଶୁଭରାତ୍ରି"},
    "as": {"বিদায়", "পুনো দেখা হ'ব", "শুভ ৰাতি"},
    "ur": {"الوداع", "پھر ملیں گے", "خدا حافظ"},
    "ne": {"अलविदा", "फेरि भेटौँला", "शुभ रात्री"},
}

_META_PHRASES = {
    "en": {"who are you","who r u","what are you","what is this chatbot","what is this bot","what can you do","tell me about yourself","who is this"},
    "gu": {"તમે કોણ", "તમે શું કરો છો", "આ ચેટબોટ શું છે", "તમારું નામ શું"},
    "hi": {"आप कौन", "तुम कौन", "यह चैटबॉट क्या", "तुम क्या कर सकते", "तुम क्या हो"},
    "ta": {"நீங்கள் யார்", "இது என்ன chatbot", "நீங்கள் என்ன செய்கிறீர்கள்"},
    "te": {"మీరు ఎవరు", "ఇది ఏ చాట్బాట్", "మీరు ఏమి చేస్తారు"},
    "kn": {"ನೀವು ಯಾರು", "ಈ ಚಾಟ್‌ಬಾಟ್ ಏನು", "ನೀವು ಏನು ಮಾಡುತ್ತೀರಿ"},
    "ml": {"നീ ആരാണ്", "ഈ ചാറ്റ്ബോട്ട് എന്ത്", "നീ എന്ത് ചെയ്യുന്നു"},
    "bn": {"তুমি কে", "আপনি কে", "এই চ্যাটবট কি", "তুমি কি কর"},
    "mr": {"तू कोण आहेस", "तुम्ही काय करता", "हा चैटबॉट काय आहे"},
    "pa": {"ਤੁਸੀਂ ਕੌਣ ਹੋ", "ਇਹ ਚੈਟਬਾਟ ਕੀ ਹੈ", "ਤੁਸੀਂ ਕੀ ਕਰਦੇ ਹੋ"},
    "or": {"ତୁମେ କିଏ", "ଏହି ଚାଟବଟ କଣ", "ତୁମେ କଣ କରୁଛ"},
    "as": {"তুমি কোন", "এই চেটবট কি", "তুমি কি কৰা"},
    "ur": {"تم کون ہو", "یہ چیٹ بوٹ کیا ہے", "آپ کیا کرتے ہیں"},
    "ne": {"तिमी को हौ", "यो च्याटबट के हो", "तिमी के गर्छौ"},
}

_FLAT_GREETINGS: Set[str] = set().union(*_GREETING_PHRASES.values())
_FLAT_GOODBYES: Set[str] = set().union(*_GOODBYE_PHRASES.values())
_FLAT_META: Set[str] = set().union(*_META_PHRASES.values())


def analyze_text(text: Optional[str]) -> TextProfile:
    """Return detected language and script style for the supplied text."""

    language = detect_language(text)
    script = "native" if language != DEFAULT_LANGUAGE else detect_script_style(text)
    return TextProfile(language=language, script=script)


def normalize_text(text: Optional[str]) -> str:
    """Normalize spelling noise, repeated characters, and casing."""

    if not text:
        return ""

    trimmed = text.strip()
    collapsed = _REPEATED_CHAR_RE.sub(lambda match: match.group(1) * 2, trimmed)
    lowered = collapsed.lower()
    tokens = lowered.split()
    normalized_tokens: List[str] = []
    for token in tokens:
        replacement = _NORMALIZATION_MAP.get(token, token)
        if " " in replacement:
            normalized_tokens.extend(replacement.split())
        else:
            normalized_tokens.append(replacement)

    normalized = " ".join(normalized_tokens)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    return normalized


def _explicit_language_hint(text: str) -> Optional[str]:
    lowered = text.lower()
    patterns: Dict[str, Sequence[str]] = {
        "gu": (r"\bgujarati\b", r"\bgujrati\b", r"ગુજરાતી"),
        "hi": (r"\bhindi\b", r"हिन्दी", r"हिंदी"),
        "ur": (r"\burdu\b", r"اردو"),
        "ta": (r"\btamil\b", r"தமிழ"),
        "te": (r"\btelugu\b", r"తెలుగు"),
        "kn": (r"\bkannada\b", r"ಕನ್ನಡ"),
        "ml": (r"\bmalayalam\b", r"മലയാള"),
        "bn": (r"\bbengali\b", r"বাংলা"),
        "mr": (r"\bmarathi\b", r"मराठी"),
        "pa": (r"\bpunjabi\b", r"ਪੰਜਾਬੀ"),
        "or": (r"\bodia\b", r"ଓଡ଼ିଆ"),
        "as": (r"\bassamese\b", r"অসমীয়া"),
        "ne": (r"\bnepali\b", r"नेपाली"),
    }

    for lang, pats in patterns.items():
        for pat in pats:
            if re.search(pat, lowered, flags=re.IGNORECASE):
                return lang
    return None


def detect_explicit_language_override(text: str) -> Optional[str]:
    """Check if the user explicitly requested a language in the query (e.g. 'in english', 'gujarati ma')."""
    lowered = text.lower()
    
    # English overrides
    if re.search(r"\b(in english|english ma|english me|angreji ma)\b", lowered):
        return "en"
        
    # Gujarati overrides
    if re.search(r"\b(in gujarati|gujarati ma|gujarati me|gujrati ma|gujat ma|gujrat ma)\b", lowered):
        return "gu"

    # Hindi overrides
    if re.search(r"\b(in hindi|hindi ma|hindi me)\b", lowered):
        return "hi"
        
    return None


def detect_language(text: Optional[str]) -> str:
    """Best-effort language detection across supported Indic scripts."""

    if not text:
        return DEFAULT_LANGUAGE

    explicit = _explicit_language_hint(text)
    if explicit:
        return explicit

    group_scores: Dict[str, int] = {}
    for char in text:
        code = ord(char)
        for group in _SCRIPT_GROUPS:
            if any(start <= code <= end for start, end in group["ranges"]):
                group_scores[group["code"]] = group_scores.get(group["code"], 0) + 1
                break

    if group_scores:
        best_group_code = max(group_scores, key=group_scores.get)
        group = next(item for item in _SCRIPT_GROUPS if item["code"] == best_group_code)
        if len(group["languages"]) == 1:
            return group["languages"][0]
        candidate = _match_language_keywords(text, group["languages"])
        if candidate:
            return candidate
        return group["languages"][0]

    non_english_languages = [lang for lang in SUPPORTED_LANGUAGES.keys() if lang != DEFAULT_LANGUAGE]
    fallback = _match_language_keywords(text, non_english_languages)
    if fallback:
        return fallback

    english = _match_language_keywords(text, (DEFAULT_LANGUAGE,))
    if english:
        return english

    return DEFAULT_LANGUAGE


def detect_script_style(text: Optional[str]) -> ScriptStyle:
    """Identify whether text uses a native or Roman (Latin) script."""

    if not text:
        return "roman"

    native_count = 0
    roman_count = 0

    for char in text:
        code = ord(char)
        if _is_native_codepoint(code):
            native_count += 1
        elif "a" <= char.lower() <= "z":
            roman_count += 1

    if native_count == 0 and roman_count == 0:
        return "roman"

    return "native" if native_count >= roman_count else "roman"


def is_greeting(text: Optional[str]) -> bool:
    return _phrase_match(text, _FLAT_GREETINGS)


def is_goodbye(text: Optional[str]) -> bool:
    return _phrase_match(text, _FLAT_GOODBYES)


def is_meta_question(text: Optional[str]) -> bool:
    return _phrase_match(text, _FLAT_META)


def romanize(text: Optional[str]) -> str:
    """Convert native script text into a rough Roman representation."""

    if not text:
        return ""

    if _romanizer:
        return _romanizer(text)

    return text


def _match_language_keywords(text: str, candidates: Sequence[str]) -> Optional[str]:
    lowered = text.lower()
    if not lowered.strip():
        return None

    has_native = any(_is_native_codepoint(ord(ch)) for ch in text)
    roman_only = not has_native

    best_lang: Optional[str] = None
    best_score = 0
    best_has_strong = False

    for lang in candidates:
        keywords = _LANGUAGE_KEYWORDS.get(lang, ())
        score = 0
        has_strong = False

        for keyword in keywords:
            if not keyword:
                continue
            kw = keyword.lower()
            if kw in lowered:
                score += 1
                if (" " in kw) or any(ord(ch) > 127 for ch in keyword) or len(kw) >= 6:
                    has_strong = True

        if score > best_score or (score == best_score and has_strong and not best_has_strong):
            best_lang = lang
            best_score = score
            best_has_strong = has_strong

    if not best_lang or best_score == 0:
        return None

    if best_lang == DEFAULT_LANGUAGE:
        return best_lang

    if roman_only and not best_has_strong and best_score < 2:
        return None

    return best_lang


def _phrase_match(text: Optional[str], phrases: Iterable[str]) -> bool:
    if not text:
        return False

    query = text.strip()
    if not query:
        return False

    for phrase in phrases:
        if not phrase:
            continue
        target = phrase.strip()
        if not target:
            continue
        if query == target:
            return True
        if query.startswith(f"{target} ") or query.endswith(f" {target}"):
            return True
        if f" {target} " in query:
            return True
        if len(target) > 3 and target in query:
            return True
    return False


def _is_native_codepoint(code: int) -> bool:
    for group in _SCRIPT_GROUPS:
        for start, end in group["ranges"]:
            if start <= code <= end:
                return True
    return False
