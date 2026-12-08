import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { FINAL_CTA_CONTENT } from '../../constants/content';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { trackCtaClick } from '../../tracking/trackingManager';

export function FinalCtaSection() {
  return (
    <section
      id="final-cta"
      dir="rtl"
      aria-labelledby="final-cta-heading"
      className="relative w-full bg-[var(--color-surface-canvas)] pt-[16px] pb-[32px] md:pt-[24px] md:pb-[48px] lg:pt-[24px] lg:pb-[56px] scroll-mt-[var(--section-scroll-margin)]"
    >
      <div className="nashka-container">
        <NashkaReveal>
          <div
            data-testid="final-cta-card"
            className="w-full max-w-[1120px] mx-auto rounded-[16px] py-[32px] px-[20px] md:py-[32px] md:px-[24px] lg:py-[40px] lg:px-[32px] flex flex-col items-center justify-center text-center"
            style={{
              background:
                'linear-gradient(160deg, var(--color-primary-dark) 0%, var(--color-primary) 100%)',
            }}
          >
            <h2
              id="final-cta-heading"
              className="m-0 type-section-h2 font-cairo font-bold text-[24px] md:text-[28px] lg:text-[32px] leading-[1.3] text-[var(--color-text-inverse)]"
            >
              {FINAL_CTA_CONTENT.title}
            </h2>

            <p className="m-0 mt-[12px] font-cairo font-normal text-[14px] md:text-[15px] lg:text-[16px] leading-[1.6] text-[var(--royal-100)] max-w-[44ch]">
              {FINAL_CTA_CONTENT.description}
            </p>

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
              className="mt-[24px] group inline-flex items-center justify-center gap-[8px] w-full sm:w-[200px] lg:w-[220px] h-[48px] px-[24px] rounded-[12px] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] font-cairo font-semibold text-[14px] md:text-[15px] lg:text-[16px] leading-[1.4] whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-white)]"
            >
              <span>{FINAL_CTA_CONTENT.primaryCtaLabel}</span>
              <ArrowLeft
                className="w-[18px] h-[18px] transition-transform duration-150 group-hover:-translate-x-0.5 shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            </Link>
          </div>
        </NashkaReveal>
      </div>
    </section>
  );
}
