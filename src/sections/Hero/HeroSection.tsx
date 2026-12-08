import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BadgeCheck, Clock, ShieldCheck } from 'lucide-react';
import {
  GENERATED_IMAGES,
  HERO_SECTION_CONTENT,
  HERO_TRUST_RAIL,
} from '../../constants/content';
import { trackCtaClick } from '../../tracking/trackingManager';
import { SaudiGeometricPattern } from '../../components/ui/SaudiGeometricPattern';
import { ArrowRtlLineIcon } from './HeroIcons';

const TRUST_RAIL_ICONS = {
  shieldCheck: ShieldCheck,
  award: Award,
  badgeCheck: BadgeCheck,
  clock: Clock,
} as const;

export function HeroSection() {
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  return (
    <section
      id="hero"
      dir="rtl"
      aria-label={HERO_SECTION_CONTENT.ariaLabel}
      className="relative w-full overflow-hidden nashka-scroll-target bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] border-b border-[var(--color-border-hairline)]"
    >
      {/* Ultra-Quiet Najdi Architectural Watermark (<= 2% Opacity) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[var(--z-base)] text-[var(--color-primary-dark)]"
      >
        <SaudiGeometricPattern idSuffix="hero" opacity={0.02} />
      </div>

      {/* Subtle Brand Ambient Wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[var(--z-base)]"
        style={{
          background: 'var(--gradient-hero-ambient)',
        }}
      />

      {/* Main Split Editorial Stage — 52% Copy / 48% Visual Unified 1280px Grid */}
      <div className="relative z-[var(--z-elevated)] nashka-container pt-24 pb-[20px] sm:pt-28 md:pb-[24px] lg:pt-32 lg:pb-[32px]">
        <div className="relative flex flex-col lg:grid lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] items-center gap-6 sm:gap-8 lg:gap-10 xl:gap-12">
          {/* Right Column (RTL Start): Quiet Luxury Visual Hierarchy (H3 -> H1 -> H2 -> P1 -> A1) */}
          <div className="w-full flex flex-col items-center text-center lg:items-start lg:text-right min-w-0">
            <div className="w-full flex flex-col items-center lg:items-start min-w-0">
              <p className="m-0 mb-2 w-full font-cairo font-semibold text-[13.5px] sm:text-[15px] lg:text-[16px] leading-[1.4] text-[var(--color-gold-accessible)] text-center lg:text-right">
                {HERO_SECTION_CONTENT.eyebrow}
              </p>

              <h1 className="m-0 w-full font-cairo font-bold text-[34px] sm:text-[40px] md:text-[44px] lg:text-[52px] xl:text-[58px] leading-[1.25] text-[var(--color-primary-dark)] whitespace-nowrap text-center lg:text-right">
                {HERO_SECTION_CONTENT.title}
              </h1>

              <p className="m-0 mt-3 w-full font-cairo font-semibold text-[18px] sm:text-[22px] md:text-[24px] lg:text-[26px] xl:text-[28px] leading-[1.4] text-[var(--color-text-primary)] whitespace-nowrap text-center lg:text-right">
                {HERO_SECTION_CONTENT.leadPrefix}{' '}
                <span className="text-[var(--color-gold-accessible)] font-bold">
                  {HERO_SECTION_CONTENT.brandAccent}
                </span>
              </p>

              <p className="m-0 mt-2 w-full font-cairo font-normal text-[14px] sm:text-[15px] md:text-[16px] lg:text-[18px] leading-[1.5] max-w-md mx-auto lg:mx-0 text-[var(--color-text-secondary)] text-center lg:text-right">
                {HERO_SECTION_CONTENT.description}
              </p>
            </div>

            {/* Primary Conversion Action — Calm Royal Navy Brand Authority */}
            <div className="mt-6 w-full flex justify-center lg:justify-start">
              <Link
                to="/apply"
                onClick={() =>
                  trackCtaClick({
                    button_name: 'hero_start_visa_application',
                    button_location: 'hero_primary_cta',
                    section_name: 'hero',
                    event_source: 'hero_section',
                    target_path: '/apply',
                  })
                }
                className="group inline-flex items-center justify-center gap-[var(--btn-gap)] w-full max-w-[260px] min-h-[48px] px-4 py-3 text-[15px] sm:w-auto sm:max-w-none sm:px-7 sm:py-3.5 md:min-h-[52px] md:text-[16px] rounded-[var(--comp-btn-radius)] bg-[var(--comp-btn-primary-bg)] hover:bg-[var(--comp-btn-primary-bg-hover)] active:bg-[var(--comp-btn-primary-bg-active)] text-[var(--comp-btn-primary-text)] font-cairo font-semibold shadow-[var(--shadow-btn-primary)] transition-colors duration-[var(--motion-duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)] text-center whitespace-nowrap"
              >
                <span>{HERO_SECTION_CONTENT.ctaLabel}</span>
                <ArrowRtlLineIcon className="w-[18px] h-[18px] text-[var(--color-gold-star)] shrink-0 transition-transform duration-[var(--motion-duration-base)] group-hover:-translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Left Column (RTL End): Clean Saudi Travel Showcase (Zero Noisy Glows or Ornaments) */}
          <div className="w-full max-w-[300px] sm:max-w-[400px] md:max-w-[460px] lg:max-w-[520px] mx-auto lg:mx-0 lg:justify-self-end min-w-0 shrink-0">
            <div className="relative aspect-square w-full max-h-[40svh] sm:max-h-[46svh] lg:max-h-[60vh] mx-auto flex items-center justify-center">
              {!heroImageFailed ? (
                <img
                  src={GENERATED_IMAGES.heroFeatured}
                  alt={HERO_SECTION_CONTENT.imageAlt}
                  width={1080}
                  height={1080}
                  sizes="(min-width: 1024px) 520px, (min-width: 768px) 460px, (min-width: 640px) 400px, 300px"
                  loading="eager"
                  fetchPriority="high"
                  decoding="sync"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImageFailed(true)}
                  className="relative z-[1] w-full h-full object-contain object-center mix-blend-multiply drop-shadow-[0_10px_18px_rgba(27,28,84,0.06)] nashka-fade-in"
                />
              ) : (
                <div className="relative z-[1] w-full h-full rounded-[var(--comp-card-radius)] bg-[var(--color-primary)] flex items-center justify-center text-[var(--color-white)] font-cairo font-bold px-[var(--space-6)] text-center">
                  {HERO_SECTION_CONTENT.imageFallbackLabel}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Architectural Trust Rail (قسم الثقة) — Calm Restrained Visual Rank */}
      <div
        id="trust"
        aria-label="قسم الثقة"
        className="relative z-[var(--z-elevated)] nashka-scroll-target border-t border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)]"
      >
        <div className="nashka-container py-[20px] md:py-[24px]">
          <ul
            data-testid="hero-trust-rail"
            className="grid grid-cols-2 lg:grid-cols-4 gap-x-[16px] gap-y-[12px] lg:gap-[24px] items-center justify-items-center m-0 p-0 list-none"
          >
            {HERO_TRUST_RAIL.map((pillar) => {
              const IconComponent = TRUST_RAIL_ICONS[pillar.iconKey];

              return (
                <li
                  key={pillar.id}
                  className="flex items-center justify-center gap-[8px] text-center"
                >
                  <IconComponent
                    aria-hidden="true"
                    className="w-[20px] h-[20px] text-[var(--color-primary)] shrink-0"
                    strokeWidth={1.8}
                  />

                  <span className="font-cairo font-semibold text-[14px] leading-[1.4] text-[var(--color-primary-dark)]">
                    {pillar.title}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
