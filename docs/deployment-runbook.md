# Production Deployment Runbook

## Deployment Shape

Recommended deployment:

- Deploy `client/dist` to a static frontend host.
- Deploy `server/server.js` as the backend API.
- Keep uploads public at `/uploads` or use Cloudinary.

The backend currently serves API routes and `/uploads`. It does not serve the Vite frontend build directly.

## Required Server Environment

```env
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb+srv://USER:PASSWORD@HOST/DATABASE
JWT_SECRET=replace-with-at-least-32-random-characters
CLIENT_URL=https://your-frontend-domain.com
CORS_ORIGINS=https://your-frontend-domain.com
JSON_LIMIT=5mb
UPLOAD_DIR=uploads
MAX_UPLOAD_BYTES=5242880
PUBLISH_CRON=0 * * * *
CMS_PUBLIC_CACHE_TTL_MS=60000
```

Cloudinary is required for production image uploads unless local persistent uploads are configured:

```env
CLOUDINARY_NAME=...
CLOUDINARY_KEY=...
CLOUDINARY_SECRET=...
CLOUDINARY_FOLDER=bbc-news
```

## Required Client Environment

```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
VITE_API_URL_PROD=https://your-backend-domain.com
```

## First-Time Production Setup

```powershell
npm install
npm install --prefix client
npm run seed:cms
npm run build:client
npm run start:prod
```

For demo/testing environments that need realistic editorial content:

```powershell
npm run seed:demo
```

`seed:demo` is idempotent and creates demo categories, sub-categories, tags, published reports, published news, breaking items, and a published demo header/homepage CMS config. It archives the currently active published CMS nav/home config so the demo homepage becomes visible immediately. Do not run it against production unless you intentionally want demo CMS content to replace the current live CMS layout.

## Pre-Deploy Gate

Run these before deployment:

```powershell
npm run check:backend
npm run check:prod-readiness
npm run build:client
npm run test:qa
npm run test:cms
npm run test:smoke
npm run test:ai:smoke
npm run test:workflow:api
```

With a backend running and real `.env` configured:

```powershell
npm run test:cms:api:required
```

## Post-Deploy Verification

- `GET /api/health` returns `status: ok`.
- `GET /api/cms/navigation/public?location=header` returns published navigation.
- `GET /api/cms/home/public` returns published homepage config.
- `/uploads/...` image URLs are reachable if using local uploads.
- Login/register works.
- Admin dashboard loads.
- Admin dashboard `Editor Operations (7d)` loads without API errors.
- Report editor loads and upload health is visible.
- News editor loads and uses the same editor shell.
- Editor production readiness checks pass. See `docs/editor-production-readiness.md`.
- Editor release checklist is reviewed. See `docs/editor-release-checklist.md`.
- NavCMS/HomeCMS preview and publish work.
- Public homepage reflects published CMS changes.
- Demo environments can be populated with realistic editorial content using `npm run seed:demo`.

## Notes

- Playwright UI tests use fixed port `4173`; run UI suites sequentially.
- The build still warns about the large Jodit vendor chunk. This is not a deployment blocker, but future performance work can split editor dependencies further.
