import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  FileText,
  Fingerprint,
  Plane,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeader } from '../../components/common/SectionHeader';
import { VISA_SERVICE_CONFIG } from '../../constants/brand';
import { PRICING_SECTION_CONTENT } from '../../constants/content';
import { formatEgpAmount } from '../../utils/formatters';
import { trackCtaClick } from '../../tracking/trackingManager';

const INCLUSION_ICON_MAP: Record<string, LucideIcon> = {
  fileText: FileText,
  badgeCheck: BadgeCheck,
  fingerprint: Fingerprint,
  plane: Plane,
  shieldCheck: ShieldCheck,
  clock: Clock,
};

/**
 * Executive Travel-Folio Pricing Section
 * - Single elevated two-panel pass on subtle canvas (#F5F8FC)
 * - Royal navy price stage (RTL right) with architectural compass arcs + luminous CTA
 * - Pure white inclusions sheet (RTL left) with 2x3 unboxed domain-icon grid & perforated seam
 */
export function PricingSection() {
  const formattedPrice = formatEgpAmount(VISA_SERVICE_CONFIG.pricePerPersonEgp);
  const inclusionsCount = String(PRICING_SECTION_CONTENT.services.length).padStart(2, '0');

  return (
    <NashkaSection
      id="pricing"
      dir="rtl"
      ariaLabelledBy="pricing-heading"
      variant="compact"
      surface="subtle"
      divider={false}
      containerClassName="pr-container"
      className="pr-section nashka-scroll-target"
    >
      <SectionHeader
        id="pricing-heading"
        title={PRICING_SECTION_CONTENT.title}
        description={PRICING_SECTION_CONTENT.subtitle}
        align="center"
        spacing="none"
        className="section-heading pr-header"
      />

      <div className="pr-card" data-testid="pricing-hero-card">
        <div className="pr-grid">
          {/* Price & CTA Stage (RTL Right / Top on Mobile) */}
          <div className="pr-price-zone">
            <svg
              className="pr-stage-arc"
              viewBox="0 0 360 360"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="0" cy="360" r="210" stroke="currentColor" strokeWidth="1" />
              <circle
                cx="0"
                cy="360"
                r="275"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="4 8"
              />
              <path
                d="M 360 0 A 250 250 0 0 0 110 250"
                stroke="currentColor"
                strokeWidth="1"
                opacity="0.6"
              />
            </svg>

            <div className="pr-stage-body">
              <p className="pr-stage-kicker m-0">تأشيرة سياحة السعودية</p>

              <div
                aria-label={`${formattedPrice} ${PRICING_SECTION_CONTENT.currencyUnitLabel}`}
                className="pr-figure"
              >
                <span
                  dir="ltr"
                  data-testid="pricing-main-amount"
                  className="pr-amount tabular-nums"
                >
                  {formattedPrice}
                </span>
                <span className="pr-currency">
                  {PRICING_SECTION_CONTENT.currencyUnitLabel}
                </span>
              </div>

              <span className="pr-stage-rule" aria-hidden="true" />

              <p className="pr-price-desc m-0">
                {PRICING_SECTION_CONTENT.priceNote}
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
                className="pr-cta"
              >
                <span>{PRICING_SECTION_CONTENT.ctaLabel}</span>
                <ArrowLeft className="pr-cta-arrow" strokeWidth={2.2} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Inclusions Sheet (RTL Left / Below on Mobile) */}
          <div
            className="pr-services-zone"
            data-testid="pricing-inclusions-card"
          >
            <div className="pr-services-head">
              <h3 className="pr-services-title m-0">
                {PRICING_SECTION_CONTENT.inclusionsTitle}
              </h3>
              <span className="pr-services-meta" aria-hidden="true">
                <span dir="ltr" className="pr-services-count tabular-nums">
                  {inclusionsCount}
                </span>
                <span className="pr-services-dot">·</span>
                <span>بنود مشمولة</span>
              </span>
            </div>

            <ul
              data-testid="pricing-services-grid"
              className="pr-services-list m-0 p-0 list-none"
            >
              {PRICING_SECTION_CONTENT.services.map(({ id, title, iconKey }, index) => {
                const Icon = INCLUSION_ICON_MAP[iconKey] ?? BadgeCheck;
                const itemNumber = String(index + 1).padStart(2, '0');

                return (
                  <li key={id} className="pr-service-item">
                    <span className="pr-icon-box" aria-hidden="true">
                      <Icon className="pr-check-icon" strokeWidth={1.85} />
                    </span>
                    <div className="pr-service-copy">
                      <span dir="ltr" className="pr-service-num tabular-nums" aria-hidden="true">
                        {itemNumber}
                      </span>
                      <span className="pr-service-text">{title}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </NashkaSection>
  );
}
