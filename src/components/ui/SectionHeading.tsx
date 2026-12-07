import React from 'react';
import { NashkaReveal } from './NashkaReveal';

export interface SectionHeadingProps {
  id?: string;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  as?: 'h2' | 'h3';
  tone?: 'light' | 'dark';
  align?: 'center' | 'start';
  spacing?: 'section' | 'compact' | 'none';
  reveal?: boolean;
  delay?: number;
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
  children?: React.ReactNode;
}

const ALIGN_CLASSES: Record<NonNullable<SectionHeadingProps['align']>, string> = {
  center: 'text-center max-w-2xl mx-auto',
  start: 'text-right',
};

const SPACING_CLASSES: Record<NonNullable<SectionHeadingProps['spacing']>, string> = {
  section: 'section-heading',
  compact: 'mb-[var(--space-4)]',
  none: '',
};

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  as = 'h2',
  tone = 'light',
  align = 'center',
  spacing = 'section',
  reveal = true,
  delay = 0,
  className = '',
  titleClassName = '',
  descriptionClassName = '',
  children,
}: SectionHeadingProps) {
  const HeadingTag = as;
  const isDark = tone === 'dark';

  const wrapperClass = [
    ALIGN_CLASSES[align],
    SPACING_CLASSES[spacing],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {eyebrow ? (
        <p
          className={[
            'm-0 mb-[var(--hero-eyebrow-h1-gap)] type-eyebrow',
            isDark ? 'text-[var(--gold-300)]' : 'text-[var(--color-gold-accessible)]',
          ].join(' ')}
        >
          {eyebrow}
        </p>
      ) : null}

      <HeadingTag
        id={id}
        className={[
          'm-0 type-section-h2',
          isDark ? 'text-[var(--color-white)]' : 'text-[var(--color-primary)]',
          titleClassName,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {title}
      </HeadingTag>

      {description ? (
        <p
          className={[
            'm-0 mt-[var(--title-description-gap)] type-body-lg',
            isDark ? 'text-[var(--color-secondary)]' : 'text-[var(--color-text-secondary)]',
            descriptionClassName,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {description}
        </p>
      ) : null}

      {children}
    </>
  );

  if (!reveal) {
    return <div className={wrapperClass}>{content}</div>;
  }

  return (
    <NashkaReveal delay={delay} className={wrapperClass}>
      {content}
    </NashkaReveal>
  );
}
