# Dashboard Design Language Specification

A complete, implementation-ready description of the visual system used in the reference dashboard.
This document describes **style, structure, and rules only** — no real content data. Any developer or AI agent should be able to reproduce the exact look from this file alone.

---

## 1. Design Philosophy

**Style name:** Dark Glass Analytics / Neo-dark Fintech Dashboard

**Core principles**

| Principle | How it manifests |
|---|---|
| **Deep-dark canvas, floating panels** | Near-black background; every functional block lifts off it as a rounded, slightly-lighter card. Depth is created by *value difference*, not by heavy shadows. |
| **Colour as data, not decoration** | The UI chrome is 100% greyscale. Colour appears **only** where it carries meaning — a metric delta, a chart segment, a status. This is the single most important rule of the system. |
| **One focal accent per view** | Exactly one element is highlighted blue (the selected bar / the selected date). Everything else recedes. Never highlight two things in the same card. |
| **Generous radii, tight type** | Large rounded corners (16–28 px) paired with compact, dense typography creates the "soft hardware" feel. |
| **Quiet borders** | Borders are barely visible (4–8 % white). They define edges without drawing attention. |
| **Texture over flat fill** | Inactive chart bars and disabled calendar cells use a diagonal hatch pattern instead of solid grey — adds craft and signals "inactive" simultaneously. |
| **Information density with air** | Cards are packed with data but every element has ≥16 px breathing room from its neighbour. |

---

## 2. Colour System

### 2.1 Surface / Neutral Ramp

Layered from outermost to innermost. Each step is only slightly lighter — subtlety is the point.

| Token | Hex | Usage |
|---|---|---|
| `--bg-page` | `#171717` | Outermost page background (behind the device/app frame) |
| `--bg-frame` | `#080808` | The app shell / device chassis — the darkest value in the UI |
| `--bg-app` | `#0A0A0A` | Main application canvas that cards sit on |
| `--surface-1` | `#111113` | **Primary card surface.** All major panels use this. |
| `--surface-2` | `#171719` | Nested surface — inner stat tiles, search field, segmented-control track, score bar container |
| `--surface-3` | `#1E1E20` | Hover state for interactive rows/tiles; chip backgrounds |
| `--surface-inverse` | `#FFFFFF` | Active nav item, active segmented-control pill |

> **Critical:** the delta between `--bg-app` (#0A0A0A) and `--surface-1` (#111113) is only ~7 luminance points. Do not exaggerate it. The separation comes from the border + radius, not from contrast.

### 2.2 Borders & Dividers

| Token | Value | Usage |
|---|---|---|
| `--border-card` | `rgba(255,255,255,0.06)` → renders ≈ `#1A1A1C` | 1 px outline on every card |
| `--border-subtle` | `rgba(255,255,255,0.04)` | Row dividers inside lists, calendar grid lines |
| `--border-strong` | `rgba(255,255,255,0.10)` | Focus rings, hovered input borders |
| `--frame-highlight` | `rgba(255,255,255,0.12)` | The thin top-edge highlight on the outer device frame (simulates light hitting a bezel) |

### 2.3 Text Ramp

| Token | Hex | Usage |
|---|---|---|
| `--text-primary` | `#FFFFFF` | Page title, hero metrics, card headings, key values |
| `--text-secondary` | `#A8A8AD` | Body copy, list labels, names, axis labels |
| `--text-tertiary` | `#6B6B70` | Weekday initials, placeholder text, secondary meta ("in 1 week") |
| `--text-quaternary` | `#37363A` | Inactive sidebar icons, hatched/disabled dates |
| `--text-on-inverse` | `#0A0A0A` | Text/icon sitting on the white active pill |

### 2.4 Accent — Primary (Blue)

| Token | Hex | Usage |
|---|---|---|
| `--accent-blue` | `#6DA4F8` | Selected chart bar, selected calendar date, primary data segment |
| `--accent-blue-strong` | `#76AAFF` | Donut chart blue segment, brighter variant |
| `--accent-blue-muted` | `#6495E0` | Tooltip bubble background over the selected bar |
| `--accent-blue-link` | `#5B93F0` | Inline text links ("Read more") |

### 2.5 Semantic / Status Colours

| Token | Hex | Meaning |
|---|---|---|
| `--success` | `#00B774` | Positive status dot ("Paid"), confirmed states |
| `--success-soft` | `#48C783` | Donut "positive" segment |
| `--success-badge-bg` | `#69CB96` | Filled green delta badge background (e.g. "▲ 8.3%") |
| `--success-text` | `#4BB279` | Green delta text on transparent background |
| `--warning` | `#FB8222` | Pending status dot, "Activity"-type chart segment |
| `--warning-soft` | `#FD802D` | Large donut orange segment |
| `--danger` | `#DE4645` | Unpaid / error status dot, notification badge |
| `--data-yellow` | `#E2B621` | Chart segment; score-meter fill (`#F0E590` at the lit end) |
| `--data-purple` | `#A78BFA` | Chart segment |
| `--data-grey` | `#4A4A4F` | "Other" / uncategorised chart segment |

**Chart palette order** (use in this sequence so charts stay consistent):
`#FB8222` → `#00B774` → `#E2B621` → `#76AAFF` → `#A78BFA` → `#4A4A4F`

### 2.6 Colour Usage Rules

1. Never colour a heading, label, or icon that is pure UI chrome — chrome is white/grey only.
2. Status colours appear as **small dots (6 px) or filled pills**, never as full-row backgrounds.
3. A positive delta = green; negative = red. Always paired with a ▲/▼ glyph so it reads without colour.
4. The blue accent is reserved for **selection**. Do not use blue for buttons, borders, or headings.
5. Maximum 6 distinct hues visible on screen at once.

---

## 3. Typography

### 3.1 Typeface

A **geometric-grotesque sans** with slightly rounded terminals and a large x-height. Numerals are proportional, clean, and tabular-friendly.

**Recommended stacks (closest matches, in order of fidelity):**

```css
--font-sans: "General Sans", "Satoshi", "Aeonik", "Inter", -apple-system,
             "Segoe UI", system-ui, sans-serif;
```

- Headings and hero numbers may use a slightly tighter optical size — set `letter-spacing: -0.02em`.
- All numeric columns (amounts, dates, axis values) should use `font-variant-numeric: tabular-nums;` so figures align vertically.

### 3.2 Type Scale

| Role | Size | Weight | Line height | Letter-spacing | Colour |
|---|---|---|---|---|---|
| **Page title** ("Overview") | 30–32 px | 500 (Medium) | 1.1 | −0.02em | `--text-primary` |
| **Hero metric** (big money figure) | 40–44 px | 600 (SemiBold) | 1.05 | −0.03em | `--text-primary` |
| **Card title** | 19–20 px | 500 | 1.2 | −0.01em | `--text-primary` |
| **Secondary metric** (in-card stat) | 26–30 px | 600 | 1.1 | −0.02em | `--text-primary` |
| **Section label** (e.g. "AI Summary") | 13 px | 500 | 1.4 | 0 | `--text-secondary` |
| **Body / paragraph** | 12.5–13 px | 400 | 1.55 | 0 | `--text-secondary` |
| **List row primary** (a name) | 13 px | 450–500 | 1.4 | 0 | `--text-secondary` |
| **List row amount** | 13 px | 500 | 1.4 | 0 | `--text-primary` |
| **Meta / caption** ("in 2 weeks") | 11.5 px | 400 | 1.4 | 0 | `--text-tertiary` |
| **Axis label** | 11 px | 400 | 1 | 0 | `--text-tertiary` |
| **Calendar weekday initial** | 11 px | 500 | 1 | 0.02em | `--text-tertiary` |
| **Calendar date** | 12.5 px | 450 | 1 | 0 | `--text-secondary` |
| **Segmented control label** | 12.5 px | 500 | 1 | 0 | inactive `--text-tertiary`, active `--text-on-inverse` |
| **Badge / pill text** | 11 px | 600 | 1 | 0.01em | contextual |
| **Placeholder text** | 12.5 px | 400 | 1 | 0 | `--text-tertiary` |

### 3.3 Writing Style (Copy Rules)

This is as important as the visuals — the tone is **terse, factual, lowercase-averse but never shouty**.

| Element | Rule | Pattern |
|---|---|---|
| Page / card titles | One word if possible. Sentence case. No punctuation. | `Overview`, `Revenue`, `Spending`, `Invoices` |
| Metric labels | Noun phrase, 1–3 words, Title Case for stat tiles, sentence case elsewhere | `Spending Trends`, `Customer Payments`, `Payment Score` |
| Deltas | Always `▲/▼ + number + %`, followed by muted comparison clause in lowercase | `▲ 8.3%` then `vs 24,280 last period` |
| Time filters | Single words, no "ly" mixing | `Weekly` `Monthly` `Yearly` `Range` |
| Dropdown filters | Natural phrase, sentence case, with chevron | `Last 30 Days ⌄` |
| Status labels | Single adjective, Title Case, always with a colour dot | `Paid` `Unpaid` `Pending` `Stable` `Processed` |
| Relative time | Lowercase, prefixed with "in" | `in 1 week`, `in 2 weeks`, `in 1 month` |
| AI / narrative copy | 2–3 full sentences, calm and declarative, no exclamation marks, no hype. Truncated with a `Read more` link. | *"Your financial activity this period remains stable. Revenue shows expected seasonal variation, spending is balanced across key categories. No unusual patterns det…"* |
| Insight footnote | One sentence, comparative, paired with a small icon | *"Most expenses come from A and B, while C shows a slight increase."* |
| Link actions | Verb-first, sentence case, trailing ↗ arrow | `View all invoices ↗` |
| Input placeholder | Conversational, lowercase after first word, with ellipsis | `Ask me anything…`, `Search` |

**Never use:** exclamation marks, emoji in data areas, ALL-CAPS labels, or marketing adjectives ("amazing", "powerful").

---

## 4. Spacing, Radius, Elevation

### 4.1 Spacing Scale (4 px base)

```
4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48
```

| Context | Value |
|---|---|
| Icon ↔ its label | 8 px |
| Inside pills/badges (horizontal) | 10–12 px |
| Inside pills/badges (vertical) | 5–6 px |
| Card internal padding | 20–24 px |
| Gap between cards (grid gutter) | 16–20 px |
| Gap between app frame edge and cards | 20 px |
| Sidebar rail ↔ content | 20 px |
| Vertical rhythm between stacked blocks in a card | 16 px |
| List row vertical padding | 12–14 px |

### 4.2 Corner Radius

| Element | Radius |
|---|---|
| Outer device/app frame | 28–32 px |
| Major card | 20–22 px |
| Nested tile / inner card | 14–16 px |
| Input field, search pill | 999 px (full) |
| Segmented control track | 999 px (full) |
| Segmented control active pill | 999 px (full) |
| Status pill / delta badge | 999 px (full) |
| Icon button (circular) | 50 % |
| Active nav item (squircle) | 14 px |
| Calendar date cell | 10 px |
| Chart bar | 6 px top corners only (`6px 6px 0 0`), or fully rounded 8 px for the active bar |
| Avatar | 50 % |

### 4.3 Elevation

Shadows are **almost absent**. Depth = surface value + border.

| Level | Definition |
|---|---|
| `elev-0` | Flat on canvas. No shadow. Used by all cards. |
| `elev-1` | `0 1px 2px rgba(0,0,0,0.4)` — nested tiles only |
| `elev-2` | `0 8px 24px rgba(0,0,0,0.55)` — floating tooltips, dropdowns, popovers |
| `frame` | Outer shell only: `0 40px 80px rgba(0,0,0,0.6)` plus a 1 px `--frame-highlight` inset on the top edge |

### 4.4 Background Texture

The page background (outside the app frame) carries a very low-contrast repeating pattern of thin **X / cross marks** on a large grid (~120 px spacing), drawn at ~3 % white opacity. It should be nearly invisible — it only registers as "not flat black".

```css
background-image:
  repeating-linear-gradient(45deg, rgba(255,255,255,.025) 0 1px, transparent 1px 60px),
  repeating-linear-gradient(-45deg, rgba(255,255,255,.025) 0 1px, transparent 1px 60px);
```

---

## 5. Layout Architecture

### 5.1 Overall Shell

```
┌──────────────────────────────────────────────────────────┐
│  PAGE BG (#171717, textured)                             │
│  ┌────────────────────────────────────────────────────┐  │
│  │  APP FRAME (#080808, r=30, big soft shadow)        │  │
│  │ ┌──┬───────────────────────────────────────────┐   │  │
│  │ │  │  HEADER BAR                               │   │  │
│  │ │S ├───────────────────────────────────────────┤   │  │
│  │ │I │  CONTENT GRID                             │   │  │
│  │ │D │                                           │   │  │
│  │ │E │                                           │   │  │
│  │ └──┴───────────────────────────────────────────┘   │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

- The app frame is inset ~7 % from the page edge on all sides.
- Aspect ratio of the frame ≈ **4:3** (desktop-tablet feel), max-width ~1280 px.

### 5.2 Content Grid

Two rows, asymmetric columns:

**Row 1** — `grid-template-columns: 1fr 340px;` gap 20 px
- Left: primary chart card (fills remaining width)
- Right: fixed-width calendar/utility card

**Row 2** — `grid-template-columns: 1fr 1fr 1fr;` gap 20 px
- Three equal cards. In the reference these are: AI assistant, distribution chart, and a transaction list.

**Row heights:** Row 1 ≈ 430 px, Row 2 ≈ 390 px. Cards fill their cell (`height: 100%`).

**Responsive collapse:**
- `< 1200px`: Row 1 → single column (chart on top, calendar below). Row 2 → 2 columns, third card spans full width.
- `< 768px`: everything single column; sidebar becomes a bottom tab bar or hamburger drawer.

### 5.3 Sidebar Rail

| Property | Value |
|---|---|
| Width | 72 px, fixed |
| Background | `--surface-1` (`#111113`), separated from content by a 1 px `--border-subtle` |
| Content | Logo (top) → nav icon stack (vertically centred-ish, starting ~180 px from top) → spacer → logout icon (bottom, 32 px inset) |
| Icon size | 20 px stroke icons, 1.6–1.75 px stroke weight |
| Icon spacing | 20 px vertical gap between items |
| Inactive icon colour | `--text-quaternary` (`#37363A`) |
| Hover icon colour | `--text-secondary` |
| **Active item** | 44×44 px squircle (r=14) filled `--surface-inverse` (white), icon inside is `--text-on-inverse` (near-black) |
| Logo mark | 40×40, geometric abstract shape (two mirrored arrow/chevron forms), white on transparent |

### 5.4 Header Bar

| Property | Value |
|---|---|
| Height | ~76 px |
| Padding | 0 24px |
| Left | Page title (30 px) |
| Right cluster | Search pill → user chip → notification button, 12 px gaps, right-aligned |
| Search pill | 230×44, r=999, bg `--surface-2`, 1 px `--border-card`, 16 px search icon `--text-tertiary` + placeholder text |
| User chip | Height 48, r=999, bg `--surface-2`, 1 px border. Contains: 32 px circular avatar → 2-line text stack (name 12.5 px `--text-primary` / email 11 px `--text-tertiary`) → 14 px chevron-down `--text-tertiary`. Horizontal padding 6 px left, 14 px right. |
| Notification button | 44×44 circle, bg `--surface-2`, 1 px border, 18 px bell icon. A 7 px `--danger` dot sits at the top-right with a 2 px `--surface-2` ring around it. |

---

## 6. Component Specifications

### 6.1 Card (base)

```
background: var(--surface-1);
border: 1px solid var(--border-card);
border-radius: 20px;
padding: 22px 24px;
display: flex; flex-direction: column;
```

**Card header row:** title on the left, controls on the right, `justify-content: space-between; align-items: center;` with 20 px bottom margin.

### 6.2 Segmented Control (time-range switcher)

| Part | Spec |
|---|---|
| Track | bg `--surface-2`, r=999, padding 4 px, 1 px `--border-card` |
| Item | 12.5 px / 500, padding 8px 16px, r=999, colour `--text-tertiary` |
| Active item | bg `--surface-inverse`, colour `--text-on-inverse`, subtle `0 1px 2px rgba(0,0,0,.4)` |
| Hover (inactive) | colour `--text-secondary` |
| Transition | `background 160ms ease, color 160ms ease` — or slide the white pill with a spring for extra polish |

An adjacent **icon button** (filter/settings) sits outside the track: 40×40 circle, bg `--surface-2`, 1 px border, 16 px icon `--text-secondary`, 10 px gap.

### 6.3 Hero Metric Block

```
[ $ 28,165 ]  [▲ 8.3%]   vs 24,280 last period
   40-44px     badge      12px --text-tertiary
```

- Currency symbol is the same size as the number but rendered at `--text-secondary`, with a 6 px gap before the figure.
- Delta badge: bg `--success-badge-bg`, text `#0A0A0A`, 11 px / 600, padding 4px 9px, r=999, with a 8 px ▲ glyph.
- Comparison clause sits 10 px to the right, baseline-aligned with the badge.

### 6.4 Bar Chart

| Property | Spec |
|---|---|
| Bar width | ~44 px |
| Bar gap | ~18 px |
| Inactive bar fill | `--surface-3` base + a **diagonal hatch overlay** at 45°, 2 px lines of `rgba(255,255,255,.03)` every 6 px |
| Inactive bar radius | `6px 6px 0 0` |
| **Cap marker** | Each inactive bar has a short horizontal line (≈24 px wide, 3 px tall, r=2) in `--text-quaternary` floating ~10 px above/inside its top edge — a "target/previous value" marker |
| **Active bar** | Solid `--accent-blue`, fully rounded (r=8 all corners), no hatch |
| Active bar inline label | Value text centred near the bottom inside the bar, 11.5 px / 600, colour `--text-on-inverse` at 85 % opacity |
| Active bar tooltip | Floating pill above the bar: bg `--accent-blue-muted`, r=999, padding 5px 11px, 11 px / 600 white text, with ▲ glyph. 8 px gap above the bar. |
| Y axis | Labels only, no gridlines. 11 px `--text-tertiary`, right-aligned, ~5 ticks. |
| X axis | Month/period labels, 11 px `--text-tertiary`, centred under each bar, 12 px below baseline. |
| Baseline | None (no visible axis line). |
| Chart area padding | 8 px top, 0 sides |

### 6.5 Calendar Card

| Part | Spec |
|---|---|
| Nav row | `‹` button — month + year label (14 px / 500, `--text-primary`) — `›` button. Buttons are 28×28 circles, bg `--surface-2`, 12 px chevron `--text-tertiary`. |
| Weekday header | 7 columns, single uppercase initial, 11 px `--text-tertiary`, centred, 12 px below nav |
| Date grid | `grid-template-columns: repeat(7, 1fr); gap: 6px;` |
| Date cell | 36×34, r=10, centred 12.5 px text `--text-secondary`, transparent bg |
| Cell hover | bg `--surface-3` |
| **Out-of-month cell** | No text. Filled with the same 45° hatch pattern used by inactive bars, at `rgba(255,255,255,.04)`, r=10 |
| **Selected date** | bg `--accent-blue`, text white/`--text-on-inverse`, r=10, plus a 4 px white dot centred 5 px below the numeral |
| Footer stat pill | Full-width tile: bg `--surface-2`, r=16, padding 14px 16px, 1 px border. Layout: 34×34 rounded-square icon holder (bg `--surface-3`, r=10) → large value (26–28 px / 600) → green delta text (11.5 px `--success-text` with ▲) pushed to the right. 16 px top margin. |

### 6.6 AI / Assistant Card

| Part | Spec |
|---|---|
| Title row | 16 px sparkle/star icon in `--accent-blue` (or white) → title 19 px / 500. On the right: a 30×30 circular "collapse/expand" icon button, bg `--surface-3`. |
| Sub-label | 13 px / 500 `--text-secondary`, 14 px below the title |
| Paragraph | 12.5 px / 400, `line-height: 1.55`, `--text-secondary`, clamped to 3 lines with a trailing inline link `Read more` in `--accent-blue-link` |
| Stat tile pair | 2-column grid, gap 12 px, 16 px top margin. Each tile: bg `--surface-2`, 1 px border, r=14, padding 14px 16px. Contains: label (12 px `--text-secondary`) on line 1, then value (28 px / 600 `--text-primary`) + status pill inline on line 2. |
| Status pill | 11 px / 600, padding 4px 9px, r=999. Filled with a *muted* version of its semantic colour: e.g. `background: rgba(251,130,34,.22); color: #FB8222;` |
| Input bar | Full width, height 44, r=999, bg `--surface-2`, 1 px `--border-card`, padding 0 16px. Placeholder 12.5 px `--text-tertiary`. A 16 px send/paper-plane icon sits at the right in `--text-secondary`. Sits at the bottom of the card (`margin-top: auto`). |

### 6.7 Donut / Distribution Card

| Part | Spec |
|---|---|
| Header | Title left; on the right a **dropdown pill**: bg `--surface-2`, r=999, padding 8px 14px, 12.5 px `--text-secondary` label + 12 px chevron |
| Donut geometry | Outer Ø ≈ 190 px, stroke width ≈ 30 px, so inner Ø ≈ 130 px |
| Segment gap | 3–4 px angular gap between segments (rounded stroke caps optional; reference uses butt caps with a gap) |
| Segment colours | Follow the chart palette order in §2.5 |
| Centre label | Value 26–28 px / 600 `--text-primary`; below it a 12 px `--text-tertiary` caption ("Total"). Vertically centred as a 2-line stack. |
| Hover tooltip | Small pill floating above the hovered segment: bg `--surface-3`, r=999, 1 px border, padding 5px 10px, 2 lines — value 11.5 px `--text-primary` and share % 10.5 px `--text-tertiary`. `elev-2` shadow. |
| Legend | Right-hand column, vertical stack, 10 px row gap. Each row: 7 px colour dot (r=50 %) + 12 px `--text-secondary` label, 10 px gap. Left-aligned. |
| Insight footer | Full-width tile at card bottom: bg `--surface-2`, r=14, padding 12px 14px, 1 px border. 16 px icon on the left (`--text-tertiary`), then 11.5 px `--text-secondary` sentence, `line-height: 1.5`. 16 px top margin. |

### 6.8 List / Transactions Card

| Part | Spec |
|---|---|
| Header | Title left; on the right a 30×30 circular `+` button, bg `--surface-3`, 14 px plus icon `--text-secondary` |
| **Meter strip** | Full-width tile, r=999 or 12, bg `--surface-2`, padding 10px 14px, 1 px border. Left: label 11.5 px `--text-secondary`. Centre: a *tick meter* — ~40 thin vertical bars, 2 px wide, 12 px tall, 3 px apart. Filled ticks use `--data-yellow` fading to `#F0E590`; unfilled ticks use `--text-quaternary`. Right: numeric score 13 px / 600 `--text-primary`. |
| List row | `display:grid; grid-template-columns: 76px 92px 1fr auto;` align-items center, padding 12px 0, separated by 1 px `--border-subtle` |
| Column 1 | Date (12.5 px `--text-secondary`) stacked over relative time (11 px `--text-tertiary`) |
| Column 2 | Status: 6 px colour dot + label, 11.5 px. Dot colour per §2.5; the label takes `--text-secondary`. |
| Column 3 | Name — 12.5 px `--text-secondary`, left-aligned |
| Column 4 | Amount — 12.5 px / 500 `--text-primary`, right-aligned, tabular-nums |
| Row hover | bg `--surface-2`, extend background 12 px beyond the text with a r=10 — a subtle "row lift" |
| Footer link | `View all invoices ↗` — 12 px `--text-secondary`, 14 px top margin, with a 12 px diagonal arrow icon 6 px after the text. Hover → `--text-primary`. |

---

## 7. Iconography

| Property | Spec |
|---|---|
| Style | Outline / stroke only. Rounded caps and joins. Geometric, minimal. |
| Stroke weight | 1.6–1.75 px at 20 px size (scale proportionally) |
| Sizes | 20 px (sidebar), 18 px (header buttons), 16 px (in-card actions), 14 px (chevrons), 12 px (inline arrows) |
| Colour | Inherits from the text ramp — never coloured, except the AI sparkle which may take `--accent-blue` |
| Library match | Lucide, Feather, or Phosphor (Regular) all fit this system |
| Special | The logo mark is a **solid** geometric glyph (not stroke) — two mirrored arrow/chevron forms inside an implied hexagon |

---

## 8. Interaction & Motion

| Interaction | Behaviour |
|---|---|
| Default transition | `all 160ms cubic-bezier(0.4, 0, 0.2, 1)` |
| Card hover | No movement. Border brightens to `--border-strong`. |
| Button / pill hover | Background steps one surface level lighter (e.g. `--surface-2` → `--surface-3`) |
| Nav item hover | Icon colour `--text-quaternary` → `--text-secondary` |
| Segmented control | The white pill **slides** to the new position: `transform 240ms cubic-bezier(0.34, 1.4, 0.64, 1)` (slight overshoot) |
| Chart bar hover | Bar lightens ~6 %; tooltip fades + rises 4 px over 140 ms |
| Donut segment hover | Segment scales outward 3 px from centre; all other segments drop to 55 % opacity |
| Calendar date hover | bg fades in over 120 ms |
| Focus ring | `outline: 2px solid var(--accent-blue); outline-offset: 2px;` — never remove it |
| Chart entry animation | Bars grow from baseline, staggered 40 ms apart, 500 ms `ease-out`. Donut sweeps clockwise over 700 ms. |
| Number entry | Hero metrics count up over ~600 ms `ease-out` |
| Loading state | Skeleton blocks in `--surface-2` with a slow left-to-right shimmer (`rgba(255,255,255,.04)`), 1.6 s loop |

---

## 9. Accessibility Notes

- `--text-secondary` (#A8A8AD) on `--surface-1` (#111113) ≈ **9.4:1** — passes AAA for body text.
- `--text-tertiary` (#6B6B70) on `--surface-1` ≈ **4.1:1** — acceptable for large/incidental text only. **Do not use it for critical labels.**
- Status is never communicated by colour alone — always dot + text label.
- Deltas always carry a ▲/▼ glyph in addition to green/red.
- Minimum interactive target: 32×32 px (sidebar items and header buttons meet 44 px).
- The hatch texture must not be the only signal for "disabled" — pair it with removed text or reduced opacity.

---

## 10. Implementation Starter — CSS Custom Properties

```css
:root{
  /* surfaces */
  --bg-page:#171717;
  --bg-frame:#080808;
  --bg-app:#0A0A0A;
  --surface-1:#111113;
  --surface-2:#171719;
  --surface-3:#1E1E20;
  --surface-inverse:#FFFFFF;

  /* borders */
  --border-card:rgba(255,255,255,.06);
  --border-subtle:rgba(255,255,255,.04);
  --border-strong:rgba(255,255,255,.10);

  /* text */
  --text-primary:#FFFFFF;
  --text-secondary:#A8A8AD;
  --text-tertiary:#6B6B70;
  --text-quaternary:#37363A;
  --text-on-inverse:#0A0A0A;

  /* accent */
  --accent-blue:#6DA4F8;
  --accent-blue-strong:#76AAFF;
  --accent-blue-muted:#6495E0;
  --accent-blue-link:#5B93F0;

  /* semantic */
  --success:#00B774;
  --success-soft:#48C783;
  --success-badge-bg:#69CB96;
  --success-text:#4BB279;
  --warning:#FB8222;
  --warning-soft:#FD802D;
  --danger:#DE4645;
  --data-yellow:#E2B621;
  --data-purple:#A78BFA;
  --data-grey:#4A4A4F;

  /* radius */
  --r-frame:30px;
  --r-card:20px;
  --r-tile:14px;
  --r-cell:10px;
  --r-full:999px;

  /* spacing */
  --s1:4px;  --s2:8px;  --s3:12px; --s4:16px;
  --s5:20px; --s6:24px; --s7:32px; --s8:40px;

  /* type */
  --font-sans:"General Sans","Satoshi","Inter",system-ui,sans-serif;

  /* elevation */
  --elev-1:0 1px 2px rgba(0,0,0,.4);
  --elev-2:0 8px 24px rgba(0,0,0,.55);
  --elev-frame:0 40px 80px rgba(0,0,0,.6);

  /* motion */
  --ease:cubic-bezier(.4,0,.2,1);
  --ease-spring:cubic-bezier(.34,1.4,.64,1);
  --dur-fast:140ms;
  --dur-base:160ms;
  --dur-slow:240ms;
}

/* reusable hatch texture for inactive bars & disabled cells */
.hatch{
  background-image:repeating-linear-gradient(
    45deg,
    rgba(255,255,255,.045) 0 2px,
    transparent 2px 6px
  );
}
```

---

## 11. Reproduction Checklist

Work through this in order to rebuild the design faithfully:

1. Set the page background to `--bg-page` and apply the faint X-cross texture.
2. Place the app frame: inset ~7 %, `--bg-frame`, `--r-frame`, `--elev-frame`, 1 px top-edge highlight.
3. Build the 72 px sidebar rail with logo, icon stack, and one white squircle active item.
4. Build the 76 px header: title left, then search pill + user chip + notification button right.
5. Lay the content grid: Row 1 `1fr / 340px`, Row 2 `1fr / 1fr / 1fr`, 20 px gutters.
6. Apply the base card recipe to all five panels.
7. Build components in this order: segmented control → hero metric → bar chart (with hatch + cap markers + one blue bar) → calendar → AI card → donut → list card.
8. Confirm the **one-blue-element rule**: exactly one selected bar and one selected date, nothing else blue.
9. Verify colour only appears in: deltas, chart segments, status dots, and the single accent selection.
10. Add hover states, then motion, then focus rings.
11. Test at 1200 px and 768 px breakpoints for the responsive collapse described in §5.2.

---

*This specification describes visual language only. Substitute your own labels, metrics, and data while keeping every structural, chromatic, typographic, and spatial rule intact.*
