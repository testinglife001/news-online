from .mixins import SEOContentMixin


class Report(SEOContentMixin):
    class Meta(SEOContentMixin.Meta):
        ordering = ["-publish_date", "-created_at"]

    def save(self, *args, **kwargs):
        self.schema_type = "Report"
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title

