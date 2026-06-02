# CMS Production Readiness

## Required Environment

Server `.env`:

```env
MONGO_URI=mongodb+srv://...
JWT_SECRET=replace-with-strong-secret
PORT=5000
CLIENT_URL=http://localhost:5173
CORS_ORIGINS=http://localhost:5173
CMS_PUBLIC_CACHE_TTL_MS=30000
UPLOAD_DIR=uploads
MAX_UPLOAD_BYTES=5242880
```

Client `.env`:

```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
VITE_API_URL_PROD=https://your-backend-domain.com
```

For production, set `VITE_API_URL_PROD` to the deployed backend origin.

## First Install Defaults

Run this once after MongoDB is connected:

```powershell
npm run seed:cms
```

The seed command creates or reuses:

- published header navigation
- published homepage config

It is idempotent and avoids duplicate default configs.

## Editorial Demo Data

For QA/demo environments, run:

```powershell
npm run seed:demo
```

This creates realistic demo categories, sub-categories, tags, published reports, published news, breaking items, and a published CMS-powered homepage/navigation. It is idempotent, but it also archives the currently active published CMS nav/home config so the demo layout becomes live immediately. Avoid running it on production unless replacing the current public CMS layout is intentional.

## Local Test Run

Terminal 1:

```powershell
node server/server.js
```

Terminal 2:

```powershell
cd client
npm run dev
```

Open:

```text
http://localhost:5173/admin/dashboard
```

## Regression Commands

```powershell
npm run check:backend
npm run build:client
npm run test:cms
npm run test:smoke
npm run test:qa
npm run test:cms:api:required
```

For full deployment steps, see `docs/deployment-runbook.md`.

## Manual QA Checklist

- Login/register works.
- `/admin/dashboard` shows CMS shortcuts.
- NavCMS loads, saves draft, previews, publishes, and shows activity.
- HomeCMS loads, saves draft, previews, publishes, and shows activity.
- Empty CMS configs show starter actions.
- Report editor create/edit loads and image upload health is visible.
- News edit/preview works.
- Published reports/news appear in HomeCMS manual/dynamic sections.
- Public homepage reflects published CMS nav/home changes.
