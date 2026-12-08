import React from 'react';
import {
  JOURNEY_DESTINATIONS,
  JOURNEY_SECTION_CONTENT,
} from '../../constants/content';
import { ResilientImage } from '../../components/ui/ResilientImage';
import { NashkaReveal } from '../../components/ui/NashkaReveal';

export function JourneySection() {
  return (
    <section
      id="journey"
      dir="rtl"
      data-surface="canvas"
      aria-labelledby="journey-heading"
      className="relative w-full bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] border-b border-[var(--color-border-hairline)] pt-[32px] pb-[32px] md:pt-[40px] md:pb-[40px] lg:pt-[48px] lg:pb-[48px] scroll-mt-[var(--section-scroll-margin)]"
    >
      <div className="nashka-container">
        <NashkaReveal>
          <h2
            id="journey-heading"
            className="m-0 mb-[20px] md:mb-[24px] text-center font-cairo font-bold text-[24px] md:text-[28px] lg:text-[32px] leading-[1.3] text-[var(--color-primary)]"
          >
            {JOURNEY_SECTION_CONTENT.title}
          </h2>
        </NashkaReveal>

        {/* Asymmetric Destination Bento Grid: 50% Riyadh + Four 12.5% Destinations */}
        <NashkaReveal delay={0.04} className="w-full max-w-[1120px] mx-auto">
          <div
            data-testid="journey-bento-grid"
            className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-12 md:grid-rows-[210px_210px] lg:grid-rows-[248px_248px] xl:grid-rows-[264px_264px] gap-[12px] md:gap-[14px] lg:gap-[16px]"
          >
            {JOURNEY_DESTINATIONS.map((dest, idx) => {
              const isLead = idx === 0;
              return (
                <figure
                  key={dest.id}
                  className={[
                    'group relative m-0 p-0 overflow-hidden bg-[var(--color-surface-dark)] rounded-[16px] border border-[var(--color-border-hairline)]',
                    isLead
                      ? 'min-[360px]:col-span-2 aspect-[16/10] md:aspect-auto md:h-full md:col-span-6 md:row-span-2'
                      : 'col-span-1 aspect-square md:aspect-auto md:h-full md:col-span-3 md:row-span-1',
                  ].join(' ')}
                >
                  <ResilientImage
                    src={dest.imageUrl}
                    alt={`${dest.city} — ${dest.landmark}`}
                    fallbackLabel={dest.city}
                    loading="lazy"
                    width={isLead ? 1120 : 960}
                    height={isLead ? 836 : 717}
                    sizes={isLead ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                    containerClassName="absolute inset-0 w-full h-full overflow-hidden bg-[var(--color-surface-dark)]"
                    className={[
                      'block w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:scale-[1.04]',
                      dest.objectPositionClass ?? 'object-center',
                    ].join(' ')}
                  />

                  {/* Subtle Bottom-Anchored Contrast Scrim for Legible White Text */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{ background: 'var(--gradient-journey-scrim)' }}
                  />

                  <figcaption
                    className={[
                      'relative z-10 flex flex-col items-start justify-end w-full h-full text-right [text-shadow:var(--shadow-journey-text)]',
                      isLead ? 'p-[16px] md:p-[20px] lg:p-[24px]' : 'p-[12px] sm:p-[16px]',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'block font-cairo font-bold text-[var(--color-text-inverse)] leading-[1.28]',
                        isLead
                          ? 'text-[24px] sm:text-[26px] md:text-[28px] lg:text-[32px]'
                          : 'text-[17px] sm:text-[18px] lg:text-[20px]',
                      ].join(' ')}
                    >
                      {dest.city}
                    </span>
                    <span
                      className={[
                        'mt-[4px] block font-cairo font-normal text-[var(--royal-100)] leading-[1.45]',
                        isLead ? 'text-[13px] md:text-[14px]' : 'text-[13px]',
                      ].join(' ')}
                    >
                      {dest.landmark}
                    </span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </NashkaReveal>
      </div>
    </section>
  );
}
