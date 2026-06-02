from django.db import models
from core.models import TimeStampedModel

class SEOContentBaseModel(TimeStampedModel):
    # Basic Content
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True)
    content = models.TextField()
    excerpt = models.TextField(blank=True, null=True)
    
    # SEO Meta
    seo_title = models.CharField(max_length=255, blank=True, null=True)
    meta_description = models.TextField(blank=True, null=True)
    meta_keywords = models.TextField(blank=True, null=True)
    focus_keyword = models.CharField(max_length=100, blank=True, null=True)
    
    # Crawling
    canonical_url = models.URLField(blank=True, null=True)
    robots_index = models.BooleanField(default=True)
    
    # Social Media
    og_title = models.CharField(max_length=255, blank=True, null=True)
    og_description = models.TextField(blank=True, null=True)
    og_image = models.URLField(blank=True, null=True)
    
    twitter_title = models.CharField(max_length=255, blank=True, null=True)
    twitter_description = models.TextField(blank=True, null=True)
    twitter_image = models.URLField(blank=True, null=True)
    
    # Structured Data
    schema_json = models.JSONField(blank=True, null=True)
    
    # Linking
    internal_links = models.JSONField(blank=True, null=True)
    external_links = models.JSONField(blank=True, null=True)

    class Meta:
        abstract = True
