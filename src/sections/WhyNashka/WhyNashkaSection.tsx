import React from 'react';
import { FileCheck, Receipt, ShieldCheck } from 'lucide-react';
import { WHY_NASHKA_CONTENT } from '../../constants/content';

/**
 * Custom minimal stroke SVG matching Lucide's 1.75px Bell Check style,
 * since lucide-react does not export a BellCheck glyph.
 */
function BellCheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10.268 21a2 2 0 0 0 3.464 0" />
      <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
      <path d="m9.5 11.5 1.8 1.8 3.5-3.6" />
    </svg>
  );
}

const PILLAR_ICONS = {
  'precise-review': FileCheck,
  'transparent-cost': Receipt,
  'continuous-followup': BellCheckIcon,
  'trusted-experience': ShieldCheck,
} as const;

/**
 * Minimal Premium Cards — Why Nashka Section
 * - Static informational cards (no numbers, badges, buttons, or hover motion)
 * - Circular icons centered across the top border (50% inside / 50% outside)
 * - Alternating shadow: cards 1 & 3 elevated, cards 2 & 4 flat
 * - RTL CSS Grid: 4×1 (Desktop/Laptop), 2×2 (Tablet), 1×4 (Mobile/Small Mobile)
 */
export function WhyNashkaSection() {
  const pillars = WHY_NASHKA_CONTENT.pillars;

  return (
    <section
      id="why-nashka"
      dir="rtl"
      aria-labelledby="why-nashka-heading"
      className="wn-section nashka-scroll-target"
    >
      <div className="wn-container">
        <header className="wn-header">
          <h2 id="why-nashka-heading" className="wn-title m-0">
            {WHY_NASHKA_CONTENT.title}
          </h2>
          <p className="wn-subtitle m-0">{WHY_NASHKA_CONTENT.subtitle}</p>
        </header>

        <ul
          role="list"
          aria-label="مميزات التعامل مع نشكا للسياحة"
          className="wn-grid m-0 p-0 list-none"
        >
          {pillars.map((pillar, index) => {
            const Icon =
              PILLAR_ICONS[pillar.id as keyof typeof PILLAR_ICONS] ?? FileCheck;
            const isElevated = index === 0 || index === 2;

            return (
              <li
                key={pillar.id}
                className={
                  isElevated ? 'wn-card wn-card--elevated' : 'wn-card wn-card--flat'
                }
              >
                <span className="wn-icon-circle" aria-hidden="true">
                  <Icon className="wn-icon-svg" strokeWidth={1.75} />
                </span>
                <h3 className="wn-card-title m-0">{pillar.title}</h3>
                <p className="wn-card-desc m-0">{pillar.description}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
