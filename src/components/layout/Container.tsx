import React from 'react';

export type ContainerSize =
  | 'bleed'
  | 'full'
  | 'ultra-wide'
  | 'wide'
  | 'standard'
  | 'compact'
  | 'reading';

export interface ContainerProps {
  size?: ContainerSize;
  as?: 'div' | 'section' | 'article' | 'header' | 'footer';
  className?: string;
  children: React.ReactNode;
}

const SIZE_CLASS: Record<ContainerSize, string> = {
  bleed: 'nk-container--bleed',
  full: 'nk-container--full',
  'ultra-wide': 'nk-container--ultra-wide',
  wide: 'nk-container--wide',
  standard: 'nk-container--standard',
  compact: 'nk-container--compact',
  reading: 'nk-container--reading',
};

/**
 * Container — Layer 02 Centralized Content Container
 * Fluid horizontal padding with automatic nested-padding suppression.
 */
export function Container({
  size = 'standard',
  as = 'div',
  className = '',
  children,
}: ContainerProps) {
  const Component = as;
  const classes = ['nk-container', SIZE_CLASS[size], className].filter(Boolean).join(' ');
  return <Component className={classes}>{children}</Component>;
}
