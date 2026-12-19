import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { SignatureFlightArcBackdrop } from '../../components/ui/NashkaSignatureShapes';
import { GENERATED_IMAGES, HERO_SECTION_CONTENT } from '../../constants/content';
import { trackCtaClick } from '../../tracking/trackingManager';
import { TrustSection } from './TrustSection';

const VISA_SAMPLE_SRC = '/assets/hero/interactive/08_scene__visa.webp';

export function HeroSection() {
  const heroRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl || typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      return;
    }

    const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let pointerRafId: number | null = null;
    let scrollRafId: number | null = null;
    let targetPx = 0;
    let targetPy = 0;
    let targetGx = 50;
    let targetGy = 38;

    const flushPointer = () => {
      pointerRafId = null;
      heroEl.style.setProperty('--nk-salon-px', targetPx.toFixed(4));
      heroEl.style.setProperty('--nk-salon-py', targetPy.toFixed(4));
      heroEl.style.setProperty('--nk-salon-gx', `${targetGx.toFixed(1)}%`);
      heroEl.style.setProperty('--nk-salon-gy', `${targetGy.toFixed(1)}%`);
    };

    const handlePointerMove = (event: PointerEvent) => {
      const bounds = heroEl.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const nx = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      const ny = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      targetPx = Math.max(-1, Math.min(1, nx));
      targetPy = Math.max(-1, Math.min(1, ny));
      targetGx = ((event.clientX - bounds.left) / bounds.width) * 100;
      targetGy = ((event.clientY - bounds.top) / bounds.height) * 100;
      if (pointerRafId === null) {
        pointerRafId = window.requestAnimationFrame(flushPointer);
      }
    };

    const handlePointerLeave = () => {
      targetPx = 0;
      targetPy = 0;
      targetGx = 50;
      targetGy = 38;
      if (pointerRafId === null) {
        pointerRafId = window.requestAnimationFrame(flushPointer);
      }
    };

    const flushScroll = () => {
      scrollRafId = null;
      const rect = heroEl.getBoundingClientRect();
      const total = Math.max(rect.height, 1);
      const progress = Math.max(0, Math.min(1, -rect.top / total));
      heroEl.style.setProperty('--nk-salon-sy', progress.toFixed(4));
    };

    const handleScroll = () => {
      if (scrollRafId === null) {
        scrollRafId = window.requestAnimationFrame(flushScroll);
      }
    };

    if (hasFinePointer) {
      heroEl.addEventListener('pointermove', handlePointerMove, { passive: true });
      heroEl.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    flushScroll();

    return () => {
      if (hasFinePointer) {
        heroEl.removeEventListener('pointermove', handlePointerMove);
        heroEl.removeEventListener('pointerleave', handlePointerLeave);
      }
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (pointerRafId !== null) {
        window.cancelAnimationFrame(pointerRafId);
      }
      if (scrollRafId !== null) {
        window.cancelAnimationFrame(scrollRafId);
      }
    };
  }, []);

  const handleApplyClick = () => {
    trackCtaClick({
      button_name: 'hero_apply_now',
      button_location: 'sovereign_salon_hero',
      section_name: 'hero',
      event_source: 'hero_section',
      target_path: '/apply',
    });
  };

  return (
    <>
      <section
        ref={heroRef}
        id="hero"
        dir="rtl"
        lang="ar"
        aria-labelledby="hero-heading"
        className="nk-salon nashka-scroll-target"
      >
        {/* Depth Layer 0: Luxury Saudi Architectural Reception Arch & Twilight Horizon */}
        <div className="nk-salon__backdrop" aria-hidden="true">
          <img
            src={GENERATED_IMAGES.heroReceptionArch}
            alt=""
            width={1376}
            height={768}
            className="nk-salon__arch-img"
            loading="eager"
            fetchPriority="high"
            decoding="sync"
            draggable={false}
            referrerPolicy="no-referrer"
          />
          <SignatureFlightArcBackdrop variant="hero" className="nk-salon__arcs" />
        </div>

        {/* Calibrated royal-indigo veil preserving central glowing arch & mosque minarets */}
        <div className="nk-salon__veil" aria-hidden="true" />

        <div className="nk-salon__container">
          {/* Editorial Command Column (Right in RTL Desktop/Tablet, Top on Mobile) */}
          <div className="nk-salon__editorial">
            <p className="nk-salon__eyebrow">
              <span className="nk-salon__eyebrow-rule" aria-hidden="true" />
              <span>{HERO_SECTION_CONTENT.eyebrow}</span>
            </p>

            <h1 id="hero-heading" className="nk-salon__title">
              {HERO_SECTION_CONTENT.title}
            </h1>

            <p className="nk-salon__tagline">
              رحلتك تبدأ مع <span className="nk-salon__brand">نشكا</span>
            </p>

            <p className="nk-salon__description">{HERO_SECTION_CONTENT.description}</p>

            <p className="nk-salon__pillars" aria-label="أغراض التأشيرة">
              <span>السياحة</span>
              <span className="nk-salon__dot" aria-hidden="true" />
              <span>العمرة</span>
              <span className="nk-salon__dot" aria-hidden="true" />
              <span>الزيارة</span>
            </p>

            <div className="nk-salon__actions">
              <Link
                to="/apply"
                onClick={handleApplyClick}
                className="nk-salon__cta"
              >
                <span>قدّم طلبك الآن</span>
                <span className="nk-salon__cta-arrow font-nums" aria-hidden="true">
                  ←
                </span>
              </Link>
              <a href="#visa-details" className="nk-salon__secondary-link">
                <span>اكتشف التفاصيل</span>
                <span className="nk-salon__secondary-arrow font-nums" aria-hidden="true">
                  ↓
                </span>
              </a>
            </div>
          </div>

          {/* Interactive Diplomatic Visa Showcase (Left in RTL Desktop/Tablet, Center Stage on Mobile) */}
          <div className="nk-salon__stage">
            {/* Spiritual Anchor Depth Plate: Makkah Al-Haram at Twilight */}
            <figure className="nk-salon__plate nk-salon__plate--makkah" aria-hidden="true">
              <img
                src={GENERATED_IMAGES.makkahHaram}
                alt=""
                loading="eager"
                decoding="async"
                draggable={false}
                referrerPolicy="no-referrer"
              />
            </figure>

            {/* Modern Tourism Depth Plate: Riyadh Kingdom Tower Boulevard */}
            <figure className="nk-salon__plate nk-salon__plate--riyadh" aria-hidden="true">
              <img
                src={GENERATED_IMAGES.riyadhSkyline}
                alt=""
                loading="eager"
                decoding="async"
                draggable={false}
                referrerPolicy="no-referrer"
              />
            </figure>

            {/* Centerpiece: Full Uncropped Privacy-Protected Original Visa Dossier */}
            <figure className="nk-salon__folio-wrap">
              <div
                className="nk-salon__folio"
                role="img"
                aria-label="نموذج توضيحي محمي البيانات لتأشيرة سياحية سعودية صادرة إلكترونيًا"
              >
                <div className="nk-salon__visa-sheet">
                  <img
                    src={VISA_SAMPLE_SRC}
                    alt=""
                    width={547}
                    height={773}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    draggable={false}
                    className="nk-salon__visa-img"
                  />
                  {/* Surgical personal-data privacy shields (photo, QR code, MRZ lines) */}
                  <span className="nk-salon__redact nk-salon__redact--photo" aria-hidden="true" />
                  <span className="nk-salon__redact nk-salon__redact--qr" aria-hidden="true" />
                  <span className="nk-salon__redact nk-salon__redact--mrz" aria-hidden="true" />
                </div>
                <span className="nk-salon__glint" aria-hidden="true" />
              </div>
            </figure>
          </div>
        </div>
      </section>

      <TrustSection />
    </>
  );
}
