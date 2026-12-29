import React from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { VISA_SERVICE_CONFIG } from '../../constants/brand';
import { PRICING_SECTION_CONTENT } from '../../constants/content';
import { formatEgpAmount } from '../../utils/formatters';
import { trackCtaClick } from '../../tracking/trackingManager';

/**
 * Minimal Premium Single-Card Pricing Section
 * - One main white card (#FFFFFF) on #F7F8FB section surface
 * - Desktop/Laptop: 40% price zone (RTL right) + 60% inclusions zone (RTL left)
 * - Tablet: 45% price zone + 55% inclusions zone
 * - Mobile/Small Mobile: vertical stack (price & CTA first, then inclusions)
 * - Full-width exclusions note at the bottom of the card
 */
export function PricingSection() {
  const formattedPrice = formatEgpAmount(VISA_SERVICE_CONFIG.pricePerPersonEgp);

  return (
    <section
      id="pricing"
      dir="rtl"
      aria-labelledby="pricing-heading"
      className="pr-section nashka-scroll-target"
    >
      <div className="pr-container">
        <header className="pr-header">
          <h2 id="pricing-heading" className="pr-title m-0">
            {PRICING_SECTION_CONTENT.title}
          </h2>
          <p className="pr-subtitle m-0">
            {PRICING_SECTION_CONTENT.subtitle}
          </p>
        </header>

        <div className="pr-card" data-testid="pricing-hero-card">
          <div className="pr-grid">
            {/* Price & CTA Zone (RTL Right / Top on Mobile) */}
            <div className="pr-price-zone">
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
                {PRICING_SECTION_CONTENT.ctaLabel}
              </Link>
            </div>

            {/* Services Included Zone (RTL Left / Below on Mobile) */}
            <div
              className="pr-services-zone"
              data-testid="pricing-inclusions-card"
            >
              <h3 className="pr-services-title m-0">
                {PRICING_SECTION_CONTENT.inclusionsTitle}
              </h3>

              <ul
                data-testid="pricing-services-grid"
                className="pr-services-list m-0 p-0 list-none"
              >
                {PRICING_SECTION_CONTENT.services.map(({ id, title }) => (
                  <li key={id} className="pr-service-item">
                    <Check
                      className="pr-check-icon"
                      strokeWidth={2.4}
                      aria-hidden="true"
                    />
                    <span className="pr-service-text">{title}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Full-width Exclusions Note */}
          <div className="pr-note-bar">
            <p className="pr-note-text m-0" data-testid="pricing-exclusions">
              <strong className="pr-note-label">ملاحظة:</strong>{' '}
              {PRICING_SECTION_CONTENT.excludedNote}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
