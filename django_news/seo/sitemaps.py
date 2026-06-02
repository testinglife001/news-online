from django.contrib.sitemaps import Sitemap
from articles.models import Article # Assuming Article exists in articles app
from images.models import SEOImageModel

class ContentSitemap(Sitemap):
    changefreq = "weekly"
    priority = 0.8

    def items(self):
        return Article.objects.filter(robots_index=True)

    def lastmod(self, obj):
        return obj.updated_at

class ImageSitemap(Sitemap):
    changefreq = "monthly"
    priority = 0.5

    def items(self):
        return SEOImageModel.objects.all()

    def lastmod(self, obj):
        return obj.updated_at

class NewsSitemap(Sitemap):
    changefreq = "daily"
    priority = 0.9

    def items(self):
        # Assuming there is a field to distinguish news
        return Article.objects.filter(robots_index=True) # Placeholder logic

    def lastmod(self, obj):
        return obj.updated_at
