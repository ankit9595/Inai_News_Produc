import asyncio
import re
from typing import List
from news.crud.crud_news import NewsCRUD
from news.utils.rss_fetcher import RSSFetcher
from news.utils.scraper import ContentScraper
from news.utils.nlp_processor import NLPProcessor
from news.utils.ai_enhancer import ai_enhancer
from news.models.news_model import NewsArticleDB, CategoryLinkDB

def strip_markdown(text: str) -> str:
    """
    Remove all markdown formatting from AI-generated content.
    Ensures clean text for frontend display.
    """
    if not text:
        return text
    
    # Remove **bold** markers
    text = re.sub(r'\*\*([^*]+)\*\*', r'\1', text)
    
    # Remove *italic* markers  
    text = re.sub(r'\*([^*]+)\*', r'\1', text)
    
    # Remove ### headers
    text = re.sub(r'^#{1,6}\s*', '', text, flags=re.MULTILINE)
    
    # Remove - bullet points at line start
    text = re.sub(r'^-\s+', '', text, flags=re.MULTILINE)
    
    # Remove structural labels (Hindi/Marathi/Gujarati)
    structural_labels = [
        r'शीर्षक:\s*', r'मुख्य बिंदु:\s*', r'पृष्ठभूमि:\s*', r'मुख्य तपशील:\s*',
        r'आघाडीचा परिच्छेद:\s*', r'मुख्य माहिती:\s*', r'पार्श्वभूमी:\s*',
        r'Headline:\s*', r'Key Points:\s*', r'Background:\s*', r'Summary:\s*',
        r'લીડ પેરેગ્રાફ:\s*', r'મુખ્ય મુદ્દા:\s*', r'પૃષ્ઠભૂમિ:\s*'
    ]
    for label in structural_labels:
        text = re.sub(label, '', text, flags=re.IGNORECASE)
        
    # Remove RSS Footers / Social Media Junk
    junk_patterns = [
        r'The post.*?appeared first on.*',
        r'appeared first on.*',
        r'View this post on Instagram.*',
        r'A post shared by.*',
        r'Highlights\s*'
    ]
    for pattern in junk_patterns:
        text = re.sub(pattern, '', text, flags=re.IGNORECASE | re.MULTILINE)
    
    # Fix escaped newlines (\\n\\n → \n\n)
    text = text.replace('\\n\\n', '\n\n')
    text = text.replace('\\n', '\n')
    
    # Clean up multiple newlines (more than 2)
    text = re.sub(r'\n{3,}', '\n\n', text)
    
    return text.strip()

import logging
logger = logging.getLogger(__name__)

class NewsService:
    @staticmethod
    async def process_rss_feed(category_link: CategoryLinkDB):
        """
        Process a single RSS feed link.
        """
        logger.info(f"Fetching RSS: {category_link.link}")
        try:
            entries = await RSSFetcher.fetch_feed(category_link.link)
        except Exception as e:
            logger.error(f"❌ Failed to fetch RSS feed {category_link.link}: {e}")
            return
        
        # Ensure indexes for this language
        await NewsCRUD.ensure_indexes(category_link.languageCode)
        
        for entry in entries:
            try:
                # 1. Basic Extraction form RSS
                # Clean title immediately
                title = NLPProcessor.clean_text(entry['title'])
                if not title:
                    logger.warning(f"⚠️  Skipping entry with empty title from {category_link.link}")
                    continue

                # Extract images from description BEFORE cleaning it
                raw_description = entry['description']
                extra_images = NLPProcessor.extract_images_from_html(raw_description)
                
                rss_description = NLPProcessor.clean_text(raw_description)
                link = entry['link']
                published_at = entry['publishedAt']
                
                # Merge images: RSS feed images + Extracted description images
                initial_images = entry['images'] if isinstance(entry['images'], list) else []
                images = initial_images + [img for img in extra_images if img not in initial_images]
                
                # Initialize main content variable
                # This 'full_content' will be the SINGLE source of truth
                full_content = rss_description
                
                # Calculate initial word count
                word_count = len(full_content.split())
                
                # 2. Scraping Decision (Trigger: < 100 words)
                if word_count < 100:
                    logger.info(f"🔍 Scraping: {title[:50]}... | Short ({word_count} words)")
                    scrape_result = await ContentScraper.scrape_article(link)
                    
                    if scrape_result and scrape_result.get('fullContent'):
                        scraped_text = NLPProcessor.clean_text(scrape_result['fullContent'])
                        if scraped_text:
                            full_content = scraped_text
                            # Merge images: Scraped images go FIRST as they are likely higher quality/more relevant
                            if scrape_result.get('images'):
                            # Add pulled images to the front, avoiding duplicates
                                # Smarter Deduplication: Check if filename matches (ignoring query params/domain differences)
                                def _get_img_filename(url):
                                    if not url: return ""
                                    try:
                                        # Split by ? to removequeryParams, get last segment after /
                                        return url.split('?')[0].strip().split('/')[-1]
                                    except:
                                        return url

                                existing_filenames = {_get_img_filename(img) for img in images}
                                
                                new_imgs = []
                                for img in scrape_result['images']:
                                    if img not in images: # Exact match check
                                        fname = _get_img_filename(img)
                                        if fname and fname not in existing_filenames:
                                            new_imgs.append(img)
                                            existing_filenames.add(fname) # Add to set to prevent double adding within scraped list too
                                
                                images = new_imgs + images
                
                # 3. Validation & Language Check
                # Check for empty content BEFORE spending AI credits
                if not full_content or not full_content.strip():
                    logger.warning(f"⚠️  Skipping: No content | {title[:50]}...")
                    continue

                # Prompt says: If detected != RSS languageCode -> Discard.
                combined_text_for_lang_check = title + " " + full_content[:500] 
                
                # Determine Final Language
                article_lang = category_link.languageCode # Default
                
                if not NLPProcessor.validate_language(combined_text_for_lang_check, category_link.languageCode):
                    # Language mismatch detected. Try to Auto-Correct.
                    detected_real = NLPProcessor.detect_language(combined_text_for_lang_check)
                    
                    if detected_real and detected_real in ['hi', 'gu', 'mr', 'en', 'bn', 'pa', 'ta', 'te', 'kn', 'ml']:
                        # Valid language detected. AUTO-CORRECT instead of discard.
                        logger.info(f"🔄 Lang Auto-Correct: {title[:30]}... | Exp '{category_link.languageCode}' → Actual '{detected_real}'")
                        article_lang = detected_real  # Use detected language
                    else:
                        # Unknown/Invalid language. Discard.
                        logger.warning(f"❌  Lang Unknown: {title[:30]}... | Cannot detect language. Discarding.")
                        continue
                
                # 4. Junk/FactCheck Detection
                if NLPProcessor.is_junk_article(title, full_content):
                    logger.info(f"🗑️ Junk Discarded: {title[:50]}...")
                    continue

                # 5. AI Expansion Decision (Trigger: < 200 words OR Truncated content)
                # Recalculate word count on the potentially scraped content
                word_count = len(full_content.split())
                is_ai_enhanced = False
                
                # Check for truncation indicators (common in RSS descriptions)
                is_truncated = full_content.strip().endswith("...") or full_content.strip().endswith("..")
                if word_count < 200 or is_truncated:
                    # SAFETY CHECK: Do not auto-expand sensitive topics.
                    # Risk of hallucination on Death/Crash topics is too high to risk.
                    sensitive_keywords = [
                        "death", "died", "killed", "murder", "crash", "suicide", "dead", "passed away",
                        "funeral", "cremated", "tribute", "shraddhanjali", "condolence", "rip", "अંતિમ સંસ્કાર"
                    ]
                    if any(k in title.lower() for k in sensitive_keywords):
                         # print(f"⚠️  Safety Skip: Sensitive topic '{title[:30]}...' - Skipping AI Expansion.")
                         # We do NOT expand. We save as is.
                         pass  # ✅ Prevent empty block error
                    else:
                        reason = "truncated" if is_truncated else f"short ({word_count} words)"
                        # print(f"🤖 AI Expanding | [{article_lang}][{category_link.categorySlug}] | Current Size: {word_count} | Reason: {reason}")
                        
                        original_word_count = word_count
                        # Pass category_slug for category-specific word limits
                        try:
                            expanded = await ai_enhancer.expand_article(
                                title, 
                                full_content, 
                                article_lang,
                                category_slug=category_link.categorySlug
                            )
                        except Exception as ai_err:
                            logger.warning(f"⚠️ AI Expansion Failed (Rate Limit/Error): {ai_err} - Saving Original")
                            expanded = None
                            # Add backoff sleep if rate limited
                            await asyncio.sleep(5)
                        
                        if expanded and expanded.get('content'):
                            # Check for DISCARD signal (Historical/Recap)
                            if expanded['content'] == "DISCARD_ARTICLE":
                                # print(f"🗑️ Discarded (Historical/Digest) | [{article_lang}][{category_link.categorySlug}]")
                                continue

                            # Check if AI refused (Content too short)
                            if expanded['content'] == "CONTENT_TOO_SHORT":
                                # print(f"⚠️  AI Refused (Too Short) | [{article_lang}][{category_link.categorySlug}]")
                                pass
                            else:
                                ai_content = expanded['content']
                                
                                # Check if AI actually added content (not just returned original)
                                ai_word_count = len(ai_content.split())
                                ai_added_words = ai_word_count - original_word_count
                                
                                if ai_added_words > 0:
                                    # AI generated new content - validate language
                                    # 🔒 POST-AI LANGUAGE VALIDATION
                                    ai_text_sample = ai_content[:500] if len(ai_content) > 500 else ai_content
                                    if not NLPProcessor.validate_language(ai_text_sample, article_lang):
                                        # print(f"⚠️ AI Language Mismatch! Expected '{article_lang}' - Using Original")
                                        # Revert to original content (don't use AI output)
                                        pass
                                    else:
                                        # 🧹 STRIP MARKDOWN from AI content before saving
                                        ai_content = strip_markdown(ai_content)
                                        
                                        # Use AI content - passed validation
                                        full_content = ai_content
                                        is_ai_enhanced = True
                                        # print(f"✨ AI Enhanced | Added: +{ai_added_words} words | Final Size: {ai_word_count}")
                                        
                                        # If AI provided an image, add it
                                        if expanded.get('image_url'):
                                            images.append(expanded['image_url'])
                                else:
                                    # AI returned original/same content (cooldown or no changes)
                                    # print(f"⚠️ AI Returned Original | Size: {ai_word_count}")
                                    pass

                # 6.5. Quality Check: Reject Placeholder/Incomplete Content
                placeholder_phrases = [
                    "सूचना उपलब्ध नहीं", "information not available", "data not available",
                    "माहિती ઉપલબ્ધ નથી", "माहिती उपलब्ध नाही",  # Gujarati/Marathi
                    "content not found", "details not available", "coming soon",
                    "তথ্য উপলব্ধ নেই"  # Bengali
                ]
                if any(p.lower() in full_content.lower() for p in placeholder_phrases):
                    # print(f"🗑️ Rejecting Placeholder Content | [{article_lang}][{category_link.categorySlug}]")
                    continue

                # 6. Final Empty & Length Check
                full_content = full_content.strip()
                final_word_count = len(full_content.split())
                
                if not full_content:
                    # print(f"⛔ Empty Content Skip") 
                    continue

                if final_word_count < 50:
                    # print(f"⛔ Too Short Skip ({final_word_count})")
                    continue

                # 7. Storage
                article = NewsArticleDB(
                    languageCode=article_lang,
                    sourceLink=link,
                    categoryId=category_link.categoryId,
                    title=title,
                    description="", 
                    fullContent=full_content,
                    publishedAt=published_at,
                    images=images,
                    cityId=category_link.cityId,
                    stateId=category_link.stateId,
                    isAIEnhanced=is_ai_enhanced
                )
                
                news_id = await NewsCRUD.upsert_article(article)
                
                # Extract domain for cleaner log
                try:
                    source_domain = category_link.link.split('/')[2]
                except:
                    source_domain = "RSS"
                    
                # print(f"✅ Saved | Src: {source_domain} | [{article_lang}][{category_link.categorySlug}] | Size: {final_word_count} | AI: {is_ai_enhanced}")

                # --- BACKGROUND AUDIO GENERATION (DISABLED) ---
                # User requested On-Demand only. Uncomment to re-enable auto-gen.
                # try:
                #     # Construct text: Title + Description (or truncated fullContent)
                #     # This must match logic in speak.py:text_to_speech
                #     
                #     # 1. Title
                #     t_text = NLPProcessor.clean_text(title)
                #     
                #     # 2. Description
                #     d_text = article.description or ""
                #     # If description empty, use fullContent
                #     if not d_text.strip():
                #         d_text = article.fullContent
                #     
                #     if len(d_text) > 1000:
                #          d_text = d_text[:1000] + "..."
                #          
                #     final_text = f"{t_text}. {d_text}".strip()
                #     
                #     # Resolve Paths (Robustly)
                #     # Assuming we are in Backend/news/services/news_service.py
                #     # Root is Backend/
                #     import os
                #     base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
                #     audio_static_dir = os.path.join(base_dir, "audio", "static")
                #     audio_cache_dir = os.path.join(audio_static_dir, "audio_cache")
                #     
                #     from audio.services.tts import generate_audio_background
                #     
                #     # Fire and forget task
                #     asyncio.create_task(
                #         generate_audio_background(
                #             final_text, 
                #             article_lang, 
                #             str(news_id), 
                #             audio_cache_dir, 
                #             audio_static_dir
                #         )
                #     )
                #     # print(f"🎙️ Audio Task Queued for {news_id}")
                # 
                # except Exception as e_audio:
                #     print(f"⚠️ Audio Gen Error: {e_audio}")
                # -----------------------------------

            except Exception as e:
                # print(f"❌ Error processing link: {e}")
                pass

    @staticmethod
    async def trigger_full_fetch():
        """
        Triggers the full RSS fetch pipeline.
        Executes sequentially by language to ensure orderly processing.
        """
        links = await NewsCRUD.get_active_category_links()
        # print(f"Found {len(links)} active RSS links.")
        
        # Group links by language
        links_by_lang = {}
        for link in links:
            lang = link.languageCode or 'unknown'
            if lang not in links_by_lang:
                links_by_lang[lang] = []
            links_by_lang[lang].append(link)
            
        # Process each language sequentially
        # Order: en, hi, gu, mr, bn (or just sorted)
        sorted_langs = sorted(links_by_lang.keys())
        
        for lang in sorted_langs:
            lang_links = links_by_lang[lang]
            # print(f"\n=== 🚀 STARTING LANGUAGE: {lang.upper()} ({len(lang_links)} Feeds) ===")
            
            # Process this language's links in batches
            chunk_size = 5
            for i in range(0, len(lang_links), chunk_size):
                chunk = lang_links[i:i + chunk_size]
                # Parallel processing WITHIN the language is fine, but we finish this batch before moving on
                await asyncio.gather(*[NewsService.process_rss_feed(link) for link in chunk])
                
            # print(f"=== ✅ FINISHED LANGUAGE: {lang.upper()} ===\n")

    @staticmethod
    async def get_news_feed(
        language_code: str,
        category_slug: str = None,
        state_id: str = None,
        city_id: str = None,
        page: int = 1,
        limit: int = 20
    ):
        """Get paginated news with filters."""
        return await NewsCRUD.get_news(language_code, category_slug, state_id, city_id, page, limit)

    @staticmethod
    async def get_latest_news(
        language_code: str,
        limit: int = 20,
        state_id: str = None,
        city_id: str = None
    ):
        """Get latest news across all categories."""
        return await NewsCRUD.get_latest_news(language_code, limit, state_id, city_id)

    @staticmethod
    async def get_news_stats(language_code: str):
        """Get news count statistics by category."""
        return await NewsCRUD.get_news_stats(language_code)

    @staticmethod
    async def get_categories(language_code: str = None):
        """Get list of all active categories."""
        return await NewsCRUD.get_categories(language_code)

