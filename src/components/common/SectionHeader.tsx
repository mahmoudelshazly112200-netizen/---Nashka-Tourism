import React from 'react';
import { NashkaReveal } from '../ui/NashkaReveal';

export interface SectionHeaderProps {
  id?: string;
  as?: 'h1' | 'h2' | 'h3';
  kicker?: string;
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  mobileDescription?: React.ReactNode;
  align?: 'start' | 'center';
  inverted?: boolean;
  spacing?: 'section' | 'compact' | 'none';
  reveal?: boolean;
  delay?: number;
  actions?: React.ReactNode;
  goldRule?: boolean;
  headingVariant?: 'default' | 'featured';
  className?: string;
  titleClassName?: string;
}

const SPACING_CLASSES: Record<NonNullable<SectionHeaderProps['spacing']>, string> = {
  section: 'nashka-section-header',
  compact: 'mb-[var(--space-4)]',
  none: 'mb-0',
};

export function SectionHeader({
  id,
  as = 'h2',
  kicker,
  eyebrow,
  title,
  description,
  mobileDescription,
  align = 'center',
  inverted = false,
  spacing = 'section',
  reveal = false,
  delay = 0,
  actions,
  goldRule = false,
  headingVariant = 'default',
  className = '',
  titleClassName = '',
}: SectionHeaderProps) {
  const HeadingTag = as;
  const resolvedKicker = kicker ?? eyebrow;
  const headingRoleClass =
    headingVariant === 'featured'
      ? 'nashka-featured-heading'
      : as === 'h1'
        ? 'type-page-h1'
        : 'type-section-h2';

  const alignmentClass = actions
    ? 'text-right w-full'
    : align === 'center'
      ? 'text-center md:mx-auto md:max-w-3xl'
      : 'text-center md:text-right md:max-w-3xl md:mx-0';

  const kickerAlignClass =
    align === 'center' && !actions ? 'justify-center' : 'justify-center md:justify-start';

  const descAlignClass = actions
    ? 'md:max-w-2xl'
    : align === 'center'
      ? 'md:mx-auto md:max-w-2xl'
      : 'md:mx-0 md:max-w-2xl';

  const wrapperClass = [SPACING_CLASSES[spacing], alignmentClass, className]
    .filter(Boolean)
    .join(' ');

  const content = (
    <header className={wrapperClass}>
      {resolvedKicker && (
        <p
          className={`m-0 type-eyebrow inline-flex items-center gap-[8px] mb-[var(--hero-eyebrow-h1-gap)] ${kickerAlignClass} ${
            inverted ? 'text-[var(--color-gold)]' : 'text-[var(--color-gold-accessible)]'
          }`}
        >
          <span
            className="w-5 h-[1.5px] bg-[var(--color-gold)] rounded-full shrink-0"
            aria-hidden="true"
          />
          <span>{resolvedKicker}</span>
        </p>
      )}

      {actions ? (
        <div className="flex flex-wrap items-center justify-between gap-x-[16px] gap-y-[8px]">
          <HeadingTag
            id={id}
            className={[
              'm-0',
              headingRoleClass,
              inverted ? 'text-[var(--color-text-inverse)]' : 'text-[var(--color-primary)]',
              titleClassName,
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {title}
          </HeadingTag>
          <div className="shrink-0">{actions}</div>
        </div>
      ) : (
        <HeadingTag
          id={id}
          className={[
            'm-0',
            headingRoleClass,
            inverted ? 'text-[var(--color-text-inverse)]' : 'text-[var(--color-primary)]',
            titleClassName,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {title}
        </HeadingTag>
      )}

      {goldRule && (
        <span
          aria-hidden="true"
          className={[
            'nashka-section-gold-rule',
            align === 'center' && !actions ? 'mx-auto' : 'mx-auto md:mx-0',
          ].join(' ')}
        />
      )}

      {(description || mobileDescription) && (
        <p
          className={`m-0 mt-[var(--title-description-gap)] type-body-lg md:[text-wrap:balance] ${descAlignClass} ${
            inverted
              ? 'text-[var(--color-text-inverse-muted)]'
              : 'text-[var(--color-text-secondary)]'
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
    </header>
  );

  if (reveal) {
    return <NashkaReveal delay={delay}>{content}</NashkaReveal>;
  }

  return content;
}
