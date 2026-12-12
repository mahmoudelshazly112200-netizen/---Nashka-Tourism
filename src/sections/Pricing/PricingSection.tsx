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
import {
  FeaturedCard,
  NashkaCard,
  SectionGrid,
  SectionHeader,
  SectionWrapper,
} from '../../components/layout';
import { formatEgpAmount } from '../../utils/formatters';
import { NashkaIconBox } from '../../components/ui/NashkaIcon';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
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
    <SectionWrapper
      id="pricing"
      variant="primary"
      surface="subtle"
      layoutPattern="featured"
      ariaLabelledBy="pricing-heading"
    >
      <SectionHeader
        id="pricing-heading"
        title={PRICING_SECTION_CONTENT.title}
        align="center"
        reveal
      />

      {/* Unified Commercial Block: Price Card (36%) + Included Services & Separate Fee (64%) */}
      <NashkaReveal delay={0.04}>
        <SectionGrid
          preset="split-36-64"
          gap="tight"
          align="stretch"
        >
          {/* Right Column (36%): Focused Royal Navy Price Anchor */}
          <FeaturedCard
            padding="spacious"
            className="items-center justify-center text-center"
          >
            <p className="m-0 font-cairo font-semibold text-[13px] md:text-[14px] leading-[1.4] text-[var(--color-gold-star)]">
              {PRICING_SECTION_CONTENT.packageEyebrow}
            </p>

            <div
              aria-label={`${formattedPrice} ${PRICING_SECTION_CONTENT.currencyLabel}`}
              className="mt-[12px] inline-flex items-baseline justify-center gap-[8px] whitespace-nowrap"
            >
              <span
                dir="ltr"
                className="font-display-nums font-bold leading-[1.1] text-[var(--color-text-inverse)] tabular-nums text-[44px] md:text-[48px] lg:text-[56px] [unicode-bidi:isolate]"
              >
                {formattedPrice}
              </span>
              <span className="font-cairo font-semibold leading-[1.3] text-[var(--color-gold-star)] text-[16px] lg:text-[18px]">
                {PRICING_SECTION_CONTENT.currencyLabel}
              </span>
            </div>

            <p className="m-0 mt-[8px] font-cairo font-normal text-[13px] md:text-[14px] leading-[1.5] text-[var(--royal-100)]">
              {PRICING_SECTION_CONTENT.priceNote}
            </p>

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
              className="mt-[20px] group inline-flex items-center justify-center gap-[8px] w-full min-h-[48px] px-[24px] rounded-[12px] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] font-cairo font-semibold text-[14px] md:text-[15px] lg:text-[16px] leading-[1.4] transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-white)]"
            >
              <span>{PRICING_SECTION_CONTENT.ctaLabel}</span>
              <ArrowLeft
                className="w-[18px] h-[18px] transition-transform duration-150 group-hover:-translate-x-0.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            </Link>
          </FeaturedCard>

          {/* Left Column (64%): Clean White Inclusions & Separate Fee Panel */}
          <NashkaCard as="div" interactive padding="standard" className="justify-between">
            <div>
              <h3 className="m-0 mb-[16px] font-cairo font-bold text-[18px] md:text-[20px] leading-[1.35] text-[var(--color-primary-dark)]">
                {PRICING_SECTION_CONTENT.inclusionsTitle}
              </h3>

              {/* 6 Service Items with Circular Gold-Ring Badges in Clean 2x3 Grid */}
              <div
                data-testid="pricing-services-grid"
                className="grid grid-cols-1 sm:grid-cols-2 gap-x-[24px] gap-y-[16px]"
              >
                {PRICING_SECTION_CONTENT.services.map(({ id, title, iconKey }) => {
                  const Icon = SERVICE_ICONS[iconKey];

                  return (
                    <div
                      key={id}
                      className="flex items-center justify-start gap-[10px] text-right"
                    >
                      <NashkaIconBox
                        icon={Icon}
                        size="sm"
                        tone="goldRing"
                        shape="circle"
                      />
                      <h4 className="m-0 font-cairo font-semibold text-[15px] lg:text-[16px] leading-[1.4] text-[var(--color-primary-dark)]">
                        {title}
                      </h4>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Separate Umrah Barcode Fee & Clarifying Note */}
            <div className="mt-[20px] pt-[16px] border-t border-[var(--color-border-subtle)] text-right">
              <span className="block font-cairo font-normal text-[13px] leading-[1.4] text-[var(--color-text-secondary)]">
                {PRICING_SECTION_CONTENT.separateFeeLabel}
              </span>

              <div className="mt-[4px] flex flex-wrap items-baseline justify-start gap-x-[16px] gap-y-[4px]">
                <h4 className="m-0 font-cairo font-semibold text-[16px] leading-[1.4] text-[var(--color-primary)]">
                  {PRICING_SECTION_CONTENT.umrahBarcodeTitle}
                </h4>

                <div className="inline-flex items-baseline gap-[4px] whitespace-nowrap">
                  <span
                    dir="ltr"
                    className="font-nums font-bold text-[var(--color-primary-dark)] tabular-nums text-[22px] lg:text-[24px] leading-[1.2] [unicode-bidi:isolate]"
                  >
                    {formattedUmrahFee}
                  </span>
                  <span className="font-cairo font-semibold text-[var(--color-gold-accessible)] text-[14px] leading-[1.4]">
                    {PRICING_SECTION_CONTENT.currencyLabel}
                  </span>
                </div>
              </div>
            </div>
          </NashkaCard>
        </SectionGrid>
      </NashkaReveal>
    </SectionWrapper>
  );
}
