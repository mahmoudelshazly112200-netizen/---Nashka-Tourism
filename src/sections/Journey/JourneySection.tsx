import React from 'react';
import { GENERATED_IMAGES } from '../../constants/content';
import { ResilientImage } from '../../components/ui/ResilientImage';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeading } from '../../components/ui/SectionHeading';

const TRAVEL_DESTINATIONS = [
  {
    id: 'dest-riyadh',
    city: 'الرياض',
    imageUrl: GENERATED_IMAGES.riyadhSkyline,
    focalClass: 'object-[38%_38%]',
    isLead: true,
  },
  {
    id: 'dest-jeddah',
    city: 'جدة',
    imageUrl: GENERATED_IMAGES.jeddahEvents,
    focalClass: 'object-[56%_42%]',
    isLead: false,
  },
  {
    id: 'dest-alula',
    city: 'العُلا',
    imageUrl: GENERATED_IMAGES.alulaRocks,
    focalClass: 'object-[50%_44%]',
    isLead: false,
  },
  {
    id: 'dest-makkah',
    city: 'مكة المكرمة',
    imageUrl: GENERATED_IMAGES.makkahHaram,
    focalClass: 'object-[48%_36%]',
    isLead: false,
  },
  {
    id: 'dest-madinah',
    city: 'المدينة المنورة',
    imageUrl: GENERATED_IMAGES.madinahMosque,
    focalClass: 'object-[44%_38%]',
    isLead: false,
  },
] as const;

export function JourneySection() {
  return (
    <NashkaSection
      id="journey"
      ariaLabelledBy="journey-heading"
      variant="primary"
      surface="canvas"
    >
      <SectionHeading id="journey-heading" title="اكتشف المملكة" />

        {/* Asymmetric Bento Grid */}
        <NashkaReveal delay={0.04}>
          <div
            data-testid="journey-bento-grid"
            className="grid grid-cols-2 lg:grid-cols-12 lg:grid-rows-[240px_240px] xl:grid-rows-[272px_272px] gap-[var(--grid-gap-compact)]"
          >
            {TRAVEL_DESTINATIONS.map((dest) => (
              <figure
                key={dest.id}
                className={[
                  '[container-type:inline-size] group relative m-0 overflow-hidden bg-[var(--color-surface-dark)] rounded-[16px] border border-[var(--color-border-hairline)] shadow-[var(--shadow-card)]',
                  dest.isLead
                    ? 'col-span-2 aspect-[16/10] lg:aspect-auto lg:h-full lg:col-span-6 lg:row-span-2'
                    : 'col-span-1 aspect-square lg:aspect-auto lg:h-full lg:col-span-3 lg:row-span-1',
                ].join(' ')}
              >
                <ResilientImage
                  src={dest.imageUrl}
                  alt={dest.city}
                  fallbackLabel={dest.city}
                  loading="lazy"
                  containerClassName="absolute inset-0 w-full h-full overflow-hidden bg-[var(--color-surface-dark)]"
                  className={`w-full h-full object-cover ${dest.focalClass} motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:scale-[1.03]`}
                />

                {/* Deep Nashka Midnight Navy Bottom Gradient Scrim for High-Contrast Labels */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%]"
                  style={{ background: 'var(--gradient-journey-scrim)' }}
                />

                {/* Bottom-Right White City Title */}
                <figcaption className="relative z-10 flex items-end justify-start w-full h-full p-[var(--card-padding)]">
                  <span
                    style={{ textShadow: 'var(--shadow-journey-text)' }}
                    className={[
                      'block font-cairo font-bold text-[var(--color-text-inverse)] leading-[1.35] whitespace-nowrap',
                      dest.isLead
                        ? 'text-[clamp(22px,8cqi,26px)] md:text-[30px] lg:text-[34px]'
                        : 'text-[clamp(13.5px,10.5cqi,16px)] md:text-[20px] lg:text-[clamp(18px,10.2cqi,22px)]',
                    ].join(' ')}
                  >
                    {dest.city}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </NashkaReveal>
    </NashkaSection>
  );
}
