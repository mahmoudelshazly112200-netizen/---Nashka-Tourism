import React from 'react';
import {
  BookCheck,
  ClipboardList,
  FileCheck,
  FileUp,
  Fingerprint,
} from 'lucide-react';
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
 * Minimal Process Timeline — Visa Application Steps
 * - Static informational timeline (no fake "completed" active state, no shadows/gradients)
 * - Desktop/Laptop (1024px+): 5-column horizontal RTL timeline connected behind circles
 * - Tablet (768–1023px): Vertical RTL timeline with 48px icon circle + inline step number
 * - Mobile/Small Mobile (<768px): Compact vertical timeline merging step number into circle
 */
export function ApplicationStepsSection() {
  return (
    <section
      id="steps"
      dir="rtl"
      aria-labelledby="steps-heading"
      className="st-section nashka-scroll-target"
    >
      <div className="st-container">
        <header className="st-header">
          <h2 id="steps-heading" className="st-title m-0">
            {APPLICATION_STEPS_HEADER.title}
          </h2>
          <p className="st-subtitle m-0">{APPLICATION_STEPS_HEADER.subtitle}</p>
        </header>

        <ol
          data-testid="steps-timeline"
          className="st-list m-0 p-0 list-none"
          aria-label="مراحل استخراج التأشيرة السياحية"
        >
          {APPLICATION_STEPS.map(({ stepNumber, title, description }, idx) => {
            const Icon = STEP_ICONS[idx] ?? FileUp;

            return (
              <li key={stepNumber} className="st-step">
                {/* Desktop/Laptop top step number */}
                <span dir="ltr" className="st-num-top">
                  {stepNumber}
                </span>

                {/* Marker axis + circle + pseudo-element connector line */}
                <div className="st-marker" aria-hidden="true">
                  <span className="st-circle">
                    <span dir="ltr" className="st-num-circle">
                      {stepNumber}
                    </span>
                    <Icon className="st-icon" strokeWidth={1.75} />
                  </span>
                </div>

                {/* Step title + description */}
                <div className="st-copy">
                  <div className="st-title-row">
                    <h3 className="st-step-title m-0">{title}</h3>
                    <span dir="ltr" className="st-num-inline">
                      {stepNumber}
                    </span>
                  </div>
                  <p className="st-step-desc m-0">{description}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
