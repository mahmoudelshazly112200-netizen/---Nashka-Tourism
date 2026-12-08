import React from 'react';
import {
  APPLICATION_STEPS,
  APPLICATION_STEPS_HEADER,
} from '../../constants/content';
import { NashkaReveal } from '../../components/ui/NashkaReveal';

export function ApplicationStepsSection() {
  return (
    <section
      id="steps"
      dir="rtl"
      aria-labelledby="steps-heading"
      className="relative w-full bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] border-b border-[var(--color-border-hairline)] pt-[32px] pb-[32px] md:pt-[40px] md:pb-[40px] lg:pt-[48px] lg:pb-[48px] scroll-mt-[var(--section-scroll-margin)]"
    >
      <div className="nashka-container">
        <NashkaReveal>
          <h2
            id="steps-heading"
            className="m-0 mb-[24px] lg:mb-[32px] text-center font-cairo font-bold text-[24px] md:text-[28px] lg:text-[32px] leading-[1.3] text-[var(--color-primary)]"
          >
            {APPLICATION_STEPS_HEADER.title}
          </h2>
        </NashkaReveal>

        {/* Open Architectural 5-Step Timeline: Vertical on Mobile, Horizontal on Tablet & Desktop */}
        <NashkaReveal delay={0.04} className="w-full max-w-[1120px] mx-auto">
          <div className="relative w-full">
            {/* Horizontal Neutral Hairline Connecting Circle Centers (Tablet & Desktop) */}
            <div
              aria-hidden="true"
              className="hidden md:block pointer-events-none absolute top-[20px] inset-x-[10%] h-[2px] bg-[var(--color-border-hairline)]"
            />

            <ol
              data-testid="steps-timeline"
              className="m-0 p-0 list-none flex flex-col md:grid md:grid-cols-5 md:gap-[16px] lg:gap-[24px] w-full"
            >
              {APPLICATION_STEPS.map(({ stepNumber, title, description }, idx) => {
                const isLast = idx === APPLICATION_STEPS.length - 1;

                return (
                  <li
                    key={stepNumber}
                    className="relative flex flex-row md:flex-col items-start md:items-center gap-[16px] md:gap-0 pb-[24px] last:pb-0 md:pb-0"
                  >
                    {/* Mobile Vertical Hairline Connecting Step Centers */}
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="md:hidden pointer-events-none absolute top-[20px] bottom-[-20px] right-[19px] w-[2px] bg-[var(--color-border-hairline)]"
                      />
                    )}

                    {/* Unified Step Number Circle (01–05 Identical Hierarchy) */}
                    <span
                      dir="ltr"
                      className="relative z-[1] w-[40px] h-[40px] rounded-full bg-[var(--color-primary)] text-[var(--color-white)] ring-[4px] ring-[var(--color-surface-canvas)] font-nums font-bold leading-[1] tabular-nums text-[14px] md:text-[15px] lg:text-[16px] flex items-center justify-center shrink-0 md:mb-[16px]"
                    >
                      {stepNumber}
                    </span>

                    {/* Direct Open Step Content (Zero Card Frames or Extra Icons) */}
                    <div className="min-w-0 flex-1 md:flex-none text-right md:text-center pt-[2px] md:pt-0">
                      <h3 className="m-0 font-cairo font-bold text-[16px] lg:text-[18px] leading-[1.35] text-[var(--color-primary-dark)]">
                        {title}
                      </h3>
                      <p className="m-0 mt-[8px] font-cairo font-normal text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                        {description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </NashkaReveal>
      </div>
    </section>
  );
}
