from django.db import models
from core.models import TimeStampedModel

class SEOImageModel(TimeStampedModel):
    # File
    image = models.ImageField(upload_to='images/')
    
    # SEO Attributes
    seo_filename = models.CharField(max_length=255, blank=True)
    alt_text = models.CharField(max_length=255, blank=True)
    caption = models.TextField(blank=True)
    description = models.TextField(blank=True)
    keywords = models.TextField(blank=True)
    
    # Attribution
    author = models.CharField(max_length=255, blank=True)
    copyright = models.CharField(max_length=255, blank=True)
    
    # Location
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    
    # Technical Meta (JSON storage)
    exif_storage = models.JSONField(blank=True, null=True)
    iptc_storage = models.JSONField(blank=True, null=True)
    xmp_storage = models.JSONField(blank=True, null=True)

    def __str__(self):
        return self.seo_filename or self.image.name
