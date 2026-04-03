"""
Dictionary mappings for Local Search Engine (English <-> Gujarati).
Used to expand user queries for higher callback accuracy in the database.
"""

# Synonyms and Translations
# Format: "english_term": ["english_variations", "gujarati_variations"]

ENTITY_MAP = {
    # --- CITIES (Gujarat's Top Cities) ---
    "surat": ["surat", "સુરત", "સૂરત"],
    "ahmedabad": ["ahmedabad", "amdavad", "અમદાવાદ"],
    "rajkot": ["rajkot", "રાજકોટ"],
    "vadodara": ["vadodara", "baroda", "વડોદરા", "બરોડા"],
    "gandhinagar": ["gandhinagar", "ગાંધીનગર"],
    "bhavnagar": ["bhavnagar", "ભાવનગર"],
    "jamnagar": ["jamnagar", "જામનગર"],
    "junagadh": ["junagadh", "જૂનાગઢ"],
    "anand": ["anand", "આણંદ"],
    "nadiad": ["nadiad", "નડિયાદ"],
    "morbi": ["morbi", "મોરબી"],
    "mehsana": ["mehsana", "mahesana", "મહેસાણા"],
    "bhuj": ["bhuj", "ભુજ"],
    "kutch": ["kutch", "kachchh", "કચ્છ"],
    "porbandar": ["porbandar", "પોરબંદર"],
    "valsad": ["valsad", "વલસાડ"],
    "vapi": ["vapi", "વાપી"],
    "bharuch": ["bharuch", "ભરૂચ"],
    "navsari": ["navsari", "નવસારી"],
    "surendranagar": ["surendranagar", "સુરેન્દ્રનગર"],
    "amreli": ["amreli", "અમરેલી"],
    
    # --- CATEGORIES ---
    "crime": ["crime", "murder", "theft", "police", "arrest", "ગુનો", "હત્યા", "પોલીસ", "ચોરી", "ધરપકડ", "ક્રાઈમ"],
    "politics": ["politics", "bjp", "congress", "aap", "minister", "neta", "rajkaran", "election", "રાજકારણ", "ચૂંટણી", "ભાજપ", "કોંગ્રેસ", "નેતા", "મંત્રી"],
    "sports": ["sports", "cricket", "match", "score", "ipl", "રમત", "ક્રિકેટ", "મેચ"],
    "weather": ["weather", "rain", "monsoon", "temperature", "heat", "cold", "હવામાન", "વરસાદ", "ગરમી", "ઠંડી"],
    "business": ["business", "market", "gold", "stock", "share", "વેપાર", "બજાર", "સોનું", "શેરબજાર"],
    "entertainment": ["entertainment", "movie", "film", "actor", "hero", "manoranjan", "મનોરંજન", "ફિલ્મ", "પિક્ચર"],
    "accident": ["accident", "collision", "crash", "અકસ્માત"],
    
    # --- COMMON SEARCH TERMS ---
    "news": ["news", "samachar", "update", "updates", "સમાચાર", "ન્યૂઝ"],
    "latest": ["latest", "recent", "new", "taaja", "તાજા", "નવા"],
    "today": ["today", "aaj", "આજ", "આજના"],
}

def expand_term(term: str) -> list[str]:
    """Returns a list of synonyms for the given term if found in the map."""
    term = term.lower().strip()
    
    # Direct lookup
    if term in ENTITY_MAP:
        return ENTITY_MAP[term]
        
    # Reverse lookup (if user typed a synonym directly)
    for key, variants in ENTITY_MAP.items():
        if term in variants or term == key:
            return variants
            
    # Default: return the term itself
    return [term]
