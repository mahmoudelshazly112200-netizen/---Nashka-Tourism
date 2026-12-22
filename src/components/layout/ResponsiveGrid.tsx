import React from 'react';
import { ResponsiveGrid as BaseResponsiveGrid, type ResponsiveGridProps } from './SectionSystem';

export interface AutoGridProps {
  minItemWidth?: string;
  mode?: 'fit' | 'fill';
  as?: 'div' | 'ul' | 'ol';
  className?: string;
  children: React.ReactNode;
}

/**
 * AutoGrid — Intrinsic CSS Grid using auto-fit/auto-fill & minmax() without forced breakpoints
 */
export function AutoGrid({
  minItemWidth = '16rem',
  mode = 'fit',
  as = 'div',
  className = '',
  children,
}: AutoGridProps) {
  const Component = as;
  const classes = [
    'nk-grid-auto',
    mode === 'fill' ? 'nk-grid-auto--fill' : '',
    as === 'ul' || as === 'ol' ? 'm-0 p-0 list-none' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component
      className={classes}
      style={{ ['--nk-grid-min' as string]: minItemWidth }}
    >
      {children}
    </Component>
  );
}

export { BaseResponsiveGrid as ResponsiveGrid, type ResponsiveGridProps };
