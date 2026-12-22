import React from 'react';
import { Link } from 'react-router-dom';
import { VISA_SERVICE_CONFIG } from '../../constants/brand';
import { PRICING_SECTION_CONTENT } from '../../constants/content';
import { SectionHeader, SectionWrapper } from '../../components/layout';
import { formatEgpAmount } from '../../utils/formatters';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import {
  DocInfoDuotoneIcon,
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
  const servicesCount = String(PRICING_SECTION_CONTENT.services.length).padStart(2, '0');

  return (
    <SectionWrapper
      id="pricing"
      variant="primary"
      surface="subtle"
      layoutPattern="featured"
      className="nk-pricing-section"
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
        <div dir="rtl" className="nk-pricing-folio">
          {/* Primary Focal Anchor: Sovereign Price Chamber */}
          <article
            data-testid="pricing-hero-card"
            className="nk-pricing-anchor"
          >
            {/* Quiet architectural arch motif tucked strictly inside corner margin */}
            <svg
              className="nk-pricing-arch"
              viewBox="0 0 260 220"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M18 220V116C18 54.144 68.144 4 130 4C191.856 4 242 54.144 242 116V220"
                stroke="currentColor"
                strokeWidth="1"
              />
              <path
                d="M44 220V120C44 72.504 82.504 34 130 34C177.496 34 216 72.504 216 120V220"
                stroke="currentColor"
                strokeWidth="0.75"
              />
            </svg>

            <div className="nk-pricing-anchor__inner">
              <p className="nk-pricing-kicker m-0">
                <span>تعرفة موحّدة</span>
                <span className="nk-pricing-kicker__sep" aria-hidden="true">·</span>
                <span>للفرد الواحد</span>
              </p>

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

              <div className="nk-pricing-ornament" aria-hidden="true">
                <span className="nk-pricing-ornament__line" />
                <span className="nk-pricing-ornament__diamond" />
                <span className="nk-pricing-ornament__line" />
              </div>

              <p className="nk-pricing-scope m-0">
                <PaymentShieldDuotoneIcon
                  className="nk-pricing-scope__icon"
                  aria-hidden="true"
                />
                <span>{PRICING_SECTION_CONTENT.priceNote}</span>
              </p>

              <div className="nk-pricing-action">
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
                  className="nk-pricing-cta"
                >
                  <span>{PRICING_SECTION_CONTENT.ctaLabel}</span>
                  <NavArrowRtlDuotoneIcon
                    className="nk-pricing-cta__arrow"
                    aria-hidden="true"
                  />
                </Link>
                <p className="nk-pricing-start-hint m-0">
                  ابدأ الطلب بجواز السفر والصورة الشخصية فقط
                </p>
              </div>
            </div>
          </article>

          {/* Editorial Inclusions Atelier */}
          <div
            data-testid="pricing-inclusions-card"
            className="nk-pricing-inclusions"
          >
            <header className="nk-pricing-inclusions__head">
              <div className="nk-pricing-inclusions__title-group">
                <span className="nk-pricing-inclusions__mark" aria-hidden="true">
                  <span className="nk-pricing-inclusions__mark-dot" />
                </span>
                <h3 className="nk-pricing-inclusions__title m-0">
                  {PRICING_SECTION_CONTENT.inclusionsTitle}
                </h3>
              </div>
              <span className="nk-pricing-inclusions__rule" aria-hidden="true" />
              <span className="nk-pricing-inclusions__count">
                <bdi dir="ltr" className="font-nums">
                  {servicesCount}
                </bdi>
                <span>خدمات متكاملة</span>
              </span>
            </header>

            <ul
              data-testid="pricing-services-grid"
              className="nk-pricing-list m-0 p-0 list-none"
            >
              {PRICING_SECTION_CONTENT.services.map(({ id, title, iconKey }, idx) => {
                const Icon = SERVICE_ICONS[iconKey];
                const stepNum = String(idx + 1).padStart(2, '0');

                return (
                  <li key={id} className="nk-pricing-item">
                    <span className="nk-pricing-item__top" aria-hidden="true">
                      <span className="nk-pricing-item__icon">
                        <Icon />
                      </span>
                      <span dir="ltr" className="nk-pricing-item__num font-nums">
                        {stepNum}
                      </span>
                    </span>
                    <span className="nk-pricing-item__title">{title}</span>
                  </li>
                );
              })}
            </ul>

            <footer className="nk-pricing-exclusions-bar">
              <DocInfoDuotoneIcon
                className="nk-pricing-exclusions-bar__icon"
                aria-hidden="true"
              />
              <p
                data-testid="pricing-exclusions"
                className="nk-pricing-exclusions-bar__text m-0"
              >
                {PRICING_SECTION_CONTENT.excludedNote}
              </p>
            </footer>
          </div>
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
