import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, MessageCircle, X } from 'lucide-react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { NAV_LINKS } from '../../constants/content';
import { NashkaLogo } from '../ui/NashkaLogo';
import {
  trackCtaClick,
  trackWhatsAppClick,
} from '../../tracking/trackingManager';

export interface NavbarProps {
  navLinks?: ReadonlyArray<{ label: string; href: string }>;
  headerCtaLabel?: string;
  headerCtaTo?: string;
  headerCtaHref?: string;
  onHeaderCtaClick?: () => void;
  hasDarkHero?: boolean;
  fixedHeader?: boolean;
}

export function Navbar({
  navLinks = NAV_LINKS,
  headerCtaLabel = 'تتبع طلبك',
  headerCtaTo = '/track',
  headerCtaHref,
  onHeaderCtaClick,
  hasDarkHero = false,
  fixedHeader = false,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string>('');
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const wasMenuOpenRef = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isHomeRoute = location.pathname === '/';
  const isHeroPage = isHomeRoute || hasDarkHero;
  const isTrackRoute = location.pathname.startsWith('/track');
  const isHeroOverlay = hasDarkHero && !isScrolled;
  const isDarkNavbar = isHeroOverlay;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    let rafId = 0;

    const updateScrollState = () => {
      rafId = 0;
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 24);
      if (isHeroPage && scrollTop < 260) {
        setActiveSectionId('');
      }
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateScrollState);
    };

    updateScrollState();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [isHeroPage, location.pathname]);

  useEffect(() => {
    if (!isHeroPage) {
      setActiveSectionId('');
      return;
    }

    const sectionIds = navLinks
      .map((item) => {
        const idx = item.href.indexOf('#');
        return idx !== -1 ? item.href.slice(idx + 1) : '';
      })
      .filter(Boolean);

    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const visibleRatios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 260) {
          setActiveSectionId('');
          return;
        }
        for (const entry of entries) {
          visibleRatios.set(
            entry.target.id,
            entry.isIntersecting ? entry.intersectionRatio : 0
          );
        }

        let bestId = '';
        let bestRatio = 0;
        for (const id of sectionIds) {
          const r = visibleRatios.get(id) ?? 0;
          if (r > bestRatio) {
            bestRatio = r;
            bestId = id;
          }
        }
        if (bestId) {
          setActiveSectionId(bestId);
        }
      },
      {
        rootMargin: '-22% 0px -52% 0px',
        threshold: [0, 0.15, 0.35, 0.6],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isHeroPage, navLinks, location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) {
      if (wasMenuOpenRef.current) {
        wasMenuOpenRef.current = false;
        menuToggleRef.current?.focus();
      }
      return;
    }

    wasMenuOpenRef.current = true;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    const rafId = window.requestAnimationFrame(() => {
      drawerCloseRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleSectionLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    const hashIndex = href.indexOf('#');
    if (hashIndex === -1) return;

    const targetId = href.slice(hashIndex + 1);
    const isSamePageHash = href.startsWith('#') || location.pathname === '/';
    event.preventDefault();
    setMobileMenuOpen(false);

    if (!isSamePageHash) {
      navigate(`/#${targetId}`);
      return;
    }

    const element = document.getElementById(targetId);
    if (element) {
      setActiveSectionId(targetId);
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `${location.pathname}#${targetId}`);
    }
  };

  const desktopCtaClass = [
    'inline-flex items-center justify-center min-h-[var(--btn-h-sm)] h-[var(--btn-h-sm)] px-[24px] py-[8px] rounded-[var(--comp-btn-radius)] type-btn !font-semibold transition-colors duration-[var(--motion-duration-base)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2',
    isDarkNavbar
      ? 'bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] text-[var(--comp-btn-gold-text)] focus-visible:outline-[var(--color-white)]'
      : 'bg-[var(--comp-btn-primary-bg)] hover:bg-[var(--comp-btn-primary-bg-hover)] text-[var(--comp-btn-primary-text)] focus-visible:outline-[var(--color-primary)]',
  ].join(' ');

  return (
    <>
      <header
        dir="rtl"
        className={[
          hasDarkHero || fixedHeader ? 'fixed top-0 inset-x-0' : 'sticky top-0',
          'z-[var(--comp-header-z)] w-full min-h-[var(--comp-header-height)] font-cairo transition-[background-color,border-color,box-shadow] duration-[var(--motion-duration-base)]',
          isHeroOverlay
            ? 'bg-transparent text-[var(--color-white)] border-b border-transparent'
            : [
                'bg-[var(--comp-header-bg)] text-[var(--comp-header-text)] border-b border-[var(--comp-header-border)]',
                isScrolled ? 'shadow-[var(--shadow-header-scrolled)]' : '',
              ].join(' '),
        ].join(' ')}
      >
        <div className="nashka-container min-h-[var(--comp-header-height)] py-[8px] flex items-center justify-between gap-[8px] sm:gap-[12px] md:gap-[24px] lg:gap-[32px]">
          {/* Zone 1 (Right in RTL): Official Brand Wordmark */}
          <Link
            to="/"
            aria-label="نشكا للسياحة — الصفحة الرئيسية"
            className="inline-flex items-center min-h-[var(--btn-h-sm)] shrink-0 rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--comp-header-underline)]"
          >
            <NashkaLogo
              variant={isDarkNavbar ? 'dark' : 'light'}
              imgClassName="w-[106px] min-[360px]:w-[120px] md:w-[124px] lg:w-[134px] h-auto"
            />
          </Link>

          {/* Zone 2 (Center on Tablet & Desktop): Clean Single-Line Navigation */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center justify-center gap-[16px] lg:gap-[24px] h-full"
          >
            {navLinks.map((item) => {
              const isHashLink = item.href.includes('#');
              const targetId = isHashLink ? item.href.split('#')[1] : '';
              const isActive = isHashLink
                ? Boolean(targetId && activeSectionId === targetId)
                : location.pathname === item.href;

              const linkClass = [
                'group relative h-full min-w-[44px] justify-center inline-flex items-center type-nav transition-colors duration-[var(--motion-duration-base)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 rounded-[4px]',
                isActive ? '!font-bold' : 'font-semibold',
                isDarkNavbar
                  ? [
                      'focus-visible:outline-[var(--comp-header-underline)]',
                      isActive
                        ? 'text-[var(--color-gold)]'
                        : 'text-[var(--color-white)] hover:text-[var(--gold-300)]',
                    ].join(' ')
                  : [
                      'focus-visible:outline-[var(--comp-header-link-active)]',
                      isActive
                        ? 'text-[var(--comp-header-link-active)]'
                        : 'text-[var(--comp-header-text)] hover:text-[var(--comp-header-link-active)]',
                    ].join(' '),
              ].join(' ');

              const linkChildren = (
                <>
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={[
                      'absolute inset-x-0 bottom-0 h-[2px] bg-[var(--comp-header-underline)] origin-center transition-transform duration-[var(--motion-duration-base)]',
                      isActive
                        ? 'scale-x-100'
                        : 'scale-x-0 group-hover:scale-x-100',
                    ].join(' ')}
                  />
                </>
              );

              if (!isHashLink) {
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={linkClass}
                  >
                    {linkChildren}
                  </Link>
                );
              }

              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={(e) => handleSectionLinkClick(e, item.href)}
                  className={linkClass}
                >
                  {linkChildren}
                </a>
              );
            })}
          </nav>

          {/* Zone 3 (Left in RTL): Single Primary Header Action */}
          <div className="hidden md:flex items-center shrink-0">
            {onHeaderCtaClick ? (
              <button
                type="button"
                onClick={onHeaderCtaClick}
                className={desktopCtaClass}
              >
                {headerCtaLabel}
              </button>
            ) : headerCtaHref ? (
              <a
                href={headerCtaHref}
                target="_blank"
                rel="noopener noreferrer"
                className={desktopCtaClass}
              >
                {headerCtaLabel}
              </a>
            ) : (
              <Link
                to={headerCtaTo}
                onClick={() =>
                  trackCtaClick({
                    button_name: 'header_track_application',
                    button_location: 'navbar_desktop',
                    section_name: 'header',
                    event_source: 'navbar',
                    target_path: headerCtaTo,
                  })
                }
                className={desktopCtaClass}
              >
                {headerCtaLabel}
              </Link>
            )}
          </div>

          {/* Mobile (< 768px) Quick Action + Menu Toggle */}
          <div className="md:hidden flex items-center gap-[8px] sm:gap-[12px] min-w-0 shrink">
            {onHeaderCtaClick ? (
              <button
                type="button"
                onClick={onHeaderCtaClick}
                className={[
                  'inline-flex items-center justify-center min-h-[var(--btn-h-sm)] px-[12px] py-[6px] rounded-[var(--comp-btn-radius)] type-btn-sm text-center min-w-0 cursor-pointer transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2',
                  isDarkNavbar
                    ? 'bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] text-[var(--comp-btn-gold-text)] focus-visible:outline-[var(--color-white)]'
                    : 'bg-[var(--comp-btn-secondary-bg)] hover:bg-[var(--comp-btn-secondary-bg-hover)] text-[var(--comp-btn-secondary-text)] border border-[var(--color-secondary)] focus-visible:outline-[var(--color-primary)]',
                ].join(' ')}
              >
                <span className="max-[359px]:hidden">{headerCtaLabel}</span>
                <span className="hidden max-[359px]:inline">تأكيد الأهلية</span>
              </button>
            ) : headerCtaHref ? (
              <a
                href={headerCtaHref}
                target="_blank"
                rel="noopener noreferrer"
                className={[
                  'inline-flex items-center justify-center min-h-[var(--btn-h-sm)] px-[12px] py-[6px] rounded-[var(--comp-btn-radius)] type-btn-sm text-center min-w-0 transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2',
                  isDarkNavbar
                    ? 'bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] text-[var(--comp-btn-gold-text)] focus-visible:outline-[var(--color-white)]'
                    : 'bg-[var(--comp-btn-primary-bg)] hover:bg-[var(--comp-btn-primary-bg-hover)] text-[var(--comp-btn-primary-text)] focus-visible:outline-[var(--color-primary)]',
                ].join(' ')}
              >
                {headerCtaLabel}
              </a>
            ) : (
              <Link
                to={isTrackRoute ? '/apply' : headerCtaTo}
                onClick={() =>
                  trackCtaClick({
                    button_name: isTrackRoute ? 'header_apply_mobile' : 'header_track_mobile',
                    button_location: 'navbar_mobile',
                    section_name: 'header',
                    event_source: 'navbar_mobile',
                    target_path: isTrackRoute ? '/apply' : headerCtaTo,
                  })
                }
                className={[
                  'inline-flex items-center justify-center min-h-[var(--btn-h-sm)] h-[var(--btn-h-sm)] px-[16px] sm:px-[18px] py-[6px] rounded-[var(--comp-btn-radius)] type-btn-sm !font-bold text-center whitespace-nowrap min-w-0 transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2',
                  isDarkNavbar
                    ? 'bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] text-[var(--comp-btn-gold-text)] focus-visible:outline-[var(--color-white)]'
                    : 'bg-[var(--comp-btn-secondary-bg)] hover:bg-[var(--comp-btn-secondary-bg-hover)] text-[var(--comp-btn-secondary-text)] border border-[var(--royal-100)] focus-visible:outline-[var(--color-primary)]',
                ].join(' ')}
              >
                {isTrackRoute ? 'قدّم الآن' : headerCtaLabel}
              </Link>
            )}

            <button
              ref={menuToggleRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? 'إغلاق القائمة الجانبية' : 'فتح القائمة الجانبية'}
              className={[
                'w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-[var(--comp-btn-radius)] flex items-center justify-center transition-colors duration-[var(--motion-duration-base)] cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2',
                isDarkNavbar
                  ? 'border border-white/25 bg-white/10 text-[var(--color-white)] hover:bg-white/15 focus-visible:outline-[var(--color-gold)]'
                  : 'border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] focus-visible:outline-[var(--color-primary)]',
              ].join(' ')}
            >
              {mobileMenuOpen ? (
                <X className="w-[20px] h-[20px]" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Menu className="w-[20px] h-[20px]" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Clean Slide-Over Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          dir="rtl"
          className="md:hidden fixed inset-0 z-[var(--comp-drawer-z)] font-cairo"
          role="dialog"
          aria-modal="true"
          aria-label="قائمة التنقل"
        >
          <div
            className="nashka-fade-in fixed inset-0 z-[var(--z-drawer-backdrop)] bg-[var(--color-primary-dark)]/35 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <nav
            id="mobile-navigation-drawer"
            aria-label="قائمة الجوال الجانبية"
            className="nashka-drawer-slide nashka-drawer-surface fixed inset-y-0 right-0 z-[var(--comp-drawer-z)] w-[min(84vw,320px)] flex flex-col justify-between p-[var(--space-5)] overflow-y-auto"
          >
            <div>
              {/* Drawer Header */}
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--color-border-hairline)]">
                <NashkaLogo variant="light" imgClassName="w-[116px] h-auto" />
                <button
                  ref={drawerCloseRef}
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="إغلاق القائمة"
                  className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-[var(--radius-control)] border border-[var(--color-border-hairline)] text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] flex items-center justify-center cursor-pointer transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                >
                  <X className="w-[20px] h-[20px]" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              {/* Primary Navigation Links */}
              <ul className="m-0 mt-[12px] p-0 list-none flex flex-col gap-[8px]">
                {navLinks.map((item) => {
                  const isHashLink = item.href.includes('#');
                  const targetId = isHashLink ? item.href.split('#')[1] : '';
                  const isActive = isHashLink
                    ? Boolean(targetId && activeSectionId === targetId)
                    : location.pathname === item.href;

                  const mobileLinkClass = [
                    'flex items-center min-h-[46px] px-3 rounded-[var(--radius-control)] type-nav transition-colors duration-[var(--motion-duration-base)]',
                    isActive
                      ? '!font-bold text-[var(--color-primary)] bg-[var(--color-surface-subtle)]'
                      : 'text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)]',
                  ].join(' ');

                  if (!isHashLink) {
                    return (
                      <li key={item.href}>
                        <Link
                          to={item.href}
                          aria-current={isActive ? 'page' : undefined}
                          onClick={() => setMobileMenuOpen(false)}
                          className={mobileLinkClass}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  }

                  return (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        aria-current={isActive ? 'true' : undefined}
                        onClick={(e) => handleSectionLinkClick(e, item.href)}
                        className={mobileLinkClass}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>

              {/* Secondary Visa Pages */}
              <div className="mt-[12px] pt-[12px] border-t border-[var(--color-border-hairline)]">
                <ul className="m-0 p-0 list-none flex flex-col gap-[8px]">
                  <li>
                    <Link
                      to="/saudi-electronic-tourist-visa"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center min-h-[44px] px-3 rounded-[var(--radius-control)] type-nav text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] transition-colors duration-[var(--motion-duration-base)]"
                    >
                      التأشيرة الإلكترونية
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/umrah-visa"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center min-h-[44px] px-3 rounded-[var(--radius-control)] type-nav text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] transition-colors duration-[var(--motion-duration-base)]"
                    >
                      تأشيرة العمرة
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-[16px] mt-[16px] border-t border-[var(--color-border-hairline)] space-y-[12px]">
              {!location.pathname.startsWith('/apply') && !onHeaderCtaClick && !headerCtaHref && (
                <Link
                  to="/apply"
                  onClick={() => {
                    trackCtaClick({
                      button_name: 'mobile_drawer_apply',
                      button_location: 'navbar_mobile_drawer',
                      section_name: 'header',
                      event_source: 'mobile_drawer',
                      target_path: '/apply',
                    });
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-[46px] rounded-[var(--radius-control)] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] text-[var(--comp-btn-gold-text)] type-btn inline-flex items-center justify-center transition-colors duration-[var(--motion-duration-base)]"
                >
                  قدّم طلبك الآن
                </Link>
              )}

              {onHeaderCtaClick ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onHeaderCtaClick();
                  }}
                  className="w-full min-h-[46px] rounded-[var(--radius-control)] bg-[var(--comp-btn-primary-bg)] hover:bg-[var(--comp-btn-primary-bg-hover)] text-[var(--comp-btn-primary-text)] type-btn !font-semibold inline-flex items-center justify-center transition-colors duration-[var(--motion-duration-base)] cursor-pointer"
                >
                  {headerCtaLabel}
                </button>
              ) : headerCtaHref ? (
                <a
                  href={headerCtaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full min-h-[46px] rounded-[var(--radius-control)] bg-[var(--comp-btn-primary-bg)] hover:bg-[var(--comp-btn-primary-bg-hover)] text-[var(--comp-btn-primary-text)] type-btn !font-semibold inline-flex items-center justify-center transition-colors duration-[var(--motion-duration-base)]"
                >
                  {headerCtaLabel}
                </a>
              ) : (
                <Link
                  to={headerCtaTo}
                  onClick={() => {
                    trackCtaClick({
                      button_name: 'mobile_drawer_track_application',
                      button_location: 'navbar_mobile_drawer',
                      section_name: 'header',
                      event_source: 'mobile_drawer',
                      target_path: headerCtaTo,
                    });
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-[46px] rounded-[var(--radius-control)] bg-[var(--comp-btn-primary-bg)] hover:bg-[var(--comp-btn-primary-bg-hover)] text-[var(--comp-btn-primary-text)] type-btn !font-semibold inline-flex items-center justify-center transition-colors duration-[var(--motion-duration-base)]"
                >
                  {headerCtaLabel}
                </Link>
              )}

              <a
                href={CONTACT_CONFIG.getWhatsappHref()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackWhatsAppClick({
                    button_name: 'mobile_drawer_whatsapp',
                    button_location: 'navbar_mobile_drawer',
                    section_name: 'header',
                    event_source: 'mobile_drawer',
                  })
                }
                className="w-full min-h-[var(--btn-h-sm)] rounded-[var(--radius-control)] border border-[var(--comp-btn-outline-border)] hover:border-[var(--color-primary)]/40 bg-[var(--comp-btn-outline-bg)] hover:bg-[var(--color-surface-subtle)] text-[var(--comp-btn-outline-text)] type-btn-sm !font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-[var(--motion-duration-base)]"
              >
                <MessageCircle className="w-[17px] h-[17px] text-[var(--color-gold)] shrink-0" aria-hidden="true" />
                <span>واتساب</span>
              </a>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
