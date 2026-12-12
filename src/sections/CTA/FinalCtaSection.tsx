import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { FINAL_CTA_CONTENT } from '../../constants/content';
import {
  FeaturedCard,
  SectionActions,
  SectionWrapper,
} from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { trackCtaClick } from '../../tracking/trackingManager';

export function FinalCtaSection() {
  return (
    <SectionWrapper
      id="final-cta"
      variant="beforeFooter"
      surface="subtle"
      layoutPattern="centered"
      divider={false}
      ariaLabelledBy="final-cta-heading"
    >
      <NashkaReveal>
        <FeaturedCard
          as="div"
          testId="final-cta-card"
          padding="none"
          equalHeight={false}
          className="items-center justify-center text-center py-[32px] px-[20px] md:py-[36px] md:px-[28px] lg:py-[44px] lg:px-[36px]"
        >
          <h2
            id="final-cta-heading"
            className="m-0 type-section-h2 text-center font-cairo font-bold text-[24px] md:text-[28px] lg:text-[32px] leading-[1.3] text-[var(--color-text-inverse)]"
          >
            {FINAL_CTA_CONTENT.title}
          </h2>

          <p className="m-0 mt-[12px] w-full max-w-[62ch] text-center font-cairo font-normal text-[14px] md:text-[15px] lg:text-[16px] leading-[1.6] text-[var(--royal-100)]">
            {FINAL_CTA_CONTENT.description}
          </p>

          <SectionActions align="center" spacing="md" stackOnMobile={false}>
            <Link
              to="/apply"
              onClick={() =>
                trackCtaClick({
                  button_name: 'final_cta_apply',
                  button_location: 'final_cta_actions',
                  section_name: 'final_cta',
                  event_source: 'final_cta_section',
                  target_path: '/apply',
                })
              }
              className="group inline-flex items-center justify-center gap-[8px] w-full sm:w-[200px] lg:w-[220px] min-h-[48px] px-[24px] rounded-[12px] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] font-cairo font-semibold text-[14px] md:text-[15px] lg:text-[16px] leading-[1.4] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-white)]"
            >
              <span>{FINAL_CTA_CONTENT.primaryCtaLabel}</span>
              <ArrowLeft
                className="w-[18px] h-[18px] transition-transform duration-150 group-hover:-translate-x-0.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            </Link>
          </SectionActions>
        </FeaturedCard>
      </NashkaReveal>
    </SectionWrapper>
  );
}
