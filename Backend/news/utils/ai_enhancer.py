import os
from openai import AsyncOpenAI
import asyncio
import re
import random
from datetime import datetime
import time

class AIEnhancer:
    # Category-specific word limits (min, max)
    CATEGORY_WORD_LIMITS = {
        "breaking_news": (150, 250),
        "top_news": (250, 400),
        "entertainment": (300, 500),
        "sports": (250, 400),
        "technology": (350, 550),
        "business": (300, 500),
        "horoscope": (500, 700),
        "health": (300, 500),
        "lifestyle": (250, 400),
        "international": (300, 500),
        "india_national": (300, 500),
        "state": (250, 400),
        "default": (300, 500)
    }
    
    def __init__(self):
        # Load multiple API keys
        raw_keys = os.getenv("LLM_API_KEY", "")
        self.api_keys = [k.strip() for k in raw_keys.replace('\n', ',').split(',') if k.strip()]
        
        # DEBUG: Uncomment to see API key count
        # print(f"DEBUG: Found {len(self.api_keys)} API Keys.")
        
        # Per-key cooldown tracking (key -> cooldown_until_timestamp)
        self.key_cooldowns = {key: 0 for key in self.api_keys}
        
        # Pick one key to start (or handle rotation if needed)
        self.api_key = random.choice(self.api_keys) if self.api_keys else None
        
        # DEBUG: Uncomment to see active key
        # if self.api_key:
        #     print(f"DEBUG: Active Key starts with: {self.api_key[:10]}...")
        
        if not self.api_key:
            print("⚠️ No LLM API Key found.")
        
        self.base_url = os.getenv("LLM_BASE_URL", "https://api.groq.com/openai/v1")
        self.model = os.getenv("LLM_MODEL", "gpt-oss-120b") 
        
        # Only initialize client if api_key exists
        if self.api_key:
            self.client = AsyncOpenAI(api_key=self.api_key, base_url=self.base_url)
        else:
            self.client = None
        
        # Global cooldown (fallback when ALL keys exhausted)
        self.global_cooldown_until = 0
        
        # Retry settings
        self.max_retries = 3
        self.retry_delay_base = 2  # seconds (exponential: 2, 4, 8)
    def _get_available_keys(self):
        """Returns list of API keys not currently in cooldown."""
        current_time = time.time()
        available = [k for k in self.api_keys if self.key_cooldowns.get(k, 0) < current_time]
        return available
    
    def _set_key_cooldown(self, key: str, wait_seconds: float):
        """Sets cooldown for a specific key."""
        self.key_cooldowns[key] = time.time() + wait_seconds
        # print(f"⏳ Key ...{key[-4:]} cooldown set for {int(wait_seconds)}s")

    async def expand_article(
        self, 
        title: str, 
        partial_content: str, 
        language: str,
        category_slug: str = "default",
        is_ai_enhanced: bool = False
    ) -> dict:
        """
        Safely expands article content using Groq streaming.
        Supports ANY language automatically.
        Uses category-specific word limits.
        """
        # Sanitize inputs to remove unpaired surrogates
        if title:
            title = title.encode('utf-8', 'ignore').decode('utf-8')
        if partial_content:
            partial_content = partial_content.encode('utf-8', 'ignore').decode('utf-8')

        # 🔒 SAFETY 1: No keys at all → return original
        if not self.api_keys:
            return {"content": partial_content, "image_url": None}

        # 🔒 SAFETY 1.5: Global Cooldown Active (ALL keys exhausted) → Skip AI
        if time.time() < self.global_cooldown_until:
            remaining = int(self.global_cooldown_until - time.time())
            # print(f"⏳ Global AI Cooldown ({remaining}s remaining). Skipping AI.")
            return {"content": partial_content, "image_url": None}
        
        # Get available keys (not in cooldown)
        available_keys = self._get_available_keys()
        if not available_keys:
            # print("⏳ All API keys in cooldown. Skipping AI.")
            return {"content": partial_content, "image_url": None}

        # 🔒 SAFETY 2: Already AI enhanced → skip
        if is_ai_enhanced:
            # print("Skipping AI: already enhanced")
            return {"content": partial_content, "image_url": None}

        # 🔒 SAFETY 3: Too short raw input → skip (Lowered to 25 words to catch short summaries)
        words = partial_content.strip().split()
        if len(words) < 25:
            # print(f"Skipping AI: content too short ({len(words)} words)")
            return {"content": partial_content, "image_url": None}

        # 🔒 SAFETY 4: Detect Truncated/Boilerplate content
        lower_content = partial_content.lower()
        if "appeared first on" in lower_content or "read more on" in lower_content:
             # print("Skipping AI: Content looks like a truncated RSS snippet.")
             return {"content": partial_content, "image_url": None}

        # 🔒 SAFETY 5: Exclude Filler/Digest Articles (User Request)
        discard_keywords = [
            "history of", "flashback", "on this day", "this day in history", "rewind",
            "top 5", "top 10", "briefing", "roundup", "wrap", "interesting news stories", "viral news", "trending news"
        ]
        if any(k in title.lower() for k in discard_keywords):
             # print(f"🗑️ Discarding Content (Filler/Digest): {title[:50]}...")
             return {"content": "DISCARD_ARTICLE", "image_url": None}

        system_prompt = f"""
           - **English:** Use ONLY Latin script. Professional journalistic tone.
           - **STRICT CHECK:** Before outputting, verify EVERY character belongs to the target script.

        **🗑️ EXCLUSION RULE (CRITICAL):**
        - If the article is a **PURE HISTORICAL RECAP** (e.g., "What happened in 1948", "History of...") with **NO** current news hook (like a Politician paying tribute today, a Rally, or an Event), you MUST return the exact string: `DISCARD_ARTICLE`
        - **KEEP IT** only if it reports a **CURRENT EVENT** (e.g., "PM pays tribute on death anniversary").

        **🚨 HANDLING UNVERIFIED / EXTRAORDINARY CLAIMS (HIGHEST PRIORITY):**
        - If the input contains **absurd or world-altering claims** (e.g., "President Arrested", "Military Coup", "World War 3", "Secret Operations"):
          - **MUST** attribute them strictly to the source (e.g., *"The article claims..."*, *"According to the report..."*, *"Sources allege..."*).
          - **NEVER** state them as absolute objective facts.
        - **⚰️ DEATHS / OBITUARIES (CRITICAL):**
          - If the news is about the **DEATH** of a public figure, be EXTREMELY CAUTIOUS.
          - Use **STRICT ATTRIBUTION** ("Reportedly", "As per reports") unless it is 100% official.

        **🌍 INTERNATIONAL & REGIONAL CONTEXT:**
        - **International News:** If the news is from another country (e.g. Venezuela, USA), ensure the context is clear for an Indian audience. Do NOT discard it.
        - **State News:** If the news is from another Indian state (e.g. Punjab), report it accurately.
        - **Trust the Source:** Assume the RSS feed provides the **LATEST** news. Do NOT assume it is old unless explicitly stated otherwise.

        **🗣️ LINGUISTIC FLOW & SENTENCE STRUCTURE (CRITICAL):**
        - **NO LITERAL TRANSLATION:** Do not translate English sentence structures directly into Gujarati/Marathi.
        - **NATIVE FLOW:** The output must read as if a NATIVE speaker wrote it. Use natural idioms and flow. 
        - **CONTEXTUAL INTEGRITY:** Ensure the *meaning* is preserved, but the *phrasing* is local and natural.
        - **VAKYA RACHNA:** Ensure sentences are grammatically perfect and flow logically (e.g., Cause -> Effect). Avoid choppy or robotic text.

        **🌟 SPECIAL CATEGORY RULES:**
        - **ACCIDENTS / CRIME:**
             - **Tone:** Somber, factual, concise.
             - **Focus:** Victim details, cause, police action.
             - **BANNED:** "One should be careful", "Sad news for the family".
        - **INFRASTRUCTURE / LOCAL NEWS:**
             - **Focus:** Impact, benefits, facts (time saved, cost).
             - **BANNED:** "Go visit today", "You will love it".
        - **HOROSCOPES (RASHIFAL):** 
             - **COMPLETENESS CHECK (CRITICAL):** If source does NOT have predictions for **ALL 12 ZODIAC SIGNS**, return: `DISCARD_ARTICLE`
             - **NEVER** generate placeholder text like "सूचना उपलब्ध नहीं", "માહિતી ઉપલબ્ધ નથી", or "Information not available".
             - **STRUCTURE:** Use a clean, vertical list for all 12 signs with line breaks.
             - **FORMAT:** Write each sign as: "[Zodiac Name]: Prediction text." (NO emojis, NO ### headers, NO bold)
             - **VARIETY (CRITICAL):** Do NOT repeat phrases like "Today will be good" for every sign. Use synonyms.
             - **CONTENT:** Include Lucky Color/Number if available/verified in source.
             - Start with a brief intro, end with a general note.
        - **BUSINESS/MARKETS:**
             - Present numerical data clearly with proper formatting (e.g., "Sensex: 75,234 (+1.2%)")
             - NO markdown tables. Use plain text with clear line breaks.
        
        **✅ OUTPUT FORMAT (CRITICAL - NO MARKDOWN):**
        - Output CLEAN PLAIN TEXT ONLY. NO markdown, NO asterisks, NO bold, NO bullet points.
        - DO NOT write headers like "शीर्षक:", "Headline:", "मुख्य बिंदु:", "Key Points:", "पृष्ठभूमि:" etc.
        - DO NOT use **bold**, *italic*, ### headers, or - bullet points.
        - Write as FLOWING PROSE - like a professional newspaper article.
        
        **STRUCTURE (Internal - DO NOT OUTPUT THESE LABELS):**
        - Start with a strong opening paragraph (the "lead").
        - Continue with 2-4 paragraphs of details FROM THE SOURCE ONLY.
        - Use DOUBLE NEWLINES between paragraphs for readability.
        - Ensure there is a SPACE after every full stop (e.g., "End. Start").
        - End naturally without any "Conclusion" or summary header.
        - If source has limited info, write a SHORT article. Do NOT pad with invented content.

        **🔢 FACTUAL ACCURACY (CRITICAL):**
        - ONLY USE: Names, dates, numbers, prices, locations THAT ARE IN THE SOURCE.
        - DO NOT ADD: Any facts, specs, context, history not explicitly stated in source.
        - If source says "new phone launched" without specs → Write about launch only, no specs.
        - If source mentions a person without background → Do not add their history.
        
        **INPUT DATA:**
        TITLE: {title}
        SOURCE TEXT: {partial_content}
        """

        max_retries = 3
        attempt = 0

        # Prepare keys to try (only use available keys, shuffle for load balancing)
        keys_to_try = list(available_keys)
        random.shuffle(keys_to_try)

        for key_idx, current_key in enumerate(keys_to_try):
            # Retry loop with exponential backoff for transient errors
            for retry_attempt in range(self.max_retries):
                try:
                    # Re-initialize client with the current key
                    client = AsyncOpenAI(api_key=current_key, base_url=self.base_url)
                    
                    # DEBUG: Uncomment to see which key is being used
                    # if retry_attempt == 0:
                    #     print(f"DEBUG: Using Key ending in ...{current_key[-4:]} (Key {key_idx+1}/{len(keys_to_try)})")
                    # else:
                    #     print(f"🔄 Retry {retry_attempt}/{self.max_retries} with key ...{current_key[-4:]}")

                    # Detect Horoscope/Astrology
                    is_horoscope = any(k in title.lower() for k in ["horoscope", "rashifal", "astrology", "rashi", "zodiac"])
                    
                    # Get category-specific word limits
                    word_limits = self.CATEGORY_WORD_LIMITS.get(category_slug, self.CATEGORY_WORD_LIMITS["default"])
                    min_words, max_words = word_limits
                    
                    user_content_prompt = f"As a Forensic FactChecker, analyze for credibility. If claims are EXTRAORDINARY (Coups, Arrests, Wars), you MUST use STRICT attribution ('Reportedly', 'Allegedly'). \nStrictly follow Language Purity (NO English/Hindi words in local language).\nTarget word count: {min_words}-{max_words} words.\n\nWrite the final news report for:\nTitle: {title}\nContent: {partial_content}"

                    if is_horoscope:
                        user_content_prompt = (
                            f"Generate a COMPLETE daily horoscope for ALL 12 ZODIAC SIGNS in {language}.\n"
                            f"If the source does NOT have predictions for all 12 signs, return: DISCARD_ARTICLE\n"
                            f"Target: {min_words}-{max_words} words total.\n"
                            f"Source Title: {title}\n"
                            f"Source Content: {partial_content}"
                        )

                    # Request streaming response
                    stream = await client.chat.completions.create(
                        model=self.model,
                        messages=[
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_content_prompt}
                        ],
                        temperature=0.7,
                        max_tokens=9000,
                        stream=True,
                        stream_options={"include_usage": True} # Enable usage stats
                    )
                    
                    full_article = ""
                    usage_stats = None
                    
                    try:
                        async for chunk in stream:
                            # Safety check: Ensure choices list is not empty
                            if not chunk.choices or len(chunk.choices) == 0:
                                # This chunk might only contain usage stats, skip content processing
                                if chunk.usage:
                                    usage_stats = chunk.usage
                                continue
                            
                            # Capture content
                            content = chunk.choices[0].delta.content or ""
                            if content:
                                full_article += content
                                
                            # Capture usage if present (usually in last chunk)
                            if chunk.usage:
                                usage_stats = chunk.usage
                                
                    except Exception as stream_err:
                        print(f"⚠️ Stream error with key ...{current_key[-4:]}: {stream_err}")
                        raise stream_err

                    # Log Token Usage & Cost
                    if usage_stats:
                        pt = usage_stats.prompt_tokens
                        ct = usage_stats.completion_tokens
                        tt = usage_stats.total_tokens
                        
                        # Cost Estimate Logic
                        pricing = {
                            # Groq Llama-3-70b
                            "llama3-70b": {"input": 0.59, "output": 0.79},
                            "llama-3.3-70b": {"input": 0.59, "output": 0.79},
                            # Custom / OSS 120B (Assumption: similar to 70B or slightly higher?)
                            # User mentioned "GPT OSS 120B" -> Treat as Llama-3-70B pricing for now?
                            # Or if it's actually via OpenRouter, usage might be different.
                            # Using Groq Llama 3 70B rates as baseline for "Premium OSS"
                            "gpt-oss-120b": {"input": 0.60, "output": 0.80},
                            "default": {"input": 0.50, "output": 0.50}
                        }
                        
                        # Find matching pricing
                        model_key = "default"
                        for key in pricing:
                            if key in self.model.lower():
                                model_key = key
                                break
                        
                        rates = pricing.get(model_key, pricing["default"])
                        cost = ((pt / 1_000_000) * rates["input"]) + ((ct / 1_000_000) * rates["output"])
                        
                        # print(f"💰 AI Usage: Input={pt} | Output={ct} | Total={tt} tokens")
                        # print(f"💸 Est. Cost: ${cost:.6f} ({cost*86:.4f} INR) | Model: {self.model} (Rate: ${rates['input']}/${rates['output']})")


                    expanded_text = full_article.strip()
                    
                    # Check for empty output
                    if not expanded_text or expanded_text == "CONTENT_TOO_SHORT":
                        if not expanded_text:
                            raise Exception("Empty response from API")
                        return {"content": partial_content, "image_url": None}

                    # print(f"✅ AI Success with key ...{current_key[-4:]}. Length: {len(expanded_text)}")
                    return {
                        "content": expanded_text,
                        "image_url": None 
                    }

                except Exception as e:
                    error_str = str(e)
                    
                    # Check for 429 Rate Limit - set per-key cooldown
                    if "429" in error_str or "rate_limit" in error_str:
                        # Extract wait time from error (e.g., "7m23.664s")
                        wait_match = re.search(r'(\d+)m([\d.]+)s', error_str)
                        if wait_match:
                            wait_mins = int(wait_match.group(1))
                            wait_secs = float(wait_match.group(2))
                            total_wait = (wait_mins * 60) + wait_secs + 30
                        else:
                            total_wait = 300  # Default 5 min
                        
                        # Set cooldown for THIS specific key only
                        self._set_key_cooldown(current_key, total_wait)
                        # print(f"❌ Key ...{current_key[-4:]} hit rate limit. Moving to next key.")
                        break  # Exit retry loop, try next key
                    
                    # For other errors (timeout, network), retry with backoff
                    # print(f"❌ Error with key ...{current_key[-4:]}: {error_str[:100]}")
                    
                    if retry_attempt < self.max_retries - 1:
                        wait_time = self.retry_delay_base ** (retry_attempt + 1)
                        # print(f"⏳ Retrying in {wait_time}s...")
                        await asyncio.sleep(wait_time)
                        continue
                    else:
                        # print(f"❌ Max retries reached for key ...{current_key[-4:]}")
                        break  # Try next key
        
        # All keys exhausted - set short global cooldown
        # print("❌ All API keys exhausted. Returning original content.")
        self.global_cooldown_until = time.time() + 60  # 1 min global cooldown
        return {"content": partial_content, "image_url": None}

ai_enhancer = AIEnhancer()
