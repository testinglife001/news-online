from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.contrib.sitemaps.views import sitemap
from django.http import HttpResponse
from django.urls import include, path
from django.views.decorators.cache import cache_page

from apps.seo.feeds import AtomArticlesFeed, LatestArticlesFeed
from apps.seo.robots import robots_txt
from apps.seo.sitemaps import ArticleSitemap, CategorySitemap, ImageSitemap, NewsSitemap, StaticSitemap, image_sitemap_xml


def home(request):
    return HttpResponse("SEO CMS API")


def page(request):
    return HttpResponse("OK")


sitemaps = {
    "articles": ArticleSitemap,
    "news": NewsSitemap,
    "images": ImageSitemap,
    "categories": CategorySitemap,
    "static": StaticSitemap,
}

urlpatterns = [
    path("", home, name="home"),
    path("about/", page, name="about"),
    path("contact/", page, name="contact"),
    path("admin/", admin.site.urls),
    path("api/", include("apps.content.urls")),
    path("api/", include("apps.images.urls")),
    path("api/", include("apps.seo.urls")),
    path("sitemap.xml", cache_page(86400)(sitemap), {"sitemaps": sitemaps}, name="django.contrib.sitemaps.views.sitemap"),
    path("news-sitemap.xml", cache_page(3600)(sitemap), {"sitemaps": {"news": NewsSitemap}}),
    path("image-sitemap.xml", cache_page(86400)(image_sitemap_xml)),
    path("robots.txt", robots_txt),
    path("feed/rss/", LatestArticlesFeed(), name="rss-feed"),
    path("feed/atom/", AtomArticlesFeed(), name="atom-feed"),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
