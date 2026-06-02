from rest_framework import serializers
from .models import Article
from images.models import SEOImageModel

class SEOImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = SEOImageModel
        fields = '__all__'

class ArticleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Article
        fields = '__all__'
