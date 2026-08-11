# Bypass Login for Admin Access

The goal is to remove the login requirement so the app directly opens the Admin portals upon launch. This is intended for immediate testing and verification of the ported screens.

## Proposed Changes

### 1. Mock Authentication
#### [MODIFY] [auth_provider.dart](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/lib/state/auth_provider.dart)
- Update `_init()` to immediately set a mock Admin profile and set `loading` to `false`.
- This ensures all screens that depend on `AuthProvider` (like the router and portal shells) see a valid Admin user.

### 2. Update Routing
#### [MODIFY] [router.dart](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/lib/router.dart)
- Set `initialLocation` to `/admin/overview`.
- Simplify the `redirect` logic to avoid checking for a session/profile, allowing unrestricted access to the Admin routes.

### 3. Build APK
- Re-run the release build command to generate a new APK with these changes.

## Verification Plan

### Manual Verification
- Deploy to the simulator and verify it lands directly on the Admin Dashboard.
- Re-install the new APK on the physical phone to verify identical behavior.
