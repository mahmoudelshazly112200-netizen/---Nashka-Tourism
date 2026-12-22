import React from 'react';
import { Link } from 'react-router-dom';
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
import {
  NavArrowRtlDuotoneIcon,
  PaymentBookingDuotoneIcon,
  PaymentEnjazDuotoneIcon,
  PaymentFingerprintDuotoneIcon,
  PaymentFormDuotoneIcon,
  PaymentInsuranceDuotoneIcon,
  PaymentShieldDuotoneIcon,
  PaymentTrackingDuotoneIcon,
} from '../../components/ui/NashkaDuotoneIcons';
import { trackCtaClick } from '../../tracking/trackingManager';
import { SignatureFlightArcBackdrop } from '../../components/ui/NashkaSignatureShapes';

const SERVICE_ICONS = {
  fileText: PaymentFormDuotoneIcon,
  badgeCheck: PaymentEnjazDuotoneIcon,
  fingerprint: PaymentFingerprintDuotoneIcon,
  plane: PaymentBookingDuotoneIcon,
  shieldCheck: PaymentInsuranceDuotoneIcon,
  clock: PaymentTrackingDuotoneIcon,
} as const;

export function PricingSection() {
  const formattedPrice = formatEgpAmount(VISA_SERVICE_CONFIG.pricePerPersonEgp);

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
        headingVariant="featured"
        goldRule
        align="center"
        reveal
      />

      <NashkaReveal delay={0.04}>
        <SectionGrid
          preset="split-36-64"
          gap="relaxed"
          align="stretch"
          className="nk-pricing-grid"
        >
          {/* Primary Focal Anchor: Dominant Price + Scope + CTA */}
          <FeaturedCard
            padding="spacious"
            goldAccent
            testId="pricing-hero-card"
            className="nk-pricing-anchor items-center justify-center text-center"
          >
            <SignatureFlightArcBackdrop variant="card" />
            <div
              aria-label={`${formattedPrice} ${PRICING_SECTION_CONTENT.currencyUnitLabel}`}
              className="nk-pricing-figure"
            >
              <span
                dir="ltr"
                data-testid="pricing-main-amount"
                className="nk-pricing-amount font-display-nums tabular-nums [unicode-bidi:isolate]"
              >
                {formattedPrice}
              </span>
              <span className="nk-pricing-unit">
                {PRICING_SECTION_CONTENT.currencyUnitLabel}
              </span>
            </div>

            <span className="nk-pricing-divider" aria-hidden="true" />

            <p className="nk-pricing-scope m-0">
              <PaymentShieldDuotoneIcon
                className="w-[20px] h-[20px] text-[var(--color-gold-star)] shrink-0"
                aria-hidden="true"
              />
              <span>{PRICING_SECTION_CONTENT.priceNote}</span>
            </p>

            <p data-testid="pricing-exclusions" className="nk-pricing-scope m-0 max-w-[32ch] text-sm leading-relaxed">
              <span>{PRICING_SECTION_CONTENT.excludedNote}</span>
            </p>

            <Link
              to="/apply"
              data-testid="pricing-apply-cta"
              onClick={() =>
                trackCtaClick({
                  button_name: 'pricing_start_visa_application',
                  button_location: 'pricing_offer_cta',
                  section_name: 'pricing',
                  event_source: 'pricing_section',
                  target_path: '/apply',
                })
              }
              className="nk-btn nk-btn--premium nk-btn--lg nk-btn--mobile-full nk-pricing-cta"
            >
              <span>{PRICING_SECTION_CONTENT.ctaLabel}</span>
              <NavArrowRtlDuotoneIcon className="nk-btn__arrow" aria-hidden="true" />
            </Link>
          </FeaturedCard>

          {/* Clean Inclusions Panel: Exact 6 Approved Items */}
          <NashkaCard
            as="div"
            padding="spacious"
            testId="pricing-inclusions-card"
            className="nk-pricing-inclusions justify-center"
          >
            <h3 className="nk-pricing-inclusions__title m-0 type-h3-panel text-[var(--color-primary-dark)]">
              {PRICING_SECTION_CONTENT.inclusionsTitle}
            </h3>

            <ul
              data-testid="pricing-services-grid"
              className="nk-pricing-list m-0 p-0 list-none"
            >
              {PRICING_SECTION_CONTENT.services.map(({ id, title, iconKey }) => {
                const Icon = SERVICE_ICONS[iconKey];

                return (
                  <li key={id} className="nk-pricing-item">
                    <NashkaIconBox
                      icon={Icon}
                      size="sm"
                      tone="soft"
                      shape="rounded"
                      interactive
                    />
                    <span className="nk-pricing-item__title">{title}</span>
                  </li>
                );
              })}
            </ul>
          </NashkaCard>
        </SectionGrid>
      </NashkaReveal>
    </SectionWrapper>
  );
}
