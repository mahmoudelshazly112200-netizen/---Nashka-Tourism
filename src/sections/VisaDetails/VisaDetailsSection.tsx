import React from 'react';
import { Info } from 'lucide-react';
import {
  VISA_DETAIL_ITEMS,
  VISA_DETAILS_HEADER,
  VISA_DETAILS_PROTECTED_NOTE,
} from '../../constants/content';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeading } from '../../components/ui/SectionHeading';

export function VisaDetailsSection() {
  return (
    <NashkaSection
      id="visa-details"
      ariaLabelledBy="visa-details-heading"
      variant="afterHero"
      surface="subtle"
    >
      <SectionHeading
        id="visa-details-heading"
        title={VISA_DETAILS_HEADER.title}
      />

      {/* Architectural Specification Ledger (Single Unified Hairline Matrix) */}
      <NashkaReveal delay={0.04}>
        <div className="rounded-[20px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] overflow-hidden shadow-[var(--shadow-ledger)]">
          <div
            aria-hidden="true"
            className="h-[3px] w-full"
            style={{ background: 'var(--gradient-visa-ledger-bar)' }}
          />

          <div
            dir="rtl"
            data-testid="visa-details-grid"
            className="grid grid-cols-2 lg:grid-cols-3 auto-rows-fr gap-px bg-[var(--color-border-hairline)]"
          >
            {VISA_DETAIL_ITEMS.map((item) => {
              const hasNumeric = 'numericValue' in item;

              return (
                <article
                  key={item.id}
                  className="[container-type:inline-size] w-full h-full bg-[var(--color-surface-canvas)] hover:bg-[var(--color-gold-soft)]/45 p-[16px] sm:p-[20px] lg:p-[28px] transition-colors duration-200 flex flex-col justify-between gap-[12px] sm:gap-[16px] text-right"
                >
                  {/* Specification Label */}
                  <h3 className="m-0 font-cairo font-semibold text-[var(--color-text-secondary)] leading-[var(--line-height-h4)] text-[clamp(12.5px,7.2cqi,14px)] sm:text-[length:var(--text-body-sm)] min-w-0">
                    {item.label}
                  </h3>

                  {/* Prominent Specification Datum */}
                  <div className="pt-[8px] border-t border-[var(--color-border-subtle)]">
                    {hasNumeric ? (
                      <p className="m-0 flex items-baseline gap-[6px] leading-[var(--line-height-numeral)] whitespace-nowrap">
                        <span
                          dir="ltr"
                          className="font-nums font-bold text-[var(--color-primary)] tabular-nums [unicode-bidi:isolate] text-[clamp(24px,16cqi,32px)] sm:text-[32px] md:text-[36px] lg:text-[40px] leading-[var(--line-height-numeral)]"
                        >
                          {item.numericValue}
                        </span>
                        <span className="font-cairo font-bold text-[var(--color-primary)] text-[clamp(13.5px,8.5cqi,16.5px)] sm:text-[17px] md:text-[19px] lg:text-[20px] leading-[var(--line-height-numeral)]">
                          {item.unitText}
                        </span>
                      </p>
                    ) : (
                      <p className="m-0 font-cairo font-bold text-[var(--color-primary)] leading-[var(--line-height-h2)] text-[clamp(16.5px,10.5cqi,21px)] sm:text-[21px] md:text-[24px] lg:text-[25px]">
                        {item.valueText}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Protected Essential Clarifications Strip */}
          <div className="border-t border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)]/70 px-[16px] sm:px-[24px] py-[12px] flex items-center justify-center gap-[8px] text-center">
            <Info
              aria-hidden="true"
              className="w-[16px] h-[16px] text-[var(--color-gold-accessible)] shrink-0"
              strokeWidth={2}
            />
            <p className="m-0 type-caption text-[var(--color-text-secondary)]">
              {VISA_DETAILS_PROTECTED_NOTE}
            </p>
          </div>
        </div>
      </NashkaReveal>
    </NashkaSection>
  );
}
