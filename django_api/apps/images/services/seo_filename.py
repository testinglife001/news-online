from pathlib import Path

from django.utils.text import slugify


def generate_seo_filename(seo_image) -> str:
    source_name = seo_image.original_filename or (Path(seo_image.image.name).name if seo_image.image else "")
    suffix = Path(source_name).suffix or ".jpg"
    parts = []
    if seo_image.title:
        parts.append(seo_image.title)
    elif seo_image.vehicle_make or seo_image.vehicle_model:
        parts.extend(
            [
                seo_image.vehicle_make,
                seo_image.vehicle_model,
                seo_image.vehicle_trim,
                seo_image.vehicle_color,
                seo_image.city,
                seo_image.vehicle_year,
            ]
        )
    elif seo_image.product_name or seo_image.product_brand:
        parts.extend([seo_image.product_brand, seo_image.product_name, seo_image.product_model, seo_image.city])
    else:
        parts.extend([seo_image.focus_keyword, seo_image.category, seo_image.city, source_name])
    slug = slugify(" ".join(str(part) for part in parts if part))[:100].strip("-")
    return f"{slug or 'seo-image'}{suffix.lower()}"
