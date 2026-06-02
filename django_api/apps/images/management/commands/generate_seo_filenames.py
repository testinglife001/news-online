from django.core.management.base import BaseCommand

from apps.images.models import SEOImage
from apps.images.services.seo_filename import generate_seo_filename


class Command(BaseCommand):
    help = "Regenerates seo_filename for images from metadata."

    def add_arguments(self, parser):
        parser.add_argument("--all", action="store_true")

    def handle(self, *args, **options):
        if not options["all"]:
            self.stderr.write("Use --all")
            return
        for image in SEOImage.objects.all():
            image.seo_filename = generate_seo_filename(image)
            image.save(update_fields=["seo_filename", "updated_at"])
            self.stdout.write(f"Updated image {image.id}: {image.seo_filename}")
