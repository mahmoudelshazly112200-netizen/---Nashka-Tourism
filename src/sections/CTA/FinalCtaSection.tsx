import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { trackCtaClick } from '../../tracking/trackingManager';

export function FinalCtaSection() {
  return (
    <NashkaSection
      id="final-cta"
      ariaLabelledBy="final-cta-heading"
      variant="beforeFooter"
      surface="subtle"
      divider={false}
    >
        <NashkaReveal>
          <div
            data-testid="final-cta-card"
            className="bg-[var(--color-primary)] border border-[var(--color-primary-hover)] rounded-[20px] py-[32px] px-[20px] sm:px-[28px] md:py-[48px] md:px-[48px] lg:py-[56px] lg:px-[64px] shadow-[var(--shadow-dark-stage)] flex flex-col items-center justify-center text-center gap-[16px] md:gap-[24px]"
          >
            <h2
              id="final-cta-heading"
              className="m-0 type-section-h2 text-[var(--color-text-inverse)]"
            >
              جاهز لرحلتك القادمة؟
            </h2>

            <p className="m-0 type-body-lg text-[var(--color-text-inverse-muted)] max-w-[46ch]">
              قدّم مستنداتك إلكترونياً الآن ليراجعها فريق نشكا للسياحة ويبدأ تجهيز ملف التأشيرة
            </p>

            <div className="mt-[4px] flex flex-col sm:flex-row items-center justify-center gap-[12px] w-full sm:w-auto">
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
                className="group w-full sm:w-[260px] lg:w-[280px] h-[52px] px-[28px] rounded-[12px] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] type-btn-lg whitespace-nowrap inline-flex items-center justify-center gap-[8px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--color-white)]"
              >
                <span>ابدأ طلب التأشيرة</span>
                <ArrowLeft
                  className="w-[18px] h-[18px] md:w-[20px] md:h-[20px] transition-transform duration-200 group-hover:-translate-x-0.5 shrink-0"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              </Link>

              <Link
                to="/track"
                onClick={() =>
                  trackCtaClick({
                    button_name: 'final_cta_track',
                    button_location: 'final_cta_actions',
                    section_name: 'final_cta',
                    event_source: 'final_cta_section',
                    target_path: '/track',
                  })
                }
                className="w-full sm:w-auto h-[52px] px-[24px] rounded-[12px] bg-white/10 hover:bg-white/18 border border-white/25 text-[var(--color-text-inverse)] type-btn !font-semibold whitespace-nowrap inline-flex items-center justify-center gap-[8px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring-dark)]"
              >
                <Search className="w-[17px] h-[17px] text-[var(--color-gold)] shrink-0" aria-hidden="true" />
                <span>تتبع طلب سابق</span>
              </Link>
            </div>
          </div>
        </NashkaReveal>
    </NashkaSection>
  );
}
