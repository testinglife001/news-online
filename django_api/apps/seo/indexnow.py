import requests
from django.conf import settings


class IndexNowService:
    ENDPOINTS = [
        "https://api.indexnow.org/indexnow",
        "https://www.bing.com/indexnow",
        "https://yandex.com/indexnow",
    ]

    def submit_url(self, url: str) -> dict:
        return self.submit_batch([url])

    def submit_batch(self, urls: list) -> dict:
        urls = urls[:10000]
        payload = {
            "host": settings.SITE_URL.replace("https://", "").replace("http://", ""),
            "key": settings.INDEXNOW_API_KEY,
            "keyLocation": f"{settings.SITE_URL}/{settings.INDEXNOW_API_KEY}.txt",
            "urlList": urls,
        }
        responses = {}
        for endpoint in self.ENDPOINTS:
            try:
                response = requests.post(endpoint, json=payload, timeout=10)
                responses[endpoint] = {"status_code": response.status_code, "ok": response.ok}
            except requests.RequestException as exc:
                responses[endpoint] = {"status_code": None, "ok": False, "error": str(exc)}
        return responses
