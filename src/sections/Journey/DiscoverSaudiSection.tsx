import React from 'react';
import { NashkaSection, SectionHeader } from '../../components/layout';
import { DISCOVER_SAUDI_HEADER, SAUDI_EXPERIENCES } from './ExperienceData';
import { ExperienceGrid } from './ExperienceGrid';

export function DiscoverSaudiSection() {
  return (
    <NashkaSection
      id="journey"
      dir="rtl"
      variant="primary"
      surface="canvas"
      divider={false}
      containerClassName="ds-container"
      className="nashka-journey ds-section"
      ariaLabelledBy="journey-heading"
    >
      <SectionHeader
        id="journey-heading"
        title={DISCOVER_SAUDI_HEADER.title}
        description={DISCOVER_SAUDI_HEADER.description}
        headingVariant="featured"
        goldRule
        align="center"
        spacing="none"
        className="ds-header"
        reveal
      />

      <ExperienceGrid experiences={SAUDI_EXPERIENCES} />
    </NashkaSection>
  );
}
