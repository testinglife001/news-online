# Implementation Plan: Phase 4 (Cloudinary & Sitemaps)

## Objective
Integrate Cloudinary for robust media storage/optimization and implement a dynamic sitemap system for improved SEO visibility.

## Steps

### 1. Cloudinary Integration
- Add `cloudinary` and `django_cloudinary_storage` to `INSTALLED_APPS` in `settings.py`.
- Configure `DEFAULT_FILE_STORAGE` to use `CloudinaryStorage`.
- Add `CLOUDINARY_STORAGE` settings (cloud name, api key, api secret) to `settings.py` (via environment variables).

### 2. Sitemap System
- Configure `django.contrib.sitemaps` in `INSTALLED_APPS` and `urls.py`.
- Implement sitemap classes in `seo/sitemaps.py`:
    - `ContentSitemap` (for Articles/Blogs)
    - `ImageSitemap` (for SEOImageModel)
    - `NewsSitemap` (for News articles)
- Add sitemap URL patterns to `seo_media_platform/urls.py`.

### 3. Verification
- Verify Cloudinary upload functionality via Django Admin.
- Verify sitemap generation via `/sitemap.xml` endpoint.
