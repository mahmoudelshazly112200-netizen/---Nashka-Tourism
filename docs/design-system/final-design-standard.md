# NASHKA DIGITAL VISUAL & UX MASTER STANDARD
## الإغلاق الهندسي والتصميمي النهائي لمنصة نشكا للسياحة (FINAL 01)

### 01 — Overview & Governance
This document is the final consolidated visual, UX, and component governance standard for NASHKA TOURISM, building directly on `src/styles/design-tokens.css`, `src/styles/tokens.ts`, `docs/design-system/visual-identity.md`, `docs/design-system/color-system.md`, and `docs/design-system/typography-system.md`.

### 02 — Typography & Arabic Script Integrity
- **Primary Font:** Cairo (weights: 400, 600, 700) for all Arabic interface text.
- **Secondary Font:** Inter (`font-nums`, tabular numerals) for all pricing, currency, dates, and numerical data.
- **RTL & Bidi:** Explicit `dir="rtl"` and `[unicode-bidi:isolate]` on LTR numerical spans across all components.
- **Script & Zoom Guards:** Zero tatweel (`U+0640`), zero Arabic letter-spacing (`tracking-*`), zero bare `vw` font sizes in `clamp()`, and zero text below `12px`. Hero headings and form step headers wrap gracefully below `640px` (`sm:whitespace-nowrap`) to prevent clipping at `320px` width or `200%` text zoom.

### 03 — Spacing, Grid Geometry & Surface Alternation
- **Base Unit:** `4px` spacing scale (with `2px` hairline exception only where visually required).
- **Max Container Width:** `1280px` (`.nashka-container`) across all pages and standalone Hero components (`HeroSection`, `NashkaHero`).
- **Grid Systems:** Mobile (`4` cols, `16px` gutter), Tablet (`8` cols, `20px` gutter), Desktop (`12` cols, `24px` gutter).
- **Section Cadence:** Primary sections `48px / 64px / 80px`; Related sections `32px / 40px / 48px`; Compact sections `24px / 32px / 32px`.
- **Homepage Surface Alternation:** Strict band alternation enforced across `HomePage`:
  `Hero (canvas)` → `VisaDetails (subtle)` → `VisaBenefits (canvas)` → `RequiredDocuments (subtle)` → `ApplicationSteps (canvas)` → `Pricing (subtle)` → `Journey (canvas)` → `Testimonials (dark)` → `Faq (canvas)` → `FinalCta (subtle)`.

### 04 — Hero Reference Vertical Rhythm (Desktop `>= 1024px`)
- Eyebrow → H1: `8px` (`--hero-eyebrow-h1-gap`)
- H1 → Lead: `12px` (`--hero-h1-lead-gap`)
- Lead → Description: `12px` (`--hero-lead-desc-gap`)
- Description → Primary CTA: `24px` (`--hero-gap`)
- Primary CTA → Trust Indicators: `20px` (`--cta-gap`)

### 05 — Color System (WCAG 2.2 AA Compliant)
- **Primary Royal Blue:** `#2E2F7F` (`--color-primary`)
- **Deep Navy:** `#1B1C54` (`--color-primary-dark`)
- **Night Navy:** `#12133D` (`--color-midnight-navy`)
- **Primary Gold:** `#C9A13B` (`--color-gold`)
- **Text Gold (AA Approved):** `#88681C` (`--color-gold-accessible`)
- **Neutral Canvas / Subtle Surface:** `#FFFFFF` / `#F7F8FB`
- **Text Primary / Secondary:** `#161616` / `#4B5565`
- **Semantic Success / Error:** `#15803D` / `#B82534`

### 06 — SVG Icons, Cards, Buttons & Accessibility Contract
- **Unique SVG DOM IDs:** All multi-instance custom SVG icons (including all 8 emblems in `src/sections/Benefits/BenefitIcons.tsx`) must scope `<linearGradient>` IDs via React `useId()` to prevent duplicate DOM ID collisions when rendered simultaneously in selector lists and spotlight views.
- **Touch Targets:** Minimum `44×44px` on all interactive buttons, drawer controls, modal controls, pagination controls, and inline form action buttons (including `"تعديل البيانات"` in `VisaApplicationForm.tsx`).
- **Form & Modal Accessibility:** All inputs, selects, and textareas (`TextField`, `SelectField`, `TextAreaField`) wire both `errorId` and `hintId` to `aria-describedby`. All interactive buttons and modal controls expose visible `focus-visible` outlines.
- **Reduced Motion:** All entrance transitions (`NashkaReveal`) and hover transforms honor `prefers-reduced-motion: reduce`.
- **Approved Commercial Reference:** Saudi Tourist Visa service fee `9,500 جنيه للفرد` (Umrah barcode fee `4,500 جنيه` separate when requested).

### 07 — Documented Exceptions
- `src/sections/FAQ/FaqSection.tsx` retains `sm:pr-[38px]` on expanded answer panels to align answer text cleanly beneath the two-digit RTL question index.
- `src/pages/Admin/*` operates as an internal back-office interface separate from public brand marketing surfaces.
