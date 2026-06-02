from .mixins import SEOContentMixin


class Article(SEOContentMixin):
    class Meta(SEOContentMixin.Meta):
        ordering = ["-publish_date", "-created_at"]

    def __str__(self):
        return self.title

