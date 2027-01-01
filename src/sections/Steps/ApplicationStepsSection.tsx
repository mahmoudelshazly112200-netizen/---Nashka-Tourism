import React from 'react';
import {
  BookCheck,
  ClipboardList,
  FileCheck,
  FileUp,
  Fingerprint,
} from 'lucide-react';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeader } from '../../components/common/SectionHeader';
import {
  APPLICATION_STEPS,
  APPLICATION_STEPS_HEADER,
} from '../../constants/content';

const STEP_ICONS = [
  FileUp,
  FileCheck,
  ClipboardList,
  Fingerprint,
  BookCheck,
] as const;

/**
 * Visa Application Steps Timeline
 * - Static informational timeline (no fake "completed" active state)
 * - Desktop/Laptop (1024px+): 5-column horizontal RTL timeline connected behind circles
 * - Tablet & Mobile (<=1023px): Vertical RTL timeline with icon circle on the right and text beside it
 */
export function ApplicationStepsSection() {
  return (
    <NashkaSection
      id="steps"
      dir="rtl"
      ariaLabelledBy="steps-heading"
      variant="compact"
      surface="canvas"
      divider={false}
      containerClassName="steps-container"
      className="st-section nashka-scroll-target"
    >
      <SectionHeader
        id="steps-heading"
        title={APPLICATION_STEPS_HEADER.title}
        description={APPLICATION_STEPS_HEADER.subtitle}
        align="center"
        spacing="none"
        className="section-heading"
      />

      <ol
        data-testid="steps-timeline"
        className="st-list m-0 p-0 list-none"
        aria-label="مراحل استخراج التأشيرة السياحية"
      >
        {APPLICATION_STEPS.map(({ stepNumber, title, description }, idx) => {
          const Icon = STEP_ICONS[idx] ?? FileUp;

          return (
            <li key={stepNumber} className="st-step">
              <span dir="ltr" className="st-num-top">
                {stepNumber}
              </span>

              <div className="st-marker" aria-hidden="true">
                <span className="st-circle">
                  <Icon className="st-icon" strokeWidth={1.85} />
                </span>
              </div>

              <div className="st-copy">
                <h3 className="st-step-title m-0">{title}</h3>
                <p className="st-step-desc m-0">{description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </NashkaSection>
  );
}
