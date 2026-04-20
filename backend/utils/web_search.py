"""
Web Search Utility - Search online for current information
Uses DuckDuckGo search (free, no API key needed)
"""
from typing import List, Dict
import asyncio
import aiohttp
from bs4 import BeautifulSoup
import re


async def search_web(query: str, max_results: int = 3) -> List[Dict[str, str]]:
    """
    Search the web using DuckDuckGo and return results.
    Returns: [{"title": str, "snippet": str, "url": str}, ...]
    """
    try:
        # Use DuckDuckGo HTML search (no API key needed)
        search_url = f"https://html.duckduckgo.com/html/?q={query}"
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.get(search_url, headers=headers, timeout=10) as response:
                if response.status != 200:
                    return []
                
                html = await response.text()
                soup = BeautifulSoup(html, 'html.parser')
                
                results = []
                # Find search result divs
                for result_div in soup.find_all('div', class_='result')[:max_results]:
                    try:
                        # Extract title
                        title_tag = result_div.find('a', class_='result__a')
                        if not title_tag:
                            continue
                        title = title_tag.get_text(strip=True)
                        url = title_tag.get('href', '')
                        
                        # Extract snippet
                        snippet_tag = result_div.find('a', class_='result__snippet')
                        snippet = snippet_tag.get_text(strip=True) if snippet_tag else ""
                        
                        if title and url:
                            results.append({
                                "title": title,
                                "snippet": snippet,
                                "url": url
                            })
                    except Exception:
                        continue
                
                return results
    except Exception as e:
        print(f"[WEB SEARCH ERROR] {str(e)}")
        return []


async def fetch_page_content(url: str, max_chars: int = 2000) -> str:
    """
    Fetch and extract main text content from a webpage.
    Returns cleaned text content (limited to max_chars).
    """
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.get(url, headers=headers, timeout=10) as response:
                if response.status != 200:
                    return ""
                
                html = await response.text()
                soup = BeautifulSoup(html, 'html.parser')
                
                # Remove script and style elements
                for script in soup(["script", "style", "nav", "footer", "header"]):
                    script.decompose()
                
                # Get text
                text = soup.get_text()
                
                # Clean up whitespace
                lines = (line.strip() for line in text.splitlines())
                chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
                text = ' '.join(chunk for chunk in chunks if chunk)
                
                # Limit length
                return text[:max_chars]
    except Exception as e:
        print(f"[FETCH ERROR] {url}: {str(e)}")
        return ""


def should_search_web(question: str) -> bool:
    """
    Determine if a question requires web search.
    Returns True for questions about current events, latest info, etc.
    """
    web_keywords = [
        "latest", "current", "recent", "today", "now", "2024", "2025", "2026",
        "news", "update", "new version", "what's new", "trending",
        "price", "cost", "how much", "where to buy",
        "best", "top", "compare", "vs", "versus",
        "weather", "stock", "score", "result"
    ]
    
    question_lower = question.lower()
    return any(keyword in question_lower for keyword in web_keywords)


async def search_and_summarize(query: str) -> str:
    """
    Search web and return formatted context string.
    """
    results = await search_web(query, max_results=3)
    
    if not results:
        return ""
    
    context_parts = ["Web search results:"]
    for i, result in enumerate(results, 1):
        context_parts.append(f"\n{i}. {result['title']}")
        if result['snippet']:
            context_parts.append(f"   {result['snippet']}")
        context_parts.append(f"   Source: {result['url']}")
    
    return "\n".join(context_parts)
