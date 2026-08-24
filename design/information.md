# FinFit App Design System & Component Specification (`design/information.md`)

This document provides an exhaustive inventory of all UI components, tokens, state rules, layout boundaries, and design assets required across the FinFit ecosystem (both **iOS Liquid Glassmorphism Customer Portal** and **Admin/Agent Web Dashboard**).

---

## 1. Directory Structure of `design/`

```
c:/Users/variz/Desktop/INTERSHIP/finfit/design/
├── design-system.css          # Core CSS tokens & Liquid Glass utilities
├── information.md              # Complete Component Inventory & Specification (this document)
├── tokens.json                 # Machine-readable JSON design tokens
└── components_catalog.html     # Interactive visual playground of all UI components
```

---

## 2. Global Design Tokens

### 2.1 Color Tokens
- **Canvas Base**: `#030712` (Ultra-dark pitch navy)
- **Mesh Radial Glow 1**: `rgba(37, 99, 235, 0.45)` (Electric Blue)
- **Mesh Radial Glow 2**: `rgba(56, 189, 248, 0.35)` (Cyan Ambient)
- **Mesh Radial Glow 3**: `rgba(99, 102, 241, 0.30)` (Deep Indigo)
- **Glass Card Background**: `rgba(15, 23, 42, 0.55)`
- **Glass Header & Nav**: `rgba(3, 7, 18, 0.85)`
- **Text Primary**: `#f8fafc`
- **Text Secondary**: `#94a3b8`
- **Text Muted**: `#64748b`
- **Accent Cyan Glow**: `#38bdf8`
- **Success Emerald**: `#10b981`
- **Warning Amber**: `#f59e0b`
- **Danger Rose**: `#f43f5e`

### 2.2 Typography Hierarchy
- **Brand & Headings**: `'Sora', sans-serif` (`700` Bold)
- **Interface & Body**: `'Inter', sans-serif` (`400` Regular, `500` Medium, `600` SemiBold)
- **Monospace Codes & Currency**: `'IBM Plex Mono', monospace` (`600` / `700`)

---

## 3. Required App Components Inventory

### Component 1: Responsive Frame Shell (`.mobile-shell`)
- **Description**: Outer container that constrains the mobile app width on desktop browsers and mobile simulators.
- **Dimensions**: `max-width: 430px`, `min-height: 100vh`, `margin: 0 auto`.
- **Desktop Bezel**: On viewports `>= 640px`, renders iPhone 15 Pro Max bezel (`border-radius: 36px`, `border: 1px solid rgba(255,255,255,0.12)`, `box-shadow: 0 25px 60px rgba(0,0,0,0.85)`).

### Component 2: Sticky Header Bar (`.mobile-header`)
- **Description**: Sticky top bar containing client avatar badge, KYC status, and direct action triggers.
- **Elements**:
  - Avatar circle (`VS` initials with online indicator dot).
  - Client name & title pill (`Hello, Variz! CLIENT`).
  - Phone action button (triggers 3D AI Voice Call screen).
  - Sparkles icon button (opens FinBot text chat).

### Component 3: iOS Frosted Glass Card (`.liquid-glass-card`)
- **Description**: Primary container card for features, active trackers, and document vaults.
- **CSS Specification**:
  ```css
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(28px) saturate(190%);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: inset 0 1px 1px 0 rgba(255, 255, 255, 0.25), 0 16px 36px -10px rgba(0, 0, 0, 0.55);
  border-radius: 24px;
  ```

### Component 4: Segmented Control Pill Bar (`.liquid-glass-pill`)
- **Description**: Floating tier selector pill matching Zentra "More Control" reference design.
- **States**: `Premium` (Active with blue/cyan gradient backdrop and box shadow), `Infinity` (Inactive slate).

### Component 5: Fintech Tax Refund Card (`.fintech-card`)
- **Description**: Credit-card style debit display showing estimated tax refund balance.
- **Elements**:
  - Estimated Tax Refund Title & Amount (`₹14,500.00`).
  - Status badge (`ITR-1 Filed & Verified`).
  - Client Name & PAN number (`AKJPM4567J`).

### Component 6: GSTIN Compliance Card (`.fintech-card-gold`)
- **Description**: Business compliance card for GST return filings.
- **Elements**:
  - GSTIN Code (`10AAACP2345G1Z5`).
  - Monthly Period (`GSTR-3B Period: Aug 2026`).
  - Active status pill & business entity name.

### Component 7: Quick Service Actions Grid (`.quick-action-btn`)
- **Description**: 4-column icon grid for 1-tap service applications.
- **Icons**:
  1. ITR Filing (`fa-file-invoice-dollar`)
  2. GST Return (`fa-chart-pie`)
  3. Tax Plan (`fa-lightbulb`)
  4. PAN Card (`fa-address-card`)
  5. TDS Refund (`fa-hand-holding-dollar`)
  6. FSSAI (`fa-utensils`)
  7. Trademark (`fa-registered`)
  8. AI Voice (`fa-phone` with pulse glow)

### Component 8: Active Application Progress Tracker
- **Description**: Status card for ongoing service filings.
- **Elements**: Service title, application ID, stage percentage (`75% Completed`), progress bar fill, assigned CA name, and instant voice status trigger.

### Component 9: Services Catalog List & Filters
- **Description**: 31-service catalog with filter pills (`All`, `Individual`, `MSME & GST`, `Special`).
- **Card Elements**: Service icon, title, SLA delivery time (`24-48 Hours`), price tag, and `Apply` button.

### Component 10: FinBot AI Assistant Chat Panel
- **Description**: Embedded AI chatbot with logo badge header, prompt quick chips, message bubbles, OCR document preview, and input composer.

### Component 11: Futuristic 3D AI Voice Call Overlay Screen
- **Description**: Full-screen overlay providing a hands-free voice interface with FinBot AI.
- **Elements**:
  - Call header with live duration timer (`00:15`).
  - Center dynamic spoken quotation typography (`"I see the duplicate, a refund is on its way..."`).
  - Glowing 3D AI Voice Orb (`#ai-voice-orb`) with radial gradient and `@keyframes orbGlowPulse`.
  - Bottom Call Control Dock: Mute Mic toggle, Red End Call button, and Keypad/Text switcher.

### Component 12: Secure Document Vault & OCR Scanner
- **Description**: Storage grid for identity cards (PAN, Aadhaar) and Form 16 slips, with 1-click OCR camera scanning.

### Component 13: Account & Support Helpline
- **Description**: Profile card, toll-free helpline button (`1800-266-3456`), direct WhatsApp CA button (`+91 9905358035`), and settings menu.

### Component 14: Bottom Navigation Bar (`.mobile-nav-bar`)
- **Description**: 5-tab sticky bottom navigation bar.
- **Tabs**: `Home`, `Services`, `FinBot AI` (floating glowing center icon), `Vault`, `Account`.

---

## 4. Admin Dashboard Layout Specification (Green & Purple Box)

### 4.1 Green Box Area (Top Left)
- **Top Row**: 3 Stat Cards in a row (`Revenue (August 2026)`, `Completed Requests`, `Pending Requests`).
- **Main Column**: Revenue Growth Chart and compliance notice log.

### 4.2 Purple Box Area (Right Column)
- **Top Card**: `Active Kiosks` (`11 of 11 registered nationwide`).
- **Main Body**: FinBot AI Assistant Chatbot Panel with header logo badge image (`logo.png`).
