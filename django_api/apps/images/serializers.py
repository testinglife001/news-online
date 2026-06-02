from rest_framework import serializers

from .models import SEOImage


class SEOImageSerializer(serializers.ModelSerializer):
    public_url = serializers.CharField(read_only=True)

    class Meta:
        model = SEOImage
        fields = "__all__"
