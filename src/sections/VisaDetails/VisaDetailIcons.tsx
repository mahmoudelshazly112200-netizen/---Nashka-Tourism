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
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
  focusable: 'false' as const,
};

export function PassportDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <rect x="5" y="3" width="14" height="18" rx="2.75" fill="var(--nk-duotone-fill)" />
      <circle cx="12" cy="10.25" r="3" stroke="var(--nk-duotone-accent)" />
      <path d="M12 7.25v6M9 10.25h6M8.5 16.75h7" />
    </svg>
  );
}

export function CalendarClockDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="var(--nk-duotone-fill)" />
      <path d="M8 3.25V6.5M16 3.25V6.5M3.5 9.75h17" />
      <path d="M8.75 14.75 11 17l4.5-4.5" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function ClockDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" />
      <path d="M12 6.5A5.5 5.5 0 0 1 17.5 12" stroke="var(--nk-duotone-accent)" />
      <path d="M12 8.25V12l2.75 1.75" />
    </svg>
  );
}

export function RepeatEntriesDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <path
        d="M12 3.75h5.5A2.5 2.5 0 0 1 20 6.25v11.5a2.5 2.5 0 0 1-2.5 2.5H12"
        fill="var(--nk-duotone-fill)"
      />
      <path d="M4 12h11M11.25 8.25 15 12l-3.75 3.75" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function TimerDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <circle cx="12" cy="13.25" r="7.5" fill="var(--nk-duotone-fill)" />
      <path d="M9.5 3h5M12 3v2.75M17.5 7.75 19 6.25" />
      <path d="M12 9.25v4l2.75 1.75" stroke="var(--nk-duotone-accent)" />
    </svg>
  );
}

export function FingerprintDetailIcon({ className }: DetailIconProps) {
  return (
    <svg {...SVG_BASE_PROPS} className={className}>
      <circle cx="12" cy="12" r="8.5" fill="var(--nk-duotone-fill)" stroke="none" />
      <path d="M4.5 12a7.5 7.5 0 0 1 15 0v1.75" />
      <path d="M7.5 16.5V12a4.5 4.5 0 0 1 9 0v3.5c0 1.5-.4 2.9-1.1 4" />
      <path
        d="M10.25 19.75c.3-1 .4-2.25.4-3.75v-4a1.85 1.85 0 0 1 3.7 0v3.25c0 1.85-.35 3.55-1.1 5"
        stroke="var(--nk-duotone-accent)"
      />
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
