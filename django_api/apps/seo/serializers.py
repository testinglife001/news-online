from rest_framework import serializers


class IndexNowSubmitSerializer(serializers.Serializer):
    urls = serializers.ListField(child=serializers.URLField(), allow_empty=False)
