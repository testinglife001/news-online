from django.db import models


class SEOImage(models.Model):
    image = models.ImageField(upload_to="images/original/", blank=True, null=True)
    image_webp = models.ImageField(upload_to="images/webp/", blank=True, null=True)
    image_avif = models.ImageField(upload_to="images/avif/", blank=True, null=True)
    original_filename = models.CharField(max_length=500, blank=True)
    seo_filename = models.CharField(max_length=500, blank=True)
    mime_type = models.CharField(max_length=100, blank=True)
    width = models.PositiveIntegerField(null=True, blank=True)
    height = models.PositiveIntegerField(null=True, blank=True)
    file_size = models.PositiveBigIntegerField(null=True, blank=True)
    checksum_sha256 = models.CharField(max_length=64, blank=True)

    title = models.CharField(max_length=500, blank=True)
    headline = models.CharField(max_length=500, blank=True)
    description = models.TextField(blank=True)
    short_description = models.CharField(max_length=300, blank=True)
    caption = models.TextField(blank=True)
    alt_text = models.CharField(max_length=500, blank=True)
    subject = models.CharField(max_length=300, blank=True)
    focus_keyword = models.CharField(max_length=200, blank=True)
    keywords = models.TextField(blank=True)
    semantic_keywords = models.JSONField(default=list, blank=True)
    search_phrases = models.JSONField(default=list, blank=True)

    category = models.CharField(max_length=200, blank=True)
    subcategory = models.CharField(max_length=200, blank=True)
    topic = models.CharField(max_length=200, blank=True)
    niche = models.CharField(max_length=200, blank=True)
    content_type = models.CharField(max_length=100, blank=True)
    audience = models.CharField(max_length=200, blank=True)
    intent = models.CharField(max_length=100, blank=True)

    tags = models.JSONField(default=list, blank=True)
    hashtags = models.JSONField(default=list, blank=True)
    ai_generated_tags = models.JSONField(default=list, blank=True)
    custom_tags = models.JSONField(default=list, blank=True)

    author = models.CharField(max_length=300, blank=True)
    creator = models.CharField(max_length=300, blank=True)
    contributor = models.CharField(max_length=300, blank=True)
    publisher = models.CharField(max_length=300, blank=True)
    organization = models.CharField(max_length=300, blank=True)

    copyright_notice = models.CharField(max_length=500, blank=True)
    copyright_owner = models.CharField(max_length=300, blank=True)
    copyright_url = models.URLField(blank=True)
    license_name = models.CharField(max_length=200, blank=True)
    license_url = models.URLField(blank=True)
    rights_usage_terms = models.TextField(blank=True)

    country = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    city = models.CharField(max_length=100, blank=True)
    locality = models.CharField(max_length=200, blank=True)
    latitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    longitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    geo_keywords = models.TextField(blank=True)

    language = models.CharField(max_length=10, default="en")
    language_name = models.CharField(max_length=100, blank=True)
    translated_titles = models.JSONField(default=dict, blank=True)
    translated_descriptions = models.JSONField(default=dict, blank=True)

    objects_detected = models.JSONField(default=list, blank=True)
    colors = models.JSONField(default=list, blank=True)
    dominant_color = models.CharField(max_length=50, blank=True)
    emotions = models.JSONField(default=list, blank=True)
    brands_detected = models.JSONField(default=list, blank=True)
    landmarks_detected = models.JSONField(default=list, blank=True)
    faces_count = models.PositiveIntegerField(default=0)
    image_type = models.CharField(max_length=100, blank=True)

    product_name = models.CharField(max_length=300, blank=True)
    product_brand = models.CharField(max_length=200, blank=True)
    product_model = models.CharField(max_length=200, blank=True)
    sku = models.CharField(max_length=100, blank=True)
    gtin = models.CharField(max_length=14, blank=True)
    mpn = models.CharField(max_length=100, blank=True)

    vehicle_make = models.CharField(max_length=100, blank=True)
    vehicle_model = models.CharField(max_length=100, blank=True)
    vehicle_trim = models.CharField(max_length=100, blank=True)
    vehicle_year = models.PositiveSmallIntegerField(null=True, blank=True)
    vehicle_color = models.CharField(max_length=50, blank=True)
    vehicle_body_type = models.CharField(max_length=50, blank=True)

    cloudinary_public_id = models.CharField(max_length=500, blank=True)
    cloudinary_asset_id = models.CharField(max_length=500, blank=True)
    cloudinary_version = models.CharField(max_length=50, blank=True)
    cloudinary_folder = models.CharField(max_length=300, blank=True)
    cloudinary_secure_url = models.URLField(blank=True, max_length=2000)
    cloudinary_tags = models.JSONField(default=list, blank=True)
    cloudinary_context = models.JSONField(default=dict, blank=True)
    cloudinary_metadata = models.JSONField(default=dict, blank=True)

    exif_data = models.JSONField(default=dict, blank=True)
    iptc_data = models.JSONField(default=dict, blank=True)
    xmp_data = models.JSONField(default=dict, blank=True)
    camera_make = models.CharField(max_length=100, blank=True)
    camera_model = models.CharField(max_length=100, blank=True)
    lens_model = models.CharField(max_length=100, blank=True)
    iso = models.PositiveIntegerField(null=True, blank=True)
    aperture = models.CharField(max_length=20, blank=True)
    shutter_speed = models.CharField(max_length=20, blank=True)
    focal_length = models.CharField(max_length=20, blank=True)
    capture_date = models.DateTimeField(null=True, blank=True)
    gps_latitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    gps_longitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    gps_altitude = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    orientation = models.CharField(max_length=20, blank=True)
    color_space = models.CharField(max_length=50, blank=True)

    og_title = models.CharField(max_length=200, blank=True)
    og_description = models.TextField(blank=True)
    twitter_title = models.CharField(max_length=200, blank=True)
    twitter_description = models.TextField(blank=True)
    pinterest_title = models.CharField(max_length=200, blank=True)
    pinterest_description = models.TextField(blank=True)

    canonical_url = models.URLField(blank=True, max_length=2000)
    source_url = models.URLField(blank=True, max_length=2000)
    landing_page_url = models.URLField(blank=True, max_length=2000)
    image_sitemap_url = models.URLField(blank=True, max_length=2000)
    is_public = models.BooleanField(default=True)
    allow_indexing = models.BooleanField(default=True)
    include_in_sitemap = models.BooleanField(default=True)
    featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["is_public", "allow_indexing"]),
            models.Index(fields=["seo_filename"]),
            models.Index(fields=["category", "subcategory"]),
        ]

    def __str__(self):
        return self.title or self.seo_filename or str(self.pk)

    @property
    def public_url(self):
        return self.cloudinary_secure_url or (self.image.url if self.image else "")
