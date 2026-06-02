from django.conf import settings


def _absolute(path_or_url):
    if not path_or_url:
        return ""
    if str(path_or_url).startswith(("http://", "https://")):
        return path_or_url
    return f"{settings.SITE_URL}{path_or_url}"


def build_article_schema(article) -> dict:
    url = _absolute(article.canonical_url or article.get_absolute_url())
    return {
        "@context": "https://schema.org",
        "@type": article.schema_type or "Article",
        "headline": article.seo_title or article.title,
        "description": article.meta_description or article.short_summary or article.excerpt,
        "image": [article.og_image] if article.og_image else [],
        "author": {"@type": "Person", "name": article.author} if article.author else None,
        "publisher": {
            "@type": "Organization",
            "name": article.publisher or settings.SITE_NAME,
            "logo": {"@type": "ImageObject", "url": getattr(settings, "DEFAULT_OG_IMAGE", "")},
        },
        "datePublished": article.publish_date.isoformat() if article.publish_date else None,
        "dateModified": article.updated_at.isoformat() if article.updated_at else None,
        "mainEntityOfPage": {"@type": "WebPage", "@id": url},
        "keywords": article.meta_keywords or article.keywords,
        "articleSection": article.category,
        "wordCount": len((article.plain_text_content or article.content or "").split()),
        "inLanguage": article.language,
    }
