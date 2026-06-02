from datetime import timedelta

from django.contrib.sitemaps import Sitemap
from django.http import HttpResponse
from django.urls import reverse
from django.utils.html import escape
from django.utils import timezone

from apps.content.models import Article, Category, News
from apps.images.models import SEOImage


class ArticleSitemap(Sitemap):
    def items(self):
        return Article.objects.filter(status="published", sitemap_include=True)

    def lastmod(self, obj):
        return obj.last_modified

    def priority(self, obj):
        return obj.priority

    def changefreq(self, obj):
        return obj.change_frequency


class NewsSitemap(Sitemap):
    def items(self):
        cutoff = timezone.now() - timedelta(days=2)
        return News.objects.filter(status="published", news_sitemap_include=True, publish_date__gte=cutoff)

    def lastmod(self, obj):
        return obj.last_modified


class ImageSitemap(Sitemap):
    def items(self):
        return SEOImage.objects.filter(is_public=True, allow_indexing=True, include_in_sitemap=True)

    def location(self, obj):
        return obj.landing_page_url or obj.public_url or f"/images/{obj.pk}/"

    def lastmod(self, obj):
        return obj.updated_at


class CategorySitemap(Sitemap):
    def items(self):
        return Category.objects.filter(is_public=True)

    def lastmod(self, obj):
        return obj.updated_at

    def priority(self, obj):
        return obj.priority


class StaticSitemap(Sitemap):
    priority = 0.5
    changefreq = "weekly"

    def items(self):
        return ["home", "about", "contact"]

    def location(self, obj):
        if obj == "home":
            return "/"
        return reverse(obj)


def image_sitemap_xml(request):
    images = SEOImage.objects.filter(is_public=True, allow_indexing=True, include_in_sitemap=True)
    rows = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ]
    for image in images:
        page_url = image.landing_page_url or image.public_url or f"/images/{image.pk}/"
        rows.extend(
            [
                "  <url>",
                f"    <loc>{escape(page_url)}</loc>",
                "    <image:image>",
                f"      <image:loc>{escape(image.public_url)}</image:loc>",
                f"      <image:title>{escape(image.title or image.seo_filename)}</image:title>",
                f"      <image:caption>{escape(image.caption or image.alt_text)}</image:caption>",
            ]
        )
        geo = ", ".join(part for part in [image.locality, image.city, image.country] if part)
        if geo:
            rows.append(f"      <image:geo_location>{escape(geo)}</image:geo_location>")
        if image.license_url:
            rows.append(f"      <image:license>{escape(image.license_url)}</image:license>")
        rows.extend(["    </image:image>", "  </url>"])
    rows.append("</urlset>")
    return HttpResponse("\n".join(rows), content_type="application/xml")
