# Production Deployment Checklist

## Server
- Copy `server/.env.example` to `server/.env` and fill real values.
- Required variables: `MONGO_URI`, `JWT_SECRET`.
- Production should also set `CLIENT_URL` and `CORS_ORIGINS`.
- `JWT_SECRET` must be at least 32 characters.
- Image uploads require `CLOUDINARY_NAME`, `CLOUDINARY_KEY`, and `CLOUDINARY_SECRET`.
- Public uploaded temp files are stored in `UPLOAD_DIR`; Cloudinary uploads delete local temp files after upload.
- Scheduled publishing runs on `PUBLISH_CRON`, default `0 * * * *`.
- CMS public config is cached for `CMS_PUBLIC_CACHE_TTL_MS`, default `60000`.

## Client
- Copy `client/.env.example` to `client/.env` for local development.
- Production builds should set `VITE_API_URL_PROD` to the deployed backend origin.
- `VITE_SOCKET_URL` should point to the backend Socket.IO origin.

## Build And Verify
- Install dependencies in root, `server`, and `client` if needed.
- Run `npm.cmd run test:regression` from the repo root.
- For a strict live backend API deployment gate, start the backend with real `server/.env`, then run `npm.cmd run test:cms:api:required`.
- Run `npm.cmd run build` from `client` if you only need to verify the frontend build.
- Run `npm.cmd run test:cms` from root.
- Run `npm.cmd run test:smoke` from root.
- Run backend syntax checks before deploy.

## Health Check
- `GET /api/health` returns server status, Mongo connection state, upload config, CMS cache TTL, and scheduler cron.
- Use this endpoint from uptime checks after deployment.

## Regression Checklist
- Login and register.
- Admin dashboard loads.
- Report create, edit, preview.
- News edit and preview.
- Report/news admin status changes.
- NavCMS draft, validation, preview, publish, public nav update.
- HomeCMS draft, validation, preview, publish, public homepage update.
- Editor image upload and inline image rendering.
