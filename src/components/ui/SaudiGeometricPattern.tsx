import React from 'react';

interface SaudiGeometricPatternProps {
  idSuffix: string;
  className?: string;
  opacity?: number;
  strokeColor?: string;
}

/**
 * Subtle Najdi / Saudi architectural geometric diamond-star lattice watermark.
 * Scoped with a deterministic idSuffix to avoid SVG <pattern> ID collisions.
 */
export function SaudiGeometricPattern({
  idSuffix,
  className = '',
  opacity = 0.035,
  strokeColor = 'currentColor',
}: SaudiGeometricPatternProps) {
  const patternId = `nashka-najdi-lattice-${idSuffix}`;

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ opacity }}
      width="100%"
      height="100%"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id={patternId}
          width="64"
          height="64"
          patternUnits="userSpaceOnUse"
        >
          {/* Outer Najdi triangular fret border */}
          <path
            d="M32 4 L60 32 L32 60 L4 32 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="1"
          />
          {/* Inner interlocking diamond */}
          <path
            d="M32 14 L50 32 L32 50 L14 32 Z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.85"
          />
          {/* Corner triangular motifs */}
          <path
            d="M0 16 L16 0 M48 0 L64 16 M64 48 L48 64 M16 64 L0 48"
            fill="none"
            stroke={strokeColor}
            strokeWidth="0.85"
          />
          {/* Center architectural star */}
          <circle cx="32" cy="32" r="3" fill="none" stroke={strokeColor} strokeWidth="0.9" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
