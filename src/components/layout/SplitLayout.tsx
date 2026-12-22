import React from 'react';

export type SplitVariant = 'even' | 'start-wide' | 'end-wide' | 'sidebar';

export interface SplitLayoutProps {
  variant?: SplitVariant;
  gap?: string;
  align?: React.CSSProperties['alignItems'];
  className?: string;
  children: React.ReactNode;
}

const VARIANT_CLASS: Record<SplitVariant, string> = {
  even: 'nk-split--even',
  'start-wide': 'nk-split--start-wide',
  'end-wide': 'nk-split--end-wide',
  sidebar: 'nk-split--sidebar',
};

/**
 * SplitLayout — Responsive RTL-aware 2-column split (stacks vertically on mobile)
 */
export function SplitLayout({
  variant = 'even',
  gap,
  align,
  className = '',
  children,
}: SplitLayoutProps) {
  const style: React.CSSProperties = {};
  if (gap) (style as Record<string, string>)['--nk-split-gap'] = gap;
  if (align) (style as Record<string, string>)['--nk-split-align'] = String(align);

  return (
    <div
      className={['nk-split', VARIANT_CLASS[variant], className].filter(Boolean).join(' ')}
      style={Object.keys(style).length > 0 ? style : undefined}
    >
      {children}
    </div>
  );
}
