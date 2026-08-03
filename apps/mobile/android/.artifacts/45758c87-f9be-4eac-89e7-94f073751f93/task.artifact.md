# Task List - Live Integration

## Phase 1: Environment & Secrets
- [x] Create `.env` file with live production keys and URLs
- [x] Refactor `lib/supabase.ts` to use `process.env`
- [x] Generate `debug.keystore` for Android build stability

## Phase 2: API Library Expansion
- [x] Implement `fetchCustomerDetail` in `BackendAPI`
- [x] Implement `fetchTasks` and `updateTaskStatus` in `BackendAPI`
- [x] Implement `applyForService` in `BackendAPI`
- [x] Implement `submitDailyReport` in `BackendAPI`

## Phase 3: Screen Refactoring (Live Data Flow)
- [x] Refactor `(admin)/customers/[id].tsx`
- [x] Refactor `(admin)/tasks.tsx`
- [x] Refactor `(kiosk)/overview.tsx`
- [x] Refactor `(kiosk)/tasks.tsx`
- [x] Refactor `(customer)/overview.tsx`
- [x] Refactor `(customer)/requests.tsx`
- [x] Refactor `(kiosk)/customers.tsx`
- [x] Refactor `(kiosk)/customers/[id].tsx`

## Phase 4: Verification & Git Prep
- [ ] Verify connectivity to `dashboard.mrfinfit.in`
- [ ] Run a test build
- [ ] Prepare final commit summary
