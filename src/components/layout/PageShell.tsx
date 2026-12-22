import React from 'react';

export interface PageShellProps {
  children: React.ReactNode;
  dir?: 'rtl' | 'ltr';
  className?: string;
}

/**
 * PageShell — Layer 00 Full-Width Page Shell
 * Provides fluid full-width framing with RTL/LTR direction and dynamic viewport height.
 */
export function PageShell({
  children,
  dir = 'rtl',
  className = '',
}: PageShellProps) {
  return (
    <div dir={dir} className={['nk-page-shell', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
