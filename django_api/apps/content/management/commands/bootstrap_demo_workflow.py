from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone
from PIL import Image, ImageDraw

from apps.content.models import Article, Category
from apps.images.models import SEOImage


class Command(BaseCommand):
    help = "Create a demo admin, category, article, and SEO image for local workflow testing."

    def add_arguments(self, parser):
        parser.add_argument("--username", default="admin")
        parser.add_argument("--email", default="admin@example.com")
        parser.add_argument("--password", default="Admin12345!")

    def handle(self, *args, **options):
        User = get_user_model()
        user, created = User.objects.get_or_create(
            username=options["username"],
            defaults={"email": options["email"], "is_staff": True, "is_superuser": True},
        )
        if created:
            user.set_password(options["password"])
            user.save(update_fields=["password"])
        else:
            user.is_staff = True
            user.is_superuser = True
            if not user.email:
                user.email = options["email"]
            user.save(update_fields=["is_staff", "is_superuser", "email"])

        category, _ = Category.objects.get_or_create(
            slug="seo-engineering",
            defaults={
                "name": "SEO Engineering",
                "description": "Technical SEO, media optimization, and structured data.",
                "meta_title": "SEO Engineering",
                "meta_description": "Technical SEO workflows for high-performance publishing.",
            },
        )

        article, _ = Article.objects.update_or_create(
            slug="django-seo-cms-demo-workflow",
            defaults={
                "title": "Django SEO CMS Demo Workflow",
                "seo_title": "Django SEO CMS Demo Workflow",
                "meta_description": "A production-style demo article for testing SEO metadata, sitemaps, JSON-LD, and React API reads.",
                "short_summary": "Demo content for validating the Django SEO CMS workflow.",
                "content": "This article validates the SEO CMS publishing pipeline, sitemap output, JSON-LD schema, and API compatibility.",
                "content_html": "<p>This article validates the SEO CMS publishing pipeline, sitemap output, JSON-LD schema, and API compatibility.</p>",
                "plain_text_content": "This article validates the SEO CMS publishing pipeline sitemap output JSON-LD schema and API compatibility.",
                "category": category.name,
                "tags": ["django", "seo", "cms", "image-seo"],
                "keywords": "django seo cms, image seo, structured data",
                "author": "News Online SEO Desk",
                "publisher": "News Online",
                "status": "published",
                "featured": True,
                "publish_date": timezone.now(),
                "focus_keyword": "django seo cms",
                "h1": "Django SEO CMS Demo Workflow",
                "og_title": "Django SEO CMS Demo Workflow",
                "og_description": "Demo article for testing SEO publishing workflows.",
                "twitter_title": "Django SEO CMS Demo Workflow",
                "twitter_description": "Demo article for testing SEO publishing workflows.",
                "sitemap_include": True,
                "image_sitemap_include": True,
                "indexnow_submit": False,
            },
        )

        image_obj = Image.new("RGB", (1280, 720), "#13315c")
        draw = ImageDraw.Draw(image_obj)
        draw.rectangle((0, 500, 1280, 720), fill="#f4b942")
        draw.text((80, 90), "SEO CMS", fill="#ffffff")
        draw.text((80, 150), "Image Metadata Demo", fill="#ffffff")
        buffer = BytesIO()
        image_obj.save(buffer, format="JPEG", quality=90)
        buffer.seek(0)

        seo_image, _ = SEOImage.objects.update_or_create(
            seo_filename="django-seo-cms-demo-image.jpg",
            defaults={
                "title": "Django SEO CMS Demo Image",
                "headline": "SEO Image Metadata Pipeline",
                "description": "Generated sample image for validating EXIF, IPTC, XMP, WebP, AVIF, Cloudinary, and image sitemap workflows.",
                "caption": "Generated demo image for the Django SEO CMS.",
                "alt_text": "Django SEO CMS demo image with metadata pipeline label",
                "focus_keyword": "django seo image metadata",
                "keywords": "django, seo, image metadata, exif, xmp, iptc",
                "category": "seo-engineering",
                "subcategory": "metadata",
                "tags": ["django", "seo", "metadata"],
                "author": "News Online SEO Desk",
                "creator": "News Online",
                "publisher": "News Online",
                "copyright_notice": "Copyright News Online",
                "copyright_owner": "News Online",
                "license_name": "Demo License",
                "city": "Dhaka",
                "country": "Bangladesh",
                "language": "en",
                "is_public": True,
                "allow_indexing": True,
                "include_in_sitemap": True,
                "featured": True,
            },
        )
        seo_image.image.save("django-seo-cms-demo-image.jpg", ContentFile(buffer.getvalue()), save=True)
        article.og_image = seo_image.public_url
        article.twitter_image = seo_image.public_url
        article.save(update_fields=["og_image", "twitter_image", "updated_at"])

        self.stdout.write(self.style.SUCCESS("Demo workflow bootstrapped."))
        self.stdout.write(f"Admin username: {options['username']}")
        self.stdout.write(f"Admin password: {options['password']}")
        self.stdout.write(f"Article slug: {article.slug}")
        self.stdout.write(f"SEO image id: {seo_image.id}")
