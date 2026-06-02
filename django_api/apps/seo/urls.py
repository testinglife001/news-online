from django.urls import path

from .views import IndexNowSubmitView, SEOAuditView, SEOSchemaView


urlpatterns = [
    path("seo/audit/<slug:slug>/", SEOAuditView.as_view(), name="seo-audit"),
    path("seo/schema/<slug:slug>/", SEOSchemaView.as_view(), name="seo-schema"),
    path("indexnow/submit/", IndexNowSubmitView.as_view(), name="indexnow-submit"),
]
