import React from 'react';
import { CustomerLayout } from './CustomerLayout';

export interface PageLayoutProps {
  children: React.ReactNode;
  showPricingInFooter?: boolean;
  navLinks?: ReadonlyArray<{ label: string; href: string }>;
  headerCtaLabel?: string;
  headerCtaTo?: string;
  headerCtaHref?: string;
  onHeaderCtaClick?: () => void;
  hasDarkHero?: boolean;
  fixedHeader?: boolean;
  integrateHeader?: boolean;
}

/**
 * PageLayout — Master Page Shell
 * Unifies RTL layout framing, skip-to-content landmark, navigation header,
 * main content container, footer, and global privacy/support overlays.
 */
export function PageLayout(props: PageLayoutProps) {
  return <CustomerLayout {...props} />;
}
