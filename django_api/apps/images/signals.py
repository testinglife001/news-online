from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import SEOImage
from .tasks import process_uploaded_image, sync_cloudinary_metadata


@receiver(post_save, sender=SEOImage)
def on_image_save(sender, instance, created, **kwargs):
    if created and instance.image:
        process_uploaded_image.delay(instance.id)
    elif instance.cloudinary_public_id:
        sync_cloudinary_metadata.delay(instance.id)
