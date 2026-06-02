# Admin Report Editor Release Checklist

## Release Scope

This release closes the editor upgrade through Phase 8:

- Phase 1: Core authoring, block templates, quality gate, tables, code, embeds, and media library.
- Phase 2: Versioning, workflow states, scheduled publish, slug hygiene, and rollback.
- Phase 3: Collaboration presence, comments, assignments, and conflict resolution.
- Phase 4: AI generation, summarization, SEO help, grammar checks, and audit history.
- Phase 5: Hardening, smoke coverage, and layout fixes.
- Phase 6: Production readiness, route splitting, workflow enforcement, and deployment docs.
- Phase 7: Operational monitoring, event logging, admin dashboard health cards, and API coverage.
- Phase 8: Release closure, changelog, and documentation freeze.

## Required Pre-Deploy Checks

Run these before staging or production deployment:

```powershell
npm run check:backend
npm run check:prod-readiness
npm run build:client
npm run test:smoke
npm run test:ai:smoke
$env:REQUIRE_API='1'; npm run test:workflow:api
$env:REQUIRE_API='1'; npm run test:ai:api
```

For a broader public CMS regression pass, also run:

```powershell
npm run test:qa
npm run test:cms
npm run test:cms:api
```

## Admin QA Checklist

- Create a report with rich text formatting, block templates, code, table, checklist, embed, and media blocks.
- Confirm the editorial quality gate blocks incomplete reports in strict mode and warns in advisory mode.
- Save a manual version note, edit again, then confirm version history and rollback.
- Move content through Draft, Under Review, Approved, Scheduled, and Published states using allowed admin actions.
- Verify authors cannot force privileged states such as Published.
- Trigger duplicate slugs and confirm the saved slug is unique and visible in operations monitoring.
- Use comments, assignees, block presence, and conflict resolution controls in the report editor.
- Run AI generation, summarization, SEO helper, and grammar checks; confirm audit history and AI governance stats.
- Confirm `Editor Operations (7d)` loads on the admin dashboard and includes recent events.

## Deployment Steps

- Deploy `client/dist` to the frontend host.
- Deploy `server/server.js` to the API host with the required environment variables from `docs/deployment-runbook.md`.
- Confirm MongoDB is connected and uploads are configured through local persistent storage or Cloudinary.
- Run post-deploy checks from `docs/deployment-runbook.md`.

## Rollback Steps

- Revert the deployed frontend artifact to the previous `client/dist`.
- Revert the backend deployment to the previous server build.
- Keep existing MongoDB documents; new optional fields are backward-compatible and missing values are handled by defaults or empty UI states.
- If a content item was published incorrectly, use the editor version history rollback and then republish through the normal workflow.

## Release Notes

- Changelog entry: `CHANGELOG.md`.
- Production readiness: `docs/editor-production-readiness.md`.
- Deployment runbook: `docs/deployment-runbook.md`.
- Accepted warning: Vite may report a large lazy-loaded `vendor-jodit` chunk for the admin editor.
