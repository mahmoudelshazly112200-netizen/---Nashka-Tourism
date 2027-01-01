import React, { useState } from 'react';
import type { ExperienceItem } from './ExperienceData';
import { ExperienceCardOverlay } from './ExperienceCardOverlay';

export interface ExperienceCardProps {
  experience: ExperienceItem;
  isPrimary?: boolean;
}

export function ExperienceCard({ experience, isPrimary = false }: ExperienceCardProps) {
  const [hasError, setHasError] = useState(false);

  const primary = isPrimary || Boolean(experience.isPrimary);

  const positionStyle = {
    '--ds-pos-desktop': experience.objectPosition.desktop,
    '--ds-pos-tablet': experience.objectPosition.tablet,
    '--ds-pos-mobile': experience.objectPosition.mobile,
  } as React.CSSProperties;

  return (
    <article
      className={[
        'ds-card',
        primary ? 'ds-card--primary' : 'ds-card--standard',
        `ds-card--${experience.group}`,
        `ds-slot--${experience.gridSlot}`,
      ].join(' ')}
      style={positionStyle}
      data-testid={`experience-card-${experience.id}`}
    >
      <figure className="ds-card-figure">
        {!hasError ? (
          <img
            src={experience.imageUrl}
            srcSet={experience.imageSrcSet}
            sizes={experience.sizes}
            alt={experience.imageAlt}
            width={experience.width}
            height={experience.height}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className="ds-card-img"
          />
        ) : (
          <div
            role="img"
            aria-label={experience.imageAlt}
            className="ds-card-fallback"
          />
        )}

        <ExperienceCardOverlay
          title={experience.title}
          description={experience.description}
          isPrimary={primary}
        />
      </figure>
    </article>
  );
}
