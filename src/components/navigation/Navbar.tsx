import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
  integrated?: boolean;
}

export function Navbar({
  navLinks = NAV_LINKS,
  headerCtaLabel = 'تتبع طلبك',
  headerCtaTo = '/track',
  headerCtaHref,
  onHeaderCtaClick,
  hasDarkHero = false,
  integrated = false,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string>('');
  const [isScrolled, setIsScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const arrivalTimerRef = useRef<number | null>(null);
  const arrivalTargetRef = useRef<HTMLElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const isHomeRoute = location.pathname === '/';
  const isHeroPage = isHomeRoute || hasDarkHero;
  const showApplyCta =
    !location.pathname.startsWith('/apply') &&
    !onHeaderCtaClick &&
    !headerCtaHref &&
    headerCtaTo === '/track';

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

  // Auto-close mobile menu when entering desktop layout (>= 1100px)
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1100px)');
    const closeAtDesktop = () => {
      if (desktop.matches) {
        setMenuOpen(false);
      }
    };
    closeAtDesktop();
    desktop.addEventListener('change', closeAtDesktop);
    return () => desktop.removeEventListener('change', closeAtDesktop);
  }, []);

  // Close mobile menu on route or hash change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  // Close mobile menu on Escape or outside click
  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        menuToggleRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (target && headerRef.current && !headerRef.current.contains(target)) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [menuOpen]);

  // Subtle elevation shadow on scroll
  useEffect(() => {
    const updateScrolled = () => {
      setIsScrolled(window.scrollY > 12);
    };
    updateScrolled();
    window.addEventListener('scroll', updateScrolled, { passive: true });
    return () => window.removeEventListener('scroll', updateScrolled);
  }, []);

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

    const handleScrollTopReset = () => {
      if (window.scrollY < 260) {
        setActiveSectionId('');
      }
    };
    window.addEventListener('scroll', handleScrollTopReset, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScrollTopReset);
    };
  }, [isHeroPage, navLinks, location.pathname]);

  const handleSectionLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    const hashIndex = href.indexOf('#');
    if (hashIndex === -1) return;

    const targetId = href.slice(hashIndex + 1);
    const isSamePageHash = href.startsWith('#') || location.pathname === '/';
    event.preventDefault();
    setMenuOpen(false);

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

  const handleHomeLinkClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    setMenuOpen(false);
    if (location.pathname === '/') {
      event.preventDefault();
      setActiveSectionId('');
      window.history.replaceState(null, '', '/');
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
      });
    }
  };

  const isNavItemActive = (href: string) => {
    const isHashLink = href.includes('#');
    const targetId = isHashLink ? href.split('#')[1] : '';
    if (isHashLink) return Boolean(targetId && activeSectionId === targetId);
    if (href === '/') return location.pathname === '/' && !activeSectionId;
    return location.pathname === href;
  };

  return (
    <header
      ref={headerRef}
      dir="rtl"
      data-scrolled={isScrolled ? 'true' : 'false'}
      className={[
        'nashka-header',
        integrated ? 'nashka-header--integrated' : 'nashka-header--sticky',
        isScrolled ? 'nashka-header--scrolled' : '',
        'font-cairo',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="nh-container">
        {/* BRAND */}
        <Link
          to="/"
          className="nh-brand"
          aria-label="نشكا - الصفحة الرئيسية"
          onClick={handleHomeLinkClick}
        >
          <NashkaLogo
            variant="light"
            fetchPriority="high"
            imgClassName="nh-brand__img"
          />
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="nh-navigation" aria-label="القائمة الرئيسية">
          {navLinks.map((item) => {
            const isHashLink = item.href.includes('#');
            const isActive = isNavItemActive(item.href);

            if (!isHashLink) {
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={item.href === '/' ? handleHomeLinkClick : undefined}
                  className="min-w-[44px] justify-center"
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleSectionLinkClick(e, item.href)}
                className="min-w-[44px] justify-center"
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* ACTIONS */}
        <div className="nh-actions">
          {onHeaderCtaClick ? (
            <button
              type="button"
              onClick={onHeaderCtaClick}
              className={
                showApplyCta
                  ? 'nh-button nh-button-secondary'
                  : 'nh-button nh-button-primary'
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
                  ? 'nh-button nh-button-secondary'
                  : 'nh-button nh-button-primary'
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
                  ? 'nh-button nh-button-secondary'
                  : 'nh-button nh-button-primary'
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
              className="nh-button nh-button-primary"
            >
              قدّم الآن
            </Link>
          )}

          {/* MOBILE MENU (< 1100px) */}
          <div className="nh-mobile-menu" data-open={menuOpen ? 'true' : 'false'}>
            <button
              ref={menuToggleRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation-panel"
              aria-label={menuOpen ? 'إغلاق القائمة' : 'قائمة التنقل'}
              className="nh-menu-toggle w-[44px] h-[44px] min-w-[44px] min-h-[44px]"
            >
              <svg
                className="nh-menu-icon"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 6h16" />
                <path d="M4 12h16" />
                <path d="M4 18h16" />
              </svg>

              <svg
                className="nh-close-icon"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12" />
                <path d="M18 6L6 18" />
              </svg>
            </button>

            <nav
              id="mobile-navigation-panel"
              className="nh-mobile-panel"
              aria-label="قائمة الهاتف"
              hidden={!menuOpen}
            >
              {navLinks.map((item) => {
                const isHashLink = item.href.includes('#');
                const isActive = isNavItemActive(item.href);

                if (!isHashLink) {
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={
                        item.href === '/'
                          ? handleHomeLinkClick
                          : () => setMenuOpen(false)
                      }
                    >
                      {item.label}
                    </Link>
                  );
                }

                return (
                  <a
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => handleSectionLinkClick(e, item.href)}
                  >
                    {item.label}
                  </a>
                );
              })}

              {onHeaderCtaClick ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onHeaderCtaClick();
                  }}
                  className="nh-mobile-panel__action"
                >
                  {headerCtaLabel}
                </button>
              ) : headerCtaHref ? (
                <a
                  href={headerCtaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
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
                    setMenuOpen(false);
                  }}
                >
                  {headerCtaLabel}
                </Link>
              )}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
