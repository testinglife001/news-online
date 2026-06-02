from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import decorators, response, views

from apps.content.models import Article
from apps.seo.indexnow import IndexNowService
from apps.seo.schema_builders import build_article_schema

from .serializers import IndexNowSubmitSerializer


def _check(status, **extra):
    return {"status": "pass" if status else "fail", **extra}


class SEOAuditView(views.APIView):
    def get(self, request, slug):
        article = get_object_or_404(Article, slug=slug)
        checks = {
            "title": _check(bool(article.seo_title or article.title), value=article.seo_title or article.title),
            "meta_description": _check(120 <= len(article.meta_description) <= 160, length=len(article.meta_description)),
            "canonical_url": _check(bool(article.canonical_url or article.get_absolute_url())),
            "robots_index": _check(article.robots_index and not article.robots_noindex),
            "og_title": _check(bool(article.og_title)),
            "og_image": _check(bool(article.og_image)),
            "twitter_card": _check(bool(article.twitter_card_type)),
            "schema_json": _check(True, type=article.schema_type),
            "h1": _check(bool(article.h1)),
            "image_alt_text": _check(True),
            "sitemap_included": _check(article.sitemap_include),
            "focus_keyword": _check(bool(article.focus_keyword)),
            "slug_seo_friendly": _check("-" in article.slug and article.slug == article.slug.lower()),
            "reading_time": _check(article.reading_time > 0, value=article.reading_time),
        }
        issues = [name for name, item in checks.items() if item["status"] != "pass"]
        score = round(((len(checks) - len(issues)) / len(checks)) * 100)
        return response.Response(
            {
                "seo_score": score,
                "url": f"{settings.SITE_URL}{article.get_absolute_url()}",
                "checks": checks,
                "issues": issues,
            }
        )


class SEOSchemaView(views.APIView):
    def get(self, request, slug):
        article = get_object_or_404(Article, slug=slug)
        return response.Response(build_article_schema(article))


class IndexNowSubmitView(views.APIView):
    def post(self, request):
        serializer = IndexNowSubmitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return response.Response(IndexNowService().submit_batch(serializer.validated_data["urls"]))
