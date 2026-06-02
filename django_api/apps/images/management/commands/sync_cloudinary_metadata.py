from django.core.management.base import BaseCommand

from apps.images.models import SEOImage
from apps.images.tasks import sync_cloudinary_metadata


class Command(BaseCommand):
    help = "Pushes updated SEO fields to Cloudinary tags/context/metadata."

    def add_arguments(self, parser):
        parser.add_argument("--image-id", type=int)
        parser.add_argument("--all", action="store_true")
        parser.add_argument("--sync", action="store_true", help="Run immediately instead of queuing Celery tasks.")

    def handle(self, *args, **options):
        queryset = SEOImage.objects.all()
        if options["image_id"]:
            queryset = queryset.filter(pk=options["image_id"])
        elif not options["all"]:
            self.stderr.write("Use --image-id or --all")
            return
        for image in queryset:
            if options["sync"]:
                result = sync_cloudinary_metadata.apply(args=[image.id]).get()
                self.stdout.write(f"Synced image {image.id}: {result}")
            else:
                sync_cloudinary_metadata.delay(image.id)
                self.stdout.write(f"Queued Cloudinary metadata sync for image {image.id}")
