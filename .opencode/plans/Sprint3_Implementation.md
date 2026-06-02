# Sprint 3: UI Enhancement & Admin Panel Features

## Overview
UI-focused sprint covering public-route beautification/features (Next.js) and missing admin panel features (React).

---

### Phase 1 — Public Routes: Visual Improvements (Next.js)

**1.1 Parallax Hero & Scroll Effects**
- Add parallax scroll effect to `AnimatedHero.jsx` hero background
- Add reveal animations to listing pages (staggered card entrance)
- Smooth scroll progress indicator on article pages

**1.2 Article Page Enhancements**
- **Table of Contents** component: auto-generate from headings in article body
- **Estimated read time** badge refinement with word-count animation
- **Image gallery mode** in `ArticleView`: click image to browse all article images as gallery
- **Print styles** via `@media print` in globals.css

**1.3 Listing Page Polish**
- Grid view toggle (grid / list / compact) on `/news`, `/reports`, `/contents`
- Featured/badged items shown with ribbon overlay on Card
- **Masonry layout** option for contents page

**1.4 Navigation & Footer Refinements**
- **Mega menu** for desktop nav with category previews
- **Scroll-aware header** with progressive blur (already partial — enhance with gradient fade)
- Add social links from env config instead of `#` placeholders
- Footer newsletter: replace static form with live `NewsletterSection` component

**1.5 Dark Mode Polish**
- Smooth transition on theme toggle using `@property` CSS registered custom properties
- Add dark-mode-aware image filters (existing but refine)

---

### Phase 2 — Public Routes: New Features (Next.js)

**2.1 `/videos/[slug]` — Video Detail Page**
- Individual video page with full player, description, metadata
- Related videos sidebar
- Comments on videos
- Route: `app/videos/[slug]/page.jsx`

**2.2 `/forgot-password` & `/reset-password` Routes**
- Forgot password form → sends email via API
- Reset password page with token validation
- Route: `app/forgot-password/page.jsx` and `app/reset-password/[token]/page.jsx`

**2.3 `/saved` — Reading List Page**
- Saved/bookmarked articles page (uses existing `BookmarkButton` localStorage data)
- Collection filter tabs
- Route: `app/saved/page.jsx`

**2.4 About & Contact Pages**
- Static about page with site info
- Contact form page with API submission
- Routes: `app/about/page.jsx`, `app/contact/page.jsx`

**2.5 `/privacy` & `/terms` Pages**
- Static legal pages with placeholder content
- Routes: `app/privacy/page.jsx`, `app/terms/page.jsx`

**2.6 Newsletter Confirmation Page**
- "Thank you for subscribing" confirmation
- Route: `app/newsletter/confirmed/page.jsx`

**2.7 `/admin/seo` — Replace Stub with Working Dashboard**
- Auto-redirect to React admin `/admin/seo-discovery`
- OR build a lightweight dashboard showing key SEO metrics from API

---

### Phase 3 — Admin Panel: New Features (React)

**3.1 User Management Page**
- `src/pages/admin/users/UserList.jsx` — table with name, email, role, status, date
- `src/pages/admin/users/UserEdit.jsx` — edit user role, name, email, status
- Search, filter by role, pagination
- Delete user with confirmation
- Route: `/admin/users`

**3.2 Global Settings Page**
- `src/pages/admin/settings/SettingsPage.jsx`
- Site name, tagline, logo (URL upload), favicon
- Social links (Twitter, Facebook, LinkedIn, YouTube, Instagram)
- Analytics (Google Analytics ID, Meta Pixel ID)
- SEO defaults (default meta description, OG image, Twitter handle)
- Contact email, about page content
- API to save/load settings (config collection in MongoDB)
- Route: `/admin/settings`

**3.3 Sitemap Regeneration UI**
- `src/pages/admin/seo/SeoDiscoveryCMS.jsx` — add "Regenerate Sitemap" button to Sitemap Manager tab
- Trigger `POST /api/sitemap/regenerate` 
- Show last generated timestamp, status, file size
- Schedule option (manual / daily / weekly)
- Route: integrated into existing `/admin/seo-discovery`

**3.4 Bulk Image SEO Update**
- Add bulk select mode to `MediaLibrary.jsx`
- Select multiple images → "Edit SEO" button
- Batch modal: set alt text, caption, copyright, focus keyword
- Apply to all selected, AI-suggest option
- Route: integrated into existing `/admin/media`

**3.5 Redirect Manager**
- `src/pages/admin/redirects/RedirectList.jsx` — table of 301 redirects
- `src/pages/admin/redirects/RedirectCreate.jsx` — add new (from → to)
- Import CSV, export CSV
- Test redirect button (preview destination)
- Route: `/admin/redirects`

---

### Phase 4 — New Components (Shared)

**4.1** `components/ui/TableOfContents.jsx` — auto-generate TOC from article headings
**4.2** `components/ui/MasonryGrid.jsx` — masonry/pinterest-style grid layout
**4.3** `components/ui/ViewToggle.jsx` — grid/list/compact toggle buttons
**4.4** `components/ui/ScrollProgress.jsx` — top reading progress bar
**4.5** `components/ui/ParallaxSection.jsx` — parallax scroll wrapper
**4.6** `components/ui/ImageGallery.jsx` — lightbox gallery for multiple images
**4.7** `components/ui/MegaMenu.jsx` — dropdown mega menu for nav categories
**4.8** `components/ui/ContactForm.jsx` — contact form with validation

---

### Backend API Additions Required

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/users` | GET/POST | List/create users |
| `/api/users/:id` | PUT/DELETE | Edit/delete user |
| `/api/users/:id/role` | PUT | Change user role |
| `/api/settings` | GET/PUT | Get/update site settings |
| `/api/sitemap/regenerate` | POST | Trigger sitemap rebuild |
| `/api/sitemap/status` | GET | Get sitemap generation status |
| `/api/redirects` | GET/POST | List/create redirects |
| `/api/redirects/:id` | PUT/DELETE | Edit/delete redirect |
| `/api/redirects/import` | POST | CSV import redirects |
| `/api/redirects/export` | GET | CSV export redirects |
| `/api/contact` | POST | Submit contact form |
| `/api/auth/forgot-password` | POST | Send reset email |
| `/api/auth/reset-password` | POST | Reset password with token |
| `/api/media-assets/bulk-seo` | PUT | Bulk update image SEO |
| `/api/videos/:slug` | GET | Get single video details |
| `/api/newsletter/confirm` | GET | Confirm newsletter subscription |

---

### Implementation Order (✅ All Complete)

1. ✅ Phase 3.1 — User Management (admin)
2. ✅ Phase 3.2 — Global Settings (admin)
3. ✅ Phase 3.3 — Sitemap Regeneration UI (admin)
4. ✅ Phase 3.5 — Redirect Manager (admin)
5. ✅ Phase 3.4 — Bulk Image SEO (admin)
6. ✅ Phase 2.2 — Forgot/Reset Password (public)
7. ✅ Phase 2.1 — Video Detail Page (public)
8. ✅ Phase 1 — Visual Improvements & New Components (public)
9. ✅ Phase 2.3–2.7 — Remaining public new features

All 51 sub-items verified complete. Backend `GET /api/newsletter/confirm` endpoint added for token-based subscription confirmation with redirect to static confirmed page.

---

### Verification

- `npm run build:client` — client builds without errors
- `npm run build --prefix public-news` — Next.js builds without errors
- Manual smoke test of each new route and admin page
