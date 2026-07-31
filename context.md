# Project Context — FinFit CRM Bug Audit & Fix

## Who I am
CTO at FinFit (finance management + tax consultancy — ITR filing, GST registration, PAN services, balance sheets, ~70-80 new clients/week). Rebuilding the whole tech stack solo: client website, employee/admin/client dashboard, chatbot. 1-month timeline, company covers costs.

## Stack
- Frontend: built via a tool called "Antigravity" (lead-capture site + dashboard added on top)
- Backend: Supabase (single source of truth — no Drive/Sheets), including auth + Row Level Security (RLS)
- Roles: `client`, `employee`, `CEO`/`admin` — strictly separated, each should only ever reach their own routes/data
- Planned chatbot: Claude API, tool-calling into Supabase

## The problem we're solving right now
The CRM has bugs across frontend and backend that I haven't manually found yet — buttons not doing what they're supposed to, tabs/paths not behaving as designed. The concrete symptom that surfaced first:

> There are two separate login pages — one for admin, one for clients. Logging in through the **admin** login page can still land the user in a **client** session/dashboard. The role-based routing is broken somewhere between auth, role-check, and redirect.

## Suspected root causes (from earlier debugging discussion, not yet confirmed in code)
1. Login just authenticates the user, then a default redirect fires regardless of role (no `role === 'admin'` check before redirect).
2. Role is read from a stale source (cached `localStorage`/JWT claim from a previous session) instead of fetched fresh from Supabase on each load.
3. Both login pages call the same auth function, and that function has no concept of "this attempt claims to be admin" — whoever matches email/password logs in as whatever role is on their row, with no cross-check against which login page was used.
4. Route guards (e.g. a `ProtectedRoute` component) exist but don't wrap every admin route, or only check `isLoggedIn` instead of `isLoggedIn && role === 'admin'`.
5. Supabase RLS policies may be the *real* leak, separate from the frontend — a table might not restrict rows by role at all, and the UI is just "hiding" the button, not actually blocking the read/write.

## What "done" looks like
- Every route is reachable only by its intended role; wrong-role access is blocked at both the frontend (route guard) AND backend (RLS policy) — not just one.
- Every button/tab/action does exactly what it's designed to do, verified against a written spec, not assumed.
- A repeatable Playwright test suite exists that encodes this spec, so future changes can be auto-checked instead of manually re-testing everything by hand.
- (Later phase) That suite is wired into a scheduled/CI check (n8n or GitHub Actions) so regressions are caught automatically.

## How I'm working on this
Using Claude Code in my IDE with repo access, alongside the Claude in Chrome browser extension so it can actually load pages, log in as each role, click around, and compare live behavior against the intended spec — instead of me manually clicking through every page myself. Claude Code reads/traces the actual source (auth handler, route guards, RLS policies); Claude in Chrome observes real behavior in the browser; together they should pinpoint exact file/line causes, not just symptoms.

## Roadmap (in order)
1. **Audit + fix** — Claude Code + Claude in Chrome walk the whole app against the spec below, find every mismatch, fix them.
2. **Codify** — turn everything just verified into a Playwright e2e test suite so it's never manually re-checked again.
3. **Automate regression checks** — wire that suite into n8n (or a GitHub Action) to run on every push/nightly and report failures automatically.

---

# Prompt to paste into Claude Code (in IDE, with Chrome extension connected)

```
You are auditing my CRM project for correctness bugs across frontend and backend. 
Read CONTEXT.md in this repo first for full background before doing anything else.

GOAL: Produce a full implementation/fix plan by first building a complete inventory 
of every function the app performs, then checking each one's ACTUAL behavior 
(using the Claude in Chrome extension to load pages and interact with them live) 
against its INTENDED behavior (inferred from code + naming + my stated spec below), 
and listing every mismatch with its exact file/line cause.

STEP 1 — Build the inventory. Do not skip this. Go through the codebase and list, 
as a structured table, every one of these:
- Every route/page (path, which role SHOULD be able to reach it)
- Every button/action/form submit handler (what it's named, what function/API/Supabase 
  call it's wired to, what that call is supposed to do)
- Every auth-related function (login, logout, session refresh, role check)
- Every Supabase RLS policy per table (what access it currently grants, to whom)

STEP 2 — For each item in the inventory, state the INTENDED behavior in one line 
(e.g. "Clicking 'Approve Client' should set clients.status='approved' and only be 
callable by role=admin").

STEP 3 — Verify ACTUAL behavior. Use the Claude in Chrome extension to:
- Log in via the admin login page → confirm role, confirm landing route, confirm 
  admin-only routes are reachable and client-only routes are NOT.
- Log in via the client login page → same checks in reverse.
- For every button/tab in the inventory, actually click it in the live browser 
  session and observe what happens (network calls, UI state, redirects, errors).
- Cross-reference what you observe against the source code for that action to find 
  WHY it diverges (missing role check, stale cache, unguarded route, missing/loose 
  RLS policy, wrong function called, silent error being swallowed, etc.)

STEP 4 — Report every mismatch found as: 
[Component/Route] — [Intended] vs [Actual] — [Root cause: file + line] — [Proposed fix]

STEP 5 — Only after I review the report, implement the fixes one at a time, and after 
each fix, re-verify that specific behavior live in the browser before moving to the next.

STEP 6 — Once everything in the inventory passes, generate a Playwright test suite 
that encodes every "intended behavior" line from Step 2 as an automated assertion, 
so this never has to be manually re-checked again.

Do not guess or assume behavior — always confirm live via the browser extension 
before reporting something as broken or fixed. Ask me before making any destructive 
changes (schema changes, data deletion, deploy actions).
```
