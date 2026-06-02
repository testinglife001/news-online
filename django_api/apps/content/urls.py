from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import ArticleViewSet, CategoryViewSet, all_categories, approved_reports, public_categories, public_news, public_news_detail


router = DefaultRouter()
router.register("articles", ArticleViewSet, basename="article")
router.register("categories", CategoryViewSet, basename="category")

urlpatterns = router.urls
urlpatterns += [
    path("news/public", public_news, name="legacy-news-public"),
    path("news/public/<slug:slug>", public_news_detail, name="legacy-news-public-detail"),
    path("reports/approved", approved_reports, name="legacy-reports-approved"),
    path("reports/<slug:slug>", public_news_detail, name="legacy-report-detail"),
    path("categories/public", public_categories, name="legacy-categories-public"),
    path("categories/all", all_categories, name="legacy-categories-all"),
]
