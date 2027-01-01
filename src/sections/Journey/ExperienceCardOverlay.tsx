import React from 'react';

export interface ExperienceCardOverlayProps {
  title: string;
  description: string;
  isPrimary?: boolean;
}

export function ExperienceCardOverlay({
  title,
  description,
  isPrimary = false,
}: ExperienceCardOverlayProps) {
  return (
    <>
      <div
        aria-hidden="true"
        className={isPrimary ? 'ds-card-scrim ds-card-scrim--primary' : 'ds-card-scrim'}
        style={{ background: 'var(--gradient-journey-scrim)' }}
      />
      <figcaption
        className={isPrimary ? 'ds-card-overlay ds-card-overlay--primary' : 'ds-card-overlay'}
      >
        <h3 className={isPrimary ? 'ds-card-title ds-card-title--primary' : 'ds-card-title'}>
          {title}
        </h3>
        <p className="ds-card-desc">{description}</p>
        <span aria-hidden="true" className="ds-card-accent-rule" />
      </figcaption>
    </>
  );
}
