import React, { useId } from 'react';

interface HeroIconProps {
  className?: string;
}

/**
 * NASHKA Hero & Trust Icon System — Architectural Multi-Tone SVG Emblems
 * Unified 56x56 geometric grid for the Trust Section + crisp 24px linear
 * icons for Hero affordances. All colors resolve via centralized CSS tokens.
 */

export function LicensedTrustIcon({ className }: HeroIconProps) {
  const uid = useId().replace(/:/g, '');
  const shieldGrad = `nkTrustLicenseGrad-${uid}`;

  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={shieldGrad} x1="12" y1="10" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--emblem-ink, var(--primary))" />
          <stop offset="100%" stopColor="var(--emblem-deep, var(--primary-dark))" />
        </linearGradient>
      </defs>

      {/* Subtle architectural orbital ring */}
      <circle
        cx="28"
        cy="28"
        r="24"
        fill="var(--emblem-surface, var(--royal-50))"
        stroke="var(--emblem-orbit, var(--primitive-sky-tint))"
        strokeWidth="1.2"
      />
      <path
        d="M11.5 19.5A19 19 0 0 1 36.5 11.5"
        stroke="var(--emblem-accent, var(--gold))"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeDasharray="3 3"
      />

      {/* Official accreditation ribbon tails */}
      <path
        d="M21 36.5L18.5 46L24.5 43L28 45.5L31.5 43L37.5 46L35 36.5"
        fill="var(--emblem-accent, var(--gold))"
        fillOpacity="0.92"
        stroke="var(--emblem-outline, var(--white))"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Faceted octagonal license crest */}
      <path
        d="M28 11.5L35.5 14.2L40.5 20.5L39.5 28.5L35.2 35.2L28 38L20.8 35.2L16.5 28.5L15.5 20.5L20.5 14.2L28 11.5Z"
        fill={`url(#${shieldGrad})`}
        stroke="var(--emblem-outline, var(--white))"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle
        cx="28"
        cy="24.8"
        r="8.5"
        stroke="var(--emblem-accent, var(--gold))"
        strokeWidth="1.2"
        strokeOpacity="0.7"
      />
      {/* Crisp check seal */}
      <path
        d="M23.5 25L26.6 28.1L32.8 21.8"
        stroke="var(--emblem-check, var(--white))"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ExperienceTrustIcon({ className }: HeroIconProps) {
  const uid = useId().replace(/:/g, '');
  const starGrad = `nkTrustExpGrad-${uid}`;

  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={starGrad} x1="16" y1="12" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--emblem-ink, var(--primary))" />
          <stop offset="100%" stopColor="var(--emblem-deep, var(--primary-dark))" />
        </linearGradient>
      </defs>

      <circle
        cx="28"
        cy="28"
        r="24"
        fill="var(--emblem-surface, var(--royal-50))"
        stroke="var(--emblem-orbit, var(--primitive-sky-tint))"
        strokeWidth="1.2"
      />

      {/* Precision azimuth dial ticks */}
      <circle
        cx="28"
        cy="28"
        r="19"
        stroke="var(--emblem-accent, var(--gold))"
        strokeWidth="1.2"
        strokeDasharray="2 4"
        strokeOpacity="0.85"
      />

      {/* Architectural compass ring */}
      <circle
        cx="28"
        cy="26"
        r="12.5"
        fill={`url(#${starGrad})`}
        stroke="var(--emblem-outline, var(--white))"
        strokeWidth="1.5"
      />

      {/* Precision 4-point Sovereign North Star inside dial */}
      <path
        d="M28 16.5L30.4 23.6L37.5 26L30.4 28.4L28 35.5L25.6 28.4L18.5 26L25.6 23.6L28 16.5Z"
        fill="var(--emblem-accent, var(--gold))"
        stroke="var(--emblem-outline, var(--white))"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="28" cy="26" r="2.2" fill="var(--emblem-check, var(--white))" />

      {/* Mastery pedestal arc */}
      <path
        d="M17.5 41.5C20.5 44 24.1 45.2 28 45.2C31.9 45.2 35.5 44 38.5 41.5"
        stroke="var(--emblem-accent, var(--gold))"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IssuanceTrustIcon({ className }: HeroIconProps) {
  const uid = useId().replace(/:/g, '');
  const sovereignGrad = `nkTrustIssuanceGrad-${uid}`;

  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={sovereignGrad} x1="14" y1="10" x2="42" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--emblem-featured-top, var(--color-gold-star))" />
          <stop offset="100%" stopColor="var(--emblem-accent, var(--gold))" />
        </linearGradient>
      </defs>

      {/* Outer radiant crest halo */}
      <circle
        cx="28"
        cy="28"
        r="24.5"
        fill="var(--emblem-surface, var(--royal-50))"
        stroke="var(--emblem-orbit, var(--color-gold-border))"
        strokeWidth="1.2"
      />
      <circle
        cx="28"
        cy="28"
        r="20.5"
        stroke="var(--emblem-accent, var(--gold))"
        strokeWidth="1"
        strokeDasharray="3 3"
        strokeOpacity="0.65"
      />

      {/* Sovereign Shield Seal */}
      <path
        d="M28 10.5L41.5 16V27.2C41.5 36.2 35.2 42.6 28 45.8C20.8 42.6 14.5 36.2 14.5 27.2V16L28 10.5Z"
        fill={`url(#${sovereignGrad})`}
        stroke="var(--emblem-outline, var(--white))"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Inner deep architectural bevel */}
      <path
        d="M28 14.8L37.5 18.8V27C37.5 33.8 33 38.6 28 41.2C23 38.6 18.5 33.8 18.5 27V18.8L28 14.8Z"
        fill="var(--emblem-deep, var(--primary-dark))"
        fillOpacity="0.92"
      />

      {/* Luminous issuance checkmark */}
      <path
        d="M22.8 27.6L26.5 31.3L33.8 23.8"
        stroke="var(--emblem-check, var(--color-gold-star))"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RefundTrustIcon({ className }: HeroIconProps) {
  const uid = useId().replace(/:/g, '');
  const vaultGrad = `nkTrustRefundGrad-${uid}`;

  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={vaultGrad} x1="14" y1="16" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--emblem-ink, var(--primary))" />
          <stop offset="100%" stopColor="var(--emblem-deep, var(--primary-dark))" />
        </linearGradient>
      </defs>

      <circle
        cx="28"
        cy="28"
        r="24"
        fill="var(--emblem-surface, var(--royal-50))"
        stroke="var(--emblem-orbit, var(--primitive-sky-tint))"
        strokeWidth="1.2"
      />

      {/* Rhythmic return protection arc */}
      <path
        d="M15.5 18.5A16.5 16.5 0 0 1 43.2 21.5"
        stroke="var(--emblem-accent, var(--gold))"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M40.2 22.8L43.8 22.2L44.2 18.5"
        stroke="var(--emblem-accent, var(--gold))"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Sleek architectural guarantee card / vault */}
      <rect
        x="14.5"
        y="22.5"
        width="27"
        height="19.5"
        rx="4"
        fill={`url(#${vaultGrad})`}
        stroke="var(--emblem-outline, var(--white))"
        strokeWidth="1.5"
      />
      <path
        d="M15.5 28.5H40.5"
        stroke="var(--emblem-accent, var(--gold))"
        strokeWidth="1.5"
        strokeOpacity="0.85"
      />

      {/* Protected balance emblem inside vault */}
      <circle cx="33.5" cy="35" r="2.8" fill="var(--emblem-accent, var(--gold))" />
      <path
        d="M20 35H27.5"
        stroke="var(--emblem-check, var(--white))"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SaudiCrestLineIcon({ className = 'w-6 h-6' }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9" fill="var(--nk-duotone-fill)" />
      <path
        d="M12 4.5V12.5M12 7.5C9.8 5.8 7.5 5.8 5.5 7M12 7.5C14.2 5.8 16.5 5.8 18.5 7M12 9.5C10.2 8.4 8.2 8.5 6.8 9.6M12 9.5C13.8 8.4 15.8 8.5 17.2 9.6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 18.5C9.2 16.8 12.2 15.2 16.8 14.5M17.5 18.5C14.8 16.8 11.8 15.2 7.2 14.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ArrowRtlLineIcon({ className = 'w-5 h-5' }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="7.5" cy="12" r="4" fill="var(--nk-duotone-accent-soft)" />
      <path
        d="M19 12H5M5 12L10.5 6.5M5 12L10.5 17.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DocumentAuditLineIcon({ className = 'w-5 h-5' }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="5.5"
        y="3.5"
        width="13"
        height="17"
        rx="2.5"
        fill="var(--nk-duotone-fill)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M9 8.5H15M9 12H15"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M9 15.5H12.5"
        stroke="var(--nk-duotone-accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChecklistOrderLineIcon({ className = 'w-5 h-5' }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="5.25"
        y="4.5"
        width="13.5"
        height="16"
        rx="2.5"
        fill="var(--nk-duotone-fill)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M9.25 4.5C9.25 3.67 9.92 3 10.75 3H13.25C14.08 3 14.75 3.67 14.75 4.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M9.25 12.25L11.15 14.15L15 10.1"
        stroke="var(--nk-duotone-accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrackingCompassLineIcon({ className = 'w-5 h-5' }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill="var(--nk-duotone-fill)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M12 7.5V12L15 14"
        stroke="var(--nk-duotone-accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
