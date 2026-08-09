# Fix for SocketException (Failed host lookup)

The `SocketException: Failed host lookup` error occurring on the phone is due to the app missing the **Internet Permission** in its production configuration.

While the "debug" version of the app often has this by default for development tools, the "release" version (the one you installed) requires it to be explicitly declared in the main Android configuration.

## Proposed Changes

### 1. Android Configuration
#### [MODIFY] [AndroidManifest.xml](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/android/app/src/main/AndroidManifest.xml)
- Add `<uses-permission android:name="android.permission.INTERNET" />` to allow the app to connect to Supabase.

### 2. Build & Re-verify
- Re-run the release build command:
  ```powershell
  $env:ANDROID_PREFS_ROOT = $null; C:\flutter\bin\flutter.bat build apk --release
  ```

## Verification Plan

### Automated Tests
- I will verify that the `AndroidManifest.xml` contains the required tag after modification.

### Manual Verification
- You will need to uninstall the old app from your phone and install the new `app-release.apk` generated after this fix.
