# Changelog

## 2026-05-27 - Admin Report Editor Release

### Added

- Rich report editor upgrades with block templates, quality gates, tables, code blocks, embeds, checklists, media insertion, and structured preview rendering.
- Media library support for reusable uploaded assets.
- Delta-based content version history with save notes, autosave source labels, rollback, scheduled publishing, and workflow state enforcement.
- Collaboration tools for block presence, conflict handling, per-block resolution, threaded comments, assignments, and review activity.
- Editor AI tools for generation, summarization, SEO assistance, grammar checks, block-level audit history, and admin usage stats.
- Production safeguards for slug sanitization, unique slug assignment, privileged workflow transitions, scheduled publish validation, and editor code splitting.
- Operational monitoring for publishes, schedules, rollbacks, slug renames, blocked workflow transitions, upload failures, AI fallback usage, scheduler failures, and save failures.

### Changed

- Admin dashboard now includes AI governance and editor operations monitoring.
- Report and news editors share the improved editor shell and workflow behavior.
- Production deployment docs now include editor readiness, operational monitoring, and post-deploy verification.

### Verified

- `npm run check:backend`
- `npm run check:prod-readiness`
- `npm run build:client`
- `npm run test:smoke`
- `npm run test:ai:smoke`
- `REQUIRE_API=1 npm run test:workflow:api`
- `REQUIRE_API=1 npm run test:ai:api`

### Known Notes

- The admin editor still produces a large lazy-loaded Jodit vendor chunk during build. This is accepted for this release because public routes do not import the editor modules.
