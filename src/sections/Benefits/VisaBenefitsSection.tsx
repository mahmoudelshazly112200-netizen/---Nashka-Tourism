import React from 'react';
import { VISA_BENEFIT_CARDS, VISA_BENEFITS_HEADER } from '../../constants/content';
import { SectionHeader, SectionWrapper } from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { BENEFIT_ICON_MAP } from './BenefitIcons';

export function VisaBenefitsSection() {
  const [anchorCard, ...matrixCards] = VISA_BENEFIT_CARDS;
  const AnchorIcon = BENEFIT_ICON_MAP[anchorCard.iconKey];

  return (
    <SectionWrapper
      id="benefits"
      variant="primary"
      surface="canvas"
      layoutPattern="symmetrical"
      className="nashka-visa-benefits"
      ariaLabelledBy="benefits-section-heading"
    >
      <SectionHeader
        id="benefits-section-heading"
        title={VISA_BENEFITS_HEADER.title}
        align="center"
        headingVariant="featured"
        goldRule
        reveal
      />

      <NashkaReveal delay={0.04}>
        <div
          dir="rtl"
          data-testid="visa-benefits-grid"
          className="benefits-mosaic"
        >
          {/* Signature Architectural Anchor: Kingdom-Wide Freedom */}
          <article className="benefit-horizon">
            <svg
              className="benefit-horizon__backdrop"
              viewBox="0 0 360 360"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="96" cy="96" r="120" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 6" />
              <circle cx="96" cy="96" r="190" stroke="currentColor" strokeWidth="1" />
              <circle cx="96" cy="96" r="260" stroke="currentColor" strokeWidth="1" strokeDasharray="3 7" />
              <path
                d="M28 242C102 184 196 156 306 178"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeDasharray="5 5"
              />
              <circle cx="176" cy="180" r="3.5" fill="currentColor" />
              <circle cx="294" cy="176" r="2.5" fill="currentColor" />
            </svg>

            <span className="benefit-horizon__stage" aria-hidden="true">
              <AnchorIcon className="benefit-horizon__svg" />
            </span>

            <div className="benefit-horizon__copy">
              <span className="benefit-horizon__rule" aria-hidden="true" />
              <h3 className="benefit-horizon__title">{anchorCard.title}</h3>
            </div>
          </article>

          {/* 6-Chamber Open Architectural Matrix */}
          <div className="benefits-matrix">
            {matrixCards.map((card, idx) => {
              const IconComponent = BENEFIT_ICON_MAP[card.iconKey];
              const isTinted = idx === 1 || idx === 3;
              const isGoldFocus = idx === 4;
              const tileClass = [
                'benefit-tile',
                isTinted ? 'benefit-tile--tinted' : '',
                isGoldFocus ? 'benefit-tile--gold' : '',
              ]
                .filter(Boolean)
                .join(' ');

              return (
                <article key={card.id} className={tileClass}>
                  <span className="benefit-tile__icon" aria-hidden="true">
                    <IconComponent className="benefit-tile__svg" />
                  </span>
                  <h3 className="benefit-tile__title">{card.title}</h3>
                  <span className="benefit-tile__accent" aria-hidden="true" />
                </article>
              );
            })}
          </div>
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
