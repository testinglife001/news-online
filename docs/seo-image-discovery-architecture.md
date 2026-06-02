# SEO and Image Discovery Backend Structure

## Models

- `server/models/seoContentFields.js` - shared SEO field map for News and Report documents.
- `server/models/seoContentBase.schema.js` - reusable additive `SEOContentBaseSchema` for future content models, with camelCase SEO fields and backward-compatible alias sync.
- `server/models/content.model.js` - reusable discriminator-ready SEO content model for Article, News, and Report style content.
- `server/models/News.js` - editorial news model with shared SEO fields and embedded SEO image schema.
- `server/models/Report.js` - report/article model with shared SEO fields and embedded SEO image schema.
- `server/models/seoImage.model.js` - central Cloudinary image intelligence model, including EXIF/XMP, discovery, product, vehicle, and responsive derivative fields.
- `server/models/image.model.js` - reusable embedded image schema for News/Report hero and inline images.

## Services

- `server/services/contentSeo.service.js` - normalizes content SEO payloads, legacy SEO objects, publication fields, and reading time.
- `server/services/imageSeo.service.js` - generates SEO filenames, alt text, captions, keywords, responsive image plans, WebP/AVIF/JPG derivatives, compression, and checksums.
- `server/services/cloudinary.service.js` - builds Cloudinary tags, context, structured metadata, upload options, metadata sync, upload middleware, and webhook verification.
- `server/services/imageMetadata.service.js` - extracts and embeds EXIF, IPTC, and XMP metadata through ExifTool, ExifReader, and Sharp.
- `server/services/schemaOrg.service.js` - builds Article, NewsArticle, Report, ImageObject, BreadcrumbList, and Organization JSON-LD.
- `server/services/sitemap.service.js` - builds sitemap XML, image sitemap XML, news sitemap XML, sitemap indexes, robots.txt, RSS, and Atom feeds.
- `server/services/indexing.service.js` - submits URLs to IndexNow/Bing, exposes DuckDuckGo via Bing ingestion, and supports optional Google, Yandex, and Baidu hooks.

## Controllers and Routes

- `server/controllers/newsController.js` + `server/routes/newsRoutes.js` - News CRUD/public delivery with SEO payload normalization.
- `server/controllers/reportController.js` + `server/routes/reportRoutes.js` - Report CRUD/public delivery with SEO payload normalization.
- `server/controllers/seoImage.controller.js` + `server/routes/seoImage.routes.js` - SEO image CRUD, Cloudinary upload, metadata sync, schema generation, and webhook callback.
- `server/controllers/discovery.controller.js` + `server/routes/discovery.routes.js` - public robots, sitemaps, RSS, Atom, and discovery submission endpoints.
- `server/controllers/indexing.controller.js` + `server/routes/indexing.routes.js` - `POST /api/indexnow/submit` search-engine discovery API.

## Middleware and Integration

- `server/server.js` captures raw JSON bodies for Cloudinary webhook signature verification.
- Existing auth middleware protects the editorial/admin content routes; public discovery endpoints remain crawlable.
- Cloudinary integration sends tags, context, and structured metadata on upload, update, and manual sync.

## CLI Scripts

- `server/scripts/embed-metadata.js` - extract or embed EXIF/IPTC/XMP metadata.
- `server/scripts/sync-metadata.js` - sync extracted image metadata and Cloudinary metadata.
- `server/scripts/optimize-image.js` - generate optimized responsive WebP/AVIF/JPG derivatives.
- `server/scripts/generate-sitemap.js` and `scripts/generate-sitemap.js` - generate `sitemap.xml`, `image-sitemap.xml`, `news-sitemap.xml`, `sitemap-index.xml`, `robots.txt`, RSS, and Atom files.

## Tests

Jest tests live in `tests/jest` and cover:

- SEO field and canonical URL validation.
- Cloudinary context, structured metadata, and tag generation.
- EXIF/IPTC/XMP mapping and embedding.
- Sitemap and Schema.org JSON-LD generation.
- Image filename generation and Sharp optimization.
- Indexing API validation with Supertest.
