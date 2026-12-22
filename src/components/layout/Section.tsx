import React from 'react';
import { Container, type ContainerSize } from './Container';

export type SectionShellSurface = 'canvas' | 'subtle' | 'warm' | 'dark' | 'transparent';
export type SectionShellPadding = 'default' | 'hero' | 'compact' | 'flush';

export interface SectionProps {
  id?: string;
  as?: 'section' | 'div' | 'aside';
  dir?: 'rtl' | 'ltr';
  surface?: SectionShellSurface;
  padding?: SectionShellPadding;
  container?: ContainerSize | false;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  className?: string;
  containerClassName?: string;
  children: React.ReactNode;
}

const SURFACE_CLASS: Record<SectionShellSurface, string> = {
  canvas: 'nk-section-shell--canvas',
  subtle: 'nk-section-shell--subtle',
  warm: 'nk-section-shell--warm',
  dark: 'nk-section-shell--dark',
  transparent: '',
};

const PADDING_CLASS: Record<SectionShellPadding, string> = {
  default: '',
  hero: 'nk-section-shell--hero',
  compact: 'nk-section-shell--compact',
  flush: 'nk-section-shell--flush',
};

/**
 * Section — Layer 01 Full-Bleed Section Shell + optional Layer 02 Container
 */
export function Section({
  id,
  as = 'section',
  dir,
  surface = 'canvas',
  padding = 'default',
  container = 'standard',
  ariaLabel,
  ariaLabelledBy,
  className = '',
  containerClassName = '',
  children,
}: SectionProps) {
  const Component = as;
  const classes = [
    'nk-section-shell',
    SURFACE_CLASS[surface],
    PADDING_CLASS[padding],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component
      id={id}
      dir={dir}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={classes}
    >
      {container === false ? (
        children
      ) : (
        <Container size={container} className={containerClassName}>
          {children}
        </Container>
      )}
    </Component>
  );
}
