from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Article
from metadata_engine.services.ai_seo_service import AISEOService

@receiver(post_save, sender=Article)
def auto_generate_seo_metadata(sender, instance, created, **kwargs):
    # Only generate if fields are blank
    if not instance.meta_description or not instance.meta_keywords or not instance.excerpt or not instance.internal_links:
        ai_service = AISEOService()
        try:
            generated_meta = ai_service.generate_seo_metadata(instance.title, instance.content)
            generated_excerpt = ai_service.generate_excerpt(instance.content)
            
            # Get all other articles for link suggestions
            all_articles = Article.objects.exclude(pk=instance.pk)
            suggested_links = ai_service.suggest_internal_links(instance, all_articles)
            
            # Update fields without triggering another post_save signal
            update_data = {
                'meta_description': instance.meta_description or generated_meta.get('meta_description'),
                'meta_keywords': instance.meta_keywords or generated_meta.get('meta_keywords'),
                'excerpt': instance.excerpt or generated_excerpt,
                'internal_links': instance.internal_links or suggested_links
            }
            Article.objects.filter(pk=instance.pk).update(**update_data)
        except Exception as e:
            # Log error
            print(f"AI metadata generation failed: {e}")
