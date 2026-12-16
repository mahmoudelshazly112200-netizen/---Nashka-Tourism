import React from 'react';
import { Link } from 'react-router-dom';
import { FINAL_CTA_CONTENT } from '../../constants/content';
import { SectionWrapper } from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import {
  NavArrowRtlDuotoneIcon,
  NavSearchDuotoneIcon,
} from '../../components/ui/NashkaDuotoneIcons';
import { trackCtaClick } from '../../tracking/trackingManager';
import { SignatureFlightArcBackdrop } from '../../components/ui/NashkaSignatureShapes';

export function FinalCtaSection() {
  return (
    <SectionWrapper
      id="final-cta"
      variant="beforeFooter"
      surface="subtle"
      layoutPattern="centered"
      divider={false}
      className="nashka-final-cta"
      ariaLabelledBy="final-cta-heading"
    >
      <NashkaReveal>
        <div data-testid="final-cta-card" className="nk-final-cta-card">
          <div className="nk-final-cta-glow" aria-hidden="true">
            <SignatureFlightArcBackdrop variant="cta" />
          </div>

          <div className="nk-final-cta-copy">
            <span className="nk-final-cta-rule" aria-hidden="true" />

            <h2 id="final-cta-heading" className="type-section-h2 nk-final-cta-title">
              {FINAL_CTA_CONTENT.title}
            </h2>

            <p className="nk-final-cta-desc">{FINAL_CTA_CONTENT.description}</p>
          </div>

          <div className="nk-final-cta-actions">
            <Link
              to="/apply"
              data-testid="final-cta-primary-btn"
              onClick={() =>
                trackCtaClick({
                  button_name: 'final_cta_apply',
                  button_location: 'final_cta_actions',
                  section_name: 'final_cta',
                  event_source: 'final_cta_section',
                  target_path: '/apply',
                })
              }
              className="nk-btn nk-btn--premium nk-btn--lg nk-btn--mobile-full nk-final-cta-btn nk-final-cta-btn--primary"
            >
              <span>{FINAL_CTA_CONTENT.primaryCtaLabel}</span>
              <NavArrowRtlDuotoneIcon
                className="nk-btn__arrow nk-final-cta-arrow"
                aria-hidden="true"
              />
            </Link>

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
              className="nk-btn nk-btn--lg nk-btn--mobile-full nk-final-cta-btn nk-final-cta-btn--secondary"
            >
              <NavSearchDuotoneIcon className="nk-btn__icon" aria-hidden="true" />
              <span>{FINAL_CTA_CONTENT.secondaryCtaLabel}</span>
            </Link>
          </div>
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
