from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import SEOImageModel
from metadata_engine.services.ai_seo_service import AISEOService

@receiver(post_save, sender=SEOImageModel)
def auto_generate_image_alt_text(sender, instance, created, **kwargs):
    # Only generate if alt_text is blank
    if created and not instance.alt_text:
        ai_service = AISEOService()
        try:
            # Assuming image URL is accessible via instance.image.url
            # In a real environment, you might need to handle absolute URLs
            image_url = instance.image.url 
            
            # This is a synchronous call. For production, consider celery.
            alt_text = ai_service.generate_image_alt_text(image_url)
            
            instance.alt_text = alt_text
            instance.save(update_fields=['alt_text'])
        except Exception as e:
            print(f"AI alt text generation failed: {e}")
