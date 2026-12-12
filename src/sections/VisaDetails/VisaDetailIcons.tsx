import React from 'react';

export type VisaDetailIconId =
  | 'visa-type'
  | 'validity'
  | 'stay-duration'
  | 'entries'
  | 'processing-time'
  | 'biometric';

interface DetailIconProps {
  className?: string;
}

const SVG_BASE_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.65,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
  focusable: 'false' as const,
};

export function PassportDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z" />
      <path d="M13 3v7h7M8 14h8M8 17h5" />
    </svg>
  );
}

export function CalendarClockDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4" />
    </svg>
  );
}

export function ClockDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function RepeatEntriesDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7M3 12h13m-5-5 5 5-5 5" />
    </svg>
  );
}

export function TimerDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <circle cx="12" cy="14" r="8" />
      <path d="M9 2h6m-3 4V2m6 5 2-2m-8 5v4l3 2" />
    </svg>
  );
}

export function FingerprintDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <path d="M2.5 12a9.5 9.5 0 0 1 19 0v2M5.5 16v-4a6.5 6.5 0 0 1 13 0v4c0 1.5-.3 3-1 4.5M8.5 20c.5-1 .5-3 .5-5v-3a3 3 0 0 1 6 0v3.5c0 2.5-.5 5-1.5 6.5M12 12v4c0 2.2-.4 4.3-1.3 6" />
    </svg>
  );
}

export const VISA_DETAIL_ICON_MAP: Record<VisaDetailIconId, React.ComponentType<DetailIconProps>> = {
  'visa-type': PassportDetailIcon,
  validity: CalendarClockDetailIcon,
  'stay-duration': ClockDetailIcon,
  entries: RepeatEntriesDetailIcon,
  'processing-time': TimerDetailIcon,
  biometric: FingerprintDetailIcon,
};
