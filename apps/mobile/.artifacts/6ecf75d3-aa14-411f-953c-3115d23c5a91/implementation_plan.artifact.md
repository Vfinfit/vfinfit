# FinFit Mobile: Chatbot, Supabase, Media, & Invoice Verification Plan

This plan outlines the steps to verify and implement the core features required for the FinFit mobile app, including FinBot integration, Supabase media handling, and Invoice generation.

## User Review Required

> [!IMPORTANT]
> To fulfill the requirements, I need to add several new dependencies to `pubspec.yaml`. Please confirm if I should proceed with adding:
> - `speech_to_text`: For microphone input in FinBot.
> - `flutter_tts`: For audio output in FinBot.
> - `flutter_markdown`: To render images and links in FinBot responses.
> - `pdf`, `printing`: For invoice generation and sharing.
> - `qr_flutter`: For high-quality offline QR code generation (currently using an external API).

## Proposed Changes

### 1. FinBot Chatbot & OpenAI Integration
#### [MODIFY] [api_client.dart](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/lib/data/api_client.dart)
- Update `queryFinBot` to send the required request format:
  - Header: `Authorization: Bearer <token>` and `x-finbot-key`.
  - Body: `{ "messages": [ { "role": "user", "content": "..." } ] }`.
- Ensure it handles the new response structure from the server.

#### [MODIFY] [chat_screen.dart](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/lib/widgets/chat_screen.dart)
- Replace plain text rendering with `MarkdownBody` to support images `![alt](url)` and links.
- Add Microphone button with `speech_to_text` integration.
- Add Speaker toggle for `flutter_tts` output.

### 2. Supabase Backend & Media Handling
#### [MODIFY] [storage_service.dart](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/lib/data/storage_service.dart)
- Verify and update bucket names (change `documents` to `client-docs` if required).
- Add support for camera-direct upload (using `image_picker` or updating `file_picker` usage).

#### [MODIFY] [customer_detail_screen.dart](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/lib/screens/shared/customer_detail_screen.dart)
- Implement in-app image preview for JPG/PNG files using a light-box or dialog.

### 3. Invoice Generation & Sharing
#### [NEW] [invoice_service.dart](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/lib/data/invoice_service.dart)
- Logic to generate PDF invoices using the `pdf` package.
- Include prefill logic: Customer details, Line items, GST, Totals.
- Render dynamic UPI QR code.

#### [NEW] [invoice_preview_screen.dart](file:///C:/Users/variz/Desktop/INTERSHIP/finfit/apps/mobile/lib/screens/shared/invoice_preview_screen.dart)
- UI to preview the generated PDF.
- "Share" button to use the system share sheet.
- "Email Invoice" button to call `POST /api/send-invoice-email`.

## Verification Plan

### Automated Tests
- I will run `flutter pub get` and verify that the app builds successfully.
- I will verify API request/response formats using Logcat or print statements during testing in the simulator.

### Manual Verification
- **FinBot**: Ask a question, check markdown rendering, test voice input/output.
- **Media**: Upload a photo from the gallery, preview it in the app.
- **Invoice**: Generate an invoice for a customer, verify QR code, and test the "Share" functionality.
