import React, { useState } from 'react';
import {
  JOURNEY_DESTINATIONS,
  JOURNEY_SECTION_CONTENT,
} from '../../constants/content';
import {
  MediaCard,
  SectionHeader,
  SectionWrapper,
} from '../../components/layout';
import { ResilientImage } from '../../components/ui/ResilientImage';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { SaudiInteractiveMap } from './SaudiInteractiveMap';

export function JourneySection() {
  const [selectedId, setSelectedId] = useState<string>(
    JOURNEY_DESTINATIONS[0]?.id ?? 'dest-makkah'
  );

  const leadDestination =
    JOURNEY_DESTINATIONS.find((d) => d.id === selectedId) ??
    JOURNEY_DESTINATIONS[0];
  const companionDestinations = JOURNEY_DESTINATIONS.filter(
    (d) => d.id !== leadDestination?.id
  );

  const renderDestinationCard = (
    dest: (typeof JOURNEY_DESTINATIONS)[number],
    isLead: boolean
  ) => (
    <MediaCard
      key={dest.id}
      as="figure"
      interactive
      padding="none"
      equalHeight={false}
      onClick={!isLead ? () => setSelectedId(dest.id) : undefined}
      className={[
        'nk-journey-card group m-0 border border-[var(--color-border-hairline)]',
        isLead ? 'nk-journey-card--lead' : 'nk-journey-card--tile cursor-pointer',
      ].join(' ')}
    >
      <ResilientImage
        src={dest.imageUrl}
        alt={`${dest.city} — ${dest.landmark}`}
        fallbackLabel={dest.city}
        loading="lazy"
        width={isLead ? 1120 : 960}
        height={isLead ? 836 : 717}
        sizes={
          isLead
            ? '(min-width: 1024px) 46vw, 100vw'
            : '(min-width: 1024px) 27vw, (min-width: 640px) 50vw, 100vw'
        }
        containerClassName="nk-journey-media bg-[var(--color-surface-dark)]"
        className={[
          'nk-journey-img block w-full h-full object-cover',
          dest.objectPositionClass ?? 'object-center',
        ].join(' ')}
      />

      <div
        aria-hidden="true"
        className="nk-journey-scrim pointer-events-none absolute inset-0"
        style={{ background: 'var(--gradient-journey-scrim)' }}
      />

      <figcaption className="nk-journey-caption">
        <span className="nk-journey-rule" aria-hidden="true" />
        <span className="nk-journey-city">{dest.city}</span>
        <span className="nk-journey-landmark">{dest.landmark}</span>
      </figcaption>
    </MediaCard>
  );

  return (
    <SectionWrapper
      id="journey"
      variant="primary"
      surface="canvas"
      layoutPattern="gallery"
      className="nashka-journey"
      ariaLabelledBy="journey-heading"
    >
      <SectionHeader
        id="journey-heading"
        title={JOURNEY_SECTION_CONTENT.title}
        headingVariant="featured"
        goldRule
        align="center"
        reveal
      />

      <NashkaReveal delay={0.04}>
        <div
          dir="rtl"
          data-testid="journey-bento-grid"
          className="nk-journey-explorer"
        >
          <SaudiInteractiveMap
            destinations={JOURNEY_DESTINATIONS}
            activeId={leadDestination?.id ?? 'dest-makkah'}
            onSelect={setSelectedId}
          />

          <div className="nk-journey-showcase">
            {leadDestination && renderDestinationCard(leadDestination, true)}

            <div className="nk-journey-matrix">
              {companionDestinations.map((dest) =>
                renderDestinationCard(dest, false)
              )}
            </div>
          </div>
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
