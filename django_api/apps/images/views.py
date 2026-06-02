from rest_framework import decorators, response, status, viewsets

from .models import SEOImage
from .serializers import SEOImageSerializer
from .tasks import process_uploaded_image, sync_cloudinary_metadata


class SEOImageViewSet(viewsets.ModelViewSet):
    queryset = SEOImage.objects.all()
    serializer_class = SEOImageSerializer

    @decorators.action(detail=False, methods=["post"], url_path="upload")
    def upload(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        process_uploaded_image.delay(instance.id)
        return response.Response(self.get_serializer(instance).data, status=status.HTTP_201_CREATED)

    @decorators.action(detail=True, methods=["post"], url_path="embed-metadata")
    def embed_metadata(self, request, pk=None):
        process_uploaded_image.delay(self.get_object().id)
        return response.Response({"queued": True})

    @decorators.action(detail=True, methods=["post"], url_path="sync-cloudinary")
    def sync_cloudinary(self, request, pk=None):
        sync_cloudinary_metadata.delay(self.get_object().id)
        return response.Response({"queued": True})


@decorators.api_view(["POST"])
def legacy_upload(request):
    payload = request.data.copy()
    file_obj = request.FILES.get("image") or request.FILES.get("file")
    if file_obj:
        payload["image"] = file_obj
    serializer = SEOImageSerializer(data=payload)
    serializer.is_valid(raise_exception=True)
    instance = serializer.save(original_filename=getattr(file_obj, "name", "") if file_obj else "")
    process_uploaded_image.delay(instance.id)
    return response.Response(
        {"url": instance.public_url, "image": SEOImageSerializer(instance).data, "id": instance.id},
        status=status.HTTP_201_CREATED,
    )
