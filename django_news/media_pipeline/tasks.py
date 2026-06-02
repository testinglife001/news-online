from celery import shared_task
from images.models import SEOImageModel
from metadata_engine.services.image_metadata_service import ImageMetadataService

@shared_task
def process_image_task(image_id):
    """Task to process image (e.g., generate WebP/AVIF)."""
    # Logic to process image
    print(f"Processing image {image_id}...")
    return True

@shared_task
def embed_metadata_task(image_id, metadata_dict):
    """Task to embed metadata into the image asynchronously."""
    image_obj = SEOImageModel.objects.get(id=image_id)
    # Logic to embed metadata using ImageMetadataService
    print(f"Embedding metadata for image {image_id}...")
    return True
