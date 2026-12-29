import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { FINAL_CTA_CONTENT } from '../../constants/content';
import { trackCtaClick, trackWhatsAppClick } from '../../tracking/trackingManager';

/**
 * Compact Final CTA Section
 * Separated cleanly from the dark footer on a calm #F7F8FB surface.
 * - Desktop/Tablet: Single row (Title right, Primary & Secondary buttons left in RTL)
 * - Mobile: Stacked centered title with side-by-side buttons below
 * Preserves existing WhatsApp & /track destinations and analytics tracking.
 */
export function FinalCtaSection() {
  const whatsappHref = CONTACT_CONFIG.getWhatsappHref(
    'مرحباً نشكا للسياحة، جاهز للسفر وأرغب في بدء إجراءات التأشيرة السياحية السعودية'
  );

  return (
    <section
      id="final-cta"
      dir="rtl"
      data-surface="soft"
      data-layout-pattern="compact-cta"
      aria-labelledby="final-cta-heading"
      className="nashka-final-cta fcta-section"
    >
      <div className="fcta-container" data-testid="final-cta-card">
        <h2 id="final-cta-heading" className="type-section-h2 fcta-title m-0">
          {FINAL_CTA_CONTENT.title}
        </h2>

        <div className="fcta-actions">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="final-cta-primary-btn"
            onClick={() =>
              trackWhatsAppClick({
                button_name: 'final_cta_whatsapp',
                button_location: 'final_cta_actions',
                section_name: 'final_cta',
                event_source: 'final_cta_section',
                target_path: whatsappHref,
              })
            }
            className="fcta-btn fcta-btn--primary"
          >
            <MessageCircle
              className="fcta-wa-icon"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{FINAL_CTA_CONTENT.primaryCtaLabel}</span>
          </a>

          <Link
            to="/track"
            data-testid="final-cta-secondary-btn"
            onClick={() =>
              trackCtaClick({
                button_name: 'final_cta_track',
                button_location: 'final_cta_actions',
                section_name: 'final_cta',
                event_source: 'final_cta_section',
                target_path: '/track',
              })
            }
            className="fcta-btn fcta-btn--secondary"
          >
            <span>
              تتبع طلب<span className="fcta-secondary-suffix"> سابق</span>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
