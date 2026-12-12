import React from 'react';
import { SectionHeader } from '../common/SectionHeader';

export interface SectionHeadingProps {
  id?: string;
  eyebrow?: string;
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
}

/**
 * Compatibility wrapper delegating directly to the canonical `SectionHeader`.
 */
export function SectionHeading({
  tone = 'light',
  eyebrow,
  ...rest
}: SectionHeadingProps) {
  return (
    <SectionHeader
      {...rest}
      kicker={eyebrow}
      inverted={tone === 'dark'}
    />
  );
}
