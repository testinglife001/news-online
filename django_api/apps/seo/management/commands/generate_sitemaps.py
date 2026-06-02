from django.core.management.base import BaseCommand
from django.core.cache import cache


class Command(BaseCommand):
    help = "Clears sitemap cache so sitemap views regenerate on next request."

    def handle(self, *args, **options):
        cache.clear()
        self.stdout.write("Sitemap cache cleared")
