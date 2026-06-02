from django.contrib import admin

from .models import Article, Category, News, Report


@admin.register(Article, News, Report)
class SEOContentAdmin(admin.ModelAdmin):
    list_display = ("title", "status", "category", "publish_date", "featured")
    list_filter = ("status", "category", "featured", "language")
    search_fields = ("title", "meta_description", "focus_keyword", "keywords")
    prepopulated_fields = {"slug": ("title",)}


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_public", "priority")
    prepopulated_fields = {"slug": ("name",)}
