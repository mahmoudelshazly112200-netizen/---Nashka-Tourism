import React from 'react';

export type NashkaSectionVariant =
  | 'primary'
  | 'related'
  | 'compact'
  | 'afterHero'
  | 'beforeFooter';

export type NashkaSectionSurface = 'canvas' | 'subtle' | 'dark';

export interface NashkaSectionProps {
  id?: string;
  as?: 'section' | 'div';
  dir?: 'rtl' | 'ltr';
  ariaLabelledBy?: string;
  ariaLabel?: string;
  variant?: NashkaSectionVariant;
  surface?: NashkaSectionSurface;
  divider?: boolean;
  contained?: boolean;
  className?: string;
  containerClassName?: string;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<NashkaSectionVariant, string> = {
  primary: 'nashka-section--primary',
  related: 'nashka-section--related',
  compact: 'nashka-section--compact',
  afterHero: 'nashka-section--after-hero',
  beforeFooter: 'nashka-section--before-footer',
};

const SURFACE_CLASSES: Record<NashkaSectionSurface, string> = {
  canvas: 'bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)]',
  subtle: 'bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]',
  dark: 'bg-[var(--color-primary-dark)] text-[var(--color-white)]',
};

const DIVIDER_CLASSES: Record<NashkaSectionSurface, string> = {
  canvas: 'border-b border-[var(--color-border-hairline)]',
  subtle: 'border-b border-[var(--color-border-hairline)]',
  dark: 'border-b border-[var(--color-primary-hover)]',
};

export function NashkaSection({
  id,
  as = 'section',
  dir = 'rtl',
  ariaLabelledBy,
  ariaLabel,
  variant = 'primary',
  surface = 'canvas',
  divider = variant !== 'beforeFooter',
  contained = true,
  className = '',
  containerClassName = '',
  children,
}: NashkaSectionProps) {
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

  const containerClass = ['nashka-container', containerClassName]
    .filter(Boolean)
    .join(' ');

  return (
    <Component
      id={id}
      dir={dir}
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      className={sectionClass}
    >
      {contained ? <div className={containerClass}>{children}</div> : children}
    </Component>
  );
}
