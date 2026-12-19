import React from 'react';
import { Link } from 'react-router-dom';
import { GENERATED_IMAGES, WHY_NASHKA_CONTENT } from '../../constants/content';
import { SectionWrapper } from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { NavArrowRtlDuotoneIcon } from '../../components/ui/NashkaDuotoneIcons';
import { trackCtaClick } from '../../tracking/trackingManager';

export function WhyNashkaSection() {
  return (
    <SectionWrapper
      id="why-nashka"
      variant="primary"
      surface="canvas"
      layoutPattern="split"
      className="nashka-why"
      ariaLabelledBy="why-nashka-heading"
    >
      <NashkaReveal>
        <div className="nk-why-stage" dir="rtl">
          <div className="nk-why-visual">
            <div className="nk-why-arch-frame">
              <img
                src={GENERATED_IMAGES.heroKingdomGateway}
                alt="أفق المملكة العربية السعودية في لحظة الغروب"
                width={1200}
                height={900}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="nk-why-img"
              />
              <span className="nk-why-arch-border" aria-hidden="true" />
            </div>
          </div>

          <div className="nk-why-content">
            <div className="nk-why-header">
              <p className="nk-why-eyebrow">{WHY_NASHKA_CONTENT.eyebrow}</p>
              <h2 id="why-nashka-heading" className="nashka-featured-heading m-0">
                {WHY_NASHKA_CONTENT.title}
              </h2>
              <span className="nashka-section-gold-rule" aria-hidden="true" />
              <p className="nk-why-subtitle">{WHY_NASHKA_CONTENT.subtitle}</p>
            </div>

            <ul className="nk-why-ledger" role="list">
              {WHY_NASHKA_CONTENT.pillars.map((pillar) => (
                <li key={pillar.id} className="nk-why-item">
                  <span className="nk-why-marker" aria-hidden="true" />
                  <div className="nk-why-copy">
                    <h3 className="nk-why-item-title">{pillar.title}</h3>
                    <p className="nk-why-item-desc">{pillar.description}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="nk-why-actions">
              <Link
                to="/apply"
                className="nk-btn nk-btn--primary nk-btn--md"
                onClick={() =>
                  trackCtaClick({
                    button_name: 'why_nashka_apply',
                    button_location: 'why_nashka_section',
                    section_name: 'why_nashka',
                    event_source: 'why_nashka_section',
                    target_path: '/apply',
                  })
                }
              >
                <span>قدّم الآن</span>
                <NavArrowRtlDuotoneIcon className="nk-btn__arrow" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
