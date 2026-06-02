from .mixins import SEOContentMixin


class News(SEOContentMixin):
    class Meta(SEOContentMixin.Meta):
        verbose_name_plural = "news"
        ordering = ["-publish_date", "-created_at"]

    def save(self, *args, **kwargs):
        self.schema_type = "NewsArticle"
        self.news_sitemap_include = True
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title

