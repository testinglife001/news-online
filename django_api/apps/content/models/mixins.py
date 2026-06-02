from django.db import models
from django.urls import reverse
from django.utils import timezone
from django.utils.text import slugify


STATUS_CHOICES = [("draft", "Draft"), ("published", "Published"), ("archived", "Archived")]
SEARCH_INTENT_CHOICES = [
    ("informational", "Informational"),
    ("commercial", "Commercial"),
    ("transactional", "Transactional"),
    ("navigational", "Navigational"),
]
SCHEMA_TYPE_CHOICES = [
    ("Article", "Article"),
    ("NewsArticle", "NewsArticle"),
    ("BlogPosting", "BlogPosting"),
    ("Report", "Report"),
]
CHANGE_FREQUENCY_CHOICES = [
    ("always", "always"),
    ("hourly", "hourly"),
    ("daily", "daily"),
    ("weekly", "weekly"),
    ("monthly", "monthly"),
    ("yearly", "yearly"),
    ("never", "never"),
]


class SEOContentMixin(models.Model):
    title = models.CharField(max_length=500)
    page_title = models.CharField(max_length=500, blank=True)
    slug = models.SlugField(max_length=500, unique=True)
    seo_slug = models.SlugField(max_length=500, blank=True)
    short_summary = models.TextField(blank=True)
    content = models.TextField(blank=True)
    content_html = models.TextField(blank=True)
    plain_text_content = models.TextField(blank=True)
    excerpt = models.TextField(blank=True)
    category = models.CharField(max_length=200, blank=True)
    sub_category = models.CharField(max_length=200, blank=True)
    tags = models.JSONField(default=list, blank=True)
    keywords = models.TextField(blank=True)
    author = models.CharField(max_length=300, blank=True)
    author_bio = models.TextField(blank=True)
    source = models.URLField(blank=True)
    publisher = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft")
    featured = models.BooleanField(default=False)
    publish_date = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    reading_time = models.PositiveIntegerField(default=0)

    language = models.CharField(max_length=10, default="en")
    country = models.CharField(max_length=100, blank=True)
    region = models.CharField(max_length=100, blank=True)
    city = models.CharField(max_length=100, blank=True)
    geo_location = models.CharField(max_length=200, blank=True)
    latitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    longitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    timezone = models.CharField(max_length=50, blank=True)

    seo_title = models.CharField(max_length=70, blank=True)
    meta_title = models.CharField(max_length=70, blank=True)
    meta_description = models.CharField(max_length=160, blank=True)
    meta_keywords = models.TextField(blank=True)
    focus_keyword = models.CharField(max_length=200, blank=True)
    secondary_keywords = models.JSONField(default=list, blank=True)
    lsi_keywords = models.JSONField(default=list, blank=True)
    entity_keywords = models.JSONField(default=list, blank=True)
    semantic_keywords = models.JSONField(default=list, blank=True)
    search_intent = models.CharField(max_length=50, choices=SEARCH_INTENT_CHOICES, blank=True)
    canonical_url = models.URLField(blank=True, max_length=2000)

    robots_index = models.BooleanField(default=True)
    robots_follow = models.BooleanField(default=True)
    robots_archive = models.BooleanField(default=True)
    robots_snippet = models.BooleanField(default=True)
    robots_imageindex = models.BooleanField(default=True)
    robots_noindex = models.BooleanField(default=False)
    robots_nofollow = models.BooleanField(default=False)

    schema_type = models.CharField(max_length=50, default="Article", choices=SCHEMA_TYPE_CHOICES)
    article_schema = models.JSONField(default=dict, blank=True)
    news_schema = models.JSONField(default=dict, blank=True)
    blogposting_schema = models.JSONField(default=dict, blank=True)
    faq_schema = models.JSONField(default=dict, blank=True)
    breadcrumb_schema = models.JSONField(default=dict, blank=True)
    author_schema = models.JSONField(default=dict, blank=True)
    publisher_schema = models.JSONField(default=dict, blank=True)
    organization_schema = models.JSONField(default=dict, blank=True)
    website_schema = models.JSONField(default=dict, blank=True)
    product_schema = models.JSONField(default=dict, blank=True)
    event_schema = models.JSONField(default=dict, blank=True)
    review_schema = models.JSONField(default=dict, blank=True)
    image_schema = models.JSONField(default=dict, blank=True)
    video_schema = models.JSONField(default=dict, blank=True)

    og_title = models.CharField(max_length=200, blank=True)
    og_description = models.TextField(blank=True)
    og_image = models.URLField(blank=True, max_length=2000)
    og_type = models.CharField(max_length=50, default="article")
    og_url = models.URLField(blank=True, max_length=2000)
    og_site_name = models.CharField(max_length=200, blank=True)
    og_locale = models.CharField(max_length=20, default="en_US")
    og_image_alt = models.CharField(max_length=300, blank=True)

    twitter_title = models.CharField(max_length=200, blank=True)
    twitter_description = models.TextField(blank=True)
    twitter_image = models.URLField(blank=True, max_length=2000)
    twitter_card_type = models.CharField(max_length=50, default="summary_large_image")
    twitter_site = models.CharField(max_length=100, blank=True)
    twitter_creator = models.CharField(max_length=100, blank=True)

    h1 = models.CharField(max_length=500, blank=True)
    h2 = models.JSONField(default=list, blank=True)
    h3 = models.JSONField(default=list, blank=True)
    h4 = models.JSONField(default=list, blank=True)
    h5 = models.JSONField(default=list, blank=True)
    h6 = models.JSONField(default=list, blank=True)

    internal_links = models.JSONField(default=list, blank=True)
    external_links = models.JSONField(default=list, blank=True)
    related_articles = models.JSONField(default=list, blank=True)
    related_searches = models.JSONField(default=list, blank=True)

    sitemap_include = models.BooleanField(default=True)
    image_sitemap_include = models.BooleanField(default=True)
    news_sitemap_include = models.BooleanField(default=False)
    priority = models.DecimalField(max_digits=3, decimal_places=1, default=0.5)
    change_frequency = models.CharField(max_length=20, default="weekly", choices=CHANGE_FREQUENCY_CHOICES)
    last_modified = models.DateTimeField(auto_now=True)
    indexnow_submit = models.BooleanField(default=False)

    knowledge_graph_entities = models.JSONField(default=list, blank=True)
    topic_entities = models.JSONField(default=list, blank=True)
    people_also_ask = models.JSONField(default=list, blank=True)
    faq_content = models.JSONField(default=list, blank=True)
    entity_relationships = models.JSONField(default=dict, blank=True)

    facebook_title = models.CharField(max_length=200, blank=True)
    facebook_description = models.TextField(blank=True)
    linkedin_title = models.CharField(max_length=200, blank=True)
    linkedin_description = models.TextField(blank=True)
    pinterest_title = models.CharField(max_length=200, blank=True)
    pinterest_description = models.TextField(blank=True)

    class Meta:
        abstract = True
        indexes = [
            models.Index(fields=["status", "publish_date"]),
            models.Index(fields=["slug"]),
            models.Index(fields=["category"]),
        ]

    def save(self, *args, **kwargs):
        if not self.slug and self.title:
            self.slug = slugify(self.title)[:500]
        if self.status == "published" and not self.publish_date:
            self.publish_date = timezone.now()
        words = (self.plain_text_content or self.content or "").split()
        if words and not self.reading_time:
            self.reading_time = max(1, round(len(words) / 225))
        super().save(*args, **kwargs)

    def get_absolute_url(self):
        return reverse("article-detail", kwargs={"slug": self.slug})

    @property
    def robots_string(self):
        directives = [
            "noindex" if self.robots_noindex or not self.robots_index else "index",
            "nofollow" if self.robots_nofollow or not self.robots_follow else "follow",
        ]
        if not self.robots_archive:
            directives.append("noarchive")
        if not self.robots_snippet:
            directives.append("nosnippet")
        if not self.robots_imageindex:
            directives.append("noimageindex")
        return ", ".join(directives)
