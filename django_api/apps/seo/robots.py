from django.conf import settings
from django.http import HttpResponse


def robots_txt(request):
    body = f"""User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/
Disallow: /media/private/

Sitemap: {settings.SITE_URL}/sitemap.xml
Sitemap: {settings.SITE_URL}/news-sitemap.xml
Sitemap: {settings.SITE_URL}/image-sitemap.xml
"""
    return HttpResponse(body, content_type="text/plain")
