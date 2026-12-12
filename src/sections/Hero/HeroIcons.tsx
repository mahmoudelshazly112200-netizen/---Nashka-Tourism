import React from 'react';

interface HeroIconProps {
  className?: string;
}

/**
 * NASHKA Hero & Trust Icon System — Minimal Duotone & Line SVG Icons
 * Unified geometric grid, Royal Navy structure + Nashka Champagne Gold accents
 * driven directly via centralized CSS custom properties.
 */

export function LicensedTrustIcon({ className }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M8 3h8l2 3v10l-6 4-6-4V6z" />
      <path d="m9 11 2 2 4-4" />
      <path d="m8 19-1 3 5-2 5 2-1-3" />
    </svg>
  );
}

export function ExperienceTrustIcon({ className }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <circle cx="12" cy="8" r="5.5" />
      <path d="m8 12-2 9 6-3 6 3-2-9" />
      <path d="m10 8 1.3 1.3L14 6.7" />
    </svg>
  );
}

export function IssuanceTrustIcon({ className }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M12 2.5 20 6v6c0 5-3.8 8.2-8 10-4.2-1.8-8-5-8-10V6z" />
      <path d="m8.5 12 2.4 2.4 4.8-5" />
    </svg>
  );
}

export function RefundTrustIcon({ className }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect x="3" y="6" width="18" height="15" rx="3" />
      <path d="m5 6 11-3 1 3M21 11h-6a2 2 0 0 0 0 4h6" />
      <path d="M15 13h.01" />
    </svg>
  );
}

export function SaudiCrestLineIcon({ className = 'w-4 h-4' }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 4.5V12.5M12 7.5C9.8 5.8 7.5 5.8 5.5 7M12 7.5C14.2 5.8 16.5 5.8 18.5 7M12 9.5C10.2 8.4 8.2 8.5 6.8 9.6M12 9.5C13.8 8.4 15.8 8.5 17.2 9.6"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 18.5C9.2 16.8 12.2 15.2 16.8 14.5M17.5 18.5C14.8 16.8 11.8 15.2 7.2 14.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ArrowRtlLineIcon({ className = 'w-[18px] h-[18px]' }: HeroIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M19 12H5M5 12L10.5 6.5M5 12L10.5 17.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DocumentAuditLineIcon({ className = 'w-[18px] h-[18px]' }: HeroIconProps) {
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
        rx="2.25"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M9 8.5H15M9 12H15M9 15.5H12.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChecklistOrderLineIcon({ className = 'w-[18px] h-[18px]' }: HeroIconProps) {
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
        rx="2.25"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M9.25 4.5C9.25 3.67 9.92 3 10.75 3H13.25C14.08 3 14.75 3.67 14.75 4.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M9.25 12.25L11.15 14.15L15 10.1"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrackingCompassLineIcon({ className = 'w-[18px] h-[18px]' }: HeroIconProps) {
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
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M12 7.5V12L15 14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
