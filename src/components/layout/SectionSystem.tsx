import React from 'react';
import { Link } from 'react-router-dom';
import { NavChevronRightDuotoneIcon } from '../ui/NashkaDuotoneIcons';
import { NashkaIcon } from '../ui/NashkaIcon';
import { SectionLayoutPattern } from '../../styles/layoutSystem';

/* ============================================================================
   1. SectionContainer — Unified 1280px Content Rail Across All Viewports
   ============================================================================ */

export type SectionContainerSize = 'standard' | 'narrow' | 'prose' | 'full';

export interface SectionContainerProps {
  size?: SectionContainerSize;
  className?: string;
  children: React.ReactNode;
}

const CONTAINER_SIZE_CLASSES: Record<SectionContainerSize, string> = {
  standard: 'nashka-container',
  narrow: 'nashka-container max-w-[640px]',
  prose: 'nashka-container max-w-[var(--measure-prose)]',
  full: 'w-full',
};

export function SectionContainer({
  size = 'standard',
  className = '',
  children,
}: SectionContainerProps) {
  const classes = [CONTAINER_SIZE_CLASSES[size], className].filter(Boolean).join(' ');
  return <div className={classes}>{children}</div>;
}

/* ============================================================================
   2. SectionWrapper — Standardized Section Rhythm, Surface Alternation & Anchors
   ============================================================================ */

export type SectionVariant =
  | 'primary'
  | 'related'
  | 'compact'
  | 'afterHero'
  | 'beforeFooter';

export type SectionSurface = 'canvas' | 'subtle' | 'dark';

export interface SectionWrapperProps {
  id?: string;
  as?: 'section' | 'div' | 'aside';
  dir?: 'rtl' | 'ltr';
  ariaLabelledBy?: string;
  ariaLabel?: string;
  variant?: SectionVariant;
  surface?: SectionSurface;
  layoutPattern?: SectionLayoutPattern;
  divider?: boolean;
  contained?: boolean;
  containerSize?: SectionContainerSize;
  className?: string;
  containerClassName?: string;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<SectionVariant, string> = {
  primary: 'nashka-section--primary',
  related: 'nashka-section--related',
  compact: 'nashka-section--compact',
  afterHero: 'nashka-section--after-hero',
  beforeFooter: 'nashka-section--before-footer',
};

const SURFACE_CLASSES: Record<SectionSurface, string> = {
  canvas: 'bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)]',
  subtle: 'bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]',
  dark: 'bg-[var(--color-primary-dark)] text-[var(--color-white)]',
};

const DIVIDER_CLASSES: Record<SectionSurface, string> = {
  canvas: 'border-b border-[var(--color-border-hairline)]',
  subtle: 'border-b border-[var(--color-border-hairline)]',
  dark: 'border-b border-[var(--color-primary-hover)]',
};

export function SectionWrapper({
  id,
  as = 'section',
  dir = 'rtl',
  ariaLabelledBy,
  ariaLabel,
  variant = 'primary',
  surface = 'canvas',
  layoutPattern,
  divider = variant !== 'beforeFooter',
  contained = true,
  containerSize = 'standard',
  className = '',
  containerClassName = '',
  children,
}: SectionWrapperProps) {
  const Component = as;
  const sectionClass = [
    'relative w-full',
    VARIANT_CLASSES[variant],
    SURFACE_CLASSES[surface],
    divider ? DIVIDER_CLASSES[surface] : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component
      id={id}
      dir={dir}
      data-surface={surface}
      data-layout-pattern={layoutPattern}
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      className={sectionClass}
    >
      {contained ? (
        <SectionContainer size={containerSize} className={containerClassName}>
          {children}
        </SectionContainer>
      ) : (
        children
      )}
    </Component>
  );
}

/* ============================================================================
   3. SectionContent — Vertical Rhythm & Reading Measure Within a Section
   ============================================================================ */

export interface SectionContentProps {
  spacing?: 'none' | 'compact' | 'default' | 'relaxed';
  maxWidth?: 'full' | 'prose';
  className?: string;
  children: React.ReactNode;
}

const CONTENT_SPACING_CLASSES: Record<NonNullable<SectionContentProps['spacing']>, string> = {
  none: '',
  compact: 'space-y-[var(--space-4)]',
  default: 'space-y-[var(--section-subsection-gap)]',
  relaxed: 'space-y-[var(--space-8)]',
};

export function SectionContent({
  spacing = 'none',
  maxWidth = 'full',
  className = '',
  children,
}: SectionContentProps) {
  const classes = [
    'w-full',
    CONTENT_SPACING_CLASSES[spacing],
    maxWidth === 'prose' ? 'type-prose mx-auto' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <div className={classes}>{children}</div>;
}

/* ============================================================================
   4. SectionGrid — Architectural Grid Presets (12 / 8 / 4 Column Blueprint)
   ============================================================================ */

export type SectionGridPreset =
  | '12-col'
  | 'split-50-50'
  | 'split-45-55'
  | 'split-55-45'
  | 'split-36-64'
  | 'split-58-42'
  | 'cards-2'
  | 'cards-2-to-3'
  | 'cards-3'
  | 'cards-4'
  | 'steps-5'
  | 'steps-7'
  | 'bento-journey'
  | 'accordion-2';

export type SectionGridGap = 'none' | 'hairline' | 'tight' | 'compact' | 'default' | 'relaxed';

export interface SectionGridProps {
  preset?: SectionGridPreset;
  gap?: SectionGridGap;
  align?: 'stretch' | 'start' | 'center';
  equalHeight?: boolean;
  as?: 'div' | 'ul' | 'ol' | 'dl';
  className?: string;
  testId?: string;
  role?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

const GRID_PRESET_CLASSES: Record<SectionGridPreset, string> = {
  '12-col': 'grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12',
  'split-50-50': 'grid grid-cols-1 md:grid-cols-2',
  'split-45-55': 'grid grid-cols-1 md:grid-cols-[minmax(0,45fr)_minmax(0,55fr)]',
  'split-55-45': 'grid grid-cols-1 md:grid-cols-[minmax(0,55fr)_minmax(0,45fr)]',
  'split-36-64': 'grid grid-cols-1 md:grid-cols-[minmax(0,36fr)_minmax(0,64fr)]',
  'split-58-42': 'grid grid-cols-1 lg:grid-cols-12',
  'cards-2': 'grid grid-cols-1 md:grid-cols-2',
  'cards-2-to-3': 'grid grid-cols-2 md:grid-cols-3',
  'cards-3': 'grid grid-cols-1 md:grid-cols-3',
  'cards-4': 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  'steps-5': 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 lg:grid-cols-5',
  'steps-7': 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7',
  'bento-journey':
    'grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-12 md:grid-rows-[190px_190px] lg:grid-rows-[212px_212px] xl:grid-rows-[224px_224px]',
  'accordion-2': 'grid grid-cols-1 md:grid-cols-2',
};

const GRID_GAP_CLASSES: Record<SectionGridGap, string> = {
  none: 'gap-0',
  hairline: 'gap-px bg-[var(--color-border-subtle)]',
  tight: 'gap-[var(--grid-gap)]',
  compact: 'gap-[var(--grid-gap)]',
  default: 'gap-[var(--grid-gap)]',
  relaxed: 'gap-[var(--grid-gap-split)]',
};

const GRID_ALIGN_CLASSES: Record<NonNullable<SectionGridProps['align']>, string> = {
  stretch: 'items-stretch',
  start: 'items-start',
  center: 'items-center',
};

export function SectionGrid({
  preset = '12-col',
  gap = 'default',
  align = 'stretch',
  equalHeight = false,
  as = 'div',
  className = '',
  testId,
  role,
  ariaLabel,
  children,
}: SectionGridProps) {
  const Component = as;
  const resetList = as === 'ul' || as === 'ol' || as === 'dl' ? 'm-0 p-0 list-none' : '';
  const classes = [
    resetList,
    'w-full',
    GRID_PRESET_CLASSES[preset],
    GRID_GAP_CLASSES[gap],
    GRID_ALIGN_CLASSES[align],
    equalHeight ? 'auto-rows-fr' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component
      data-testid={testId}
      role={role}
      aria-label={ariaLabel}
      className={classes}
    >
      {children}
    </Component>
  );
}

/* ============================================================================
   5. ResponsiveGrid — Declarative Breakpoint-Aware Multi-Column Grid
   ============================================================================ */

type ColCount = 1 | 2 | 3 | 4 | 5 | 6 | 8 | 12;

export interface ResponsiveGridProps {
  cols?: {
    base?: ColCount;
    sm?: ColCount;
    md?: ColCount;
    lg?: ColCount;
    xl?: ColCount;
  };
  gap?: SectionGridGap;
  equalHeight?: boolean;
  as?: 'div' | 'ul' | 'ol' | 'dl';
  className?: string;
  testId?: string;
  children: React.ReactNode;
}

const BASE_COLS: Record<ColCount, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
  8: 'grid-cols-8',
  12: 'grid-cols-12',
};
const SM_COLS: Record<ColCount, string> = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
  5: 'sm:grid-cols-5',
  6: 'sm:grid-cols-6',
  8: 'sm:grid-cols-8',
  12: 'sm:grid-cols-12',
};
const MD_COLS: Record<ColCount, string> = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-4',
  5: 'md:grid-cols-5',
  6: 'md:grid-cols-6',
  8: 'md:grid-cols-8',
  12: 'md:grid-cols-12',
};
const LG_COLS: Record<ColCount, string> = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
  5: 'lg:grid-cols-5',
  6: 'lg:grid-cols-6',
  8: 'lg:grid-cols-8',
  12: 'lg:grid-cols-12',
};
const XL_COLS: Record<ColCount, string> = {
  1: 'xl:grid-cols-1',
  2: 'xl:grid-cols-2',
  3: 'xl:grid-cols-3',
  4: 'xl:grid-cols-4',
  5: 'xl:grid-cols-5',
  6: 'xl:grid-cols-6',
  8: 'xl:grid-cols-8',
  12: 'xl:grid-cols-12',
};

export function ResponsiveGrid({
  cols = { base: 1, sm: 2, lg: 3 },
  gap = 'default',
  equalHeight = true,
  as = 'div',
  className = '',
  testId,
  children,
}: ResponsiveGridProps) {
  const Component = as;
  const resetList = as === 'ul' || as === 'ol' || as === 'dl' ? 'm-0 p-0 list-none' : '';
  const classes = [
    resetList,
    'grid w-full items-stretch',
    equalHeight ? 'auto-rows-fr' : '',
    cols.base ? BASE_COLS[cols.base] : 'grid-cols-1',
    cols.sm ? SM_COLS[cols.sm] : '',
    cols.md ? MD_COLS[cols.md] : '',
    cols.lg ? LG_COLS[cols.lg] : '',
    cols.xl ? XL_COLS[cols.xl] : '',
    GRID_GAP_CLASSES[gap],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component data-testid={testId} className={classes}>
      {children}
    </Component>
  );
}

/* ============================================================================
   6. SectionActions — Standardized CTA Container (>=48px Mobile Touch Discipline)
   ============================================================================ */

export interface SectionActionsProps {
  align?: 'center' | 'start' | 'end' | 'between';
  spacing?: 'none' | 'sm' | 'md' | 'lg';
  stackOnMobile?: boolean;
  fullWidth?: boolean;
  className?: string;
  children: React.ReactNode;
}

const ACTIONS_ALIGN: Record<NonNullable<SectionActionsProps['align']>, string> = {
  center: 'justify-center',
  start: 'justify-start',
  end: 'justify-end',
  between: 'justify-between',
};

const ACTIONS_SPACING: Record<NonNullable<SectionActionsProps['spacing']>, string> = {
  none: '',
  sm: 'mt-[var(--space-4)]',
  md: 'mt-[var(--section-cta-gap)]',
  lg: 'mt-[var(--space-8)]',
};

export function SectionActions({
  align = 'center',
  spacing = 'md',
  stackOnMobile = true,
  fullWidth = true,
  className = '',
  children,
}: SectionActionsProps) {
  const classes = [
    fullWidth ? 'w-full' : 'w-full md:w-auto',
    'flex flex-wrap gap-[var(--space-3)]',
    stackOnMobile
      ? 'flex-col sm:flex-row items-stretch sm:items-center'
      : 'flex-row items-center',
    ACTIONS_ALIGN[align],
    ACTIONS_SPACING[spacing],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <div className={classes}>{children}</div>;
}

/* ============================================================================
   7. BackToHomeLink — Consistent Subpage Return Action
   ============================================================================ */

export interface BackToHomeLinkProps {
  label?: string;
  to?: string;
  className?: string;
}

export function BackToHomeLink({
  label = 'العودة للرئيسية',
  to = '/',
  className = '',
}: BackToHomeLinkProps) {
  return (
    <Link
      to={to}
      className={[
        'inline-flex items-center gap-[8px] type-badge text-[var(--color-primary)] hover:text-[var(--color-gold-accessible)] min-h-[44px] py-[8px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <NashkaIcon icon={NavChevronRightDuotoneIcon} size="sm" tone="gold" />
      <span>{label}</span>
    </Link>
  );
}

