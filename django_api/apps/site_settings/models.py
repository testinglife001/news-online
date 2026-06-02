from django.db import models


class SiteSettings(models.Model):
    google_site_verification = models.CharField(max_length=200, blank=True)
    bing_site_verification = models.CharField(max_length=200, blank=True)
    baidu_site_verification = models.CharField(max_length=200, blank=True)
    yandex_site_verification = models.CharField(max_length=200, blank=True)
    google_analytics_id = models.CharField(max_length=50, blank=True)
    google_tag_manager_id = models.CharField(max_length=50, blank=True)
    facebook_pixel_id = models.CharField(max_length=50, blank=True)
    indexnow_api_key = models.CharField(max_length=200, blank=True)
    site_name = models.CharField(max_length=200)
    site_url = models.URLField()
    default_og_image = models.URLField(blank=True)
    twitter_site_handle = models.CharField(max_length=100, blank=True)
    organization_name = models.CharField(max_length=200, blank=True)
    organization_logo = models.URLField(blank=True)

    class Meta:
        verbose_name = "site settings"
        verbose_name_plural = "site settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        return cls.objects.get_or_create(pk=1, defaults={"site_name": "SEO CMS", "site_url": "http://localhost:8000"})[0]

    def __str__(self):
        return self.site_name
