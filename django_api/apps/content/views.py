from rest_framework import decorators, response, viewsets
from rest_framework.generics import get_object_or_404

from .models import Article, Category
from .serializers import ArticleSerializer, CategorySerializer


class ArticleViewSet(viewsets.ModelViewSet):
    queryset = Article.objects.all().order_by("-publish_date", "-created_at")
    serializer_class = ArticleSerializer
    lookup_field = "slug"
    filterset_fields = ["status", "category", "featured", "language"]
    search_fields = ["title", "content", "meta_description", "focus_keyword"]


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.filter(is_public=True)
    serializer_class = CategorySerializer
    lookup_field = "slug"


@decorators.api_view(["GET"])
def public_news(request):
    serializer = ArticleSerializer(Article.objects.filter(status="published").order_by("-publish_date"), many=True)
    return response.Response(serializer.data)


@decorators.api_view(["GET"])
def public_news_detail(request, slug):
    article = get_object_or_404(Article, slug=slug, status="published")
    return response.Response(ArticleSerializer(article).data)


@decorators.api_view(["GET"])
def approved_reports(request):
    serializer = ArticleSerializer(Article.objects.filter(status="published").order_by("-publish_date"), many=True)
    return response.Response(serializer.data)


@decorators.api_view(["GET"])
def public_categories(request):
    serializer = CategorySerializer(Category.objects.filter(is_public=True), many=True)
    return response.Response(serializer.data)


@decorators.api_view(["GET"])
def all_categories(request):
    serializer = CategorySerializer(Category.objects.all(), many=True)
    return response.Response(serializer.data)
