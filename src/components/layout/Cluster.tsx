import React from 'react';

export interface ClusterProps {
  gap?: string;
  justify?: React.CSSProperties['justifyContent'];
  align?: React.CSSProperties['alignItems'];
  as?: 'div' | 'ul' | 'nav';
  className?: string;
  children: React.ReactNode;
}

/**
 * Cluster — Wrapping horizontal inline primitive for buttons, links, and metadata rows
 */
export function Cluster({
  gap,
  justify,
  align,
  as = 'div',
  className = '',
  children,
}: ClusterProps) {
  const Component = as;
  const style: React.CSSProperties = {};
  if (gap) (style as Record<string, string>)['--nk-cluster-gap'] = gap;
  if (justify) (style as Record<string, string>)['--nk-cluster-justify'] = String(justify);
  if (align) (style as Record<string, string>)['--nk-cluster-align'] = String(align);

  return (
    <Component
      className={['nk-cluster', as === 'ul' ? 'm-0 p-0 list-none' : '', className]
        .filter(Boolean)
        .join(' ')}
      style={Object.keys(style).length > 0 ? style : undefined}
    >
      {children}
    </Component>
  );
}
