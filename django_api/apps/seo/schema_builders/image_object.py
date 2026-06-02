def build_image_object_schema(seo_image) -> dict:
    return {
        "@context": "https://schema.org",
        "@type": "ImageObject",
        "url": seo_image.landing_page_url or seo_image.public_url,
        "contentUrl": seo_image.public_url,
        "name": seo_image.title or seo_image.seo_filename,
        "description": seo_image.description or seo_image.alt_text,
        "caption": seo_image.caption,
        "author": {"@type": "Person", "name": seo_image.author} if seo_image.author else None,
        "copyrightHolder": seo_image.copyright_owner,
        "license": seo_image.license_url,
        "width": seo_image.width,
        "height": seo_image.height,
        "encodingFormat": seo_image.mime_type,
        "contentLocation": ", ".join(part for part in [seo_image.locality, seo_image.city, seo_image.country] if part),
    }
