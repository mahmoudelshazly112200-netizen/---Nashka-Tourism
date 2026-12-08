import React, { useState } from 'react';
import { ArrowLeft, Check, ChevronDown } from 'lucide-react';
import {
  VISA_BENEFIT_CARDS,
  VISA_BENEFIT_HIGHLIGHTS,
  VISA_BENEFITS_HEADER,
} from '../../constants/content';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { BENEFIT_ICON_MAP } from './BenefitIcons';

export function VisaBenefitsSection() {
  const [selectedCardId, setSelectedCardId] = useState<string>(VISA_BENEFIT_CARDS[0].id);
  const [mobileExpandedId, setMobileExpandedId] = useState<string | null>(VISA_BENEFIT_CARDS[0].id);

  const activeCard =
    VISA_BENEFIT_CARDS.find((card) => card.id === selectedCardId) ?? VISA_BENEFIT_CARDS[0];
  const ActiveIcon = BENEFIT_ICON_MAP[activeCard.iconKey];
  const highlights = VISA_BENEFIT_HIGHLIGHTS[activeCard.id] ?? [];

  const handleSelectBenefit = (cardId: string) => {
    setSelectedCardId(cardId);
    setMobileExpandedId((prev) => (prev === cardId ? null : cardId));
  };

  return (
    <section
      id="benefits"
      dir="rtl"
      aria-labelledby="benefits-section-heading"
      className="relative w-full bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] border-b border-[var(--color-border-hairline)] pt-[32px] pb-[32px] md:pt-[40px] md:pb-[40px] lg:pt-[48px] lg:pb-[48px] scroll-mt-[var(--section-scroll-margin)]"
    >
      <div className="nashka-container">
        <NashkaReveal>
          <h2
            id="benefits-section-heading"
            className="m-0 mb-[20px] md:mb-[24px] text-center font-cairo font-bold text-[24px] md:text-[28px] lg:text-[32px] leading-[1.3] text-[var(--color-primary)]"
          >
            {VISA_BENEFITS_HEADER.title}
          </h2>
        </NashkaReveal>

        <NashkaReveal
          delay={0.04}
          className="w-full max-w-[1120px] mx-auto grid grid-cols-1 md:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] gap-[12px] md:gap-[24px] items-stretch"
        >
          {/* Right Column (45%): Clean Benefit Selector List */}
          <div
            dir="rtl"
            data-testid="visa-benefits-grid"
            className="rounded-[16px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] divide-y divide-[var(--color-border-subtle)] overflow-hidden"
          >
            {VISA_BENEFIT_CARDS.map((card) => {
              const IconComponent = BENEFIT_ICON_MAP[card.iconKey];
              const isDesktopSelected = activeCard.id === card.id;
              const isMobileOpen = mobileExpandedId === card.id;
              const cardHighlights = VISA_BENEFIT_HIGHLIGHTS[card.id] ?? [];

              return (
                <div key={card.id}>
                  <button
                    type="button"
                    aria-pressed={isDesktopSelected}
                    onClick={() => handleSelectBenefit(card.id)}
                    className={[
                      'group relative w-full min-h-[48px] lg:min-h-[52px] px-[16px] py-[10px] lg:py-[12px] flex items-center justify-between gap-[10px] text-right touch-manipulation select-none cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-focus-ring)]',
                      isDesktopSelected
                        ? 'md:bg-[var(--color-sky-surface)] md:text-[var(--color-primary)]'
                        : 'md:bg-[var(--color-surface-canvas)] md:hover:bg-[var(--color-surface-subtle)] md:text-[var(--color-text-primary)]',
                      isMobileOpen
                        ? 'bg-[var(--color-sky-surface)] text-[var(--color-primary)]'
                        : 'bg-[var(--color-surface-canvas)] hover:bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]',
                    ].join(' ')}
                  >
                    {/* Subtle Gold Hairline Indicator on Active Desktop / Mobile Row */}
                    <span
                      aria-hidden="true"
                      className={[
                        'absolute right-0 top-[10px] bottom-[10px] w-[3px] rounded-l-full bg-[var(--color-gold)] transition-opacity duration-150',
                        isDesktopSelected ? 'md:opacity-100' : 'md:opacity-0',
                        isMobileOpen ? 'opacity-100' : 'opacity-0',
                      ].join(' ')}
                    />

                    <div className="flex items-center gap-[10px] min-w-0 flex-1">
                      <IconComponent
                        aria-hidden="true"
                        className="w-[22px] h-[22px] shrink-0"
                      />
                      <h3
                        className={[
                          'm-0 font-cairo font-semibold text-[15px] md:text-[16px] leading-[1.4] min-w-0 flex-1 transition-colors',
                          isDesktopSelected ? 'md:text-[var(--color-primary)]' : 'md:text-[var(--color-text-primary)]',
                          isMobileOpen ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-primary)]',
                        ].join(' ')}
                      >
                        {card.title}
                      </h3>
                    </div>

                    <ArrowLeft
                      aria-hidden="true"
                      className={[
                        'hidden md:block w-[16px] h-[16px] shrink-0 transition-colors',
                        isDesktopSelected
                          ? 'text-[var(--color-primary)]'
                          : 'text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)]',
                      ].join(' ')}
                      strokeWidth={2}
                    />

                    <ChevronDown
                      aria-hidden="true"
                      className={[
                        'md:hidden w-[16px] h-[16px] shrink-0 transition-transform duration-150',
                        isMobileOpen
                          ? 'rotate-180 text-[var(--color-primary)]'
                          : 'text-[var(--color-text-muted)]',
                      ].join(' ')}
                      strokeWidth={2}
                    />
                  </button>

                  {/* Mobile Inline Expandable Detail (One Open at a Time) */}
                  {isMobileOpen && (
                    <div className="md:hidden px-[16px] pb-[16px] pt-[12px] bg-[var(--color-surface-subtle)] border-t border-[var(--color-border-subtle)] text-right">
                      <p className="m-0 font-cairo font-semibold text-[13px] leading-[1.4] text-[var(--color-gold-accessible)]">
                        {VISA_BENEFITS_HEADER.spotlightEyebrow}
                      </p>
                      <p className="m-0 mt-[6px] font-cairo font-normal text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
                        {card.description}
                      </p>
                      {cardHighlights.length > 0 && (
                        <ul className="m-0 mt-[12px] p-0 list-none space-y-[8px]">
                          {cardHighlights.map((bullet, idx) => (
                            <li
                              key={`${card.id}-mob-hl-${idx}`}
                              className="flex items-start gap-[8px] font-cairo font-normal text-[14px] leading-[1.5] text-[var(--color-text-primary)]"
                            >
                              <Check
                                aria-hidden="true"
                                className="w-[15px] h-[15px] text-[var(--color-primary)] shrink-0 mt-[3px]"
                                strokeWidth={2.2}
                              />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Left Column (55%): Calm Focused Benefit Detail Panel */}
          <aside
            aria-live="polite"
            className="hidden md:flex flex-col justify-center gap-[24px] rounded-[16px] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] p-[24px] lg:p-[32px] text-right"
          >
            <div className="flex flex-col items-start min-w-0">
              <ActiveIcon
                aria-hidden="true"
                className="w-[32px] h-[32px] shrink-0"
              />

              <p className="m-0 mt-[12px] font-cairo font-semibold text-[13px] leading-[1.4] text-[var(--color-gold-accessible)]">
                {VISA_BENEFITS_HEADER.spotlightEyebrow}
              </p>

              <h3 className="m-0 mt-[4px] font-cairo font-bold text-[20px] lg:text-[24px] leading-[1.3] text-[var(--color-primary-dark)]">
                {activeCard.title}
              </h3>

              <p className="m-0 mt-[8px] font-cairo font-normal text-[15px] lg:text-[16px] leading-[1.55] text-[var(--color-text-secondary)]">
                {activeCard.description}
              </p>

              {highlights.length > 0 && (
                <ul className="m-0 mt-[16px] p-0 list-none w-full space-y-[8px]">
                  {highlights.map((bullet, idx) => (
                    <li
                      key={`${activeCard.id}-hl-${idx}`}
                      className="flex items-start gap-[8px] font-cairo font-normal text-[14px] leading-[1.5] text-[var(--color-text-primary)]"
                    >
                      <Check
                        aria-hidden="true"
                        className="w-[15px] h-[15px] text-[var(--color-primary)] shrink-0 mt-[3px]"
                        strokeWidth={2.2}
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </NashkaReveal>
      </div>
    </section>
  );
}
