from django.contrib import admin

from .models import SEOImage


@admin.register(SEOImage)
class SEOImageAdmin(admin.ModelAdmin):
    list_display = ("title", "seo_filename", "category", "is_public", "allow_indexing", "updated_at")
    list_filter = ("is_public", "allow_indexing", "category", "language", "featured")
    search_fields = ("title", "alt_text", "seo_filename", "focus_keyword", "keywords")
