import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { NAV_LINKS } from '../../constants/content';
import { NashkaLogo } from '../ui/NashkaLogo';
import { trackCtaClick } from '../../tracking/trackingManager';

export interface NavbarProps {
  navLinks?: ReadonlyArray<{ label: string; href: string }>;
  headerCtaLabel?: string;
  headerCtaTo?: string;
  headerCtaHref?: string;
  onHeaderCtaClick?: () => void;
  hasDarkHero?: boolean;
  fixedHeader?: boolean;
}

const DRAWER_EXIT_MS = 200;

export function Navbar({
  navLinks = NAV_LINKS,
  headerCtaLabel = 'تتبع طلبك',
  headerCtaTo = '/track',
  headerCtaHref,
  onHeaderCtaClick,
  hasDarkHero = false,
}: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string>('');
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const drawerContentRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const arrivalTimerRef = useRef<number | null>(null);
  const arrivalTargetRef = useRef<HTMLElement | null>(null);
  const wasMenuOpenRef = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isHomeRoute = location.pathname === '/';
  const isHeroPage = isHomeRoute || hasDarkHero;
  const showApplyCta =
    !location.pathname.startsWith('/apply') &&
    !onHeaderCtaClick &&
    !headerCtaHref &&
    headerCtaTo === '/track';

  // Mount/unmount lifecycle for smooth 200ms open & close animation
  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (drawerOpen) {
      setDrawerMounted(true);
    } else if (drawerMounted) {
      closeTimerRef.current = window.setTimeout(() => {
        setDrawerMounted(false);
        closeTimerRef.current = null;
      }, DRAWER_EXIT_MS);
    }
  }, [drawerOpen, drawerMounted]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
      if (arrivalTimerRef.current !== null) {
        window.clearTimeout(arrivalTimerRef.current);
      }
      if (arrivalTargetRef.current) {
        arrivalTargetRef.current.removeAttribute('data-scroll-arrived');
      }
    };
  }, []);

  // Auto-close drawer when entering desktop/laptop layout (>= 1024px)
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeAtDesktop = () => {
      if (desktop.matches) {
        setDrawerOpen(false);
        setDrawerMounted(false);
      }
    };
    closeAtDesktop();
    desktop.addEventListener('change', closeAtDesktop);
    return () => desktop.removeEventListener('change', closeAtDesktop);
  }, []);

  // Close drawer on route or hash change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.hash]);

  // Track active homepage section for nav highlight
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

  // Lock background scroll (html + body) & manage focus trap + Escape close
  useEffect(() => {
    if (!drawerOpen) {
      if (wasMenuOpenRef.current) {
        wasMenuOpenRef.current = false;
        if (menuToggleRef.current?.getClientRects().length) {
          menuToggleRef.current.focus();
        }
      }
      return;
    }

    wasMenuOpenRef.current = true;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setDrawerOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        drawerContentRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) ?? []
      ).filter((el) => el.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (
        event.shiftKey &&
        (active === first || !drawerContentRef.current?.contains(active))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (active === last || !drawerContentRef.current?.contains(active))
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    const rafId = window.requestAnimationFrame(() => {
      drawerCloseRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  const handleSectionLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    const hashIndex = href.indexOf('#');
    if (hashIndex === -1) return;

    const targetId = href.slice(hashIndex + 1);
    const isSamePageHash = href.startsWith('#') || location.pathname === '/';
    event.preventDefault();
    setDrawerOpen(false);

    if (!isSamePageHash) {
      navigate(`/#${targetId}`);
      return;
    }

    const element = document.getElementById(targetId);
    if (element) {
      setActiveSectionId(targetId);
      element.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
        block: 'start',
      });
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

  return (
    <>
      <header
        dir="rtl"
        className="nk-header nk-header--sticky font-cairo"
      >
        <div dir="rtl" className="nk-header__inner">
          {/* Right (RTL Start): Official Brand Logo */}
          <Link
            to="/"
            aria-label="نشكا للسياحة — الصفحة الرئيسية"
            className="nk-header__logo-link"
          >
            <NashkaLogo variant="light" imgClassName="nk-header__logo-img" />
          </Link>

          {/* Center (Desktop & Laptop >=1024px): Primary Navigation */}
          <nav
            dir="rtl"
            aria-label="التنقل الرئيسي"
            className="nk-header__nav"
          >
            {navLinks.map((item) => {
              const isHashLink = item.href.includes('#');
              const targetId = isHashLink ? item.href.split('#')[1] : '';
              const isActive = isHashLink
                ? Boolean(targetId && activeSectionId === targetId)
                : location.pathname === item.href;

              const linkClass = isActive
                ? 'nk-header__link nk-header__link--active min-w-[44px] justify-center'
                : 'nk-header__link min-w-[44px] justify-center';

              if (!isHashLink) {
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={linkClass}
                  >
                    {item.label}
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
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Left (RTL End): Desktop Actions (>=1024px) & Mobile/Tablet Menu Button (<1024px) */}
          <div className="nk-header__actions-wrap">
            <div className="nk-header__actions">
              {onHeaderCtaClick ? (
                <button
                  type="button"
                  onClick={onHeaderCtaClick}
                  className={
                    showApplyCta
                      ? 'nk-header__btn nk-header__btn--secondary'
                      : 'nk-header__btn nk-header__btn--primary'
                  }
                >
                  {headerCtaLabel}
                </button>
              ) : headerCtaHref ? (
                <a
                  href={headerCtaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={
                    showApplyCta
                      ? 'nk-header__btn nk-header__btn--secondary'
                      : 'nk-header__btn nk-header__btn--primary'
                  }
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
                  className={
                    showApplyCta
                      ? 'nk-header__btn nk-header__btn--secondary'
                      : 'nk-header__btn nk-header__btn--primary'
                  }
                >
                  {headerCtaLabel}
                </Link>
              )}

              {showApplyCta && (
                <Link
                  to="/apply"
                  onClick={() =>
                    trackCtaClick({
                      button_name: 'header_apply',
                      button_location: 'navbar',
                      section_name: 'header',
                      event_source: 'navbar',
                      target_path: '/apply',
                    })
                  }
                  className="nk-header__btn nk-header__btn--primary"
                >
                  قدّم الآن
                </Link>
              )}
            </div>

            <button
              ref={menuToggleRef}
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={drawerOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              className="nk-header__menu-btn w-[44px] h-[44px] min-w-[44px] min-h-[44px]"
            >
              <Menu className="nk-header__menu-icon" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Compact RTL Navigation Drawer (< 1024px) */}
      {drawerMounted && (
        <div
          dir="rtl"
          role={drawerOpen ? 'dialog' : undefined}
          aria-modal={drawerOpen ? true : undefined}
          aria-label="قائمة التنقل"
          data-state={drawerOpen ? 'open' : 'closed'}
          className="nk-drawer-root font-cairo"
        >
          <div
            className="nk-drawer-backdrop"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />

          <nav
            ref={drawerContentRef}
            id="mobile-navigation-drawer"
            aria-label="قائمة التنقل الجانبية"
            className="nk-drawer nashka-drawer-surface"
          >
            {/* Zone 1: Fixed Drawer Header */}
            <div className="nk-drawer__header">
              <NashkaLogo variant="light" imgClassName="nk-drawer__logo-img" />
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="إغلاق القائمة"
                className="nk-drawer__close-btn w-[44px] h-[44px] min-w-[44px] min-h-[44px]"
              >
                <X className="nk-drawer__close-icon" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            {/* Zone 2: Scrollable Links Only */}
            <div className="nk-drawer__body">
              <ul className="nk-drawer__list">
                {navLinks.map((item) => {
                  const isHashLink = item.href.includes('#');
                  const targetId = isHashLink ? item.href.split('#')[1] : '';
                  const isActive = isHashLink
                    ? Boolean(targetId && activeSectionId === targetId)
                    : location.pathname === item.href;

                  const linkClass = isActive
                    ? 'nk-drawer__link nk-drawer__link--active'
                    : 'nk-drawer__link';

                  if (!isHashLink) {
                    return (
                      <li key={item.href}>
                        <Link
                          to={item.href}
                          aria-current={isActive ? 'page' : undefined}
                          onClick={() => setDrawerOpen(false)}
                          className={linkClass}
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
                        className={linkClass}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>

              <div className="nk-drawer__divider" role="separator" aria-hidden="true" />

              <ul className="nk-drawer__list">
                <li>
                  <Link
                    to="/saudi-electronic-tourist-visa"
                    aria-current={
                      location.pathname === '/saudi-electronic-tourist-visa'
                        ? 'page'
                        : undefined
                    }
                    onClick={() => setDrawerOpen(false)}
                    className={
                      location.pathname === '/saudi-electronic-tourist-visa'
                        ? 'nk-drawer__link nk-drawer__link--active'
                        : 'nk-drawer__link'
                    }
                  >
                    التأشيرة الإلكترونية
                  </Link>
                </li>
                <li>
                  <Link
                    to="/umrah-visa"
                    aria-current={
                      location.pathname === '/umrah-visa' ? 'page' : undefined
                    }
                    onClick={() => setDrawerOpen(false)}
                    className={
                      location.pathname === '/umrah-visa'
                        ? 'nk-drawer__link nk-drawer__link--active'
                        : 'nk-drawer__link'
                    }
                  >
                    تأشيرة العمرة
                  </Link>
                </li>
              </ul>
            </div>

            {/* Zone 3: Fixed Bottom Action Buttons */}
            <div className="nk-drawer__footer">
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
                    setDrawerOpen(false);
                  }}
                  className="nk-drawer__btn nk-drawer__btn--primary"
                >
                  قدّم الآن
                </Link>
              )}

              {onHeaderCtaClick ? (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onHeaderCtaClick();
                  }}
                  className={
                    showApplyCta
                      ? 'nk-drawer__btn nk-drawer__btn--secondary'
                      : 'nk-drawer__btn nk-drawer__btn--primary'
                  }
                >
                  {headerCtaLabel}
                </button>
              ) : headerCtaHref ? (
                <a
                  href={headerCtaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setDrawerOpen(false)}
                  className={
                    showApplyCta
                      ? 'nk-drawer__btn nk-drawer__btn--secondary'
                      : 'nk-drawer__btn nk-drawer__btn--primary'
                  }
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
                    setDrawerOpen(false);
                  }}
                  className={
                    showApplyCta
                      ? 'nk-drawer__btn nk-drawer__btn--secondary'
                      : 'nk-drawer__btn nk-drawer__btn--primary'
                  }
                >
                  {headerCtaLabel}
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
