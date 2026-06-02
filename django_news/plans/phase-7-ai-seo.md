# Implementation Plan: AI-Driven Content Generation (Phase 7)

## Objective
Automate the generation of SEO-friendly metadata (`meta_description`, `alt_text`, `caption`) for articles and images using an LLM (OpenAI).

## Steps

### 1. Dependency Setup
- Install `openai` client.
- Add `OPENAI_API_KEY` to `.env` file.

### 2. AI Service Implementation
- Create `metadata_engine/services/ai_seo_service.py`:
  - `generate_seo_metadata(content_type, input_text)`: Sends prompt to OpenAI to get optimized SEO fields.
  - `generate_alt_text(image_description)`: Sends image description to get optimized alt text.

### 3. Integration
- Update `SEOContentBaseModel` or create a service that automatically populates SEO fields if they are blank upon saving an article.
- Integrate with the existing `ImageMetadataService` to automatically generate alt text when a new image is uploaded.

## Verification
- Run test script with dummy content to verify metadata generation.
