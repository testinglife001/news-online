# Django SEO CMS Production Workflow

## Local Verification

```powershell
venv\Scripts\python.exe manage.py check
venv\Scripts\python.exe manage.py migrate
venv\Scripts\python.exe manage.py bootstrap_demo_workflow
venv\Scripts\python.exe manage.py embed_image_metadata --image-id 1 --sync
venv\Scripts\python.exe manage.py runserver
```

Admin:

- URL: `http://127.0.0.1:8000/admin/`
- Demo username: `admin`
- Demo password: `Admin12345!`

Public/API smoke URLs:

- `http://127.0.0.1:8000/api/articles/`
- `http://127.0.0.1:8000/api/news/public`
- `http://127.0.0.1:8000/api/reports/approved`
- `http://127.0.0.1:8000/api/images/`
- `http://127.0.0.1:8000/sitemap.xml`
- `http://127.0.0.1:8000/news-sitemap.xml`
- `http://127.0.0.1:8000/image-sitemap.xml`
- `http://127.0.0.1:8000/robots.txt`

## Required Services

- Python 3.11.8
- PostgreSQL 15+
- Redis 7+
- ExifTool 12+ or newer
- Cloudinary account and API credentials
- Celery worker and Celery beat

Verify ExifTool:

```powershell
exiftool -ver
```

## Environment

Create `.env` from `.env.example` and set:

```env
DEBUG=False
SECRET_KEY=replace-with-production-secret
DATABASE_URL=postgresql://user:password@host:5432/seo_cms
REDIS_URL=redis://redis-host:6379/0
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
SITE_URL=https://yourdomain.com
ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com
INDEXNOW_API_KEY=your-indexnow-key
```

The IndexNow key file must be reachable at:

```text
https://yourdomain.com/{INDEXNOW_API_KEY}.txt
```

## Production Commands

```powershell
venv\Scripts\python.exe manage.py check --settings=config.settings.production
venv\Scripts\python.exe manage.py migrate --settings=config.settings.production
venv\Scripts\python.exe manage.py collectstatic --noinput --settings=config.settings.production
celery -A config worker -l info
celery -A config beat -l info --scheduler django_celery_beat.schedulers:DatabaseScheduler
```

## Cloudinary Workflow

1. Set Cloudinary variables in `.env`.
2. Upload a real SEO image through `/api/images/upload/` or `/api/upload`.
3. Run:

```powershell
venv\Scripts\python.exe manage.py embed_image_metadata --image-id <id> --sync
venv\Scripts\python.exe manage.py sync_cloudinary_metadata --image-id <id> --sync
```

Cloudinary upload will fail locally with `Must supply api_key` until credentials are configured.

## React Connection

The React client now defaults to:

```env
VITE_API_URL=http://localhost:8000
```

For production builds:

```env
VITE_API_URL_PROD=https://yourdomain.com
```

