# Rarely used materials

This folder contains historical reports, snapshots, generated exports, and scratch material that are not part of the deployed VFinFit workflow.

## Canonical runtime sources

- `website/src/` and `website/index.html` — public site source.
- `website/src/portal-main.jsx` and `website/portal.html` — client/staff portal source.
- `dashboard.html`, `js/`, and `css/` — canonical legacy/client dashboard shell and shared assets.
- `api/` and `ai-agent/server/server/` — API and backend runtime.
- `supabase/migrations/` and `backend/src/prisma/migrations/` — database migrations.
- `scripts/`, `build.js`, `vercel.json`, and `tests/` — build, deployment, and verification workflow.

Generated mirrors under `dashboard/`, `website/public/`, and `website/dist/` are maintained by the build; edit their canonical source instead.

`extra.env`, `.vercel/`, `.playwright-cli/`, `supabase/.temp/`, `output/`, and `scratch/` remain local or generated state and are intentionally not archived here.
