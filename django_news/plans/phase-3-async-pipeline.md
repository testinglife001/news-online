# Implementation Plan: Phase 3 (Async Media Pipeline)

## Objective
Configure Celery and Redis to enable asynchronous image processing, ensuring API responsiveness during heavy media operations.

## Steps

### 1. Celery Configuration
- Create `seo_media_platform/celery.py` to initialize the Celery app instance.
- Update `seo_media_platform/__init__.py` to ensure Celery is loaded with the Django project.
- Update `settings.py` with Celery-specific settings (broker URL, result backend, task serialization).

### 2. Media Pipeline Tasks
- Implement task definitions in `media_pipeline/tasks.py`.
- **Tasks to implement**:
    - `process_image_task(image_id)`: To handle generating WebP/AVIF versions.
    - `embed_metadata_task(image_id, metadata_dict)`: To handle writing metadata to the image file asynchronously.

### 3. Integration
- Update `images/models.py` (or post-save signals) to trigger these tasks when a new `SEOImageModel` instance is saved.
