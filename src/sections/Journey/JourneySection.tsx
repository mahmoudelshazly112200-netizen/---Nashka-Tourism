import React from 'react';
import {
  JOURNEY_DESTINATIONS,
  JOURNEY_SECTION_CONTENT,
} from '../../constants/content';
import {
  MediaCard,
  SectionGrid,
  SectionHeader,
  SectionWrapper,
} from '../../components/layout';
import { ResilientImage } from '../../components/ui/ResilientImage';
import { NashkaReveal } from '../../components/ui/NashkaReveal';

export function JourneySection() {
  return (
    <SectionWrapper
      id="journey"
      variant="primary"
      surface="canvas"
      layoutPattern="gallery"
      ariaLabelledBy="journey-heading"
    >
      <SectionHeader
        id="journey-heading"
        title={JOURNEY_SECTION_CONTENT.title}
        align="center"
        reveal
      />

      {/* Asymmetric Destination Bento Grid: 50% Riyadh + Four 12.5% Destinations */}
      <NashkaReveal delay={0.04}>
        <SectionGrid
          preset="bento-journey"
          gap="compact"
          testId="journey-bento-grid"
        >
          {JOURNEY_DESTINATIONS.map((dest, idx) => {
            const isLead = idx === 0;
            return (
              <MediaCard
                key={dest.id}
                as="figure"
                interactive
                padding="none"
                equalHeight={false}
                className={[
                  'group m-0 border border-[var(--color-border-hairline)]',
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
              </MediaCard>
            );
          })}
        </SectionGrid>
      </NashkaReveal>
    </SectionWrapper>
  );
}
