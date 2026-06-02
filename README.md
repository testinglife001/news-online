# News Online MERN SEO Implementation

This project is an existing MERN-style news CMS with a CommonJS Express backend and a Vite React frontend. The advanced SEO prompt is being integrated into the current structure instead of replacing it with a new Next.js scaffold.

## MERN Advanced SEO CMS Prompt Alignment

The newer MERN Advanced SEO CMS prompt is being applied as an incremental alignment over the existing production app. The backend currently remains CommonJS to avoid breaking the established server, tests, and route graph; prompt-named files are added as compatibility adapters where equivalent implementation already exists.

### Prompt Phase 1: Project Scaffold

Added prompt-compatible scaffold files while preserving existing implementation:

- Backend config/model/controller/route aliases such as `server/config/db.js`, `server/models/Article.model.js`, `server/routes/article.routes.js`, and `server/routes/image.routes.js`.
- Prompt-named services `server/services/schemaBuilder.service.js` and `server/services/sitemapGenerator.service.js`.
- Prompt middleware directory `server/middleware` with upload and SEO middleware adapters.
- Prompt utilities `server/utils/slugify.js`, `server/utils/seoFilename.js`, and `server/utils/imageOptimizer.js`.
- Vite client scaffold components/pages/hooks/utils including `SEOHead.jsx`, `ArticleForm.jsx`, `ImageUploader.jsx`, `SchemaPreview.jsx`, `SitemapStatus.jsx`, `useSEO.js`, and `useImageUpload.js`.
- Server package script aliases for `embed-metadata`, `sync-metadata`, and `generate-sitemap`.

### Prompt Phase 2: Environment Variables

Environment examples are aligned with the MERN Advanced SEO CMS prompt while preserving existing project aliases.

Backend prompt keys in `server/.env.example`:

- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `SITE_URL`, `SITE_NAME`
- `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `BAIDU_SITE_VERIFICATION`, `YANDEX_SITE_VERIFICATION`
- `GOOGLE_ANALYTICS_ID`
- `INDEXNOW_KEY`

Compatibility aliases remain supported:

- `CLOUDINARY_NAME`, `CLOUDINARY_KEY`, `CLOUDINARY_SECRET`
- `BASE_URL`, `PUBLIC_BASE_URL`
- `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_BASE_URL`
- `VITE_SITE_URL`, `VITE_API_URL`

Run `npm run check:env` to verify prompt env placeholders and alias readers.

### Prompt Phase 3: Mongoose Models

The Mongoose models are aligned with the prompt field groups while preserving existing database compatibility.

- `server/models/article.model.js` remains the Article discriminator over the existing `Content` model.
- Article fields now expose prompt camelCase paths such as `pageTitle`, `seoSlug`, `shortSummary`, `contentHtml`, `plainText`, `readingTime`, robots fields, discovery fields, FAQ/entity fields, heading structure, and social sharing fields.
- Article validation auto-generates `slug`, `seoSlug`, `readingTime`, and `lastModified`.
- `server/models/seoImage.model.js` has been restored as a full SEO image schema with prompt fields and existing snake_case aliases used by controllers.
- `server/models/SiteSetting.js` now includes prompt fields for verification, analytics, IndexNow, organization, robots, RSS, and Atom settings.
- `tests/jest/prompt-phase3-models.test.js` validates model field parity and defaults.

Run:

```bash
npm run check:models
```

### Prompt Phase 4: Services

Prompt-named service classes now wrap the existing production service layer:

- `ImageMetadataService` supports `extractMetadata`, structured EXIF/IPTC/XMP extraction, `embedMetadata`, `generateSeoMetadata`, `optimizeImage`, and `close`.
- `CloudinaryService` exposes `uploadImage`, `updateMetadata`, and `generateTransformations`.
- `SchemaBuilderService` exposes Article, ImageObject, Breadcrumb, FAQ, and Organization JSON-LD builders.
- `SitemapGeneratorService` exposes XML, image, news sitemap, robots, RSS, and Atom builders.
- `IndexNowService` exposes `submitUrl` while preserving the existing `submitIndexNow` helpers.

Run:

```bash
npm run check:services
```

### Prompt Phase 5: Routes & Controllers

Prompt API routes are wired onto the existing Express app while preserving older endpoints:

- `/api/articles` maps to `server/routes/article.routes.js` and uses the Article discriminator directly.
- `/api/images` maps to `server/routes/image.routes.js` and uses the existing SEO image controller.
- Root discovery endpoints remain available through existing discovery routes and the prompt-compatible `server/routes/sitemap.routes.js`.
- `/api/images/:id/embed-metadata` now maps to a real `embedImageMetadata` controller that generates SEO metadata and calls the image metadata service for local image files.
- `/api/images/:id/sync-cloudinary` maps to Cloudinary metadata sync.

Run:

```bash
npm run check:routes
```

### Prompt Phase 6: Image Optimization

Sharp image optimization is aligned with the prompt:

- `server/middleware/upload.middleware.js` uses multer disk storage at `server/uploads/temp`.
- Accepted MIME types: JPEG, PNG, WebP, AVIF, GIF, and TIFF.
- Default max upload size is 20MB via `MAX_IMAGE_UPLOAD_BYTES`, with `MAX_UPLOAD_BYTES` still supported as an env override.
- `server/utils/imageOptimizer.js` exports `optimizeImage(inputPath, outputDir, filename)`.
- Default output files are `original.jpg`, `original.webp`, `original.avif`, `thumbnail.webp`, and `og-image.jpg`.
- Returned metadata includes path, format, width, height, and file size for every generated image.

Run:

```bash
npm run check:images
```

### Prompt Phase 7: SEO Filename Generator

SEO filename generation is aligned with the prompt:

- `server/utils/seoFilename.js` exports `generateSeoFilename(data)`.
- Vehicle fields take priority: `vehicleMake`, `vehicleModel`, `vehicleYear`, `vehicleColor`, `city`.
- Existing snake_case fields are also supported: `vehicle_make`, `vehicle_model`, `vehicle_year`, `vehicle_color`.
- Fallback uses `title`, `keywords[0]`, and `country`.
- Output is lowercase, hyphenated, stripped of special characters, capped at 80 characters before `.jpg`.
- `ImageMetadataService.generateSeoFilename()` delegates to the same logic.

Example:

```text
toyota-corolla-cross-2026-red-dhaka.jpg
```

Run:

```bash
npm run check:filenames
```

## Phase 1: Backend Packages

Installed backend SEO/runtime packages in `server/package.json`:

- `compression`, `morgan`
- `sitemap`, `rss`, `fast-xml-parser`
- `html-to-text`, `reading-time`, `sanitize-html`, `slugify`
- `axios`, `node-fetch`
- `express-validator`, `joi`
- `winston`, `winston-daily-rotate-file`
- `bull`, `ioredis`
- `piexifjs`, `@cloudinary/url-gen`, plus the existing `sharp`, `exiftool-vendored`, `exifreader`, and `cloudinary`

The prompt requested `@cloudinary/url-gen@1.16.2`, but npm does not publish that version. This project uses `@cloudinary/url-gen@1.22.0`.

## Phase 2: SEO Models

The active Mongoose layer is in:

- `server/models/content.model.js`
- `server/models/seoContentBase.schema.js`
- `server/models/seoContentFields.js`
- `server/models/seoImage.model.js`

Content documents now support advanced SEO fields for core content, geo/localization, robots, Schema.org, Open Graph, Twitter cards, sitemap discovery, internal/external linking, FAQ, and entity data. The model auto-generates slugs from titles, syncs camelCase and snake_case SEO aliases, extracts plain text from HTML, calculates `reading_time`, and validates canonical URLs as absolute HTTPS URLs.

Image documents now support prompt-compatible file fields, responsive format URLs, dimensions, checksums, Cloudinary aliases, social metadata, discovery controls, EXIF/IPTC/XMP raw fields, and camera metadata. The model syncs `public_id`/`secure_url` with existing Cloudinary field names and requires/fills `alt_text`.

## Phase 3: EXIF/IPTC/XMP Pipeline

The image metadata pipeline is implemented in `server/services/imageMetadata.service.js`.

It exposes:

- `extractMetadata(imagePath)` returning normalized `exif`, `iptc`, `xmp`, `raw`, and generated SEO metadata.
- `extractEXIFFields(tags)`, `extractIPTCFields(tags)`, and `extractXMPFields(tags)` field mappers.
- `buildExifToolTags(metadata)` for MongoDB image fields to ExifTool tag names.
- `embedMetadata(imagePath, metadata, outputPath)` using ExifTool. If no `outputPath` is passed, it writes to a `*.metadata.ext` copy and leaves the original untouched.
- `generateSeoFilename(data, ext)` for descriptive image filenames.
- `optimizeImage(inputPath, outputDir, basename)` for WebP, AVIF, thumbnail JPG, and large JPG derivatives.

## Phase 4: Cloudinary SEO Sync

The Cloudinary SEO upload layer is implemented in `server/services/cloudinarySeo.service.js` and re-exported from `server/services/cloudinary.service.js`.

It exposes:

- `uploadWithSeoMetadata(filePath, imageDoc)` for Cloudinary upload with SEO `tags`, `context`, structured `metadata`, deterministic `public_id`, `display_name`, and `quality=auto/fetch_format=auto`.
- `syncMetadataToCloudinary(publicId, imageDoc)` for post-save metadata sync.
- `buildSeoUploadPayload(imageDoc)` for testing or previewing the Cloudinary payload without uploading.

Existing upload and sync helpers now include category, vehicle fields, city/country/language, custom tags, AI tags, alt text, captions, copyright, focus keyword, and canonical URL metadata.

## Phase 5: Schema.org JSON-LD

Schema.org builders are implemented in `server/services/schemaOrg.service.js` and re-exported from `server/services/schema.service.js`.

Available builders:

- `buildArticleSchema(content, site)` for `Article`, `NewsArticle`, `BlogPosting`, and related article-like documents.
- `buildImageObjectSchema(image)` for image JSON-LD with URL, thumbnail, dimensions, license, copyright, and geo fields.
- `buildBreadcrumbSchema(items, site)` for breadcrumb JSON-LD.
- `buildFAQSchema(faqs)` for `FAQPage`.
- `buildOrganizationSchema(org)` and `buildPersonSchema(author)`.
- `buildSchemaGraph(schemas)` for combining Article plus FAQ into one JSON-LD object.

The SEO content schema endpoint now stores a JSON-LD graph when `faq_content` exists.

## Phase 6: Sitemaps, Feeds, Robots

Discovery endpoints are live at the domain root through `server/routes/discovery.routes.js`:

- `/sitemap.xml`
- `/image-sitemap.xml`
- `/news-sitemap.xml`
- `/content-sitemap.xml`
- `/sitemap-index.xml`
- `/rss.xml`
- `/atom.xml`
- `/robots.txt`

The same read-only endpoints are also available under `/api/seo/*` through `server/routes/seo.routes.js` for API clients. `robots.txt` disallows `/admin`, allows the rest of the site, and lists all sitemap URLs.

The generation script `server/scripts/generate-sitemap.js` can write static sitemap files into `server/public` or a configured output directory.

## Phase 7: IndexNow Auto-Submission

IndexNow support is implemented in `server/services/indexNow.service.js` and used by `server/services/indexing.service.js`.

It exposes:

- `buildIndexNowPayload(urls, options)` for host/key/keyLocation payload generation.
- `submitIndexNow(urls, options)` which POSTs to `https://api.indexnow.org/indexnow` and `https://www.bing.com/indexnow`.
- `submitPublishedResource(resource)` for background submission after article/image publication when `indexnow_submit` is enabled and a canonical/landing URL exists.

Routes:

- `POST /api/indexnow` or `/api/indexnow/submit` submits URLs.
- `GET /api/indexnow/status` checks whether host/key/keyLocation are configured without submitting.

Set `INDEXNOW_HOST`, `INDEXNOW_KEY`, and `INDEXNOW_KEY_LOCATION` in `server/.env`. The key file must be publicly reachable at the configured key location.

## Phase 8: Frontend SEO Head and Forms

This project uses Vite React with React Router, not Next.js. Phase 8 is adapted through `client/src/components/seo/SeoHead.jsx` instead of Next.js `generateMetadata()`.

Frontend SEO support includes:

- Public article pages write `title`, `description`, `keywords`, `robots`, canonical URL, Open Graph tags, Twitter card tags, geo meta tags, and JSON-LD into `document.head`.
- `JsonLd` and `SeoHead` helpers are available for other public pages.
- Public article images render SEO-aware alt text from `alt_text`, legacy `alt`, or the article title.
- News/report forms use the existing Jodit editor with EditorJS fallback.
- The shared content form now includes SEO title, meta description, focus/semantic keywords, canonical URL, robots controls, sitemap controls, IndexNow submit flag, Schema.org type, FAQ fields, OG fields, Twitter fields, and geo fields.

For full server-rendered SEO at first byte, this Vite SPA would still need SSR/prerendering or the public frontend should be moved to a server-rendered framework. The backend discovery endpoints and JSON-LD are ready for that.

## Phase 9: SEO Integration QA

SEO integration contract tests live in `tests/jest/seo-phase-contracts.test.js`.

They verify:

- Content and image Mongoose SEO defaults.
- EXIF/IPTC/XMP helper mappings.
- Cloudinary SEO upload payloads.
- Schema.org Article/Image/FAQ graph output.
- XML sitemap, image sitemap, news sitemap, and robots.txt builders.
- IndexNow payload host/key/keyLocation generation.

Run:

```bash
npm run test:jest -- tests/jest/seo-phase-contracts.test.js
```

## Phase 10: SEO Production Readiness

SEO production readiness checks live in `scripts/check-seo-production-readiness.js`.

They verify:

- Required SEO model, service, route, frontend, and test files exist.
- Discovery routes for robots, sitemaps, RSS, and Atom are mounted.
- Required SEO service exports are available.
- `.env.example` contains the deployment placeholders for public URLs, IndexNow, and Redis.
- Root `package.json` includes `check:seo`, and deployment checks include SEO readiness.

Run:

```bash
npm run check:seo
npm run check:backend
npm run test:jest
npm run build:client
```

## Phase 11: Server-Rendered Public SEO

The repository includes a separate Next.js public frontend in `public-news`. Phase 11 adds first-byte SEO detail pages there, so crawlers can receive metadata and JSON-LD from server-rendered HTML instead of waiting for Vite SPA hydration.

Added:

- `public-news/lib/seo.js` for Next metadata generation from article/news/report documents.
- `public-news/components/StoryPage.jsx` for server-rendered story detail output.
- `public-news/app/news/[slug]/page.jsx`
- `public-news/app/reports/[slug]/page.jsx`
- `public-news/app/contents/[slug]/page.jsx`

Each detail route implements:

- `generateMetadata()` for title, description, keywords, robots, canonical, Open Graph, Twitter, and geo metadata.
- `generateStaticParams()` from the existing backend list endpoints.
- JSON-LD Article/NewsArticle/Report, Breadcrumb, and ImageObject graph output.
- SEO-aware image alt text.

Run:

```bash
npm run build:public-news
npm run check:seo
```

## Phase 12: Production SEO Deployment & Search Engine Submission

Phase 12 adds deployment-facing SEO checks and IndexNow submission tooling.

Production environment values:

- Backend: set `BASE_URL`, `PUBLIC_BASE_URL`, `SITE_URL`, `INDEXNOW_HOST`, `INDEXNOW_KEY`, and `INDEXNOW_KEY_LOCATION` to the live HTTPS public domain.
- Public Next app: set `NEXT_PUBLIC_SITE_URL` to the live HTTPS public domain and `NEXT_PUBLIC_API_BASE_URL` to the live backend API.
- Admin/client app: set its API and public-site URLs to deployed HTTPS URLs.

Live SEO audit:

```bash
npm run audit:seo:live -- --base-url https://your-domain.com
npm run audit:seo:live -- --base-url https://your-domain.com --paths /,/news,/reports,/contents,/sitemap.xml,/feed.xml,/robots.txt
```

The audit checks HTTPS deployment, `robots.txt`, `sitemap.xml`, feed XML, canonical tags, meta descriptions, Open Graph, Twitter cards, JSON-LD, and image `alt` text.

IndexNow submission:

```bash
npm run submit:indexnow -- --url https://your-domain.com/news/example-slug
npm run submit:indexnow -- --base-url https://your-domain.com --sitemap https://your-domain.com/sitemap.xml
npm run submit:indexnow -- --url https://your-domain.com --dry-run
```

Search engine submission checklist:

- Verify `https://your-domain.com/robots.txt` lists `Sitemap: https://your-domain.com/sitemap.xml`.
- Verify `https://your-domain.com/sitemap.xml`, `image-sitemap.xml`, `news-sitemap.xml`, `feed.xml` or `rss.xml` return HTTP 200.
- Submit the domain and sitemap in Google Search Console.
- Submit the domain and sitemap in Bing Webmaster Tools.
- Place the IndexNow key file at the configured `INDEXNOW_KEY_LOCATION`.
- Run `npm run submit:indexnow` after production publish or migration.
- Run `npm run audit:seo:live` after every deployment.

## Phase 13: Production Observability & SEO Monitoring

Phase 13 adds ongoing SEO health monitoring after deployment.

Added:

- `server/services/seoMonitoring.service.js` runs the live SEO audit and stores recent audit history.
- `server/controllers/seoHealth.controller.js` exposes SEO health data for admin dashboards.
- `server/utils/seoMonitorScheduler.js` can run recurring audits when enabled.
- `scripts/audit-live-seo.js` now uses the same monitoring service as the backend API.

API endpoints:

- `GET /api/seo/health` returns the latest SEO health summary.
- `GET /api/seo/health/history` returns recent audit snapshots. Requires admin auth.
- `POST /api/seo/health/run` runs a fresh audit. Requires admin auth.

Production monitor configuration:

```env
SEO_AUDIT_BASE_URL=https://your-domain.com
SEO_AUDIT_TIMEOUT_MS=10000
SEO_MONITOR_ENABLED=true
SEO_MONITOR_INTERVAL_MS=21600000
SEO_MONITOR_PATHS=/,/news,/reports,/contents,/sitemap.xml,/feed.xml,/robots.txt
SEO_MONITOR_HISTORY_LIMIT=20
```

Run manually:

```bash
npm run audit:seo:live -- --base-url https://your-domain.com
```

The monitor stores recent audit results in `server/data/seo-audit-history.json` by default. Keep this file out of source control for production deployments.

## Phase 14: SEO Admin Dashboard Integration

Phase 14 exposes SEO monitoring inside the public admin dashboard at `/admin/seo`.

Added dashboard panels:

- SEO Health summary from `GET /api/seo/health`.
- Latest audit failures with timestamps and duration.
- Manual `Run SEO Audit` action using `POST /api/seo/health/run`.
- Audit History from `GET /api/seo/health/history`.
- IndexNow configuration status from `GET /api/indexnow/status`.
- Quick crawler links for `robots.txt`, `sitemap.xml`, `feed.xml`, news, and reports.

Admin workflow:

1. Sign in to the public admin area.
2. Open `/admin/seo`.
3. Confirm IndexNow is configured.
4. Open the crawler URLs and verify they return live crawlable documents.
5. Run a fresh SEO audit after deployment.
6. Review failures and fix canonical, metadata, JSON-LD, sitemap, feed, or image alt issues before search engine submission.

## Phase 15: Search Console & Webmaster Verification

Phase 15 adds env-driven webmaster verification for search engines and discovery platforms.

Supported verification tags:

- Google Search Console: `google-site-verification`
- Bing Webmaster Tools: `msvalidate.01`
- Yandex Webmaster: `yandex-verification`
- Baidu Webmaster: `baidu-site-verification`
- Pinterest: `p:domain_verify`

Public Next.js env values:

```env
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION_FILE=google-site-verification-example.html
NEXT_PUBLIC_BING_SITE_VERIFICATION=
NEXT_PUBLIC_YANDEX_VERIFICATION=
NEXT_PUBLIC_YANDEX_VERIFICATION_FILE=yandex_example.html
NEXT_PUBLIC_BAIDU_SITE_VERIFICATION=
NEXT_PUBLIC_PINTEREST_DOMAIN_VERIFY=
```

What Phase 15 adds:

- Verification meta tags in `public-news/app/layout.jsx`.
- File-based verification route in `public-news/app/[verification]/route.js`.
- Shared verification config in `public-news/lib/webmasterVerification.js`.
- Admin visibility in `/admin/seo` under `Webmaster Verification`.

Verification workflow:

1. Add verification tokens from each platform to the public Next.js production environment.
2. Redeploy the public Next.js app.
3. Open `/admin/seo` and confirm the verification panel shows configured providers.
4. For Google/Yandex file verification, open the configured `/*.html` URL.
5. For Bing file verification, open `/BingSiteAuth.xml`.
6. Submit and verify the domain in Google Search Console, Bing Webmaster Tools, Yandex Webmaster, Baidu Webmaster, and Pinterest.
7. Submit `https://your-domain.com/sitemap.xml` in Google and Bing after verification.

## Prompt Phase 9: Sitemap Routes Express Runtime Validation

Prompt Phase 9 validates the live Express discovery routes for search crawlers.

Runtime endpoints:

- `GET /sitemap.xml`
- `GET /image-sitemap.xml`
- `GET /news-sitemap.xml`
- `GET /robots.txt`
- Prompt aliases under `GET /api/sitemap/*.xml`

Behavior now enforced:

- XML routes return `Content-Type: application/xml; charset=utf-8`.
- `robots.txt` returns `Content-Type: text/plain; charset=utf-8`.
- Discovery responses include `Cache-Control: public, max-age=3600`.
- Standard sitemap queries published, indexable news, reports, and generic content from MongoDB.
- Image sitemap queries standalone `SEOImage` records plus embedded article/report images.
- News sitemap queries recent published news with Google News namespace metadata.

Validation command:

```bash
npm run check:sitemaps
```

## Prompt Phase 10: Social Automation & Publishing Foundation

Prompt Phase 10 adds the foundation for Facebook and YouTube automation without enabling unsafe live posting by default.

Backend additions:

- Social account records for Facebook pages and YouTube channels.
- Social post records for generated captions, media URLs, approval state, schedule time, and platform status.
- Publish job records for queued, running, succeeded, failed, and dry-run publishing attempts.
- Generated social asset records for captions, image prompts, video scripts, voiceover scripts, and thumbnail plans.
- Provider services for Facebook Graph API and YouTube upload readiness checks.

API routes:

- `GET /api/social/status`
- `GET /api/social/accounts`
- `POST /api/social/accounts`
- `GET /api/social/posts`
- `POST /api/social/drafts`
- `PATCH /api/social/posts/:id`
- `POST /api/social/posts/:id/schedule`
- `GET /api/social/jobs`
- `POST /api/social/jobs/:id/run`
- `GET /api/social/assets`

Admin route:

- `/admin/social-automation`

Production guardrails:

- `SOCIAL_PUBLISH_DRY_RUN=true` keeps publishing in dry-run mode.
- `SOCIAL_REVIEW_REQUIRED=true` keeps generated content reviewable before posting.
- Facebook posting requires `FACEBOOK_PAGE_ID` and `FACEBOOK_PAGE_ACCESS_TOKEN`.
- YouTube posting requires Google OAuth values and should run through a dedicated upload worker with local video file access.
- AI presenters and faceless news assets should be disclosed and fact-checked before publishing.

Validation command:

```bash
npm run check:social
```

## Prompt Phase 11: AI News Studio & Faceless Presenter Pipeline

Prompt Phase 11 adds an AI-assisted newsroom package generator for faceless videos, shorts, reels, voiceovers, and AI presenter-led briefs.

Backend additions:

- `AiPresenterProfile` stores reusable fictional presenter identity, voice settings, avatar prompt, visual style, disclosure text, and safe-use policy.
- `AiNewsStudioProject` stores generated hook, caption, hashtags, voiceover script, image prompt, thumbnail prompt, timed scenes, render plan, review state, and output URLs.
- `aiNewsStudio.service.js` generates local-template scripts, scenes, prompts, and render plans without requiring paid AI keys.

API routes:

- `GET /api/ai-studio/status`
- `GET /api/ai-studio/presenters`
- `POST /api/ai-studio/presenters`
- `POST /api/ai-studio/presenters/default`
- `GET /api/ai-studio/projects`
- `POST /api/ai-studio/projects/generate`
- `PATCH /api/ai-studio/projects/:id`
- `POST /api/ai-studio/projects/:id/queue-render`

Admin route:

- `/admin/ai-news-studio`

Workflow:

1. Seed or create a fictional AI presenter profile.
2. Enter a Content, News, or Report document ID.
3. Generate a short, reel, YouTube, image-post, or voiceover package.
4. Review voiceover, scenes, image prompts, thumbnail prompt, disclosure, and render plan.
5. Queue the render plan for a future FFmpeg or Remotion worker.
6. Send approved output into Phase 10 social scheduling.

Safety defaults:

- Real-person likeness is disabled on presenter profiles by default.
- AI disclosure and editorial approval are required by default.
- The first implementation generates prompts and scripts only; it does not fabricate facts or auto-publish.

Validation command:

```bash
npm run check:ai-studio
```

## Prompt Phase 12: Render Worker & Media Generation Pipeline

Prompt Phase 12 adds a render job layer that turns AI News Studio storyboards into local media artifacts.

Backend additions:

- `AiRenderJob` tracks queued, running, succeeded, failed, and cancelled render work.
- `aiRenderWorker.service.js` writes deterministic local output artifacts under `server/uploads/rendered`.
- `/api/ai-render` exposes render job list, detail, queue, and run endpoints.
- The existing `/api/ai-studio/projects/:id/queue-render` route now creates a real render job.

Generated local artifacts:

- `manifest.json` with project, scene, timing, disclosure, and output metadata.
- `storyboard.json` with ordered scene data.
- `transcript.txt` for the full voiceover.
- `captions.srt` for timed captions.
- `thumbnail.svg` for a rights-safe local thumbnail placeholder.
- FFmpeg command plan for the next live video-rendering phase.

API routes:

- `GET /api/ai-render/jobs`
- `GET /api/ai-render/jobs/:id`
- `POST /api/ai-render/jobs`
- `POST /api/ai-render/jobs/:id/run`

Admin workflow:

1. Open `/admin/ai-news-studio`.
2. Generate a project from Content, News, or Report.
3. Queue the render plan.
4. Run the local artifact job.
5. Open generated outputs from the Render Jobs table.

Validation command:

```bash
npm run check:render
```

## Prompt Phase 13: FFmpeg Video Composer

Prompt Phase 13 adds an FFmpeg-backed MP4 composer on top of the Phase 12 render worker.

Backend additions:

- `aiFfmpegComposer.service.js` detects FFmpeg and builds guarded FFmpeg commands.
- Render jobs using `engine: "ffmpeg"` now generate `final-video.mp4`.
- The composer creates a silent MP4 in the project aspect ratio using scene timing from the AI News Studio project.
- The generated video is stored with other render outputs under `server/uploads/rendered`.

Admin workflow:

1. Open `/admin/ai-news-studio`.
2. Generate an AI News Studio project.
3. Set `Render Engine` to `FFmpeg MP4`.
4. Queue the render plan.
5. Run the render job.
6. Open the generated `video` output link.

Environment:

```env
AI_RENDER_ENGINE=local-artifact
AI_RENDER_COMPOSE_VIDEO=false
AI_RENDER_FFMPEG_TIMEOUT_MS=120000
FFMPEG_PATH=ffmpeg
```

Validation command:

```bash
npm run check:ffmpeg-composer
```

## Prompt Phase 14: Captioned Scene Composer & Voiceover Audio Pipeline

Prompt Phase 14 upgrades the FFmpeg render path from a flat silent MP4 to scene-based media.

Backend additions:

- Scene clip generation with FFmpeg `drawtext` overlays for scene title, narration, lower-third, and scene number.
- Captioned scene video composition by rendering each scene clip and concatenating them into `captioned-scenes.mp4`.
- Placeholder voiceover audio generation as `voiceover-placeholder.wav`.
- Render jobs now save both `audio` and captioned `video` outputs when using the `ffmpeg` engine.

Output behavior:

- `local-artifact` jobs still create manifest, storyboard, transcript, SRT captions, and SVG thumbnail only.
- `ffmpeg` jobs create the Phase 12 artifacts plus `voiceover-placeholder.wav` and `captioned-scenes.mp4`.
- `AI_RENDER_CAPTIONED_SCENES=false` falls back to the simpler Phase 13 MP4 composer.

Environment:

```env
AI_RENDER_CAPTIONED_SCENES=true
AI_RENDER_PLACEHOLDER_VOICEOVER=true
AI_RENDER_FFMPEG_TIMEOUT_MS=120000
FFMPEG_PATH=ffmpeg
```

Validation command:

```bash
npm run check:caption-voiceover
```

## Prompt Phase 15: Real TTS Provider Adapter & Audio Replacement

Prompt Phase 15 replaces the fixed placeholder audio path with a provider adapter that can generate a real voiceover and mux it into the captioned FFmpeg video.

Backend additions:

- `aiTtsProvider.service.js` selects a TTS provider and writes the voiceover asset into the render output directory.
- Supported provider modes are `placeholder`, `file`, `edge-tts`, and `piper`.
- `placeholder` remains the default and uses the existing FFmpeg silent audio fallback.
- `file` copies a pre-generated local audio file into the render output.
- `edge-tts` and `piper` run local CLI commands when installed on the server.
- `aiFfmpegComposer.service.js` now exports `muxVideoWithAudio()` to create `captioned-scenes-with-voiceover.mp4`.
- Render outputs now store provider, command, and metadata fields for auditability.

Environment:

```env
AI_TTS_PROVIDER=placeholder
AI_TTS_COMMAND_TIMEOUT_MS=120000
AI_TTS_FALLBACK_TO_PLACEHOLDER=true
AI_TTS_SOURCE_FILE=
EDGE_TTS_COMMAND=edge-tts
EDGE_TTS_VOICE=en-US-AriaNeural
PIPER_COMMAND=piper
PIPER_MODEL_PATH=
PIPER_CONFIG_PATH=
AI_RENDER_MUX_TTS_AUDIO=true
```

Production workflow:

1. Keep `AI_TTS_PROVIDER=placeholder` for local smoke tests.
2. Use `AI_TTS_PROVIDER=file` to test muxing with an approved voiceover file.
3. Use `AI_TTS_PROVIDER=edge-tts` or `AI_TTS_PROVIDER=piper` only after installing the relevant CLI and model files on the render worker host.
4. Keep `AI_TTS_FALLBACK_TO_PLACEHOLDER=true` during rollout so failed TTS jobs still produce reviewable render output.
5. Set `AI_TTS_FALLBACK_TO_PLACEHOLDER=false` only when missing real audio should fail the render job.

Validation command:

```bash
npm run check:tts
```

## Prompt Phase 16: TTS Render Runtime Validation & Provider Smoke Tests

Prompt Phase 16 adds an executable runtime smoke test for the Phase 15 audio replacement path.

Validation behavior:

- Confirms FFmpeg is available before media runtime checks.
- Generates placeholder audio through the TTS adapter.
- Reuses that generated audio through `AI_TTS_PROVIDER=file` to validate replacement audio handling.
- Builds a captioned scene video through the FFmpeg composer.
- Muxes the file-provider voiceover into `captioned-scenes-with-voiceover.mp4`.
- Uses ffprobe, or FFmpeg probing as a fallback, to verify the muxed MP4 contains an audio stream.
- Confirms render job outputs can store provider, command, and metadata fields.

Run:

```bash
npm run check:tts-runtime
```

Provider rollout steps:

1. Run `npm run check:tts-runtime` with the default placeholder/file smoke path.
2. Set `AI_TTS_PROVIDER=file` and `AI_TTS_SOURCE_FILE` to an approved production voiceover file for manual render validation.
3. Install and configure `edge-tts` or `piper` on the render worker host.
4. Set `AI_TTS_PROVIDER=edge-tts` or `AI_TTS_PROVIDER=piper`.
5. Queue and run one FFmpeg render job, then confirm the output video contains the expected narration.

## Prompt Phase 17: Social Video Publishing Queue Integration

Prompt Phase 17 connects rendered AI News Studio videos to the Facebook/YouTube social publishing queue.

Backend additions:

- `socialVideoQueue.service.js` loads a succeeded `AiRenderJob`, selects its rendered video output, creates social video assets, creates platform draft posts, and optionally creates publish jobs.
- `SocialPost` now stores `renderJob` and `studioProject` references for traceability.
- `GeneratedSocialAsset` now supports `kind: "video"` for rendered MP4 outputs.
- `POST /api/social/render-jobs/:id/video-drafts` creates reviewable social drafts from a render job.

API example:

```http
POST /api/social/render-jobs/RENDER_JOB_ID/video-drafts
Content-Type: application/json

{
  "platforms": ["facebook", "youtube"],
  "scheduledFor": "2026-06-03T10:00:00.000Z",
  "createPublishJobs": true,
  "dryRun": true,
  "linkUrl": "https://yourdomain.com/news/story-slug"
}
```

Output behavior:

- Facebook drafts use `format: "reel"` for vertical projects and `format: "video"` otherwise.
- YouTube drafts use `format: "short"` for vertical/short projects and `format: "video"` otherwise.
- Draft caption text comes from the AI News Studio project headline, caption/summary, disclosure, and hashtags.
- Publish jobs default to dry-run mode, preserving the Phase 10 safety guardrails.

Workflow:

1. Generate an AI News Studio project.
2. Queue and run an FFmpeg render job.
3. Confirm the render job status is `succeeded`.
4. Call `POST /api/social/render-jobs/:id/video-drafts`.
5. Review generated social drafts and media URLs.
6. Schedule or run publish jobs through the existing social automation endpoints.

Validation command:

```bash
npm run check:social-video-queue
```

## Prompt Phase 18: Social Publisher Runtime Validation & Dry-Run Video Publish Tests

Prompt Phase 18 validates the social publishing path before any live Facebook or YouTube posting is enabled.

Backend additions:

- `socialPublishValidation.service.js` validates platform payload requirements, media URLs, title limits, and editorial approval state.
- Publish jobs call `assertSocialPostPublishReady()` before provider execution.
- `GET /api/social/posts/:id/publish-preview` returns a dry-run preview with validation errors and warnings.
- Facebook video/reel posts now build Graph API `/videos` payloads using `file_url`.
- YouTube dry-run payloads expose title, description, tags, privacy status, and media URL.

Guardrails:

- `SOCIAL_REVIEW_REQUIRED=true` blocks live publish unless `approval.status` is `approved`.
- `SOCIAL_PUBLISH_DRY_RUN=true` blocks live provider calls globally.
- Dry-run mode can show approval warnings without blocking preview generation.
- Live media URLs must be public HTTP(S); local `/uploads/...` URLs are accepted only for dry-run validation.

Runtime validation:

```bash
npm run check:social-publish-runtime
```

This command verifies:

- Facebook reels/videos use the video endpoint and include `file_url`.
- YouTube shorts/videos include media URL and respect title length rules.
- Pending approval produces warnings in dry-run mode.
- Pending approval blocks live publishing.
- Provider dry-run returns request payloads without network publishing.
- The publish-preview route and readiness guards remain wired.

Operational workflow:

1. Create social video drafts from a succeeded render job.
2. Open the draft and run `GET /api/social/posts/:id/publish-preview`.
3. Fix validation errors, media URLs, captions, title length, or approval state.
4. Keep `SOCIAL_PUBLISH_DRY_RUN=true` until platform credentials and media hosting are verified.
5. Only set `SOCIAL_PUBLISH_DRY_RUN=false` after editorial approval and provider-specific upload testing.

## Prompt Phase 19: Live Provider Credential Readiness & Media Hosting Validation

Prompt Phase 19 adds preflight checks for live Facebook/YouTube readiness before disabling dry-run mode.

Backend additions:

- `socialCredentialPreflight.service.js` reports provider credential readiness without exposing secrets.
- `GET /api/social/preflight` returns global dry-run status, review requirements, public media base URL, and provider env readiness.
- `GET /api/social/posts/:id/preflight` validates one social post for live publishing readiness.
- Local `/uploads/...` media URLs are normalized through `SOCIAL_MEDIA_PUBLIC_BASE_URL`.
- Optional network media checks can issue HTTP HEAD requests when explicitly enabled.

Environment:

```env
SOCIAL_MEDIA_PUBLIC_BASE_URL=https://your-frontend-domain.com
SOCIAL_PREFLIGHT_CHECK_MEDIA_URLS=false
SOCIAL_PREFLIGHT_TIMEOUT_MS=10000
```

API workflow:

```http
GET /api/social/preflight
GET /api/social/posts/SOCIAL_POST_ID/preflight
GET /api/social/posts/SOCIAL_POST_ID/preflight?checkNetwork=true
```

Readiness rules:

- Credentials must be present for the target provider.
- Secrets are reported only as redacted `[set:length]` values.
- `SOCIAL_PUBLISH_DRY_RUN=true` blocks live publishing even when credentials are configured.
- Live media URLs must resolve to public HTTP(S) URLs.
- `checkNetwork=true` verifies media URL reachability with a HEAD request.
- Approval must be complete when `SOCIAL_REVIEW_REQUIRED=true`.

Validation command:

```bash
npm run check:social-preflight
```

Live publish preparation:

1. Set Facebook/YouTube credentials in the backend environment.
2. Set `SOCIAL_MEDIA_PUBLIC_BASE_URL` to the public HTTPS host that serves rendered videos.
3. Run the global preflight endpoint.
4. Run per-post preflight with `checkNetwork=true`.
5. Fix blocked reasons until `readyForLivePublish=true`.
6. Only then consider setting `SOCIAL_PUBLISH_DRY_RUN=false`.

## Prompt Phase 20: Free AI MVP Generator CLI

Phase 20 adds a provider-aware MVP command for the free-tier AI news workflow described in the implementation roadmap.

Backend additions:

- `server/services/aiNewsMvp.service.js` stores the free/open-source provider catalog for text, image, voice, avatar, and assembly steps.
- `server/scripts/generate-news.js` creates reviewable local artifacts from a headline and source URL without requiring paid API calls.
- The default path uses local templates, image prompts, placeholder/file TTS options, faceless presenter guidance, and FFmpeg assembly planning.

Generated local artifacts:

- `manifest.json` with provider choices, workflow steps, safeguards, scenes, and next actions.
- `script.txt` with a 45-60 second factual presenter script.
- `captions.srt` with timed captions.
- `prompts.json` with thumbnail, b-roll, and fictional avatar prompts.
- `codex-cli-equivalent.txt` showing the equivalent high-level command.

Command:

```bash
npm run generate:news -- --headline "HEADLINE" --source "SOURCE_URL" --output-dir "./out" --lang "bn,en" --presenter "Nira AI" --workflow "fetch->script->tts->images->avatar->assemble->queue"
```

Optional provider overrides:

```bash
npm run generate:news -- --headline "HEADLINE" --source "SOURCE_URL" --text-provider groq-llama3 --image-provider sdxl-huggingface --voice-provider elevenlabs --avatar-provider faceless
```

Environment defaults:

```env
AI_NEWS_MVP_TEXT_PROVIDER=local-template
AI_NEWS_MVP_IMAGE_PROVIDER=local-prompt
AI_NEWS_MVP_VOICE_PROVIDER=placeholder
AI_NEWS_MVP_AVATAR_PROVIDER=faceless
AI_NEWS_MVP_ASSEMBLY_PROVIDER=ffmpeg
```

Validation command:

```bash
npm run check:free-ai-mvp
```

Operational workflow:

1. Generate the local MVP package from a verified headline/source.
2. Review the script, captions, visual prompts, and AI disclosure.
3. Replace placeholder providers with approved API/local providers only when credentials or local CLIs are ready.
4. Feed approved assets into the existing AI render and social draft queue.
5. Keep review-required dry-run publishing enabled until the final video is approved.

## Prompt Phase 20: Media Hosting & Public Render Asset Delivery

This Phase 20 track makes rendered videos and audio safer for social platform fetching.

Backend additions:

- `renderAssetDelivery.service.js` centralizes public `/uploads/...` URL generation.
- Render outputs now use `AI_RENDER_PUBLIC_BASE_URL`, `SOCIAL_MEDIA_PUBLIC_BASE_URL`, `PUBLIC_BASE_URL`, or `BASE_URL` when a public base is configured.
- `/uploads` static delivery now sets media-oriented headers through `renderAssetStaticOptions()`.
- Streamable audio/video assets advertise `Accept-Ranges: bytes`.
- Rendered MP4, WebM, MOV, MP3, M4A, WAV, and OGG files get explicit MIME handling.
- `GET /api/ai-render/media-delivery` reports current upload root, public base URL, cache policy, CORS setting, and byte-range support.

Environment:

```env
AI_RENDER_PUBLIC_BASE_URL=https://your-frontend-domain.com
RENDER_ASSET_CACHE_CONTROL=public, max-age=31536000, immutable
RENDER_ASSET_MAX_AGE=365d
RENDER_ASSET_CORS_ORIGIN=*
```

Validation command:

```bash
npm run check:media-delivery
```

Deployment checks:

1. Set `AI_RENDER_PUBLIC_BASE_URL` or `SOCIAL_MEDIA_PUBLIC_BASE_URL` to the public HTTPS host serving backend uploads.
2. Open `GET /api/ai-render/media-delivery` and confirm the public base URL.
3. Open a rendered MP4 URL and verify it returns `Content-Type: video/mp4`.
4. Confirm response headers include `Accept-Ranges: bytes`.
5. Use the Phase 19 preflight endpoint with `checkNetwork=true` before live social publishing.

## Prompt Phase 21: End-to-End AI News-to-Social Dry-Run Workflow Test

This Phase 21 track validates the local automation chain from AI news package to social dry-run publishing without database writes, external AI calls, or live Facebook/YouTube publishing.

What it verifies:

- Synthetic AI News Studio package creation.
- Placeholder TTS voiceover generation.
- FFmpeg captioned scene video generation.
- Voiceover muxing into the final MP4.
- Public render media URL generation.
- Facebook and YouTube draft preview construction.
- Publish preview validation.
- Live publish preflight remains blocked by `SOCIAL_PUBLISH_DRY_RUN=true`.
- Provider dry-run payload generation without network publishing.

Validation command:

```bash
npm run check:e2e-ai-social
```

Safety behavior:

- No MongoDB documents are created.
- No Facebook or YouTube API calls are made.
- No external AI provider is called.
- Temporary render outputs are written under `server/uploads/rendered/phase-21-e2e-ai-social-check`.
- Dry-run publishing remains enabled throughout the workflow.

Use this check before live provider rollout to confirm the local render, delivery, preflight, and social payload layers still work together.

## Prompt Phase 21: Content Ingestion & Source Verification

Phase 21 adds a safe intake queue for free RSS/API headlines before they move into AI script/video generation.

Backend additions:

- `Source` now stores source name, feed URL, source type, category, language, country, trust level, default tags, fetch timestamps, and fetch stats.
- `IngestedStory` stores imported headlines separately from published `News` records.
- `ingestion.service.js` fetches RSS, Atom, JSON, and NewsAPI-style payloads, normalizes items, deduplicates by source URL and similar title, and records review status.
- `ingestionController.js` and `/api/ingestion` expose source management, ingestion runs, story review, verification, rejection, and AI MVP package generation.

Review statuses:

```text
imported -> needs_fact_check -> verified -> rejected
duplicate
```

API workflow:

```http
GET /api/ingestion/status
GET /api/ingestion/sources
POST /api/ingestion/sources
POST /api/ingestion/:sourceId/run
GET /api/ingestion/stories?status=imported
PATCH /api/ingestion/stories/:storyId/status
POST /api/ingestion/stories/:storyId/generate-package
```

Example source payload:

```json
{
  "name": "Example RSS",
  "feedUrl": "https://example.com/rss.xml",
  "type": "rss",
  "category": "politics",
  "language": "bn",
  "country": "BD",
  "trustLevel": "medium",
  "defaultTags": ["bangladesh", "news"]
}
```

Environment:

```env
INGESTION_FETCH_TIMEOUT_MS=15000
INGESTION_MAX_ITEMS_PER_SOURCE=30
INGESTION_USER_AGENT=NewsOnlineIngestion/1.0
```

Validation command:

```bash
npm run check:content-ingestion
```

Operational workflow:

1. Add trusted RSS/API sources.
2. Run ingestion for one source or all active sources.
3. Review imported and duplicate stories.
4. Move credible stories to `needs_fact_check` or `verified`.
5. Generate a Phase 20 AI news package from a reviewed story.
6. Continue through render, social draft, preflight, and manual approval.

## Prompt Phase 22: Live Social Upload Worker Foundation

This Phase 22 track adds a controlled worker boundary for platform-specific video uploads without enabling live posting by default.

Backend additions:

- `socialUploadWorker.service.js` owns video upload execution separate from controllers.
- `SocialPublishJob` now tracks upload lifecycle fields: `uploadStatus`, `uploadSessionUri`, `mediaUrl`, `uploadPayload`, and `uploadResponse`.
- Upload lifecycle states are `queued`, `uploading`, `processing`, `published`, and `failed`.
- `POST /api/social/jobs/:id/upload-run` runs the upload worker for video/reel/short jobs.
- Facebook video uploads use the existing Graph API `/videos` payload with `file_url`.
- YouTube uploads are scaffolded as resumable-upload requests and remain dry-run by default.

Environment:

```env
SOCIAL_UPLOAD_WORKER_DRY_RUN=true
SOCIAL_UPLOAD_WORKER_ENABLE_LIVE=false
SOCIAL_UPLOAD_WORKER_TIMEOUT_MS=60000
YOUTUBE_RESUMABLE_UPLOAD_URL=https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status
```

Safety behavior:

- Dry-run is enabled unless both `SOCIAL_UPLOAD_WORKER_DRY_RUN=false` and `SOCIAL_PUBLISH_DRY_RUN=false`.
- Live upload calls require `SOCIAL_UPLOAD_WORKER_ENABLE_LIVE=true`.
- YouTube live resumable upload remains scaffold-only until OAuth access-token refresh and upload streaming are implemented.
- Upload worker jobs still run preflight and publish-readiness validation.

Validation command:

```bash
npm run check:live-upload-worker
```

## Prompt Phase 23: Upload Worker Runtime Dry-Run Integration Test

This Phase 23 track verifies that the live upload worker foundation actually executes safely in dry-run mode.

Backend additions:

- `runSocialUploadJobDocument()` runs the upload worker against a job-like document, enabling runtime tests without a MongoDB connection.
- `uploadEvents` records upload lifecycle events on `SocialPublishJob`.
- Runtime dry-run checks cover both Facebook video uploads and YouTube resumable upload scaffolding.

Lifecycle verified:

- Initial job shape starts as `queued`.
- Worker transitions to `uploading`.
- Dry-run provider execution transitions to `processing`.
- Job status ends as `succeeded`.
- Post status remains `scheduled`.
- No live API calls are made.

Validation command:

```bash
npm run check:upload-worker-runtime
```

Safety checks:

- Facebook access tokens stay redacted in upload payloads.
- YouTube authorization uses a placeholder `Bearer [oauth-access-token]`.
- Upload request payloads are saved for review.
- Provider responses are dry-run only.

## Prompt Phase 24: OAuth Token Refresh Scaffold for YouTube Uploads

Phase 24 prepares YouTube live resumable uploads by adding a dedicated OAuth refresh boundary while keeping token refresh dry-run by default.

Backend additions:

- `youtubeOAuth.service.js` builds YouTube OAuth refresh-token requests.
- OAuth readiness/status reports only redacted credential state.
- Dry-run refresh returns a placeholder access token and redacted request payload.
- `socialUploadWorker.service.js` now gets YouTube upload Authorization headers from the OAuth scaffold.
- YouTube resumable upload dry-runs include OAuth metadata for review.

Environment:

```env
YOUTUBE_OAUTH_LIVE_REFRESH=false
YOUTUBE_OAUTH_TOKEN_URL=https://oauth2.googleapis.com/token
YOUTUBE_OAUTH_TIMEOUT_MS=30000
```

Safety behavior:

- Live token refresh is disabled unless `YOUTUBE_OAUTH_LIVE_REFRESH=true`.
- Dry-run upload requests use `Bearer [oauth-access-token]`.
- Client secrets and refresh tokens are never returned unredacted in review payloads.
- Upload streaming remains scaffolded separately from token refresh.

Validation command:

```bash
npm run check:youtube-oauth
```

## Prompt Phase 22: Real Provider Adapters

Phase 22 keeps the offline/local workflow as the default and adds opt-in adapters for real free-tier or open-source providers.

Backend additions:

- `aiProviderAdapters.service.js` provides provider readiness, preflight data, text adapters, image adapters, and provider-backed package generation.
- Text generation supports local templates by default and optional live Groq Llama 3 or Gemini Flash calls.
- Image generation supports local prompts by default and optional Hugging Face SDXL image generation.
- Voice synthesis now includes ElevenLabs in addition to existing placeholder, file, edge-tts, and Piper modes.
- `/api/ai-studio/providers` reports selected providers, missing credentials, local CLI availability, redacted env status, and fallback mode.
- `generate:news` accepts `--use-live-providers` to run configured live adapters.

Safe defaults:

```env
AI_PROVIDER_LIVE_CALLS=false
AI_NEWS_MVP_TEXT_PROVIDER=local-template
AI_NEWS_MVP_IMAGE_PROVIDER=local-prompt
AI_NEWS_MVP_VOICE_PROVIDER=placeholder
AI_NEWS_MVP_AVATAR_PROVIDER=faceless
AI_NEWS_MVP_ASSEMBLY_PROVIDER=ffmpeg
```

Optional live provider env:

```env
GROQ_API_KEY=
GEMINI_API_KEY=
HUGGINGFACE_API_KEY=
ELEVENLABS_API_KEY=
ELEVENLABS_VOICE_ID=
```

Provider preflight:

```http
GET /api/ai-studio/providers
GET /api/ai-studio/providers?text=groq-llama3&image=sdxl-huggingface&voice=elevenlabs
```

Live generation command:

```bash
npm run generate:news -- --headline "HEADLINE" --source "SOURCE_URL" --text-provider groq-llama3 --image-provider sdxl-huggingface --use-live-providers
```

Validation command:

```bash
npm run check:provider-adapters
```

## Prompt Phase 23: Admin UI for Ingestion + AI Asset Review

Phase 23 adds an admin review screen for the Phase 21 ingestion queue and Phase 22 provider readiness.

Frontend additions:

- `/admin/ingestion-review` shows ingestion status, source setup, source run actions, imported story review, provider readiness, and AI package preview.
- Admin and author sidebars include `Ingestion Review`.
- Editors can add RSS/Atom/JSON/NewsAPI-style sources, run one source, run active sources, filter imported stories, move stories through review statuses, and generate a Phase 20 AI package.
- The screen calls `/api/ai-studio/providers` so editors can see whether text, image, voice, avatar, and assembly providers are ready before generating assets.

Review actions:

```text
imported -> needs_fact_check -> verified
imported -> rejected
duplicate remains visible for audit
```

Admin route:

```text
/admin/ingestion-review
```

Validation command:

```bash
npm run check:admin-ingestion-ui
```

## Setup

```bash
cd server
npm install
cp .env.example .env
npm run dev
```

In a separate terminal:

```bash
cd client
npm install
npm run dev
```

Set `SITE_URL`, `BASE_URL`, Cloudinary credentials, MongoDB credentials, Redis, and IndexNow variables in `server/.env` before production deployment.
