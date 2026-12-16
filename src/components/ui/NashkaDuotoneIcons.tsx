import React from 'react';

export interface DuotoneIconProps {
  className?: string;
  strokeWidth?: number | string;
  role?: string;
  'aria-label'?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
}

export type NashkaIconCategory =
  | 'trust'
  | 'visa'
  | 'benefits'
  | 'documents'
  | 'process'
  | 'payment'
  | 'travel'
  | 'navigation';

function svgProps({
  className = '',
  strokeWidth = 2,
  role,
  'aria-label': ariaLabel,
  'aria-hidden': ariaHidden,
}: DuotoneIconProps) {
  const isLabeled = Boolean(ariaLabel);
  return {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    focusable: 'false' as const,
    role: role ?? (isLabeled ? 'img' : undefined),
    'aria-label': ariaLabel,
    'aria-hidden': isLabeled ? ariaHidden : (ariaHidden ?? true),
    className: `nk-duotone-svg shrink-0 ${className}`.trim(),
  };
}

/* ============================================================================
   01 — TRUST ICONS (الثقة والمصداقية)
   ============================================================================ */

export function TrustShieldDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <path
        d="M12 3L19.5 6V11.8C19.5 16.4 16.3 19.8 12 21.2C7.7 19.8 4.5 16.4 4.5 11.8V6L12 3Z"
        fill="var(--nk-duotone-fill)"
      />
      <path
        d="M8.75 12.25L11 14.5L15.5 9.75"
        stroke="var(--nk-duotone-accent)"
      />
    </svg>
  );
}

export function TrustAwardDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="9.5" r="5.5" fill="var(--nk-duotone-fill)" />
      <path d="M9 14.2L7.75 21L12 18.75L16.25 21L15 14.2" />
      <path d="M12 6.8L12.75 8.5L14.6 8.7L13.2 9.95L13.6 11.75L12 10.8L10.4 11.75L10.8 9.95L9.4 8.7L11.25 8.5Z" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function TrustVerifiedDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" />
      <path
        d="M8.5 12.25L10.85 14.6L15.75 9.5"
        stroke="var(--nk-duotone-accent)"
      />
    </svg>
  );
}

export function TrustRefundDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="4" y="7" width="16" height="12" rx="3" fill="var(--nk-duotone-fill)" />
      <path d="M4 11.5H20" />
      <path d="M8.5 5L6 7.5L8.5 10" stroke="var(--nk-duotone-accent)" />
      <circle cx="15.5" cy="15.25" r="1.25" fill="var(--nk-duotone-accent)" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

/* ============================================================================
   02 — VISA ICONS (تفاصيل التأشيرة)
   ============================================================================ */

export function VisaPassportDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="5" y="3" width="14" height="18" rx="2.75" fill="var(--nk-duotone-fill)" />
      <circle cx="12" cy="10.25" r="3" stroke="var(--nk-duotone-accent)" />
      <path d="M12 7.25V13.25M9 10.25H15M8.5 16.75H15.5" />
    </svg>
  );
}

export function VisaValidityDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="var(--nk-duotone-fill)" />
      <path d="M8 3.25V6.5M16 3.25V6.5M3.5 9.75H20.5" />
      <path d="M8.75 14.75L11 17L15.5 12.5" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function VisaStayDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" />
      <path d="M12 6.5A5.5 5.5 0 0 1 17.5 12" stroke="var(--nk-duotone-accent)" />
      <path d="M12 8.25V12L14.75 13.75" />
    </svg>
  );
}

export function VisaEntriesDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <path
        d="M12 3.75H17.5A2.5 2.5 0 0 1 20 6.25V17.75A2.5 2.5 0 0 1 17.5 20.25H12"
        fill="var(--nk-duotone-fill)"
      />
      <path d="M4 12H15M11.25 8.25L15 12L11.25 15.75" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function VisaTimerDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="13.25" r="7.5" fill="var(--nk-duotone-fill)" />
      <path d="M9.5 3H14.5M12 3V5.75M17.5 7.75L19 6.25" />
      <path d="M12 9.25V13.25L14.75 15" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function VisaFingerprintDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" stroke="none" />
      <path d="M4.5 12A7.5 7.5 0 0 1 19.5 12V13.75" />
      <path d="M7.5 16.5V12A4.5 4.5 0 0 1 16.5 12V15.5C16.5 17 16.1 18.4 15.4 19.5" />
      <path d="M10.25 19.75C10.55 18.75 10.65 17.5 10.65 16V12A1.85 1.85 0 0 1 14.35 12V15.25C14.35 17.1 14 18.8 13.25 20.25" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

/* ============================================================================
   03 — BENEFITS ICONS (مميزات التأشيرة)
   ============================================================================ */

export function BenefitMobilityDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" />
      <path d="M3.75 12H20.25M12 3.5A11 11 0 0 1 15 12A11 11 0 0 1 12 20.5A11 11 0 0 1 9 12A11 11 0 0 1 12 3.5Z" />
      <circle cx="16.5" cy="7.5" r="1.5" fill="var(--nk-duotone-accent)" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function BenefitAirportDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" stroke="none" />
      <path d="M20.5 7.5L13 10.75L7 5.5L5.25 6.5L8.75 12.25L4.75 14L3 12.75L2 13.75L4.75 17.5L8.75 16.5L13.5 14.5L11.75 20.25L13.75 20.75L17.25 13L21 10.5C21.8 9.9 21.75 7.9 20.5 7.5Z" />
      <path d="M5 20.25H19" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function BenefitUmrahDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="6" y="7" width="12" height="13" rx="1.75" fill="var(--nk-duotone-fill)" />
      <path d="M6 11H18" stroke="var(--nk-duotone-accent)" />
      <path d="M12 3.25V5M9.5 20V16.5A2.5 2.5 0 0 1 14.5 16.5V20" />
    </svg>
  );
}

export function BenefitFamilyDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="9" cy="8.5" r="2.75" fill="var(--nk-duotone-fill)" />
      <circle cx="15.5" cy="9.5" r="2.25" fill="var(--nk-duotone-accent-soft)" stroke="var(--nk-duotone-accent)" />
      <path d="M4.25 18.75C4.25 15.9 6.35 14 9 14C11.65 14 13.75 15.9 13.75 18.75" />
      <path d="M14.5 14.75C16.65 14.75 19.5 16 19.5 18.75" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function BenefitNoSponsorDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="11" cy="8.5" r="3.25" fill="var(--nk-duotone-fill)" />
      <path d="M5 19C5 15.75 7.6 13.75 11 13.75C14.4 13.75 17 15.75 17 19" />
      <path d="M15.75 7.5L17.25 9L20.25 5.75" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function BenefitNoMahramDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="8.25" r="3.25" fill="var(--nk-duotone-fill)" />
      <path d="M6.25 19.25C6.25 16 8.8 14 12 14C15.2 14 17.75 16 17.75 19.25" />
      <path d="M17.5 4.75L19.5 6.75L17.5 8.75" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function BenefitNoMedicalDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <path
        d="M12 20C12 20 4.5 15.25 4.5 9.5C4.5 6.85 6.6 4.75 9.15 4.75C10.65 4.75 11.5 5.45 12 6.35C12.5 5.45 13.35 4.75 14.85 4.75C17.4 4.75 19.5 6.85 19.5 9.5C19.5 15.25 12 20 12 20Z"
        fill="var(--nk-duotone-fill)"
      />
      <path d="M9.5 12L11.25 13.75L15 10" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

/* ============================================================================
   04 — DOCUMENT ICONS (المستندات المطلوبة)
   ============================================================================ */

export function DocPassportDuotoneIcon(props: DuotoneIconProps) {
  return <VisaPassportDuotoneIcon {...props} />;
}

export function DocPhotoDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.75" fill="var(--nk-duotone-fill)" />
      <circle cx="12" cy="10" r="2.75" stroke="var(--nk-duotone-accent)" />
      <path d="M7.75 17.5C8.5 15.25 10.1 14.25 12 14.25C13.9 14.25 15.5 15.25 16.25 17.5" />
    </svg>
  );
}

export function DocBankDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="4" y="3.5" width="16" height="17" rx="2.75" fill="var(--nk-duotone-fill)" />
      <path d="M8 8.25H16M8 12H16" />
      <path d="M8 15.75H12.5" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function DocInfoDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" />
      <path d="M12 11.25V16" />
      <circle cx="12" cy="8.25" r="0.75" fill="var(--nk-duotone-accent)" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

/* ============================================================================
   05 — PROCESS ICONS (خطوات التقديم)
   ============================================================================ */

export function ProcessUploadDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="4.5" y="13.5" width="15" height="6.5" rx="2.25" fill="var(--nk-duotone-fill)" />
      <path d="M12 14.5V4.5M8.5 8L12 4.5L15.5 8" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function ProcessReviewDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="10.75" cy="10.75" r="6.25" fill="var(--nk-duotone-fill)" />
      <path d="M15.5 15.5L20 20" />
      <path d="M8.5 10.75L10.1 12.35L13.25 9" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function ProcessPrepareDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="5" y="4" width="14" height="16.5" rx="2.75" fill="var(--nk-duotone-fill)" />
      <path d="M9 4C9 3.17 9.67 2.5 10.5 2.5H13.5C14.33 2.5 15 3.17 15 4" />
      <path d="M9 12L11 14L15.25 9.75" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function ProcessBiometricDuotoneIcon(props: DuotoneIconProps) {
  return <VisaFingerprintDuotoneIcon {...props} />;
}

export function ProcessIssuedDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="4.5" y="4" width="15" height="16" rx="2.75" fill="var(--nk-duotone-fill)" />
      <path d="M8.5 8.5H15.5" />
      <path d="M8.5 14L10.75 16.25L15.5 11.5" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

/* ============================================================================
   06 — PAYMENT & INCLUSION ICONS (السعر والرسوم)
   ============================================================================ */

export function PaymentEnjazDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.75" fill="var(--nk-duotone-fill)" />
      <path d="M3.5 10H20.5" />
      <path d="M7.5 14.5H12" stroke="var(--nk-duotone-accent)" />
      <circle cx="16.5" cy="14.5" r="1.25" fill="var(--nk-duotone-accent)" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function PaymentFormDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="5" y="3.5" width="14" height="17" rx="2.5" fill="var(--nk-duotone-fill)" />
      <path d="M8.5 8.25H15.5M8.5 12H15.5" />
      <path d="M8.5 15.75H12.5" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function PaymentFingerprintDuotoneIcon(props: DuotoneIconProps) {
  return <VisaFingerprintDuotoneIcon {...props} />;
}

export function PaymentBookingDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="4" y="4.5" width="16" height="15" rx="2.75" fill="var(--nk-duotone-fill)" />
      <path d="M4 9.5H20" />
      <path d="M8.5 14.25L10.75 16.5L15.5 12" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function PaymentInsuranceDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <path
        d="M12 3L19.5 6V11.8C19.5 16.4 16.3 19.8 12 21.2C7.7 19.8 4.5 16.4 4.5 11.8V6L12 3Z"
        fill="var(--nk-duotone-fill)"
      />
      <path d="M12 9V15M9 12H15" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function PaymentTrackingDuotoneIcon(props: DuotoneIconProps) {
  return <VisaTimerDuotoneIcon {...props} />;
}

export function PaymentShieldDuotoneIcon(props: DuotoneIconProps) {
  return <TrustShieldDuotoneIcon {...props} />;
}

/* ============================================================================
   07 — TRAVEL ICONS (السفر والوجهات)
   ============================================================================ */

export function TravelCompassDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" />
      <path
        d="M15.25 8.75L13.5 13.5L8.75 15.25L10.5 10.5L15.25 8.75Z"
        fill="var(--nk-duotone-accent-soft)"
        stroke="var(--nk-duotone-accent)"
      />
    </svg>
  );
}

export function TravelSaudiCrestDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="9" fill="var(--nk-duotone-fill)" stroke="none" />
      <path
        d="M12 4.5V12.5M12 7.5C9.8 5.8 7.5 5.8 5.5 7M12 7.5C14.2 5.8 16.5 5.8 18.5 7M12 9.5C10.2 8.4 8.2 8.5 6.8 9.6M12 9.5C13.8 8.4 15.8 8.5 17.2 9.6"
        stroke="var(--nk-duotone-accent)"
      />
      <path d="M6.5 18.5C9.2 16.8 12.2 15.2 16.8 14.5M17.5 18.5C14.8 16.8 11.8 15.2 7.2 14.5" />
    </svg>
  );
}

export function TravelPlaneDuotoneIcon(props: DuotoneIconProps) {
  return <BenefitAirportDuotoneIcon {...props} />;
}

/* ============================================================================
   08 — NAVIGATION & ACTION ICONS (التنقل داخل الموقع)
   ============================================================================ */

export function NavArrowRtlDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="7.5" cy="12" r="4" fill="var(--nk-duotone-accent-soft)" stroke="none" />
      <path d="M19 12H5M5 12L10.5 6.5M5 12L10.5 17.5" />
    </svg>
  );
}

export function NavChevronRightDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8" fill="var(--nk-duotone-fill)" stroke="none" />
      <path d="M9.5 6.5L15 12L9.5 17.5" />
    </svg>
  );
}

export function NavChevronLeftDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8" fill="var(--nk-duotone-fill)" stroke="none" />
      <path d="M14.5 6.5L9 12L14.5 17.5" />
    </svg>
  );
}

export function NavSearchDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="10.75" cy="10.75" r="6.5" fill="var(--nk-duotone-fill)" />
      <path d="M15.75 15.75L20 20" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function NavWhatsappDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <path
        d="M20 11.5A8 8 0 0 1 8.4 18.6L4 19.75L5.2 15.5A8 8 0 1 1 20 11.5Z"
        fill="var(--nk-duotone-fill)"
      />
      <path d="M9.5 9.25C10.25 11.6 12.4 13.75 14.75 14.5" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function NavPhoneDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <path
        d="M6.5 4.5H9.75L11.25 8.5L9 10C10.1 12.2 11.8 13.9 14 15L15.5 12.75L19.5 14.25V17.5C19.5 18.6 18.6 19.5 17.5 19.5C10.6 19.5 4.5 13.4 4.5 6.5C4.5 5.4 5.4 4.5 6.5 4.5Z"
        fill="var(--nk-duotone-fill)"
      />
      <path d="M14.5 5.25A4.25 4.25 0 0 1 18.75 9.5" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function NavMailDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.75" fill="var(--nk-duotone-fill)" />
      <path d="M4.25 7L12 12.75L19.75 7" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function NavHelpDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" />
      <path d="M9.75 9.25A2.4 2.4 0 0 1 14.35 10.1C14.35 11.75 12 12.25 12 13.75" />
      <circle cx="12" cy="16.75" r="0.75" fill="var(--nk-duotone-accent)" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function NavMenuDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="var(--nk-duotone-fill)" stroke="none" />
      <path d="M5 7.5H19M5 12H19" />
      <path d="M9 16.5H19" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function NavCloseDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" stroke="none" />
      <path d="M7.5 7.5L16.5 16.5M16.5 7.5L7.5 16.5" />
    </svg>
  );
}

export function NavPlusDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <path d="M12 6.5V17.5M6.5 12H17.5" />
    </svg>
  );
}

export function NavMinusDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <path d="M6.5 12H17.5" />
    </svg>
  );
}

export function NavSlidersDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <path d="M4 7.5H20M4 16.5H20" />
      <circle cx="9" cy="7.5" r="2.25" fill="var(--nk-duotone-fill)" stroke="var(--nk-duotone-accent)" />
      <circle cx="15" cy="16.5" r="2.25" fill="var(--nk-duotone-fill)" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function NavRefreshDuotoneIcon(props: DuotoneIconProps) {
  return (
    <svg {...svgProps(props)}>
      <circle cx="12" cy="12" r="8" fill="var(--nk-duotone-fill)" stroke="none" />
      <path d="M19.5 12A7.5 7.5 0 1 1 17.3 6.7" />
      <path d="M19.5 4.5V8.5H15.5" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function NavStarDuotoneIcon({
  filled = true,
  ...props
}: DuotoneIconProps & { filled?: boolean }) {
  return (
    <svg
      {...svgProps(props)}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
    >
      <path d="M12 3.25L14.72 8.76L20.8 9.65L16.4 13.94L17.44 20L12 17.13L6.56 20L7.6 13.94L3.2 9.65L9.28 8.76L12 3.25Z" />
    </svg>
  );
}

export const NASHKA_DUOTONE_ICON_FAMILIES: Record<
  NashkaIconCategory,
  ReadonlyArray<React.ComponentType<DuotoneIconProps>>
> = {
  trust: [
    TrustShieldDuotoneIcon,
    TrustAwardDuotoneIcon,
    TrustVerifiedDuotoneIcon,
    TrustRefundDuotoneIcon,
  ],
  visa: [
    VisaPassportDuotoneIcon,
    VisaValidityDuotoneIcon,
    VisaStayDuotoneIcon,
    VisaEntriesDuotoneIcon,
    VisaTimerDuotoneIcon,
    VisaFingerprintDuotoneIcon,
  ],
  benefits: [
    BenefitMobilityDuotoneIcon,
    BenefitAirportDuotoneIcon,
    BenefitUmrahDuotoneIcon,
    BenefitFamilyDuotoneIcon,
    BenefitNoSponsorDuotoneIcon,
    BenefitNoMahramDuotoneIcon,
    BenefitNoMedicalDuotoneIcon,
  ],
  documents: [
    DocPassportDuotoneIcon,
    DocPhotoDuotoneIcon,
    DocBankDuotoneIcon,
    DocInfoDuotoneIcon,
  ],
  process: [
    ProcessUploadDuotoneIcon,
    ProcessReviewDuotoneIcon,
    ProcessPrepareDuotoneIcon,
    ProcessBiometricDuotoneIcon,
    ProcessIssuedDuotoneIcon,
  ],
  payment: [
    PaymentEnjazDuotoneIcon,
    PaymentFormDuotoneIcon,
    PaymentFingerprintDuotoneIcon,
    PaymentBookingDuotoneIcon,
    PaymentInsuranceDuotoneIcon,
    PaymentTrackingDuotoneIcon,
    PaymentShieldDuotoneIcon,
  ],
  travel: [
    TravelCompassDuotoneIcon,
    TravelSaudiCrestDuotoneIcon,
    TravelPlaneDuotoneIcon,
  ],
  navigation: [
    NavArrowRtlDuotoneIcon,
    NavChevronRightDuotoneIcon,
    NavChevronLeftDuotoneIcon,
    NavSearchDuotoneIcon,
    NavWhatsappDuotoneIcon,
    NavPhoneDuotoneIcon,
    NavMailDuotoneIcon,
    NavHelpDuotoneIcon,
    NavMenuDuotoneIcon,
    NavCloseDuotoneIcon,
    NavPlusDuotoneIcon,
    NavMinusDuotoneIcon,
    NavSlidersDuotoneIcon,
    NavRefreshDuotoneIcon,
    NavStarDuotoneIcon,
  ],
};
