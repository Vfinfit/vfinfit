# VFinFit canonical file map

This is the source map for the production build. Edit the canonical files first, then run `npm run build` so generated copies stay synchronized.

## Production entry points

| Area | Canonical location | Generated or compatibility copy |
| --- | --- | --- |
| Public website | `website/src/` and `website/index.html` | `website/dist/` (build output) |
| Client/staff dashboard shell | `dashboard.html` | `dashboard/dashboard.html`, `website/dashboard.html` |
| Dashboard JavaScript | `js/*.js` | `dashboard/js/*.js`, `website/public/js/*.js` |
| Dashboard styles | `css/styles.css` | `website/public/css/styles.css` |
| Backend API | `api/*.js`, `ai-agent/server/server/*.js` | Vercel functions generated from the same sources |
| Database changes | `supabase/migrations/` and `backend/src/prisma/migrations/` | Applied migration history in the target database |
| Tests | `tests/` | CI/local test output only |

`scripts/sync-assets.cjs` is the only supported synchronizer for dashboard assets. Do not hand-edit generated dashboard or `website/public` copies.

## Kept for compatibility

`index.html`, `mobile.html`, `mobile-preview.html`, `invoice-generator.html`, and the `apps/` directory are retained because routes or distribution artifacts may reference them. They are not the source of the current web dashboard auth flow.

## Documentation and archives

`docs/VFINFIT_SINGLE_IMPLEMENTATION_PLAN.md` is the authoritative plan. `rarely used/` contains historical snapshots, audit exports, old reports, and scratch material; it has no runtime imports and must not be used as an implementation source. `FINFIT_RND_REPORT.md` remains at the repository root because the backend knowledge loader reads it at startup.

The root `rarely used/` folder is intentionally separate from runtime folders. Keep new code, migrations, tests, and deploy configuration in their canonical locations above; archive only material with no production or build reference.

## Never commit

Environment files, Playwright sessions, Supabase CLI cache, build output, and deployment metadata are ignored: `extra.env`, `.env*`, `.playwright-cli/`, `supabase/.temp/`, `website/dist/`, and `.vercel/`. Local `output/` and `scratch/` folders are also generated or working state and are not part of the deployable source tree.
