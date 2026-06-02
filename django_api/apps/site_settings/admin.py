from django.contrib import admin

from .models import SiteSettings


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    fieldsets = (
        ("Site", {"fields": ("site_name", "site_url", "default_og_image", "twitter_site_handle")}),
        ("Verification", {"fields": ("google_site_verification", "bing_site_verification", "baidu_site_verification", "yandex_site_verification")}),
        ("Analytics", {"fields": ("google_analytics_id", "google_tag_manager_id", "facebook_pixel_id")}),
        ("Organization", {"fields": ("organization_name", "organization_logo")}),
        ("IndexNow", {"fields": ("indexnow_api_key",)}),
    )

    def has_add_permission(self, request):
        return not SiteSettings.objects.exists()
