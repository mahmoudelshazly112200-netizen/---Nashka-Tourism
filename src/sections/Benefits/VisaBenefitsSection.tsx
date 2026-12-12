import React from 'react';
import { VISA_BENEFIT_CARDS, VISA_BENEFITS_HEADER } from '../../constants/content';
import { SectionHeader, SectionWrapper } from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { BENEFIT_ICON_MAP } from './BenefitIcons';

export function VisaBenefitsSection() {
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
          className="benefits-bento-grid"
        >
          {VISA_BENEFIT_CARDS.map((card) => {
            const IconComponent = BENEFIT_ICON_MAP[card.iconKey];

            return (
              <article key={card.id} className="group benefit-bento-card">
                <span className="benefit-bento-card__medallion" aria-hidden="true">
                  <IconComponent aria-hidden="true" className="benefit-bento-card__svg" />
                </span>

                <div className="benefit-bento-card__body">
                  <span className="benefit-bento-card__rule" aria-hidden="true" />
                  <h3 className="benefit-bento-card__title">{card.title}</h3>
                </div>
              </article>
            );
          })}
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
