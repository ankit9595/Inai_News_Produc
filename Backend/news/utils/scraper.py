import httpx
from bs4 import BeautifulSoup
import lxml

class ContentScraper:
    @staticmethod
    async def scrape_article(url: str):
        """
        Scrapes main content and images from an article URL.
        """
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
        async with httpx.AsyncClient(headers=headers, timeout=15.0, follow_redirects=True) as client:
            try:
                response = await client.get(url)
                response.raise_for_status()
                soup = BeautifulSoup(response.text, 'lxml')

                # Attempt to find the main article body
                # Priority 1: TOI/Times Internet specific "data-articlebody" (User provided - High Priority)
                article_body = soup.find(attrs={"data-articlebody": True})
                
                # Priority 2: Schema.org itemprop="articleBody" (Reliable standard)
                if not article_body:
                    article_body = soup.find(attrs={"itemprop": "articleBody"})
                
                # Priority 3: Specific class from user screenshot
                if not article_body:
                     article_body = soup.find("div", class_="_s30J")

                # Priority 4: JSON-LD (Schema.org) - Robust Scanning
                # Many sites embed the article body in a JSON blob.
                if not article_body:
                    try:
                        import json
                        import html
                        
                        scripts = soup.find_all('script', type='application/ld+json')
                        for script in scripts:
                            if not script.string: continue
                            try: 
                                data = json.loads(script.string)
                                
                                # Recursive search for 'articleBody' in any nested dict
                                def find_article_body(obj):
                                    if isinstance(obj, dict):
                                        if 'articleBody' in obj and obj['articleBody']:
                                            return obj['articleBody']
                                        for k, v in obj.items():
                                            result = find_article_body(v)
                                            if result: return result
                                    elif isinstance(obj, list):
                                        for item in obj:
                                            result = find_article_body(item)
                                            if result: return result
                                    return None

                                text = find_article_body(data)

                                if text:
                                    # Found it!
                                    # Normalize HTML entities
                                    text = html.unescape(html.unescape(text))
                                    
                                    # Clean HTML tags within JSON text (common in some CMS)
                                    try:
                                        body_soup = BeautifulSoup(text, 'html.parser')
                                        clean_text = body_soup.get_text(separator="\n\n", strip=True)
                                        blocks = [b.strip() for b in clean_text.split('\n\n') if b.strip()]
                                        text = "\n\n".join(blocks)
                                    except Exception as e:
                                        print(f"DEBUG: BS4 Parsing ERROR in JSON-LD: {e}")

                                    # Extract images from the same schema if possible
                                    images = []
                                    # Helper to find image
                                    def find_images(obj):
                                        imgs = []
                                        if isinstance(obj, dict):
                                            if 'image' in obj:
                                                img_val = obj['image']
                                                if isinstance(img_val, (str, list, dict)):
                                                    if isinstance(img_val, str): imgs.append(img_val)
                                                    elif isinstance(img_val, list): imgs.extend([i if isinstance(i, str) else i.get('url') for i in img_val])
                                                    elif isinstance(img_val, dict): imgs.append(img_val.get('url'))
                                            for k, v in obj.items():
                                                imgs.extend(find_images(v))
                                        elif isinstance(obj, list):
                                            for item in obj:
                                                imgs.extend(find_images(item))
                                        return imgs
                                    
                                    images = [i for i in find_images(data) if i]
                                    
                                    return {
                                        "fullContent": text, 
                                        "images": images
                                    }
                            except json.JSONDecodeError:
                                continue
                    except Exception as e:
                         print(f"JSON-LD parsing failed: {e}")

                # Remove junk
                # Remove junk via extensive blacklist of classes and ids
                # Common patterns in news sites for non-article content
                noise_selectors = [
                    'script', 'style', 'nav', 'header', 'footer', 'aside', 'form', 'iframe', 
                    'ads', 'div.ads', 'div.advertisement', 'figure',
                    '.breadcrumb', '.breadcrumbs', '.path', # Navigation
                    '.visual-stories', '.visual-story', '.photostory', # Widgets
                    '.trending', '.trending-news', '.most-read', '.top-stories', # Sidebar
                    '.related', '.related-news', '.see-also', '.read-more', # Related
                    '.social-share', '.share-buttons', '.share-tools', # Social
                    '.subscribe-widget', '.newsletter', # Promos
                    '.comment-box', '.comments', # User interaction
                    '.author-profile', '.author-bio', # Metadata
                    '[data-type="visualstory"]', '[data-component="visual-stories"]', '[data-type="in_view"]', # Attribute based
                    '.text-sizer', '.resize-funcs', '.font-resizer', '.func-print', # Utilities
                    '.topics', '.tags', '.keywords', '.meta-data', '.publish-info', # Metadata/Navigation
                    'div[data-plugin="socialshare"]', '.art_tags' # Specifics
                ]
                
                for selector in noise_selectors:
                    for tag in soup.select(selector):
                        tag.decompose()

                # Attempt to find the main article body
                # Priority 1: Schema.org itemprop="articleBody" (Most reliable)
                article_body = soup.find(attrs={"itemprop": "articleBody"})
                
                # Priority 2: TOI/Times Internet specific "data-articlebody" (User provided)
                if not article_body:
                    article_body = soup.find(attrs={"data-articlebody": True})

                # Priority 3: Specific class from user screenshot (fallback)
                if not article_body:
                     article_body = soup.find("div", class_="_s30J")

                # Priority 4: JSON-LD (Schema.org) - Very reliable for JS-rendered/CSR sites
                if not article_body:
                    candidates = soup.find_all(['div', 'section'], class_=lambda x: x and any(c in x.lower() for c in ['story_body', 'article-body', 'article_content', 'story-content']))
                    if candidates:
                        article_body = max(candidates, key=lambda t: len(t.find_all('p')))
                    else:
                        # Fallback to broader search if specific classes fail
                        candidates = soup.find_all(['div', 'section'], class_=lambda x: x and any(c in x.lower() for c in ['article', 'content', 'story', 'detail']))
                        if candidates:
                            article_body = max(candidates, key=lambda t: len(t.find_all('p')))
                        else:
                            # Instead of falling back to body immediately, try JSON-LD first (Moved up)
                            pass

                # Priority 5: Generic Fallback (Density Analysis)
                if not article_body:
                    # Find any div/section/article with high paragraph density
                    candidates = soup.find_all(['div', 'section', 'article'])
                    best_candidate = None
                    max_score = 0
                    
                    for tag in candidates:
                        # Skip implicit structural tags
                        if tag.name in ['html', 'body']: continue
                        
                        # Score = Sum of text lengths of ALL direct P children
                        # Direct children ensures we find the immediate wrapper
                        direct_ps = tag.find_all('p', recursive=False)
                        score = sum(len(p.get_text(strip=True)) for p in direct_ps if len(p.get_text(strip=True)) > 50)
                        
                        if score > max_score:
                            max_score = score
                            best_candidate = tag
                    
                    if best_candidate and max_score > 200: # Threshold to avoid nav menus
                         # print(f"DEBUG: Found generic fallback body <{best_candidate.name}> with score {max_score}")
                         article_body = best_candidate

                if not article_body:
                    # Priority 5: DUMB FALLBACK (The "Nuclear Option")
                    # If all semantic extraction failed, just grab all <p> tags from the entire body
                    # and assume the long ones are the article.
                    # print("⚠️ Standard extraction failed. Using Dumb Fallback (All <p> tags).")
                    
                    # Create a dummy "soup" to hold our findings
                    all_ps = soup.find_all('p')
                    valid_ps = [p for p in all_ps if len(p.get_text(strip=True)) > 60]
                    
                    if valid_ps:
                        # Create a new div and append valid paragraphs to it
                        dummy_div = soup.new_tag("div")
                        for p in valid_ps:
                            dummy_div.append(p)
                        article_body = dummy_div
                        # print(f"DEBUG: Dumb Fallback found {len(valid_ps)} valid paragraphs.")
                    else:
                        # print("❌ No article body found even with Dumb Fallback.")
                        return None
 
                # Extract text block by block to preserve structure
                content_blocks = []
                images = [] # Initialize images list here
                
                # Define junk headers/phrases at the top scope
                stop_phrases = [
                    'visual stories', 'trending stories', 'most read', 'top trending', 'hot picks', 'photostories', 'more from times of india',
                    'related news', 'also read', 'read more', # Generic
                    'આ પણ વાંચો', 'વધુ વાંચો', 'ટ્રેન્ડિંગ', # Gujarati
                    'यह भी पढ़ें', 'और पढ़ें', 'ट्रेंडिंग', # Hindi
                    'marathi news', 'latest marathi news' # Marathi
                ]
                junk_headers = ['news', 'city news', 'latest news', 'india news', 'top stories', 'lifestyle', 'education', 'business', 'sports']
                
                # Define tags that constitute readable content
                # We prioritize P tags, but also include headers and lists
                for element in article_body.find_all(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'blockquote']):
                    text = element.get_text(strip=True)
                    if not text:
                        continue
                        
                    # Text-based junk filtering
                    text_lower = text.lower()
                    
                    if any(header == text_lower for header in stop_phrases):
                        # print(f"🛑 Reached stop phrase '{text}', stopping extraction.")
                        break

                    if any(header == text_lower for header in junk_headers): 
                         continue
                    
                    if element.name in ['ul', 'ol']:
                        # For lists, extract items
                        items = [li.get_text(strip=True) for li in element.find_all('li') if li.get_text(strip=True)]
                        
                        # Filter individual items
                        filtered_items = []
                        for item in items:
                            i_lower = item.lower()
                            # Skip junk crumbs
                            if i_lower in junk_headers: continue
                            if 'news' in i_lower and len(item) < 20: continue 
                            # Skip short utility links often found in lists
                            if len(item) < 30 and any(x in i_lower for x in ['subscribe', 'follow', 'whatsapp', 'share']): continue
                            
                            filtered_items.append(item)
                            
                        items = filtered_items

                        if items:
                            # Heuristic: If list items are headlines (no periods, Capitalized), and list is long -> Widget
                            is_widget_list = False
                            if len(items) >= 5:
                                # Check if items look like headlines (no period at end)
                                short_headlines = sum(1 for i in items if len(i) < 100 and not i.strip().endswith('.'))
                                if short_headlines / len(items) > 0.8:
                                    is_widget_list = True
                            
                            if is_widget_list:
                                continue
                                
                            content_blocks.append("\n".join([f"- {item}" for item in items]))
                    else:
                        content_blocks.append(text)

                # Helper for recursive extraction that respects blocks vs inline
                def _extract_text(element):
                    text_parts = []
                    for child in element.children:
                        if isinstance(child, str):
                            if child.strip():
                                text_parts.append(child.strip())
                        elif child.name == 'br':
                             text_parts.append('\n')
                        elif child.name == 'span' and child.get('class') and any(c in child.get('class') for c in ['br', 'clear']):
                             # Specific TOI span break
                             text_parts.append('\n\n')
                        elif child.name in ['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'ul', 'ol', 'blockquote', 'article', 'section']:
                             # Block element
                             block_text = _extract_text(child)
                             if block_text:
                                 text_parts.append('\n' + block_text + '\n')
                             # Inline element
                             inline_text = _extract_text(child)
                             if inline_text:
                                 text_parts.append(inline_text)
                    return " ".join(text_parts)

                # Fallback: If blocks found are insufficient (e.g., <p> tags missing, like in TOI), use separator on full body
                total_text_len = sum(len(b) for b in content_blocks)
                if total_text_len < 500: # Heuristic threshold
                    # Falling back to smart traversal for sites with non-standard markup (like TOI spans)
                    
                    raw_text = ""
                    # Iterate children of body directly
                    for child in article_body.children:
                        if isinstance(child, str):
                            if child.strip(): raw_text += child.strip() + "\n"
                        elif child.name == 'br':
                            raw_text += "\n"
                        elif child.name in ['p', 'div', 'h1', 'h2', 'h3', 'li']:
                            block_text = _extract_text(child)
                            if block_text:
                                raw_text += block_text + "\n\n"
                        else:
                            inline_text = _extract_text(child)
                            if inline_text:
                                raw_text += inline_text + " "
                    
                    raw_blocks = raw_text.split('\n')
                    content_blocks = [] # Reset
                    
                    for text in raw_blocks:
                        text = text.strip()
                        if not text:
                             continue
                        
                        text_lower = text.lower()
                        # Apply same Stop/Junk logic
                        if any(header == text_lower for header in stop_phrases):
                             # print(f"🛑 Reached stop phrase '{text}' in fallback mode.")
                             break
                        
                        # Junk headers to skip (continuing)
                        if any(header == text_lower for header in junk_headers) or text_lower in ['trending', 'visual stories', 'must watch', 'poll']: 
                             continue
                        
                        # Filter out "Tag-like" lines (common in TOI trending pills)
                        # Heuristic: Short (< 60 chars), Title Cased (mostly), No period at end
                        if len(text) < 60 and not text.endswith('.'):
                            # Check for high capital density or specific structure
                            # Specific "Tag" exclusions
                            if any(x in text_lower for x in ['news', 'election', 'poll', 'results', 'candidate', 'constituency']):
                                continue
                            
                            # Discard ultra-short lines that are likely noise (like "AA", "+", locations)
                            # Exception: Short questions "Why?" or specific headers.
                            # Heuristic: < 30 chars and no punctuation -> Trash
                            if len(text) < 30 and not text.endswith('?') and not text.endswith('!'):
                                continue
                                
                            # If between 30-60 chars, require it to NOT be Title Case (Tags are usually Title Case)
                            words = text.split()
                            if words and sum(1 for w in words if w[0].isupper()) / len(words) > 0.7:
                                continue

                        if len(text) < 50:
                            # Strict check for known utility text
                            if text_lower in ['small', 'medium', 'large', 'text size', 'follow us', 'open in app', 'share', 'aa', '+']:
                                continue
                                
                        content_blocks.append(text)

                # Fallback: If no blocks found (some sites use minimal markup), use separator
                if not content_blocks:
                    raw_text = article_body.get_text(separator="\n\n", strip=True)
                    if raw_text:
                        content_blocks.append(raw_text)

                # Final Deduplication & Cleaning Step
                # Ensure no exact duplicate blocks, and normalize internal spacing for check
                unique_blocks = []
                seen_hashes = set()
                
                for block in content_blocks:
                    # Normalize: remove extra spaces, newlines, case-insensitive check
                    # Stronger check: Remove all non-alphanumeric characters to catch "' Word '" vs "'Word'" duplicates
                    # This handles the shadow-dom duplicate text often found in news sites.
                    block_stripped = block.strip()
                    if not block_stripped: continue
                    
                    # Create signature: lowercase alphanumeric only
                    signature = "".join(c for c in block_stripped if c.isalnum()).lower()
                    
                    if not signature:
                        continue
                        
                    # Check signature
                    if signature in seen_hashes:
                        continue
                    
                    # Also check if this block is a substring of an already seen larger block (or vice versa)
                    # This prevents "Read More..." summaries from duplicating real content.
                    # Optimization: Only check if block length is substantial
                    if len(signature) > 50:
                         is_substring = False
                         for seen_sig in list(seen_hashes):
                             if signature in seen_sig or seen_sig in signature:
                                 # If one is a substring of another, keep the longer one ideally.
                                 # But 'seen_hashes' doesn't store the content.
                                 # Simplification: Just drop the new one if strictly contained? No, might lose info.
                                 # Let's stick to exact alphanumeric match for now to be safe against false positives.
                                 pass
                        
                    seen_hashes.add(signature)
                    unique_blocks.append(block_stripped)

                # Join with double newlines for clear paragraph separation
                full_content = "\n\n".join(unique_blocks)
                
                # Extract images separately
                for img in article_body.find_all('img'):
                     src = img.get('src') or img.get('data-src')
                     if src and src.startswith('http'):
                         images.append(src)
                
                # Priority Fallback: Check for Open Graph image if no images found in body
                # This catches header/featured images that might be outside the text body
                if not images:
                    # Robust lookup for OG Image using attrs (some sites differ in casing/attributes)
                    og_image = soup.find('meta', attrs={'property': 'og:image'})
                    if og_image and og_image.get('content'):
                        images.append(og_image['content'])
                    else:
                        twitter_image = soup.find('meta', attrs={'name': 'twitter:image'})
                        if twitter_image and twitter_image.get('content'):
                             images.append(twitter_image['content'])

                return {
                    "fullContent": full_content,
                    "images": images
                }

            except Exception as e:
                # print(f"Error scraping {url}: {e}")
                return None
