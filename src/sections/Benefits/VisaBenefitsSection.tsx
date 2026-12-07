import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { VISA_BENEFIT_CARDS, VISA_BENEFITS_HEADER } from '../../constants/content';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeading } from '../../components/ui/SectionHeading';
import { BENEFIT_ICON_MAP } from './BenefitIcons';

export function VisaBenefitsSection() {
  const [selectedCardId, setSelectedCardId] = useState<string>(VISA_BENEFIT_CARDS[0].id);

  const activeCard =
    VISA_BENEFIT_CARDS.find((card) => card.id === selectedCardId) ?? VISA_BENEFIT_CARDS[0];
  const ActiveIcon = BENEFIT_ICON_MAP[activeCard.iconKey];

  return (
    <NashkaSection
      id="benefits"
      ariaLabelledBy="benefits-section-heading"
      variant="primary"
      surface="canvas"
    >
      <SectionHeading
        id="benefits-section-heading"
        title={VISA_BENEFITS_HEADER.title}
      />

      {/* Asymmetric Interactive Showcase: Clean Selector List + Focused Benefit Stage */}
      <NashkaReveal
        delay={0.04}
        className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--grid-gap)] items-stretch"
      >
        {/* Right Column (7 cols): Interactive Benefit Selector List */}
        <div
          dir="rtl"
          data-testid="visa-benefits-grid"
          className="lg:col-span-7 rounded-[20px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] divide-y divide-[var(--color-border-hairline)] overflow-hidden shadow-[var(--shadow-card)]"
        >
          {VISA_BENEFIT_CARDS.map((card) => {
            const IconComponent = BENEFIT_ICON_MAP[card.iconKey];
            const isSelected = activeCard.id === card.id;

            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCardId(card.id)}
                className={[
                  'group w-full min-h-[56px] px-[16px] sm:px-[20px] md:px-[24px] py-[12px] sm:py-[14px] flex items-center justify-between gap-[12px] sm:gap-[16px] text-right touch-manipulation select-none cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus-ring-dark)]',
                  isSelected
                    ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)]'
                    : 'bg-[var(--color-surface-canvas)] hover:bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]',
                ].join(' ')}
              >
                <div className="flex items-center gap-[12px] sm:gap-[16px] min-w-0 flex-1">
                  <span
                    aria-hidden="true"
                    className={[
                      'inline-flex items-center justify-center w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] rounded-[10px] border transition-colors shrink-0',
                      isSelected
                        ? 'bg-[var(--color-white)] border-[var(--color-gold)]'
                        : 'bg-[var(--color-surface-subtle)] border-[var(--color-border-hairline)] group-hover:border-[var(--color-gold-border)]',
                    ].join(' ')}
                  >
                    <IconComponent className="w-[26px] h-[26px] sm:w-[30px] sm:h-[30px]" />
                  </span>

                  <h3
                    className={[
                      'm-0 type-h3 min-w-0 flex-1 transition-colors',
                      isSelected ? 'text-[var(--color-text-inverse)]' : 'text-[var(--color-primary)]',
                    ].join(' ')}
                  >
                    {card.title}
                  </h3>
                </div>

                <span
                  aria-hidden="true"
                  className={[
                    'w-[28px] h-[28px] rounded-full flex items-center justify-center shrink-0 transition-colors',
                    isSelected
                      ? 'bg-[var(--color-gold)] text-[var(--color-primary-dark)]'
                      : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)] group-hover:text-[var(--color-primary)]',
                  ].join(' ')}
                >
                  <ArrowLeft className="w-[15px] h-[15px]" strokeWidth={2.2} />
                </span>
              </button>
            );
          })}
        </div>

        {/* Left Column (5 cols): Focused Benefit Spotlight Stage */}
        <aside
          aria-live="polite"
          className="lg:col-span-5 rounded-[20px] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] lg:p-[32px] flex flex-col justify-center gap-[24px] text-right shadow-[var(--shadow-card)]"
        >
          <div className="flex flex-col items-start gap-[16px]">
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center w-[68px] h-[68px] sm:w-[80px] sm:h-[80px] rounded-[16px] bg-[var(--color-surface-canvas)] border border-[var(--color-gold-border)] shadow-[var(--shadow-gold-emblem)] shrink-0"
            >
              <ActiveIcon className="w-[46px] h-[46px] sm:w-[54px] sm:h-[54px]" />
            </span>

            <div className="min-w-0 space-y-[8px]">
              <h3 className="m-0 type-h3-spotlight text-[var(--color-primary)]">
                {activeCard.title}
              </h3>
              <p className="m-0 type-body-lg text-[var(--color-text-secondary)]">
                {activeCard.description}
              </p>
            </div>
          </div>
        </aside>
      </NashkaReveal>
    </NashkaSection>
  );
}
