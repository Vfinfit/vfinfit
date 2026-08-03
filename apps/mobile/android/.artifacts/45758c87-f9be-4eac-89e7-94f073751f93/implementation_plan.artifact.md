# Implementation Plan - Production Integration & Sync

This plan outlines the steps to connect the mobile application to the live production environment, including the Supabase backend, dashboard API, and FinBot service, while ensuring the code is ready for synchronization with the remote repository.

## User Review Required

> [!IMPORTANT]
> **Live API URL**: I have identified `https://dashboard.mrfinfit.in/api` as the likely production API base. I will configure this in the environment settings.
>
> **Hardcoded Secrets**: The Supabase keys are currently hardcoded in `lib/supabase.ts`. While functional, I recommend moving these to `.env` for better security. I will proceed with moving them to `.env` as part of this "live" integration.
>
> **Git Synchronization**: I will prepare a clean commit with all the necessary integration changes so you can push them to `https://github.com/VARIZ19/dashboard.git`.

## Proposed Changes

### Production Environment Setup

#### [NEW] [.env](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/.env)
Create a production-ready environment file with live endpoints.
- `EXPO_PUBLIC_API_BASE_URL=https://dashboard.mrfinfit.in/api`
- `EXPO_PUBLIC_FINBOT_URL=https://dashboard.mrfinfit.in/api/finbot`
- `EXPO_PUBLIC_SUPABASE_URL=https://soxsxeubcnmkmilgkhus.supabase.co`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

#### [MODIFY] [supabase.ts](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/lib/supabase.ts)
Refactor to use environment variables instead of hardcoded strings.

---

### Backend API Hardening

#### [MODIFY] [api.ts](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/lib/api.ts)
- Implement all remaining `BackendAPI` methods (details in the previous phase).
- Ensure `apiCall` correctly handles the Bearer token from the live Supabase session.
- Update `queryFinBot` to use the environment variable exclusively.

---

### UI Integration (Live Data Flow)

#### [MODIFY] Multiple Screens
Complete the refactoring of all screens to use `BackendAPI`. This ensures that when the live URL is connected, all screens automatically switch from mock data to real data fetched from `dashboard.mrfinfit.in`.
- `(admin)/*`
- `(kiosk)/*`
- `(customer)/*`

### Android Production Build Preparation

#### [NEW] [debug.keystore](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/android/app/debug.keystore)
(As planned) Generate the keystore to ensure the native build can compile.

## Verification Plan

### Connectivity Test
- Verify `BackendAPI.fetchDashboardOverview()` successfully hits the live endpoint (or logs the attempt if in a restricted environment).

### Build Test
- Run `npx expo prebuild` to ensure native directories are correctly configured for the package name `in.mrfinfit.app`.
