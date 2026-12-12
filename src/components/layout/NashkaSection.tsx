import {
  SectionSurface,
  SectionVariant,
  SectionWrapper,
  SectionWrapperProps,
} from './SectionSystem';

export type NashkaSectionVariant = SectionVariant;
export type NashkaSectionSurface = SectionSurface;
export type NashkaSectionProps = SectionWrapperProps;

/**
 * Canonical section wrapper alias backed by `SectionWrapper`.
 */
export const NashkaSection = SectionWrapper;
