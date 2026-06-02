from django.core.management.base import BaseCommand

from apps.images.models import SEOImage
from apps.images.tasks import process_uploaded_image


class Command(BaseCommand):
    help = "Runs EXIF, XMP, and IPTC embedding on selected images."

    def add_arguments(self, parser):
        parser.add_argument("--image-id", type=int)
        parser.add_argument("--all", action="store_true")
        parser.add_argument("--folder")
        parser.add_argument("--sync", action="store_true", help="Run immediately instead of queuing Celery tasks.")

    def handle(self, *args, **options):
        queryset = SEOImage.objects.all()
        if options["image_id"]:
            queryset = queryset.filter(pk=options["image_id"])
        elif options["folder"]:
            queryset = queryset.filter(cloudinary_folder__icontains=options["folder"])
        elif not options["all"]:
            self.stderr.write("Use --image-id, --folder, or --all")
            return
        for image in queryset:
            if options["sync"]:
                result = process_uploaded_image.apply(args=[image.id]).get()
                self.stdout.write(f"Processed image {image.id}: {result}")
            else:
                process_uploaded_image.delay(image.id)
                self.stdout.write(f"Queued metadata embedding for image {image.id}")
