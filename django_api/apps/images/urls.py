from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import SEOImageViewSet, legacy_upload


router = DefaultRouter()
router.register("images", SEOImageViewSet, basename="image")

urlpatterns = router.urls
urlpatterns += [path("upload", legacy_upload, name="legacy-upload")]
