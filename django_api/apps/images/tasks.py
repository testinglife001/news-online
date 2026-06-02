import hashlib
import logging
import mimetypes
from pathlib import Path

from celery import shared_task
from django.core.files import File

from apps.seo.indexnow import IndexNowService

from .models import SEOImage
from .services.cloudinary_service import CloudinaryService
from .services.exif_service import EXIFService
from .services.image_optimizer import ImageOptimizer
from .services.iptc_service import IPTCService
from .services.seo_filename import generate_seo_filename
from .services.xmp_service import XMPService

logger = logging.getLogger(__name__)


def _metadata_from_image(seo_image):
    return {
        "title": seo_image.title,
        "headline": seo_image.headline,
        "description": seo_image.description,
        "caption": seo_image.caption,
        "keywords": seo_image.keywords,
        "author": seo_image.author or seo_image.creator,
        "copyright": seo_image.copyright_notice or seo_image.copyright_owner,
        "latitude": seo_image.latitude,
        "longitude": seo_image.longitude,
        "city": seo_image.city,
        "country": seo_image.country,
        "category": seo_image.category,
        "source_url": seo_image.source_url,
        "canonical_url": seo_image.canonical_url,
    }


@shared_task
def process_uploaded_image(seo_image_id: int):
    seo_image = SEOImage.objects.get(pk=seo_image_id)
    if not seo_image.image:
        return {"skipped": "missing image"}
    image_path = seo_image.image.path
    path = Path(image_path)
    optimizer = ImageOptimizer()
    exif = EXIFService()
    xmp = XMPService()
    iptc = IPTCService()
    metadata = _metadata_from_image(seo_image)

    seo_image.exif_data = exif.extract_exif(image_path)
    try:
        seo_image.xmp_data = xmp.extract_xmp(image_path)
    except Exception as exc:
        logger.warning("XMP extraction failed: %s", exc)
    try:
        seo_image.iptc_data = iptc.extract_iptc(image_path)
    except Exception as exc:
        logger.warning("IPTC extraction failed: %s", exc)

    seo_image.original_filename = seo_image.original_filename or path.name
    seo_image.seo_filename = seo_image.seo_filename or generate_seo_filename(seo_image)
    seo_image.width, seo_image.height = optimizer.extract_dimensions(image_path)
    seo_image.mime_type = mimetypes.guess_type(image_path)[0] or ""
    seo_image.file_size = path.stat().st_size
    seo_image.checksum_sha256 = hashlib.sha256(path.read_bytes()).hexdigest()

    try:
        webp_path = optimizer.generate_webp(image_path)
        with open(webp_path, "rb") as fh:
            seo_image.image_webp.save(Path(webp_path).name, File(fh), save=False)
    except Exception as exc:
        logger.warning("WebP generation failed: %s", exc)
    try:
        avif_path = optimizer.generate_avif(image_path)
        with open(avif_path, "rb") as fh:
            seo_image.image_avif.save(Path(avif_path).name, File(fh), save=False)
    except Exception as exc:
        logger.warning("AVIF generation failed: %s", exc)

    for service in (exif, xmp, iptc):
        try:
            method = getattr(service, f"embed_{service.__class__.__name__.replace('Service', '').lower()}")
            method(image_path, metadata)
        except Exception as exc:
            logger.warning("Metadata embedding failed with %s: %s", service.__class__.__name__, exc)

    try:
        upload = CloudinaryService().upload_with_seo(image_path, seo_image)
        seo_image.cloudinary_public_id = upload.get("public_id", "")
        seo_image.cloudinary_asset_id = upload.get("asset_id", "")
        seo_image.cloudinary_version = str(upload.get("version", ""))
        seo_image.cloudinary_secure_url = upload.get("secure_url", "")
    except Exception as exc:
        logger.warning("Cloudinary upload failed: %s", exc)

    seo_image.save(update_fields=[
        "exif_data", "xmp_data", "iptc_data", "original_filename", "seo_filename", "width", "height",
        "mime_type", "file_size", "checksum_sha256", "image_webp", "image_avif", "cloudinary_public_id",
        "cloudinary_asset_id", "cloudinary_version", "cloudinary_secure_url", "updated_at",
    ])
    return {"processed": seo_image.id}


@shared_task
def sync_cloudinary_metadata(seo_image_id: int):
    seo_image = SEOImage.objects.get(pk=seo_image_id)
    return CloudinaryService().sync_metadata(seo_image.cloudinary_public_id, seo_image)


@shared_task
def submit_to_indexnow(url: str):
    return IndexNowService().submit_url(url)


@shared_task
def generate_sitemap_cache():
    return {"queued": True}
