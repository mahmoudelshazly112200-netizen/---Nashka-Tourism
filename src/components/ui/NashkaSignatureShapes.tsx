import React, { useId } from 'react';

/**
 * NASHKA SIGNATURE SHAPES (01 & 06 Visual Journey)
 * Travel-inspired architectural arcs, flight trajectories, waypoint rings,
 * and editorial quotation accents. Strictly CSS-token driven (hex-free).
 */

interface BackdropProps {
  variant?: 'hero' | 'card' | 'cta';
  className?: string;
}

export function SignatureFlightArcBackdrop({
  variant = 'card',
  className = '',
}: BackdropProps) {
  const uid = useId().replace(/:/g, '');
  const arcGradId = `nkFlightArcGrad-${variant}-${uid}`;

  if (variant === 'hero') {
    return (
      <svg
        viewBox="0 0 1200 540"
        fill="none"
        aria-hidden="true"
        focusable="false"
        preserveAspectRatio="xMidYMid slice"
        className={`nk-sig-arc nk-sig-arc--hero ${className}`.trim()}
      >
        <defs>
          <linearGradient id={arcGradId} x1="80" y1="420" x2="1080" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--nk-shape-arc-gold)" stopOpacity="0.45" />
            <stop offset="50%" stopColor="var(--nk-shape-arc-stroke)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--nk-shape-arc-gold)" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <path
          d="M-40 440C220 260 560 150 1080 120"
          stroke={`url(#${arcGradId})`}
          strokeWidth="1.5"
          strokeDasharray="6 8"
          strokeLinecap="round"
        />
        <path
          d="M120 490C380 350 720 270 1160 260"
          stroke="var(--nk-shape-arc-stroke)"
          strokeOpacity="0.1"
          strokeWidth="1"
        />
        <circle cx="290" cy="268" r="3.5" fill="var(--nk-shape-arc-gold)" fillOpacity="0.45" />
        <circle cx="290" cy="268" r="9" stroke="var(--nk-shape-arc-gold)" strokeOpacity="0.22" strokeWidth="1" />
        <circle cx="820" cy="144" r="3" fill="var(--nk-shape-arc-stroke)" fillOpacity="0.28" />
      </svg>
    );
  }

  if (variant === 'cta') {
    return (
      <svg
        viewBox="0 0 800 320"
        fill="none"
        aria-hidden="true"
        focusable="false"
        preserveAspectRatio="xMidYMid slice"
        className={`nk-sig-arc nk-sig-arc--cta ${className}`.trim()}
      >
        <defs>
          <linearGradient id={arcGradId} x1="40" y1="280" x2="760" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--color-gold-star)" stopOpacity="0.42" />
            <stop offset="55%" stopColor="var(--color-gold-star)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--color-white)" stopOpacity="0.06" />
          </linearGradient>
        </defs>
        <path
          d="M24 274C196 154 440 82 776 62"
          stroke={`url(#${arcGradId})`}
          strokeWidth="1.5"
          strokeDasharray="5 7"
          strokeLinecap="round"
        />
        <path
          d="M-20 304C220 218 520 184 820 198"
          stroke="var(--color-gold-star)"
          strokeOpacity="0.14"
          strokeWidth="1"
        />
        <circle cx="218" cy="176" r="4" fill="var(--color-gold-star)" fillOpacity="0.55" />
        <circle cx="218" cy="176" r="11" stroke="var(--color-gold-star)" strokeOpacity="0.24" strokeWidth="1" />
        <circle cx="614" cy="82" r="3" fill="var(--color-gold-star)" fillOpacity="0.4" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
      className={`nk-sig-arc nk-sig-arc--card ${className}`.trim()}
    >
      <defs>
        <linearGradient id={arcGradId} x1="10" y1="190" x2="340" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--color-gold-star)" stopOpacity="0.34" />
          <stop offset="100%" stopColor="var(--color-gold-star)" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <path
        d="M12 186C96 106 206 54 344 38"
        stroke={`url(#${arcGradId})`}
        strokeWidth="1.4"
        strokeDasharray="4 6"
        strokeLinecap="round"
      />
      <circle cx="94" cy="126" r="3" fill="var(--color-gold-star)" fillOpacity="0.48" />
      <circle cx="268" cy="52" r="2.5" fill="var(--color-gold-star)" fillOpacity="0.35" />
    </svg>
  );
}

export function SignatureCornerOrbit({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`nk-sig-orbit ${className}`.trim()}
    >
      <circle
        cx="24"
        cy="24"
        r="46"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="1.15"
        strokeDasharray="4 5"
      />
      <circle
        cx="24"
        cy="24"
        r="74"
        stroke="var(--nk-shape-arc-gold)"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      <circle cx="62" cy="50" r="2.5" fill="var(--nk-shape-arc-gold)" fillOpacity="0.55" />
    </svg>
  );
}

export function SignatureDossierBridge({ className = '' }: { className?: string }) {
  return (
    <div className={`nk-sig-bridge ${className}`.trim()} aria-hidden="true">
      <span className="nk-sig-bridge__node" />
      <span className="nk-sig-bridge__line" />
      <span className="nk-sig-bridge__plane">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" fill="var(--nk-duotone-accent-soft)" stroke="none" />
          <path d="M16 12H8M8 12L11.5 8.5M8 12L11.5 15.5" />
        </svg>
      </span>
      <span className="nk-sig-bridge__line nk-sig-bridge__line--gold" />
      <span className="nk-sig-bridge__node nk-sig-bridge__node--gold" />
    </div>
  );
}

export function SignatureQuoteMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`nk-sig-quote ${className}`.trim()}
    >
      <path
        d="M11 6.5C8.2 7.5 6.5 9.8 6.5 13H10.5V19H4.5V13.2C4.5 8.4 7.1 5.2 11 4V6.5ZM22.5 6.5C19.7 7.5 18 9.8 18 13H22V19H16V13.2C16 8.4 18.6 5.2 22.5 4V6.5Z"
        fill="var(--nk-duotone-fill)"
        stroke="var(--nk-duotone-accent)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SignatureWaypointDivider({
  tone = 'light',
  className = '',
}: {
  tone?: 'light' | 'subtle';
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`nk-sig-waypoint nk-sig-waypoint--${tone} ${className}`.trim()}
    >
      <span className="nk-sig-waypoint__rail" />
      <span className="nk-sig-waypoint__badge">
        <span className="nk-sig-waypoint__dot" />
      </span>
      <span className="nk-sig-waypoint__rail" />
    </div>
  );
}
