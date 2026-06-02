# SEO + Image Discoverability System

## Backend Mount

Mount the generated router from your Express app:

```js
const seoRoutes = require("./routes/seo.routes");

app.use("/api/seo", seoRoutes);
```

This exposes:

- `GET /api/seo/content`
- `POST /api/seo/content`
- `POST /api/seo/content/:kind` where `kind` is `News`, `Article`, or `Report`
- `GET /api/seo/content/:slug`
- `PATCH /api/seo/content/:id`
- `GET /api/seo/images`
- `POST /api/seo/images`
- `PATCH /api/seo/images/:id`
- `POST /api/seo/images/:id/sync-cloudinary`
- `POST /api/seo/images/webhooks/cloudinary`
- `POST /api/seo/indexnow/submit`

## Environment

```bash
SITE_URL=https://example.com
SITE_HOST=example.com
SITE_NAME=News Online
SITE_LOGO_URL=https://example.com/logo.png
MONGO_URI=mongodb://localhost:27017/news-online

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_SEO_FOLDER=seo-images

INDEXNOW_KEY=
YANDEX_INDEXING_ENDPOINT=
BAIDU_INDEXING_ENDPOINT=
```

## Optional Dependencies

The metadata and upload services are defensive, but these packages are needed for full runtime behavior:

```bash
npm install joi cloudinary multer multer-storage-cloudinary sharp exifreader exiftool-vendored node-exiftool
```

Install the `exiftool` CLI on the host if your deployment requires direct CLI workflows.

## CLI

```bash
node scripts/embed-metadata.js input.jpg output.jpg '{"title":"Toyota Corolla","city":"Dhaka"}'
node scripts/sync-metadata.js
node scripts/generate-sitemap.js
```

Generated sitemap/feed files are written to `client/public` by default:

- `sitemap.xml`
- `image-sitemap.xml`
- `news-sitemap.xml`
- `sitemap-index.xml`
- `robots.txt`
- `rss.xml`
