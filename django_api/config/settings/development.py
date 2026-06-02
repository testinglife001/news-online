from .base import *


DEBUG = True
ALLOWED_HOSTS = ["*"]
DEFAULT_FILE_STORAGE = "django.core.files.storage.FileSystemStorage"
CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        "LOCATION": "seo-cms-dev",
    }
}
CELERY_TASK_ALWAYS_EAGER = True
