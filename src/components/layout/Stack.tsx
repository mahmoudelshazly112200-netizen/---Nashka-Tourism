import React from 'react';

export interface StackProps {
  gap?: string;
  as?: 'div' | 'ul' | 'ol' | 'section';
  className?: string;
  children: React.ReactNode;
}

/**
 * Stack — Vertical rhythm primitive controlled by centralized spacing tokens
 */
export function Stack({
  gap,
  as = 'div',
  className = '',
  children,
}: StackProps) {
  const Component = as;
  const classes = [
    'nk-stack',
    as === 'ul' || as === 'ol' ? 'm-0 p-0 list-none' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component
      className={classes}
      style={gap ? { ['--nk-stack-gap' as string]: gap } : undefined}
    >
      {children}
    </Component>
  );
}
