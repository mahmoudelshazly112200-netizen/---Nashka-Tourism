import React, { useId } from 'react';

interface StepIconProps {
  className?: string;
}

/**
 * 01. إرسال المستندات — Crisp Passport & Portrait Sheets Ascending Smoothly
 */
export function SendDocsStepIcon({ className = '' }: StepIconProps) {
  const uid = useId().replace(/:/g, '');
  const royalId = `nkStep1Royal-${uid}`;
  const goldId = `nkStep1Gold-${uid}`;

  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={royalId} x1="11" y1="14" x2="34" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E2F7F" />
          <stop offset="100%" stopColor="#1B1C54" />
        </linearGradient>
        <linearGradient id={goldId} x1="25" y1="10" x2="38" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      {/* Secondary Portrait Document */}
      <rect
        x="19"
        y="12"
        width="17"
        height="22"
        rx="3"
        fill="#F2F3FA"
        stroke="#C6CBEB"
        strokeWidth="1.4"
      />
      <circle cx="27.5" cy="19.5" r="3" fill="#2E2F7F" fillOpacity="0.25" />

      {/* Primary Passport Cover */}
      <rect
        x="11"
        y="16"
        width="18"
        height="24"
        rx="3.2"
        fill={`url(#${royalId})`}
        stroke="#1B1C54"
        strokeWidth="1.3"
      />
      <circle cx="20" cy="26.5" r="4.2" stroke="#F2C96B" strokeWidth="1.35" />
      <ellipse cx="20" cy="26.5" rx="1.9" ry="4.2" stroke="#F2C96B" strokeWidth="1.1" />
      <line x1="16" y1="34.5" x2="24" y2="34.5" stroke="#F2C96B" strokeWidth="1.5" strokeLinecap="round" />

      {/* Gold Upload Crest */}
      <circle cx="33.5" cy="14.5" r="6.5" fill={`url(#${goldId})`} stroke="#FFFFFF" strokeWidth="1.4" />
      <path
        d="M33.5 17.5V11.8M31 14.1L33.5 11.5L36 14.1"
        stroke="#1B1C54"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * 02. مراجعة الملف — Document Verification Loupe & Gold Approval Tick
 */
export function ReviewFileStepIcon({ className = '' }: StepIconProps) {
  const uid = useId().replace(/:/g, '');
  const sheetId = `nkStep2Sheet-${uid}`;
  const goldId = `nkStep2Gold-${uid}`;

  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={sheetId} x1="10" y1="9" x2="32" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F2F3FA" />
        </linearGradient>
        <linearGradient id={goldId} x1="23" y1="20" x2="38" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      {/* Dossier Page */}
      <rect
        x="10.5"
        y="9"
        width="23"
        height="29"
        rx="3.5"
        fill={`url(#${sheetId})`}
        stroke="#2E2F7F"
        strokeWidth="1.6"
      />
      <line x1="15" y1="15.5" x2="28" y2="15.5" stroke="#2E2F7F" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="15" y1="21" x2="24" y2="21" stroke="#C6CBEB" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="15" y1="26.5" x2="21" y2="26.5" stroke="#C6CBEB" strokeWidth="1.7" strokeLinecap="round" />

      {/* Precision Verification Lens */}
      <circle cx="29.5" cy="28" r="8.5" fill="#FFFFFF" stroke="#2E2F7F" strokeWidth="2" />
      <circle cx="29.5" cy="28" r="5.8" fill="#FBF7EC" />
      <path
        d="M26.8 28.1L28.7 30L32.4 26.1"
        stroke={`url(#${goldId})`}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M35.8 34.3L39.5 38" stroke="#1B1C54" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 03. تجهيز الطلب — Enjaz File, Flight Bookings & Medical Protection Shield
 */
export function PrepareAppStepIcon({ className = '' }: StepIconProps) {
  const uid = useId().replace(/:/g, '');
  const royalId = `nkStep3Royal-${uid}`;
  const goldId = `nkStep3Gold-${uid}`;

  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={royalId} x1="10" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E2F7F" />
          <stop offset="100%" stopColor="#1B1C54" />
        </linearGradient>
        <linearGradient id={goldId} x1="25" y1="21" x2="39" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      {/* Digital Application Form Frame */}
      <rect
        x="10"
        y="10"
        width="25"
        height="28"
        rx="3.5"
        fill="#FFFFFF"
        stroke="#2E2F7F"
        strokeWidth="1.6"
      />
      <path d="M10 14C10 11.79 11.79 10 14 10H31C33.21 10 35 11.79 35 14V17.5H10V14Z" fill={`url(#${royalId})`} />
      <line x1="14.5" y1="13.8" x2="23" y2="13.8" stroke="#F2C96B" strokeWidth="1.6" strokeLinecap="round" />

      {/* Travel Booking Bars */}
      <line x1="14.5" y1="23" x2="27" y2="23" stroke="#2E2F7F" strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="14.5" y1="28.5" x2="23" y2="28.5" stroke="#C9A13B" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="14.5" y1="33.5" x2="21" y2="33.5" stroke="#C6CBEB" strokeWidth="1.6" strokeLinecap="round" />

      {/* Medical Insurance & Coverage Shield */}
      <path
        d="M32.5 21L39.5 23.6V29.5C39.5 34.2 36.4 37.6 32.5 39C28.6 37.6 25.5 34.2 25.5 29.5V23.6L32.5 21Z"
        fill={`url(#${royalId})`}
        stroke="#FFFFFF"
        strokeWidth="1.4"
      />
      <path
        d="M32.5 26.8V32.4M29.7 29.6H35.3"
        stroke={`url(#${goldId})`}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 04. حجز موعد البصمة — Precision Appointment Calendar & Biometric Fingerprint Crest
 */
export function BiometricBookingStepIcon({ className = '' }: StepIconProps) {
  const uid = useId().replace(/:/g, '');
  const royalId = `nkStep4Royal-${uid}`;
  const goldId = `nkStep4Gold-${uid}`;

  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={royalId} x1="9" y1="11" x2="34" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E2F7F" />
          <stop offset="100%" stopColor="#1B1C54" />
        </linearGradient>
        <linearGradient id={goldId} x1="25" y1="22" x2="39" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      {/* Appointment Calendar Base */}
      <rect
        x="9.5"
        y="12.5"
        width="25"
        height="24"
        rx="3.5"
        fill="#FFFFFF"
        stroke="#2E2F7F"
        strokeWidth="1.6"
      />
      <path
        d="M9.5 16C9.5 14.07 11.07 12.5 13 12.5H31C32.93 12.5 34.5 14.07 34.5 16V19.5H9.5V16Z"
        fill={`url(#${royalId})`}
      />
      <line x1="16" y1="10" x2="16" y2="14.5" stroke="#C9A13B" strokeWidth="2" strokeLinecap="round" />
      <line x1="28" y1="10" x2="28" y2="14.5" stroke="#C9A13B" strokeWidth="2" strokeLinecap="round" />
      <circle cx="15.5" cy="25" r="1.4" fill="#C6CBEB" />
      <circle cx="21" cy="25" r="1.4" fill="#C9A13B" />
      <circle cx="15.5" cy="30.5" r="1.4" fill="#C6CBEB" />

      {/* Biometric Fingerprint Crest */}
      <circle cx="32" cy="30.5" r="8.5" fill={`url(#${royalId})`} stroke="#FFFFFF" strokeWidth="1.5" />
      <path
        d="M28.2 31.2C28.2 28.6 29.9 26.8 32 26.8C34.1 26.8 35.8 28.6 35.8 31.2"
        stroke={`url(#${goldId})`}
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <path
        d="M30.1 33.4V30.9C30.1 29.7 31 28.9 32 28.9C33 28.9 33.9 29.7 33.9 30.9V32.4"
        stroke="#F2C96B"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <line x1="32" y1="31.3" x2="32" y2="34.6" stroke="#FFFFFF" strokeWidth="1.45" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 05. استلام التأشيرة — Issued Passport & Sovereign Gold Star Stamp
 */
export function ReceiveVisaStepIcon({ className = '' }: StepIconProps) {
  const uid = useId().replace(/:/g, '');
  const royalId = `nkStep5Royal-${uid}`;
  const goldId = `nkStep5Gold-${uid}`;

  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={royalId} x1="11" y1="11" x2="37" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E2F7F" />
          <stop offset="100%" stopColor="#1B1C54" />
        </linearGradient>
        <linearGradient id={goldId} x1="22" y1="20" x2="39" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      {/* Open Passport Visa Spread */}
      <rect
        x="10.5"
        y="11"
        width="25"
        height="26"
        rx="3.5"
        fill="#FFFFFF"
        stroke="#2E2F7F"
        strokeWidth="1.65"
      />
      <path d="M10.5 14.5C10.5 12.57 12.07 11 14 11H16.5V37H14C12.07 37 10.5 35.43 10.5 33.5V14.5Z" fill={`url(#${royalId})`} />
      <line x1="20" y1="17.5" x2="31" y2="17.5" stroke="#2E2F7F" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="20" y1="22" x2="27" y2="22" stroke="#C6CBEB" strokeWidth="1.6" strokeLinecap="round" />

      {/* Sovereign Gold Approval Seal */}
      <circle cx="31.5" cy="30.5" r="8.5" fill={`url(#${goldId})`} stroke="#FFFFFF" strokeWidth="1.5" />
      <circle cx="31.5" cy="30.5" r="6" stroke="#1B1C54" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 2" />
      <path
        d="M28.5 30.6L30.6 32.7L34.7 28.4"
        stroke="#1B1C54"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Issuing Celebration Spark */}
      <path d="M35.5 10L36.3 12.1L38.4 12.9L36.3 13.7L35.5 15.8L34.7 13.7L32.6 12.9L34.7 12.1Z" fill="#C9A13B" />
    </svg>
  );
}

export const STEP_ARTWORK_MAP = [
  SendDocsStepIcon,
  ReviewFileStepIcon,
  PrepareAppStepIcon,
  BiometricBookingStepIcon,
  ReceiveVisaStepIcon,
] as const;
