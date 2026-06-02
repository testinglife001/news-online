from rest_framework import serializers

from .models import Article, Category, News, Report


class ArticleSerializer(serializers.ModelSerializer):
    url = serializers.CharField(source="get_absolute_url", read_only=True)
    _id = serializers.IntegerField(source="id", read_only=True)
    body = serializers.CharField(source="content_html", read_only=True)
    refType = serializers.SerializerMethodField()
    seo = serializers.SerializerMethodField()

    class Meta:
        model = Article
        fields = "__all__"

    def get_refType(self, obj):
        return "News" if obj.schema_type != "Report" else "Report"

    def get_seo(self, obj):
        return {
            "title": obj.seo_title or obj.title,
            "description": obj.meta_description,
            "canonicalUrl": obj.canonical_url,
            "schemaType": obj.schema_type,
        }


class NewsSerializer(serializers.ModelSerializer):
    class Meta:
        model = News
        fields = "__all__"


class ReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = Report
        fields = "__all__"


class CategorySerializer(serializers.ModelSerializer):
    _id = serializers.IntegerField(source="id", read_only=True)

    class Meta:
        model = Category
        fields = "__all__"
