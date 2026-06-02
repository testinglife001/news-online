import shutil

from django.conf import settings
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Check external SEO/media integration prerequisites."

    def handle(self, *args, **options):
        exiftool = shutil.which("exiftool")
        cloudinary_ready = all(
            [
                settings.CLOUDINARY_STORAGE.get("CLOUD_NAME"),
                settings.CLOUDINARY_STORAGE.get("API_KEY"),
                settings.CLOUDINARY_STORAGE.get("API_SECRET"),
            ]
        )
        self.stdout.write(f"ExifTool: {'OK at ' + exiftool if exiftool else 'MISSING'}")
        self.stdout.write(f"Cloudinary credentials: {'OK' if cloudinary_ready else 'MISSING'}")
        self.stdout.write(f"Redis URL configured: {settings.REDIS_URL}")
        self.stdout.write(f"Site URL: {settings.SITE_URL}")
        self.stdout.write(f"IndexNow key: {'OK' if settings.INDEXNOW_API_KEY else 'MISSING'}")
