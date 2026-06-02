import requests
from django.conf import settings
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Submits sitemap URLs to search engine ping endpoints."

    def handle(self, *args, **options):
        sitemap_urls = [
            f"{settings.SITE_URL}/sitemap.xml",
            f"{settings.SITE_URL}/news-sitemap.xml",
            f"{settings.SITE_URL}/image-sitemap.xml",
        ]
        endpoints = [
            "https://www.google.com/ping?sitemap={url}",
            "https://www.bing.com/ping?sitemap={url}",
            "https://yandex.com/ping?sitemap={url}",
        ]
        for sitemap_url in sitemap_urls:
            for endpoint in endpoints:
                url = endpoint.format(url=sitemap_url)
                try:
                    response = requests.get(url, timeout=10)
                    self.stdout.write(f"{response.status_code} {url}")
                except requests.RequestException as exc:
                    self.stderr.write(f"Failed {url}: {exc}")
