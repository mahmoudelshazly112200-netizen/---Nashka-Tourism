/**
 * NASHKA TOURISM — Master Layout, Spacing, Typography & Grid System Registry
 * Central structural contract synchronized with `src/styles/design-tokens.css` and `src/styles/tokens.ts`.
 */

import { NASHKA_DESIGN_TOKENS } from './tokens';

export const DesignTokens = NASHKA_DESIGN_TOKENS;

export const SpacingSystem = {
  baseUnitPx: 4,
  scale: NASHKA_DESIGN_TOKENS.spacing,
  sectionVerticalPx: NASHKA_DESIGN_TOKENS.layout.sectionGapPx,
  relatedSectionVerticalPx: NASHKA_DESIGN_TOKENS.layout.relatedSectionGapPx,
  compactSectionVerticalPx: NASHKA_DESIGN_TOKENS.layout.compactSectionGapPx,
  containerPaddingPx: NASHKA_DESIGN_TOKENS.layout.containerPaddingPx,
  maxContentWidthPx: NASHKA_DESIGN_TOKENS.layout.maxContentWidthPx,
  cssVars: {
    sectionBandPy: 'var(--section-band-py)',
    sectionRelatedBandPy: 'var(--section-related-band-py)',
    sectionCompactBandPy: 'var(--section-compact-band-py)',
    sectionHeadingGap: 'var(--section-heading-gap)',
    sectionSubsectionGap: 'var(--section-subsection-gap)',
    sectionCtaGap: 'var(--section-cta-gap)',
    containerMax: 'var(--container-max)',
    containerPadding: 'var(--container-padding)',
    gridGap: 'var(--grid-gap)',
    gridGapCompact: 'var(--grid-gap-compact)',
    cardPadding: 'var(--card-padding)',
    cardContentGap: 'var(--card-content-gap)',
  },
} as const;

export const TypographySystem = {
  ...NASHKA_DESIGN_TOKENS.typography,
  classes: {
    display: 'type-display',
    heroH1: 'type-hero-h1',
    pageH1: 'type-page-h1',
    sectionH2: 'type-section-h2',
    h3: 'type-h3',
    h3Panel: 'type-h3-panel',
    h3Spotlight: 'type-h3-spotlight',
    h4: 'type-h4',
    eyebrow: 'type-eyebrow',
    bodyLarge: 'type-body-lg',
    body: 'type-body',
    description: 'type-desc',
    caption: 'type-caption',
    helper: 'type-helper',
    label: 'type-label',
    button: 'type-btn',
    buttonSm: 'type-btn-sm',
    buttonLg: 'type-btn-lg',
    badge: 'type-badge',
    numeric: 'type-numeral',
    price: 'type-price',
    input: 'type-input',
    error: 'type-error',
    nav: 'type-nav',
    prose: 'type-prose',
    bidiLtr: 'type-bidi-ltr',
  },
} as const;

export const GridSystem = {
  breakpoints: NASHKA_DESIGN_TOKENS.breakpoints,
  columns: {
    mobile: NASHKA_DESIGN_TOKENS.grid.mobile.columns, // 4 columns (< 768px)
    tablet: NASHKA_DESIGN_TOKENS.grid.tablet.columns, // 8 columns (768px - 1023px)
    desktop: NASHKA_DESIGN_TOKENS.grid.desktop.columns, // 12 columns (>= 1024px)
  },
  guttersPx: {
    mobile: NASHKA_DESIGN_TOKENS.grid.mobile.gutterPx,
    tablet: NASHKA_DESIGN_TOKENS.grid.tablet.gutterPx,
    desktop: NASHKA_DESIGN_TOKENS.grid.desktop.gutterPx,
  },
  auditViewports: [320, 360, 375, 390, 414, 430, 600, 768, 820, 1024, 1280, 1366, 1440, 1536, 1920, 2560] as const,
} as const;

export type SectionLayoutPattern =
  | 'split'
  | 'symmetrical'
  | 'asymmetrical'
  | 'cards'
  | 'featured'
  | 'timeline'
  | 'gallery'
  | 'centered'
  | 'accordion';
