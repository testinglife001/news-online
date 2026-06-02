from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ArticleViewSet, SEOImageViewSet

router = DefaultRouter()
router.register(r'articles', ArticleViewSet)
router.register(r'images', SEOImageViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
