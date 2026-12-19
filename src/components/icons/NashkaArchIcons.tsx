import React, { useId } from 'react';

export type NashkaArchIconVariant = 'light' | 'dark' | 'bare';

export interface NashkaArchIconProps {
  className?: string;
  size?: number;
  variant?: NashkaArchIconVariant;
  ariaLabel?: string;
}

/**
 * NASHKA SOVEREIGN EMBLEM ICON SYSTEM
 * Clean, modern, sculpted solid-duotone emblems on a 36×36 optical canvas.
 * Zero cluttered nested borders — bold geometric silhouettes paired with
 * warm satin-gold focal planes for instant recognition from 24px to 64px.
 */

interface EmblemSvgProps {
  variant?: NashkaArchIconVariant;
  className?: string;
  size?: number;
  ariaLabel?: string;
  children: React.ReactNode;
}

function EmblemSvg({
  variant = 'light',
  className,
  size,
  ariaLabel,
  children,
}: EmblemSvgProps) {
  const variantClass = variant ? `nk-emblem--${variant}` : '';
  const classes = ['nk-emblem', variantClass, className].filter(Boolean).join(' ');

  return (
    <svg
      viewBox="0 0 36 36"
      width={size}
      height={size}
      fill="none"
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      focusable="false"
      className={classes}
    >
      {children}
    </svg>
  );
}

/** Retained for compatibility with external callers needing a generic vessel wrapper */
export function NashkaArchVessel({
  variant,
  children,
  className,
  size,
  ariaLabel,
}: EmblemSvgProps & { uid?: string }) {
  return (
    <EmblemSvg variant={variant} className={className} size={size} ariaLabel={ariaLabel}>
      {children}
    </EmblemSvg>
  );
}

/** Official licensing charter with raised satin-gold verified seal */
export function LicensedCrestIcon(props: NashkaArchIconProps) {
  const uid = useId().replace(/:/g, '');
  const docGrad = `nkLicDoc-${uid}`;
  const goldGrad = `nkLicGold-${uid}`;

  return (
    <EmblemSvg {...props}>
      <defs>
        <linearGradient id={docGrad} x1="7" y1="5" x2="26" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--nk-emb-primary-start, #3C3E9A)" />
          <stop offset="100%" stopColor="var(--nk-emb-primary-end, #1E1F5E)" />
        </linearGradient>
        <linearGradient id={goldGrad} x1="20" y1="19" x2="31" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--nk-emb-gold-start, #E7C468)" />
          <stop offset="100%" stopColor="var(--nk-emb-gold-end, #B88F2B)" />
        </linearGradient>
      </defs>

      {/* Solid sculpted charter document */}
      <rect x="6.5" y="5" width="19" height="24.5" rx="4.2" fill={`url(#${docGrad})`} />

      {/* Crisp internal text lines */}
      <rect x="11" y="11" width="10" height="2.6" rx="1.3" fill="var(--nk-emb-cutout, #FFFFFF)" />
      <rect
        x="11"
        y="16.2"
        width="7.2"
        height="2.4"
        rx="1.2"
        fill="var(--nk-emb-gold-start, #E7C468)"
      />
      <rect
        x="11"
        y="21.2"
        width="5"
        height="2.2"
        rx="1.1"
        fill="var(--nk-emb-cutout, #FFFFFF)"
        fillOpacity="0.6"
      />

      {/* Embossed verified seal medallion */}
      <circle
        cx="24.5"
        cy="25"
        r="7.4"
        fill={`url(#${goldGrad})`}
        stroke="var(--nk-emb-ring, #FFFFFF)"
        strokeWidth="2.2"
      />
      <path
        d="M21.4 25.1L23.5 27.2L27.7 22.9"
        stroke="var(--nk-emb-check-on-gold, #1B1C54)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </EmblemSvg>
  );
}

/** Faceted royal polar star framed by a precision ring — clear symbol of mastery */
export function ExpertiseCrestIcon(props: NashkaArchIconProps) {
  const uid = useId().replace(/:/g, '');
  const primaryGrad = `nkExpPri-${uid}`;
  const goldGrad = `nkExpGold-${uid}`;

  return (
    <EmblemSvg {...props}>
      <defs>
        <linearGradient id={primaryGrad} x1="6" y1="6" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--nk-emb-primary-start, #3C3E9A)" />
          <stop offset="100%" stopColor="var(--nk-emb-primary-end, #1E1F5E)" />
        </linearGradient>
        <linearGradient id={goldGrad} x1="12" y1="8" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--nk-emb-gold-start, #F0D27D)" />
          <stop offset="100%" stopColor="var(--nk-emb-gold-end, #B88F2B)" />
        </linearGradient>
      </defs>

      {/* Soft precision circular halo */}
      <circle cx="18" cy="18" r="13.5" fill="var(--nk-emb-halo, rgba(46, 47, 127, 0.09))" />
      <circle
        cx="18"
        cy="18"
        r="12.5"
        stroke={`url(#${primaryGrad})`}
        strokeWidth="2"
        strokeOpacity="0.88"
      />

      {/* Sculpted 4-point faceted star */}
      <path
        d="M18 7.6L21 15L28.4 18L21 21L18 28.4L15 21L7.6 18L15 15L18 7.6Z"
        fill={`url(#${primaryGrad})`}
      />
      {/* Warm gold upper-right lit facet for crisp dimensional craft */}
      <path
        d="M18 7.6L21 15L28.4 18L18 18Z"
        fill={`url(#${goldGrad})`}
      />
      <path
        d="M18 28.4L15 21L7.6 18L18 18Z"
        fill={`url(#${goldGrad})`}
        fillOpacity="0.86"
      />

      {/* Crisp luminous core dot */}
      <circle cx="18" cy="18" r="2.35" fill="var(--nk-emb-ring, #FFFFFF)" />
    </EmblemSvg>
  );
}

/** Iconic sculpted sovereign guarantee shield with bold centered check */
export function IssuanceCrestIcon(props: NashkaArchIconProps) {
  const uid = useId().replace(/:/g, '');
  const shieldGrad = `nkIssSh-${uid}`;

  return (
    <EmblemSvg {...props}>
      <defs>
        <linearGradient id={shieldGrad} x1="7" y1="4" x2="29" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--nk-emb-shield-start, #F5DA8E)" />
          <stop offset="100%" stopColor="var(--nk-emb-shield-end, #C2962E)" />
        </linearGradient>
      </defs>

      {/* Solid confident shield silhouette */}
      <path
        d="M18 4.2L29.5 8.8V17.4C29.5 24.4 24.7 29.6 18 32C11.3 29.6 6.5 24.4 6.5 17.4V8.8L18 4.2Z"
        fill={`url(#${shieldGrad})`}
      />
      {/* Subtle vertical split-light facet for sculptural luxury */}
      <path
        d="M18 4.2L29.5 8.8V17.4C29.5 24.4 24.7 29.6 18 32V4.2Z"
        fill="#FFFFFF"
        fillOpacity="0.16"
      />
      {/* Bold unmistakable checkmark */}
      <path
        d="M12.6 18.2L16.3 21.9L23.7 14.3"
        stroke="var(--nk-emb-shield-check, #1B1C54)"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </EmblemSvg>
  );
}

/** Bold continuous return-guarantee arc embracing a sculpted satin-gold coin */
export function RefundCrestIcon(props: NashkaArchIconProps) {
  const uid = useId().replace(/:/g, '');
  const primaryGrad = `nkRefPri-${uid}`;
  const goldGrad = `nkRefGold-${uid}`;

  return (
    <EmblemSvg {...props}>
      <defs>
        <linearGradient id={primaryGrad} x1="5" y1="5" x2="31" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--nk-emb-primary-start, #3C3E9A)" />
          <stop offset="100%" stopColor="var(--nk-emb-primary-end, #1E1F5E)" />
        </linearGradient>
        <linearGradient id={goldGrad} x1="12" y1="12" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--nk-emb-gold-start, #F0D27D)" />
          <stop offset="100%" stopColor="var(--nk-emb-gold-end, #B88F2B)" />
        </linearGradient>
      </defs>

      {/* Bold continuous guarantee arc */}
      <path
        d="M7.2 15.8A11.3 11.3 0 1 1 9.6 25.6"
        stroke={`url(#${primaryGrad})`}
        strokeWidth="2.9"
        strokeLinecap="round"
      />
      {/* Clean integrated directional arrowhead */}
      <path
        d="M4.2 13.6L7.3 16.9L10.8 13.8"
        stroke={`url(#${primaryGrad})`}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Sculpted gold protected value disc */}
      <circle cx="18.2" cy="18" r="6.8" fill={`url(#${goldGrad})`} />
      <path
        d="M15.6 18L17.4 19.8L21.1 16.2"
        stroke="var(--nk-emb-check-on-gold, #1B1C54)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </EmblemSvg>
  );
}

export const NASHKA_ARCH_ICON_REGISTRY = {
  shieldCheck: LicensedCrestIcon,
  award: ExpertiseCrestIcon,
  badgeCheck: IssuanceCrestIcon,
  rotateCcw: RefundCrestIcon,
} as const;

export type NashkaArchIconKey = keyof typeof NASHKA_ARCH_ICON_REGISTRY;
