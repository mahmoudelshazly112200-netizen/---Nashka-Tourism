import React from 'react';

interface SectionHeaderProps {
  kicker?: string;
  title: string;
  description?: string;
  mobileDescription?: string;
  align?: 'start' | 'center';
  inverted?: boolean;
}

export function SectionHeader({
  kicker,
  title,
  description,
  mobileDescription,
  align = 'center',
  inverted = false,
}: SectionHeaderProps) {
  const alignmentClass =
    align === 'center'
      ? 'text-center md:mx-auto md:max-w-3xl'
      : 'text-center lg:text-right md:max-w-3xl md:mx-auto lg:mx-0';

  const kickerAlignClass =
    align === 'center' ? 'justify-center' : 'justify-center lg:justify-start';

  const descAlignClass =
    align === 'center'
      ? 'md:mx-auto md:max-w-2xl'
      : 'md:mx-auto lg:mx-0 md:max-w-2xl';

  return (
    <div className={`nashka-section-header ${alignmentClass}`}>
      {kicker && (
        <p
          className={`type-eyebrow inline-flex items-center gap-[8px] mb-[var(--hero-eyebrow-h1-gap)] ${kickerAlignClass} ${
            inverted ? 'text-[var(--color-gold)]' : 'text-[var(--color-gold-accessible)]'
          }`}
        >
          <span className="w-5 h-[1.5px] bg-[var(--color-gold)] rounded-full shrink-0" aria-hidden="true" />
          <span>{kicker}</span>
        </p>
      )}
      <h2
        className={`m-0 type-section-h2 ${
          inverted ? 'text-[var(--color-text-inverse)]' : 'text-[var(--color-primary)]'
        }`}
      >
        {title}
      </h2>
      {(description || mobileDescription) && (
        <p
          className={`mt-[var(--title-description-gap)] type-body-lg md:[text-wrap:balance] ${descAlignClass} ${
            inverted ? 'text-[var(--color-text-inverse-muted)]' : 'text-[var(--color-text-secondary)]'
          }`}
        >
          {mobileDescription ? (
            <>
              <span className="sm:hidden">{mobileDescription}</span>
              <span className="hidden sm:inline">{description}</span>
            </>
          ) : (
            description
          )}
        </p>
      )}
    </div>
  );
}
