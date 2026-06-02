from rest_framework import viewsets
from .models import Article
from .serializers import ArticleSerializer
from images.models import SEOImageModel
from .serializers import SEOImageSerializer

class ArticleViewSet(viewsets.ModelViewSet):
    queryset = Article.objects.all()
    serializer_class = ArticleSerializer

class SEOImageViewSet(viewsets.ModelViewSet):
    queryset = SEOImageModel.objects.all()
    serializer_class = SEOImageSerializer
