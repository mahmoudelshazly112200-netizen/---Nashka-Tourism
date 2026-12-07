import React from 'react';
import {
  BadgeCheck,
  CalendarCheck,
  ClipboardCheck,
  FileCheck2,
  FileUp,
} from 'lucide-react';
import {
  APPLICATION_STEPS,
  APPLICATION_STEPS_HEADER,
} from '../../constants/content';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeading } from '../../components/ui/SectionHeading';

const STEP_ICONS = [
  FileUp,
  FileCheck2,
  ClipboardCheck,
  CalendarCheck,
  BadgeCheck,
] as const;

export function ApplicationStepsSection() {
  return (
    <NashkaSection
      id="steps"
      ariaLabelledBy="steps-heading"
      variant="primary"
      surface="canvas"
    >
      <SectionHeading
        id="steps-heading"
        title={APPLICATION_STEPS_HEADER.title}
      />

      {/* Architectural 5-Step Timeline: Vertical on Mobile/Tablet, 5-Col Horizontal on Desktop */}
      <NashkaReveal delay={0.04}>
        <ol
          data-testid="steps-timeline"
          className="m-0 p-0 list-none max-w-2xl mx-auto lg:max-w-none flex flex-col lg:grid lg:grid-cols-5 lg:auto-rows-fr gap-[var(--grid-gap)] w-full"
        >
          {APPLICATION_STEPS.map(({ stepNumber, title }, idx) => {
            const Icon = STEP_ICONS[idx] ?? FileCheck2;
            const isFirst = idx === 0;
            const isLast = idx === APPLICATION_STEPS.length - 1;

            return (
              <li
                key={stepNumber}
                className="relative flex flex-row lg:flex-col items-stretch gap-[12px] md:gap-[16px] lg:gap-0"
              >
                {/* Step Number Node & High-Clarity 3px Gold Connectors */}
                <div className="relative flex items-center justify-center shrink-0 w-[40px] md:w-[44px] lg:w-full lg:h-[48px] lg:mb-[16px]">
                  {/* Mobile & Tablet Vertical Gold Connectors */}
                  {!isFirst && (
                    <span
                      aria-hidden="true"
                      className="lg:hidden pointer-events-none absolute top-0 bottom-1/2 left-1/2 -translate-x-1/2 w-[3px] bg-[var(--color-gold)]"
                    />
                  )}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="lg:hidden pointer-events-none absolute top-1/2 -bottom-[16px] md:-bottom-[20px] left-1/2 -translate-x-1/2 w-[3px] bg-[var(--color-gold)]"
                    />
                  )}

                  {/* Desktop Horizontal Gold Connectors (RTL right-to-left) */}
                  {!isFirst && (
                    <span
                      aria-hidden="true"
                      className="hidden lg:block pointer-events-none absolute top-1/2 -translate-y-1/2 right-0 left-1/2 h-[3px] bg-[var(--color-gold)]"
                    />
                  )}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="hidden lg:block pointer-events-none absolute top-1/2 -translate-y-1/2 right-1/2 -left-[24px] h-[3px] bg-[var(--color-gold)]"
                    />
                  )}

                  {/* Unified Step Number Circle (All 5 Steps Unified at >= 14px) */}
                  <span
                    dir="ltr"
                    className="relative z-[var(--z-elevated)] w-[40px] h-[40px] md:w-[44px] md:h-[44px] lg:w-[48px] lg:h-[48px] rounded-full bg-[var(--color-primary)] text-[var(--color-white)] ring-[4px] ring-[var(--color-white)] font-nums font-bold leading-[var(--line-height-numeral)] tabular-nums text-[length:var(--text-step-num)] flex items-center justify-center shrink-0 shadow-[0_4px_12px_-4px_rgba(46,47,127,0.34)]"
                  >
                    {stepNumber}
                  </span>
                </div>

                {/* Clean Unified Step Card */}
                <article className="group flex-1 bg-[var(--comp-card-bg)] border border-[var(--comp-card-border)] hover:border-[var(--comp-card-border-hover)]/75 rounded-[var(--comp-card-radius)] p-[var(--comp-card-padding)] shadow-[var(--comp-card-shadow)] hover:shadow-[var(--comp-card-shadow-hover)] transition-all duration-[var(--motion-duration-base)] flex flex-row lg:flex-col items-center justify-start lg:justify-center text-right lg:text-center gap-[var(--card-icon-title-gap)]">
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center justify-center w-[42px] h-[42px] lg:w-[var(--icon-box-lg)] lg:h-[var(--icon-box-lg)] rounded-[var(--icon-box-radius)] bg-[var(--comp-icon-box-gold-bg)] border border-[var(--comp-icon-box-gold-border)] text-[var(--color-gold-accessible)] group-hover:bg-[var(--color-primary)] group-hover:border-[var(--color-primary)] group-hover:text-[var(--color-gold)] transition-colors duration-[var(--motion-duration-base)] shrink-0"
                  >
                    <Icon className="w-[var(--icon-size-md)] h-[var(--icon-size-md)] lg:w-[22px] lg:h-[22px]" strokeWidth={1.9} />
                  </span>

                  <h3 className="m-0 type-h3 text-[var(--color-primary)] min-w-0">
                    {title}
                  </h3>
                </article>
              </li>
            );
          })}
        </ol>
      </NashkaReveal>
    </NashkaSection>
  );
}
