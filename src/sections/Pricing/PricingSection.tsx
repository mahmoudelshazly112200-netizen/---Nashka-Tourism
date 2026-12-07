import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardList,
  Clock,
  FileCheck2,
  Fingerprint,
  Plane,
  ShieldCheck,
} from 'lucide-react';
import { VISA_SERVICE_CONFIG } from '../../constants/brand';
import { PRICING_SECTION_CONTENT } from '../../constants/content';
import { formatEgpAmount } from '../../utils/formatters';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeading } from '../../components/ui/SectionHeading';
import { trackCtaClick } from '../../tracking/trackingManager';

const SERVICE_ICONS = {
  fileCheck: FileCheck2,
  clipboardList: ClipboardList,
  fingerprint: Fingerprint,
  plane: Plane,
  shieldCheck: ShieldCheck,
  clock: Clock,
} as const;

export function PricingSection() {
  const formattedPrice = formatEgpAmount(VISA_SERVICE_CONFIG.pricePerPersonEgp);
  const formattedUmrahFee = formatEgpAmount(VISA_SERVICE_CONFIG.umrahBarcodeFeeEgp);

  return (
    <NashkaSection
      id="pricing"
      ariaLabelledBy="pricing-heading"
      variant="primary"
      surface="subtle"
    >
      <SectionHeading
        id="pricing-heading"
        title={PRICING_SECTION_CONTENT.title}
      />

      {/* Harmonized Split: Dominant Price Anchor + Single-Surface Inclusions Ledger */}
      <NashkaReveal
        delay={0.04}
        className="grid grid-cols-1 lg:grid-cols-[380px_1fr] xl:grid-cols-[420px_1fr] gap-[var(--grid-gap)] items-stretch"
      >
        {/* Price Card */}
        <article className="[container-type:inline-size] rounded-[20px] bg-[var(--color-primary)] border border-[var(--color-primary-hover)] text-[var(--color-text-inverse)] p-[var(--card-padding)] lg:p-[32px] shadow-[var(--shadow-dark-stage)] flex flex-col items-center justify-center text-center gap-[var(--card-content-gap)]">
          {/* Price + Currency Strictly Aligned on One Baseline */}
          <div
            aria-label={`${formattedPrice} ${PRICING_SECTION_CONTENT.currencyLabel}`}
            className="inline-flex items-baseline justify-center gap-[6px] whitespace-nowrap"
          >
            <span
              dir="ltr"
              className="font-display-nums font-bold leading-[var(--line-height-numeral)] text-[var(--color-text-inverse)] tabular-nums text-[clamp(48px,20cqi,68px)] md:text-[72px] lg:text-[clamp(64px,22cqi,76px)] [unicode-bidi:isolate]"
            >
              {formattedPrice}
            </span>
            <span className="font-cairo font-semibold leading-[var(--line-height-numeral)] text-[var(--color-gold)] text-[clamp(19px,6.8cqi,23px)] md:text-[24px] lg:text-[26px]">
              {PRICING_SECTION_CONTENT.currencyLabel}
            </span>
          </div>

          <p className="m-0 type-desc text-[var(--color-surface-soft-divider)] max-w-[36ch]">
            {PRICING_SECTION_CONTENT.priceNote}
          </p>

          {/* Primary Conversion CTA */}
          <Link
            to="/apply"
            onClick={() =>
              trackCtaClick({
                button_name: 'pricing_start_visa_application',
                button_location: 'pricing_offer_cta',
                section_name: 'pricing',
                event_source: 'pricing_section',
                target_path: '/apply',
              })
            }
            className="group inline-flex items-center justify-center gap-[8px] w-full sm:w-auto lg:w-full min-w-[240px] min-h-[48px] px-[24px] py-[12px] rounded-[12px] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] type-btn-lg transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-white)]"
          >
            <span>{PRICING_SECTION_CONTENT.ctaLabel}</span>
            <ArrowLeft
              className="w-[18px] h-[18px] md:w-[20px] md:h-[20px] transition-transform duration-200 group-hover:-translate-x-0.5 shrink-0"
              strokeWidth={2.2}
              aria-hidden="true"
            />
          </Link>
        </article>

        {/* Single-Surface Included Services Panel */}
        <div className="w-full flex flex-col justify-between gap-[var(--card-content-gap)] rounded-[20px] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] lg:p-[28px] shadow-[var(--shadow-ledger)]">
          <div>
            <div className="mb-[20px] pb-[16px] border-b border-[var(--color-border-subtle)] text-right">
              <h3 className="m-0 type-h3-panel text-[var(--color-primary)]">
                {PRICING_SECTION_CONTENT.inclusionsTitle}
              </h3>
            </div>

            {/* 6 Unboxed Ledger Rows in Hairline Grid */}
            <div
              data-testid="pricing-services-grid"
              className="w-full grid grid-cols-1 sm:grid-cols-2 gap-x-[28px] gap-y-[16px]"
            >
              {PRICING_SECTION_CONTENT.services.map(({ id, title, iconKey }, idx) => {
                const Icon = SERVICE_ICONS[iconKey];

                return (
                  <article
                    key={id}
                    className="group pb-[16px] border-b border-[var(--color-border-subtle)] last:border-b-0 sm:[&:nth-last-child(-n+2)]:border-b-0 flex items-center gap-[12px] text-right"
                  >
                    <span
                      aria-hidden="true"
                      className="inline-flex items-center justify-center w-[40px] h-[40px] rounded-[10px] bg-[var(--color-gold-soft)] border border-[var(--color-gold-border)] text-[var(--color-gold-accessible)] group-hover:bg-[var(--color-primary)] group-hover:border-[var(--color-primary)] group-hover:text-[var(--color-gold)] transition-colors duration-200 shrink-0"
                    >
                      <Icon className="w-[19px] h-[19px]" strokeWidth={1.9} />
                    </span>

                    <div className="min-w-0 flex-1 flex items-center gap-[8px]">
                      <span
                        dir="ltr"
                        className="type-badge font-nums text-[var(--color-gold-accessible)] tabular-nums shrink-0"
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h4 className="m-0 type-h4 text-[var(--color-primary)] min-w-0">
                        {title}
                      </h4>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Separate Umrah Barcode Fee Notice */}
          <div className="pt-[var(--space-3)] border-t border-[var(--color-border-hairline)] flex items-center justify-between gap-[12px] text-right">
            <div>
              <span className="block type-caption text-[var(--color-text-secondary)]">
                {PRICING_SECTION_CONTENT.separateFeeLabel}
              </span>
              <h4 className="m-0 type-h4 text-[var(--color-primary)]">
                {PRICING_SECTION_CONTENT.umrahBarcodeTitle}
              </h4>
            </div>

            <div className="inline-flex items-baseline gap-[4px] whitespace-nowrap">
              <span
                dir="ltr"
                className="font-nums font-bold text-[var(--color-primary)] tabular-nums text-[18px] sm:text-[20px]"
              >
                {formattedUmrahFee}
              </span>
              <span className="font-cairo font-semibold text-[var(--color-gold-accessible)] text-[14px]">
                {PRICING_SECTION_CONTENT.currencyLabel}
              </span>
            </div>
          </div>
        </div>
      </NashkaReveal>
    </NashkaSection>
  );
}
