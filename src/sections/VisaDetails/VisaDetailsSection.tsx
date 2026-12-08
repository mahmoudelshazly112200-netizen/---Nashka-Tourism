import React from 'react';
import {
  CalendarClock,
  Clock3,
  FileBadge2,
  Fingerprint,
  Info,
  Repeat,
  Timer,
} from 'lucide-react';
import {
  VISA_DETAIL_ITEMS,
  VISA_DETAILS_HEADER,
  VISA_DETAILS_PROTECTED_NOTE,
} from '../../constants/content';
import { NashkaReveal } from '../../components/ui/NashkaReveal';

const DETAIL_MICRO_ICONS = {
  'visa-type': FileBadge2,
  validity: CalendarClock,
  'stay-duration': Clock3,
  entries: Repeat,
  'processing-time': Timer,
  biometric: Fingerprint,
} as const;

export function VisaDetailsSection() {
  return (
    <section
      id="visa-details"
      dir="rtl"
      aria-labelledby="visa-details-heading"
      className="relative w-full bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] border-b border-[var(--color-border-hairline)] pt-[24px] pb-[32px] md:pt-[32px] md:pb-[40px] lg:pt-[40px] lg:pb-[48px] scroll-mt-[var(--section-scroll-margin)]"
    >
      <div className="nashka-container">
        <NashkaReveal>
          <h2
            id="visa-details-heading"
            className="m-0 mb-[20px] md:mb-[24px] text-center font-cairo font-bold text-[24px] md:text-[28px] lg:text-[32px] leading-[1.3] text-[var(--color-primary)]"
          >
            {VISA_DETAILS_HEADER.title}
          </h2>
        </NashkaReveal>

        <NashkaReveal delay={0.04}>
          <div className="w-full max-w-[1120px] mx-auto rounded-[16px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] overflow-hidden">
            <div
              dir="rtl"
              data-testid="visa-details-grid"
              className="grid grid-cols-2 md:grid-cols-3 auto-rows-fr gap-px bg-[var(--color-border-subtle)]"
            >
              {VISA_DETAIL_ITEMS.map((item) => {
                const hasNumeric = 'numericValue' in item;
                const MicroIcon =
                  DETAIL_MICRO_ICONS[item.id as keyof typeof DETAIL_MICRO_ICONS] ?? FileBadge2;

                return (
                  <article
                    key={item.id}
                    className="w-full h-full bg-[var(--color-surface-canvas)] px-[12px] py-[16px] min-[360px]:p-[16px] md:p-[20px] lg:p-[24px] flex flex-col justify-start text-right"
                  >
                    <div className="flex items-center justify-start gap-[6px] md:gap-[8px]">
                      <MicroIcon
                        aria-hidden="true"
                        className="w-[18px] h-[18px] md:w-[20px] md:h-[20px] text-[var(--color-primary)] shrink-0"
                        strokeWidth={1.8}
                      />
                      <h3 className="m-0 font-cairo font-semibold text-[13px] md:text-[14px] leading-[1.4] text-[var(--color-text-secondary)] min-w-0">
                        {item.label}
                      </h3>
                    </div>

                    <div className="mt-[8px] md:mt-[12px]">
                      {hasNumeric ? (
                        <p className="m-0 flex items-baseline justify-start gap-[4px] leading-[1.15] whitespace-nowrap">
                          <span
                            dir="ltr"
                            className="font-nums font-bold text-[var(--color-primary-dark)] tabular-nums [unicode-bidi:isolate] text-[26px] md:text-[28px] lg:text-[32px] leading-[1.15]"
                          >
                            {item.numericValue}
                          </span>
                          <span className="font-cairo font-semibold text-[var(--color-text-secondary)] text-[14px] md:text-[15px] lg:text-[16px] leading-[1.4]">
                            {item.unitText}
                          </span>
                        </p>
                      ) : (
                        <p className="m-0 font-cairo font-bold text-[var(--color-primary-dark)] text-[20px] md:text-[22px] lg:text-[24px] leading-[1.3]">
                          {item.valueText}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-canvas)] px-[16px] py-[12px] md:px-[20px] lg:px-[24px] lg:py-[16px] flex items-start md:items-center justify-start md:justify-center gap-[8px] text-right md:text-center">
              <Info
                aria-hidden="true"
                className="w-[16px] h-[16px] text-[var(--color-primary)] shrink-0 mt-[2px] md:mt-0"
                strokeWidth={1.8}
              />
              <p className="m-0 font-cairo font-normal text-[12px] md:text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
                {VISA_DETAILS_PROTECTED_NOTE}
              </p>
            </div>
          </div>
        </NashkaReveal>
      </div>
    </section>
  );
}
