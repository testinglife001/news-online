from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from apps.images.tasks import submit_to_indexnow

from .models import Article


@receiver(post_save, sender=Article)
def on_article_save(sender, instance, created, **kwargs):
    if instance.status == "published" and instance.indexnow_submit:
        submit_to_indexnow.delay(instance.get_absolute_url())


@receiver(pre_save, sender=Article)
def auto_populate_seo_fields(sender, instance, **kwargs):
    if not instance.seo_title:
        instance.seo_title = instance.title[:70]
    if not instance.meta_title:
        instance.meta_title = instance.seo_title
    if not instance.h1:
        instance.h1 = instance.title
    if not instance.meta_description:
        instance.meta_description = (instance.short_summary or instance.excerpt or instance.content[:160])[:160]
    if not instance.og_title:
        instance.og_title = instance.seo_title or instance.title
    if not instance.og_description:
        instance.og_description = instance.meta_description
    if not instance.twitter_title:
        instance.twitter_title = instance.og_title
    if not instance.twitter_description:
        instance.twitter_description = instance.og_description
