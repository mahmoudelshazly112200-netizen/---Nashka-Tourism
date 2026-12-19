import React from 'react';

interface HeroIconProps {
  className?: string;
}

export {
  LicensedCrestIcon as LicensedTrustIcon,
  ExpertiseCrestIcon as ExperienceTrustIcon,
  IssuanceCrestIcon as IssuanceTrustIcon,
  RefundCrestIcon as RefundTrustIcon,
} from '../../components/icons/NashkaArchIcons';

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
