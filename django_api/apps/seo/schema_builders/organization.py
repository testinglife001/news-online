from django.conf import settings


def build_organization_schema(name=None, logo=None) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": name or settings.SITE_NAME,
        "url": settings.SITE_URL,
        "logo": logo or "",
    }
