import React from 'react';
import type { ExperienceItem } from './ExperienceData';
import { ExperienceCard } from './ExperienceCard';

export interface ExperienceGridProps {
  experiences: ExperienceItem[];
}

export function ExperienceGrid({ experiences }: ExperienceGridProps) {
  const sacredExperiences = experiences.filter((item) => item.group === 'sacred');
  const discoveryExperiences = experiences.filter((item) => item.group === 'discovery');
  const familyExperiences = experiences.filter((item) => item.group === 'family');

  if (experiences.length === 0) return null;

  return (
    <div
      dir="rtl"
      className="ds-bento-grid"
      data-testid="discover-saudi-bento-grid"
    >
      {/* Row 1 (RTL Start & Center): Twin sacred 3:4 portrait cards (Makkah & Madinah) */}
      <div className="ds-sacred-pair">
        {sacredExperiences.map((experience) => (
          <ExperienceCard key={experience.id} experience={experience} isPrimary />
        ))}
      </div>

      {/* Row 1 (RTL End): Stacked 16:9 modern & heritage discovery cards (Riyadh & AlUla) */}
      <div className="ds-discovery-stack">
        {discoveryExperiences.map((experience) => (
          <ExperienceCard key={experience.id} experience={experience} />
        ))}
      </div>

      {/* Row 2 (Full Width): Panoramic 16:9 family moment cards */}
      <div className="ds-bento-nested">
        {familyExperiences.map((experience) => (
          <ExperienceCard key={experience.id} experience={experience} />
        ))}
      </div>
    </div>
  );
}
