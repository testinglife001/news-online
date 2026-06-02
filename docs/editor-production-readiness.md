# Editor Production Readiness

## Required Checks

Run these before deploying editor changes:

```bash
npm run check:backend
npm run check:prod-readiness
npm run build:client
npm run test:smoke
npm run test:ai:smoke
npm run test:workflow:api
```

Use `REQUIRE_API=1` when API smoke tests must fail hard if the backend is unavailable.

For release closure, also review `docs/editor-release-checklist.md` and `CHANGELOG.md`.

## Schema Backfill Notes

The current editor expects these fields to exist, with defaults handled by Mongoose:

- `ContentVersion.note`
- `ContentVersion.source`
- `EditorAiAudit.blockId`
- `OperationalEvent.type`
- `OperationalEvent.severity`
- `OperationalEvent.actor.name`
- `Report.comments.assignee`
- `Report.comments.resolvedAt`
- `Report.suggestions.assignee`
- `Report.suggestions.reviewedAt`

Existing documents can remain as-is. The UI treats missing values as empty strings or default manual/system labels.

## Production Safeguards

- Report and news slugs are sanitized and made unique on create/update.
- Authors cannot create or update content into privileged workflow states.
- Scheduled publishing still requires `publishDate`.
- AI admin stats remain behind `adminOnly`.
- Block-level AI audit entries can be queried by `blockId`.
- Operational monitoring remains behind `adminOnly` at `GET /api/system/operations`.

## Operational Monitoring

The editor records operational events for:

- scheduled/published content
- rollback actions
- slug collision auto-renames
- AI fallback usage
- upload failures
- scheduler failures
- blocked workflow transitions
- report save failures

Admins can review the 7-day aggregate on the dashboard under `Editor Operations (7d)`. Treat `error` severity events and repeated workflow blocks as release blockers during final QA.

## Performance Notes

The report editor lazy-loads heavy authoring tools:

- `jodit-react`
- structured block editor
- rich text editor

Vite may still warn about large Jodit/vendor chunks. This is acceptable for the admin editor route, but public routes should not import these editor modules.
