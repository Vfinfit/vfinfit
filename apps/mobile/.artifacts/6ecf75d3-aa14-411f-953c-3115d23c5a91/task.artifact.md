# Task Checklist: FinBot, Media, & Invoices

- [ ] **Infrastructure**
  - [ ] Add required dependencies to `pubspec.yaml`
  - [ ] Run `flutter pub get`
- [ ] **FinBot Integration**
  - [ ] Update `queryFinBot` API call (Headers/Body)
  - [ ] Implement Markdown rendering in `ChatScreen`
  - [ ] Add Speech-to-Text (Microphone)
  - [ ] Add Text-to-Speech (Speaker)
- [ ] **Media & Supabase**
  - [ ] Update bucket name to `client-docs`
  - [ ] Implement in-app image preview
  - [ ] Test camera/gallery upload
- [ ] **Invoices**
  - [ ] Create `InvoiceService` for PDF generation
  - [ ] Create `InvoicePreviewScreen`
  - [ ] Implement "Share PDF" and "Email Invoice"
