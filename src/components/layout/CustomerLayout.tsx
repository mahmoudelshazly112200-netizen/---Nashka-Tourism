import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from '../navigation/Navbar';
import { Footer } from './Footer';
import { FloatingWhatsApp } from '../common/FloatingWhatsApp';
import { ConsentBanner } from '../privacy/ConsentBanner';
import { PageShell } from './PageShell';

interface CustomerLayoutProps {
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

export function CustomerLayout({
  children,
  showPricingInFooter = true,
  navLinks,
  headerCtaLabel,
  headerCtaTo,
  headerCtaHref,
  onHeaderCtaClick,
  hasDarkHero,
  fixedHeader,
  integrateHeader = false,
}: CustomerLayoutProps) {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.replace('#', '');
      const timer = window.setTimeout(() => {
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return (
    <PageShell dir="rtl" className="bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] font-cairo">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[var(--z-toast)] focus:px-4 focus:py-2.5 focus:rounded-[var(--radius-control)] focus:bg-[var(--color-primary)] focus:text-[var(--color-white)] focus:font-bold focus:text-sm focus:shadow-lg"
      >
        تخطي إلى المحتوى الرئيسي
      </a>
      {!integrateHeader && (
        <Navbar
          navLinks={navLinks}
          headerCtaLabel={headerCtaLabel}
          headerCtaTo={headerCtaTo}
          headerCtaHref={headerCtaHref}
          onHeaderCtaClick={onHeaderCtaClick}
          hasDarkHero={hasDarkHero}
          fixedHeader={fixedHeader}
        />
      )}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer showPricingNote={showPricingInFooter} />
      <FloatingWhatsApp />
      <ConsentBanner />
    </PageShell>
  );
}
