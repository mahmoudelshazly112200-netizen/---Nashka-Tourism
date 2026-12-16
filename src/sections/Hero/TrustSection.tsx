import React from 'react';
import { HERO_TRUST_RAIL } from '../../constants/content';
import {
  ExperienceTrustIcon,
  IssuanceTrustIcon,
  LicensedTrustIcon,
  RefundTrustIcon,
} from './HeroIcons';
import { SignatureWaypointDivider } from '../../components/ui/NashkaSignatureShapes';

const TRUST_RAIL_ICONS = {
  shieldCheck: LicensedTrustIcon,
  award: ExperienceTrustIcon,
  badgeCheck: IssuanceTrustIcon,
  rotateCcw: RefundTrustIcon,
} as const;

export function TrustSection() {
  return (
    <section
      id="trust"
      dir="rtl"
      aria-label="الثقة في نشكا"
      className="nk-trust nashka-scroll-target"
    >
      <div className="nk-container">
        <SignatureWaypointDivider tone="light" className="nk-trust-bridge" />
        <ul data-testid="hero-trust-rail" className="nk-trust-grid" role="list">
          {HERO_TRUST_RAIL.map((pillar) => {
            const IconComponent = TRUST_RAIL_ICONS[pillar.iconKey];
            const cardClass = pillar.featured
              ? 'nk-trust-card nk-trust-card--featured'
              : 'nk-trust-card';

            return (
              <li key={pillar.id} className={cardClass}>
                <div className="nk-trust-meta" aria-hidden="true">
                  <span className="nk-trust-index font-nums">{pillar.num}</span>
                  <span className="nk-trust-rule" />
                </div>

                <span className="nk-trust-title">{pillar.title}</span>

                <span className="nk-trust-icon" aria-hidden="true">
                  <IconComponent className="nk-trust-svg" />
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
