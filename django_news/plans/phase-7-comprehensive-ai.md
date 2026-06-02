# Implementation Plan: Comprehensive AI-Driven Content Generation

## Objective
Enhance the existing AI infrastructure to include advanced features that automate content enrichment and improve SEO performance across text and images.

## 1. AI-Driven Image Analysis (Vision)
- **Goal**: Automatically generate `alt_text` and `caption` for images using a vision-capable LLM (e.g., OpenAI GPT-4o).
- **Steps**:
  - Update `AISEOService` to support image file paths as input.
  - Integrate with `SEOImageModel` post-save signal.
  - Add logic to convert local/cloud image URLs to base64 or pass public URLs to the vision model.

## 2. Automated Content Summarization
- **Goal**: Generate concise `excerpt` fields for `Article` models automatically.
- **Steps**:
  - Update `AISEOService` with a `generate_excerpt(content)` method.
  - Implement a check in `articles/signals.py` to populate the `excerpt` field if blank upon save.

## 3. Smart Internal Linking Suggestion Engine
- **Goal**: Suggest relevant existing articles to link within new content.
- **Steps**:
  - Implement a service that periodically generates embeddings for article content (using `openai` embeddings).
  - Use vector similarity search (or a simpler keyword-based search if vector DB is overkill) to find relevant articles.
  - Update `AISEOService` to suggest linking URLs based on content analysis.

## 4. Implementation Roadmap
1.  **Phase 7a**: AI Image Analysis (Vision integration).
2.  **Phase 7b**: Content Summarization (Excerpt generation).
3.  **Phase 7c**: Internal Linking Engine (Embeddings + Search).

---

**Do you approve this roadmap? If so, which of these components should I start with?**
