import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BadgeCheck, Clock, ShieldCheck } from 'lucide-react';
import { GENERATED_IMAGES, HERO_TRUST_RAIL } from '../../constants/content';
import { trackCtaClick } from '../../tracking/trackingManager';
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
      aria-label="التأشيرة السياحية السعودية"
      className="relative w-full nashka-scroll-target bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] border-b border-[var(--color-border-hairline)]"
    >
      {/* Subtle Brand Ambient Light Behind Visual Showcase */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[var(--z-base)]"
        style={{
          background: 'var(--gradient-hero-ambient)',
        }}
      />

      {/* Main Split Editorial Stage — Unified 1280px Grid */}
      <div className="relative z-[var(--z-elevated)] nashka-container pt-[var(--hero-stage-pt)] pb-[var(--hero-stage-pb)]">
        <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_var(--hero-img-w)] items-center gap-[var(--hero-split-gap)]">
          {/* Right Column (RTL Start): Editorial Value Proposition & Conversion */}
          <div className="w-full flex flex-col items-center text-center lg:items-start lg:text-right min-w-0">
            <p className="m-0 w-full font-cairo font-semibold leading-[var(--line-height-h4)] sm:whitespace-nowrap text-[var(--color-gold-accessible)] text-center lg:text-right text-[15px] sm:text-[16px] md:text-[17px] lg:text-[18px]">
              المملكة العربية السعودية
            </p>

            <h1 className="m-0 mt-[var(--hero-eyebrow-h1-gap)] w-full type-hero-h1 text-[var(--color-primary)] sm:whitespace-nowrap text-center lg:text-right">
              تأشيرة السياحة
            </h1>

            <p className="m-0 mt-[var(--hero-h1-lead-gap)] w-full font-cairo font-semibold leading-[var(--line-height-h4)] sm:whitespace-nowrap text-[var(--color-text-primary)] text-center lg:text-right text-[length:var(--hero-lead-size)]">
              رحلتك تبدأ مع <span className="text-[var(--color-gold-accessible)]">نشكا</span>
            </p>

            <p className="m-0 mt-[var(--hero-lead-desc-gap)] w-full font-cairo font-normal leading-[var(--line-height-short)] text-[var(--color-text-secondary)] text-center lg:text-right lg:max-w-[44ch] text-[length:var(--hero-desc-size)]">
              نتولى إجراءات تأشيرتك باحترافية
            </p>

            {/* Primary Conversion Action */}
            <div className="mt-[var(--hero-gap)] w-full flex justify-center lg:justify-start">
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
                className="group inline-flex items-center justify-center gap-[var(--btn-gap)] w-full sm:w-auto sm:min-w-[248px] lg:min-w-[272px] min-h-[var(--hero-btn-h)] px-[var(--space-6)] py-[var(--space-3)] rounded-[var(--comp-btn-radius)] bg-[var(--comp-btn-primary-bg)] hover:bg-[var(--comp-btn-primary-bg-hover)] active:bg-[var(--comp-btn-primary-bg-active)] text-[var(--comp-btn-primary-text)] type-btn-lg !font-semibold border border-[var(--color-primary)] shadow-[var(--shadow-btn-primary)] transition-all duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-out)] hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] text-center"
              >
                <span>قدّم طلبك الآن</span>
                <ArrowRtlLineIcon className="w-[18px] h-[18px] text-[var(--color-gold)] shrink-0 transition-transform duration-[var(--motion-duration-base)] group-hover:-translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Left Column (RTL End): Featured Saudi Travel Visual — Full Prominence */}
          <div className="w-full max-w-[var(--hero-img-w)] lg:w-[var(--hero-img-w)] mx-auto lg:mx-0 min-w-0 shrink-0">
            <div className="relative aspect-square w-full flex items-center justify-center">
              {!heroImageFailed ? (
                <img
                  src={GENERATED_IMAGES.heroFeatured}
                  alt="حقيبة سفر وشماغ سعودي تحيط بهما أبرز معالم المملكة: الرياض والعلا والمسجد النبوي الشريف"
                  loading="eager"
                  fetchPriority="high"
                  onError={() => setHeroImageFailed(true)}
                  className="w-full h-full object-contain mix-blend-multiply drop-shadow-[0_16px_32px_rgba(46,47,127,0.1)] nashka-fade-in"
                />
              ) : (
                <div className="w-full h-full rounded-[var(--comp-card-radius)] bg-[var(--color-primary)] flex items-center justify-center text-[var(--color-white)] font-cairo font-bold px-[var(--space-6)] text-center">
                  التأشيرة السياحية السعودية — نشكا للسياحة
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Architectural Trust Rail (قسم الثقة) — Aligned to Unified Container */}
      <div
        id="trust"
        aria-label="قسم الثقة"
        className="relative z-[var(--z-elevated)] nashka-scroll-target border-t border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)]"
      >
        <div className="nashka-container">
          <ul
            data-testid="hero-trust-rail"
            className="grid grid-cols-2 lg:grid-cols-4 auto-rows-fr gap-px bg-[var(--color-border-hairline)] border-x border-[var(--color-border-hairline)] m-0 p-0 list-none"
          >
            {HERO_TRUST_RAIL.map((pillar) => {
              const IconComponent = TRUST_RAIL_ICONS[pillar.iconKey];

              return (
                <li
                  key={pillar.id}
                  className="group relative [container-type:inline-size] bg-[var(--comp-card-bg)] hover:bg-[var(--comp-card-subtle-bg)] transition-colors duration-[var(--motion-duration-base)] h-full p-[var(--card-padding)] flex flex-col items-center justify-center text-center gap-[var(--card-icon-title-gap)]"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center justify-center w-[var(--icon-box-sm)] h-[var(--icon-box-sm)] md:w-[var(--icon-box-md)] md:h-[var(--icon-box-md)] rounded-[var(--icon-box-radius)] bg-[var(--comp-icon-box-gold-bg)] border border-[var(--comp-icon-box-gold-border)] text-[var(--color-gold-accessible)] group-hover:bg-[var(--color-primary)] group-hover:border-[var(--color-primary)] group-hover:text-[var(--color-gold)] transition-colors duration-[var(--motion-duration-base)] shrink-0"
                  >
                    <IconComponent
                      className="w-[var(--icon-size-md)] h-[var(--icon-size-md)] md:w-[22px] md:h-[22px]"
                      strokeWidth={1.9}
                    />
                  </span>

                  <p className="m-0 w-full font-cairo font-semibold text-[var(--color-primary)] leading-[var(--line-height-h4)] text-balance text-[clamp(12.5px,7.4cqi,14px)] md:text-[15px] lg:text-[15.5px]">
                    {pillar.title}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
