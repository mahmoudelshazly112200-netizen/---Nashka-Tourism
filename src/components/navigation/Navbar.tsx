import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CONTACT_CONFIG } from '../../constants/brand';
import { NAV_LINKS } from '../../constants/content';
import { NashkaLogo } from '../ui/NashkaLogo';
import {
  NavCloseDuotoneIcon,
  NavMenuDuotoneIcon,
  NavWhatsappDuotoneIcon,
} from '../ui/NashkaDuotoneIcons';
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
  const drawerContentRef = useRef<HTMLElement>(null);
  const progressRailRef = useRef<HTMLSpanElement>(null);
  const arrivalTimerRef = useRef<number | null>(null);
  const arrivalTargetRef = useRef<HTMLElement | null>(null);
  const wasMenuOpenRef = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isHomeRoute = location.pathname === '/';
  const isHeroPage = isHomeRoute || hasDarkHero;
  const isHeroOverlay = hasDarkHero && !isScrolled;
  const isDarkNavbar = isHeroOverlay;
  const showApplyCta = !location.pathname.startsWith('/apply') && !onHeaderCtaClick && !headerCtaHref && headerCtaTo === '/track';

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1200px)');
    const closeAtDesktop = () => { if (desktop.matches) setMobileMenuOpen(false); };
    closeAtDesktop();
    desktop.addEventListener('change', closeAtDesktop);
    return () => desktop.removeEventListener('change', closeAtDesktop);
  }, []);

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
      if (progressRailRef.current) {
        const docHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        const progress =
          docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
        progressRailRef.current.style.setProperty(
          '--nk-scroll-progress',
          progress.toFixed(4)
        );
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
    return () => {
      if (arrivalTimerRef.current !== null) {
        window.clearTimeout(arrivalTimerRef.current);
      }
      if (arrivalTargetRef.current) {
        arrivalTargetRef.current.removeAttribute('data-scroll-arrived');
      }
    };
  }, []);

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
        if (menuToggleRef.current?.getClientRects().length) menuToggleRef.current.focus();
      }
      return;
    }

    wasMenuOpenRef.current = true;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileMenuOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(drawerContentRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? []).filter((el) => el.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !drawerContentRef.current?.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !drawerContentRef.current?.contains(active))) {
        event.preventDefault();
        first.focus();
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
      element.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      window.history.replaceState(null, '', `${location.pathname}#${targetId}`);

      if (arrivalTargetRef.current && arrivalTargetRef.current !== element) {
        arrivalTargetRef.current.removeAttribute('data-scroll-arrived');
      }
      if (arrivalTimerRef.current !== null) {
        window.clearTimeout(arrivalTimerRef.current);
      }
      element.removeAttribute('data-scroll-arrived');
      void element.offsetWidth;
      element.setAttribute('data-scroll-arrived', 'true');
      arrivalTargetRef.current = element;
      arrivalTimerRef.current = window.setTimeout(() => {
        element.removeAttribute('data-scroll-arrived');
        if (arrivalTargetRef.current === element) {
          arrivalTargetRef.current = null;
        }
        arrivalTimerRef.current = null;
      }, 1100);
    }
  };

  const desktopCtaClass = [
    'nk-btn nk-btn--md !min-h-[48px] px-[16px] min-[1440px]:px-[20px] whitespace-nowrap motion-reduce:transition-none',
    showApplyCta
      ? (isDarkNavbar ? 'border border-white/50 text-white hover:bg-white/15 focus-visible:outline-white' : 'nk-btn--secondary')
      : (isDarkNavbar ? 'nk-btn--premium focus-visible:outline-[var(--color-white)]' : 'nk-btn--primary'),
  ].join(' ');

  return (
    <>
      <header
        dir="rtl"
        className={[
          hasDarkHero || fixedHeader ? 'fixed top-0 inset-x-0' : 'sticky top-0',
          'z-[var(--comp-header-z)] w-full h-[var(--comp-header-height)] font-cairo transition-[background-color,border-color,box-shadow] duration-[var(--motion-duration-base)] motion-reduce:transition-none',
          isHeroOverlay
            ? 'bg-transparent text-[var(--color-white)] border-b border-transparent'
            : [
                'bg-[var(--comp-header-bg)] text-[var(--comp-header-text)] border-b border-[var(--comp-header-border)]',
                isScrolled ? 'shadow-[var(--shadow-header-scrolled)]' : '',
              ].join(' '),
        ].join(' ')}
      >
        <div dir="ltr" className="mx-auto grid h-full w-full max-w-[1440px] grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-[16px] min-[375px]:px-[20px] min-[480px]:px-[24px] min-[768px]:px-[32px] min-[1200px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] min-[1200px]:gap-4 min-[1200px]:px-[40px] min-[1440px]:gap-6 min-[1440px]:px-[48px]">
          {/* Left: official brand wordmark. Only the layout direction is LTR. */}
          <Link
            to="/"
            aria-label="نشكا للسياحة — الصفحة الرئيسية"
            className="inline-flex items-center justify-self-start min-h-[48px] shrink-0 rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--comp-header-underline)]"
          >
            <NashkaLogo
              variant={isDarkNavbar ? 'dark' : 'light'}
              imgClassName="h-auto w-[108px] min-[375px]:w-[120px] min-[480px]:w-[130px] min-[768px]:w-[140px] min-[1024px]:w-[144px] min-[1200px]:w-[150px] min-[1440px]:w-[156px]"
            />
          </Link>

          {/* Desktop navigation is centered independently of the side zones. */}
          <nav
            dir="rtl"
            aria-label="التنقل الرئيسي"
            className="hidden min-[1200px]:flex items-center justify-center gap-[18px] min-[1440px]:gap-[26px] h-full min-w-0"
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

          {/* Right: track (desktop), apply (tablet/desktop), and drawer (mobile/tablet). */}
          <div className="flex items-center justify-self-end gap-2 min-[1200px]:gap-3">
          <div dir="rtl" className={showApplyCta ? "hidden min-[1200px]:flex items-center shrink-0" : "hidden min-[768px]:flex items-center shrink-0"}>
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

          {showApplyCta && (
            <Link
              dir="rtl"
              to="/apply"
              onClick={() => trackCtaClick({
                button_name: 'header_apply',
                button_location: 'navbar',
                section_name: 'header',
                event_source: 'navbar',
                target_path: '/apply',
              })}
              className="nk-btn nk-btn--primary nk-btn--md !hidden min-[768px]:!inline-flex !min-h-[48px] px-[18px] whitespace-nowrap motion-reduce:transition-none"
            >
              قدّم الآن
            </Link>
          )}
          {/* Compact navigation for all screens below 1200px. */}
          <div className="min-[1200px]:hidden flex items-center shrink-0">
            <button
              ref={menuToggleRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? 'إغلاق القائمة الجانبية' : 'فتح القائمة الجانبية'}
              className={[
                'w-[48px] h-[48px] min-w-[48px] min-h-[48px] rounded-[var(--comp-btn-radius)] flex items-center justify-center transition-colors duration-[var(--motion-duration-base)] motion-reduce:transition-none cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2',
                isDarkNavbar
                  ? 'border border-white/25 bg-white/10 text-[var(--color-white)] hover:bg-white/15 focus-visible:outline-[var(--color-gold)]'
                  : 'border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] focus-visible:outline-[var(--color-primary)]',
              ].join(' ')}
            >
              {mobileMenuOpen ? (
                <NavCloseDuotoneIcon className="w-[20px] h-[20px]" aria-hidden="true" />
              ) : (
                <NavMenuDuotoneIcon className="w-[20px] h-[20px]" aria-hidden="true" />
              )}
            </button>
          </div>
          </div>
        </div>
        {isHeroPage && (
          <span
            ref={progressRailRef}
            aria-hidden="true"
            className={
              isScrolled
                ? 'nk-header-progress nk-header-progress--visible'
                : 'nk-header-progress'
            }
          />
        )}
      </header>

      {/* Clean Slide-Over Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          dir="rtl"
          className="min-[1200px]:hidden fixed inset-0 z-[var(--comp-drawer-z)] font-cairo"
          role="dialog"
          aria-modal="true"
          aria-label="قائمة التنقل"
        >
          <div
            className="nashka-fade-in motion-reduce:animate-none fixed inset-0 z-[var(--z-drawer-backdrop)] bg-[var(--color-primary-dark)]/35 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <nav
            ref={drawerContentRef}
            id="mobile-navigation-drawer"
            aria-label="قائمة الجوال الجانبية"
            className="nashka-drawer-slide nashka-drawer-surface fixed inset-y-0 right-0 z-[var(--comp-drawer-z)] w-[min(90vw,360px)] min-[768px]:w-[min(85vw,420px)] flex flex-col justify-between p-[var(--space-5)] overflow-y-auto overscroll-contain motion-reduce:animate-none"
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
                  className="w-[48px] h-[48px] min-w-[48px] min-h-[48px] rounded-[var(--radius-control)] border border-[var(--color-border-hairline)] text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] flex items-center justify-center cursor-pointer transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                >
                  <NavCloseDuotoneIcon className="w-[20px] h-[20px]" aria-hidden="true" />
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
                    'flex items-center min-h-[48px] px-3 rounded-[var(--radius-control)] type-nav transition-colors duration-[var(--motion-duration-base)]',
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
                      className="flex items-center min-h-[48px] px-3 rounded-[var(--radius-control)] type-nav text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] transition-colors duration-[var(--motion-duration-base)]"
                    >
                      التأشيرة الإلكترونية
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/umrah-visa"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center min-h-[48px] px-3 rounded-[var(--radius-control)] type-nav text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] transition-colors duration-[var(--motion-duration-base)]"
                    >
                      تأشيرة العمرة
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-[16px] mt-[16px] border-t border-[var(--color-border-hairline)] space-y-[12px]">
              {showApplyCta && (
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
                  className="nk-btn nk-btn--primary nk-btn--md w-full !min-h-[48px] motion-reduce:transition-none"
                >
                  قدّم الآن
                </Link>
              )}

              {onHeaderCtaClick ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onHeaderCtaClick();
                  }}
                  className="w-full min-h-[48px] rounded-[var(--comp-btn-radius)] bg-[var(--comp-btn-primary-bg)] hover:bg-[var(--comp-btn-primary-bg-hover)] text-[var(--comp-btn-primary-text)] type-btn !font-bold inline-flex items-center justify-center transition-colors duration-[var(--motion-duration-base)] cursor-pointer"
                >
                  {headerCtaLabel}
                </button>
              ) : headerCtaHref ? (
                <a
                  href={headerCtaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full min-h-[48px] rounded-[var(--comp-btn-radius)] bg-[var(--comp-btn-primary-bg)] hover:bg-[var(--comp-btn-primary-bg-hover)] text-[var(--comp-btn-primary-text)] type-btn !font-bold inline-flex items-center justify-center transition-colors duration-[var(--motion-duration-base)]"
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
                  className={showApplyCta ? "nk-btn nk-btn--secondary nk-btn--md w-full !min-h-[48px] motion-reduce:transition-none" : "nk-btn nk-btn--primary nk-btn--md w-full !min-h-[48px] motion-reduce:transition-none"}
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
                className="nk-btn nk-btn--secondary nk-btn--md w-full !min-h-[48px] !font-semibold motion-reduce:transition-none"
              >
                <NavWhatsappDuotoneIcon className="nk-btn__icon" aria-hidden="true" />
                <span>واتساب</span>
              </a>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
