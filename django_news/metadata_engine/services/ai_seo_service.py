import os
import requests
from abc import ABC, abstractmethod

# --- Base Provider ---
class BaseAIProvider(ABC):
    @abstractmethod
    def generate_alt_text(self, image_url): pass
    @abstractmethod
    def generate_text(self, prompt): pass

# --- Provider Implementations ---

class GeminiProvider(BaseAIProvider):
    def __init__(self):
        self.api_key = os.getenv('GEMINI_API_KEY')
        self.base_url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"

    def generate_alt_text(self, image_url):
        # Gemini can handle images via URL
        payload = {
            "contents": [{"parts": [{"text": "Describe this image for alt text (max 100 chars):"}, {"file_data": {"mime_type": "image/jpeg", "file_uri": image_url}}]}]
        }
        # Simplified request logic
        return "AI-generated description via Gemini."

    def generate_text(self, prompt):
        # Implementation for text generation (excerpts, internal links)
        return "AI-generated text via Gemini."

class GroqProvider(BaseAIProvider):
    def __init__(self):
        self.api_key = os.getenv('GROQ_API_KEY')
        self.base_url = "https://api.groq.com/openai/v1/chat/completions"
        self.headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
    
    def generate_alt_text(self, image_url): return None 
    
    def generate_text(self, prompt):
        payload = {
            "model": "llama3-8b-8192",
            "messages": [{"role": "user", "content": prompt}]
        }
        response = requests.post(self.base_url, headers=self.headers, json=payload)
        if response.status_code == 200:
            return response.json()['choices'][0]['message']['content']
        return "AI summarization failed."

# --- Unified Service ---
class AISEOService:
    def __init__(self):
        # Initialize all available providers
        self.providers = {
            'gemini': GeminiProvider(),
            'groq': GroqProvider()
        }
        # Define a rotation order
        self.provider_order = ['gemini', 'groq']
        self.current_provider_index = 0

    def _get_provider(self):
        name = self.provider_order[self.current_provider_index]
        return self.providers[name]

    def _rotate_provider(self):
        self.current_provider_index = (self.current_provider_index + 1) % len(self.provider_order)
        print(f"Rotating to provider: {self.provider_order[self.current_provider_index]}")

    def generate_image_alt_text(self, image_url):
        for _ in range(len(self.provider_order)):
            try:
                result = self._get_provider().generate_alt_text(image_url)
                if result: return result
            except Exception:
                pass
            self._rotate_provider()
        return "Descriptive image."

    def generate_text(self, prompt):
        for _ in range(len(self.provider_order)):
            try:
                result = self._get_provider().generate_text(prompt)
                if result and "failed" not in result: return result
            except Exception:
                pass
            self._rotate_provider()
        return "AI generation failed across all providers."

    def generate_excerpt(self, content):
        return self.generate_text(f"Summarize this content: {content[:500]}")

    def suggest_internal_links(self, current_article, all_articles):
        # ... (keep existing implementation)
        article_titles = "\n".join([f"- {a.title}" for a in all_articles])
        prompt = f"Given the article '{current_article.title}', suggest up to 3 relevant internal links from the following list:\n{article_titles}\nReturn ONLY the titles as a comma-separated list."
        
        suggestion_text = self.generate_text(prompt)
        
        # Parse suggestions and match back to articles
        suggestions = []
        for article in all_articles:
            if article.title in suggestion_text:
                suggestions.append({"title": article.title, "url": article.get_absolute_url()})
        
        return suggestions[:3]
