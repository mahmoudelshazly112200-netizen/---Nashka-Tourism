import React, { useId } from 'react';

export type BenefitIconKey =
  | 'mobility'
  | 'airport'
  | 'umrah'
  | 'no-medical'
  | 'no-sponsor'
  | 'no-mahram'
  | 'all-ages'
  | 'family-relatives'
  | 'medical-insurance';

interface BenefitIconProps {
  className?: string;
}

/**
 * Shared Nashka Medallion Subtle Orbital Backdrop inside each 80x80 icon canvas.
 * Reinforces architectural consistency across all 6 benefit emblems.
 */
function NashkaIconOrbit({ accentX = 63, accentY = 17 }: { accentX?: number; accentY?: number }) {
  return (
    <g aria-hidden="true">
      <circle
        cx="40"
        cy="40"
        r="32"
        stroke="#DCE8F8"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <circle
        cx="40"
        cy="40"
        r="24.5"
        fill="#F4F8FC"
        className="transition-colors duration-300 group-hover:fill-[#EDF4FE]"
      />
      {/* Delicate 4-Point Nashka Gold Star */}
      <path
        d={`M${accentX} ${accentY - 4}L${accentX + 1.2} ${accentY - 1.2}L${accentX + 4} ${accentY}L${accentX + 1.2} ${accentY + 1.2}L${accentX} ${accentY + 4}L${accentX - 1.2} ${accentY + 1.2}L${accentX - 4} ${accentY}L${accentX - 1.2} ${accentY - 1.2}Z`}
        fill="#C9A13B"
        className="transition-transform duration-300 group-hover:scale-110"
      />
    </g>
  );
}

/**
 * 1. حرية التنقل — Detailed Saudi Arabia Map Silhouette + Golden Flight Arc + Precision Pin
 */
export function MobilityRouteIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const mapRoyalId = `nashkaMapRoyal-${uid}`;
  const pinGoldId = `nashkaPinGold-${uid}`;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={mapRoyalId} x1="16" y1="22" x2="62" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E25A8" />
          <stop offset="100%" stopColor="#10145F" />
        </linearGradient>
        <linearGradient id={pinGoldId} x1="34" y1="12" x2="48" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      <NashkaIconOrbit accentX={64} accentY={20} />

      {/* Map Silhouette */}
      <g className="origin-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
        <path
          d="M20.5 31L26 25L31.5 27.5L36.5 23L43 26.5L47 23L54 30L57 36L64 41L63 47.5L57 52.5L52 59L43.5 59.5L37.5 62.5L32 57.5L27.5 50L21 44.5L16.5 37L20.5 31Z"
          fill={`url(#${mapRoyalId})`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Internal Regional Contour & Route Arc */}
        <path
          d="M25.5 35C32.5 31 40 31.5 48 36.5C52 39 55 42.5 57.5 46"
          stroke="#C5E5FF"
          strokeOpacity="0.65"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="3 3"
        />
        <circle cx="25" cy="35.5" r="2.2" fill="#F2C96B" />
        <circle cx="57" cy="46" r="2.2" fill="#F2C96B" />
      </g>

      {/* Expanding Signal Halo on Hover */}
      <circle
        cx="41"
        cy="39.5"
        r="6.5"
        stroke="#C9A13B"
        strokeWidth="1.6"
        opacity="0"
        className="origin-[41px_39.5px] transition-all duration-300 group-hover:opacity-75 group-hover:scale-150"
      />

      {/* Sovereign Golden Pin */}
      <g className="origin-[41px_38px] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <path
          d="M41 14C34.9 14 30 18.9 30 25C30 32.4 38.8 40.7 40.1 41.9C40.6 42.4 41.4 42.4 41.9 41.9C43.2 40.7 52 32.4 52 25C52 18.9 47.1 14 41 14Z"
          fill={`url(#${pinGoldId})`}
          stroke="#FFFFFF"
          strokeWidth="1.8"
        />
        <circle cx="41" cy="24.6" r="4.4" fill="#10145F" stroke="#FFFFFF" strokeWidth="1.4" />
        <circle cx="41" cy="24.6" r="1.6" fill="#F2C96B" />
      </g>
    </svg>
  );
}

/**
 * 2. المطارات الدولية — Ascending Jetliner over Sovereign Airport Horizon Arc & Runway Guide
 */
export function AirportEntryExitIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const planeRoyalId = `airportRoyal-${uid}`;
  const runwayGoldId = `airportGold-${uid}`;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={planeRoyalId} x1="20" y1="20" x2="60" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#232B9F" />
          <stop offset="100%" stopColor="#10145F" />
        </linearGradient>
        <linearGradient id={runwayGoldId} x1="18" y1="54" x2="62" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C9A13B" />
          <stop offset="50%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      <NashkaIconOrbit accentX={19} accentY={21} />

      {/* Golden International Horizon & Flight Trajectory */}
      <path
        d="M17.5 53.5C23.5 48.2 31.4 45.8 40 45.8C48.6 45.8 56.5 48.2 62.5 53.5"
        stroke={`url(#${runwayGoldId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M22 59.5H58"
        stroke="#DCE8F8"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M31 59.5H49"
        stroke="#C9A13B"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="4 4"
      />

      {/* Ascending Jetliner Silhouette */}
      <g className="origin-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:translate-x-0.5 group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <path
          d="M57.8 23.2C59.4 23.2 60.5 24.4 59.8 25.9C58.8 28.2 55.6 31.2 51.4 33.4L44.2 37.2L40.5 49.4C40.2 50.4 39.1 50.9 38.2 50.4L36.2 49.4C35.5 49 35.2 48.2 35.4 47.4L37.4 39.2L30.2 42.4L27.6 46.2C27.1 46.9 26.1 47.1 25.4 46.7L24.1 46C23.4 45.6 23.1 44.8 23.4 44L25.1 39.5L21 37.6C20.2 37.2 19.9 36.2 20.4 35.4L21.3 34.1C21.8 33.4 22.8 33.2 23.6 33.5L28 35.4L33.2 31.4L25.4 26.8C24.6 26.3 24.4 25.3 25 24.5L26.2 22.9C26.7 22.2 27.6 22 28.4 22.3L41 27.6L48.4 24.4C51.6 23 55.2 23.2 57.8 23.2Z"
          fill={`url(#${planeRoyalId})`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="51.2" cy="27.2" r="1.5" fill="#F2C96B" />
        <circle cx="46.4" cy="29.4" r="1.4" fill="#F2C96B" />
      </g>
    </svg>
  );
}

/**
 * 2. أداء العمرة — Architectural Isometric Kaaba + Hatim Marble Arc + Golden Kiswah Calligraphy
 */
export function KaabaUmrahIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const kaabaGoldId = `nashkaKaabaGold-${uid}`;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={kaabaGoldId} x1="18" y1="28" x2="62" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="50%" stopColor="#C9A13B" />
          <stop offset="100%" stopColor="#E6B94D" />
        </linearGradient>
      </defs>

      <NashkaIconOrbit accentX={18} accentY={20} />

      {/* Subtle Courtyard Marble & Hatim Semicircle */}
      <ellipse
        cx="40"
        cy="61.5"
        rx="22"
        ry="4.5"
        fill="#DCE8F8"
        className="transition-colors duration-300 group-hover:fill-[#F6E3B4]"
      />
      <path
        d="M17.5 55.5C17.5 59.8 25 63.2 35 63.5"
        stroke="#C9A13B"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Kaaba Isometric Structure */}
      <g className="origin-bottom transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5 group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        {/* Top Roof with Subtle Parapet Rim */}
        <path d="M40 16L61 24.2L40 32.4L19 24.2L40 16Z" fill="#232B9F" stroke="#F2C96B" strokeWidth="1" />
        {/* Right Illuminated Wall */}
        <path d="M40 32.4L61 24.2V53.5L40 61.5V32.4Z" fill="#161A8D" />
        {/* Left Shadowed Wall */}
        <path d="M19 24.2L40 32.4V61.5L19 53.5V24.2Z" fill="#0D114A" />

        {/* Golden Kiswah Calligraphic Band */}
        <path d="M19 29.8L40 38L61 29.8V35L40 43.2L19 35V29.8Z" fill={`url(#${kaabaGoldId})`} />
        <path
          d="M23 31.6L36 36.6M44 36.6L57 31.6"
          stroke="#FFF7DE"
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity="0.9"
        />

        {/* Golden Multazam Door */}
        <path
          d="M46 45.2L52.2 42.8V56.8L46 59.2V45.2Z"
          fill={`url(#${kaabaGoldId})`}
          stroke="#FFF7DE"
          strokeWidth="0.9"
        />

        {/* Kiswah Ornamental Medallions */}
        <circle cx="26" cy="43" r="1.8" fill="#F2C96B" />
        <circle cx="33" cy="45.8" r="1.8" fill="#F2C96B" />
        <circle cx="56.5" cy="41.2" r="1.6" fill="#F2C96B" />
        <path d="M25.5 51L33.5 54" stroke="#C5E5FF" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * 3. بدون فحوصات — Precision Dual-Tone Stethoscope + Pulse Wave + Chamfered Gold Prohibition Slash
 */
export function NoMedicalCheckIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const slashGoldId = `nashkaSlashGold-${uid}`;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={slashGoldId} x1="20" y1="60" x2="60" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C9A13B" />
          <stop offset="100%" stopColor="#F2C96B" />
        </linearGradient>
      </defs>

      <NashkaIconOrbit accentX={63} accentY={58} />

      {/* Subtle EKG Pulse Line Backdrop */}
      <path
        d="M17 41H24L27.5 34L32 47L36 38L39.5 41H45"
        stroke="#C5E5FF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Precision Stethoscope */}
      <g className="origin-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-rotate-6 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <path
          d="M24.5 19V30.5C24.5 38.2 30.8 44.5 38.5 44.5C46.2 44.5 52.5 38.2 52.5 30.5V19"
          stroke="#161A8D"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle cx="24.5" cy="18.2" r="3.2" fill="#10145F" stroke="#C9A13B" strokeWidth="1.2" />
        <circle cx="52.5" cy="18.2" r="3.2" fill="#10145F" stroke="#C9A13B" strokeWidth="1.2" />

        <path
          d="M38.5 44.5V52.2C38.5 57.2 42.6 61.2 47.5 61.2C52.4 61.2 56.5 57.2 56.5 52.2V44"
          stroke="#161A8D"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle cx="56.5" cy="40.5" r="6.2" fill="#161A8D" stroke="#FFFFFF" strokeWidth="1.4" />
        <circle cx="56.5" cy="40.5" r="2.6" fill="#F2C96B" />
      </g>

      {/* Crisp White-Haloed Gold Slash */}
      <g className="origin-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-hover:rotate-3 motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <path d="M19.5 60.5L60.5 19.5" stroke="#FFFFFF" strokeWidth="8.2" strokeLinecap="round" />
        <path d="M19.5 60.5L60.5 19.5" stroke={`url(#${slashGoldId})`} strokeWidth="4.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * 4. بدون كفيل — Sovereign Traveler Silhouette with Passport Crest + Clean Gold Prohibition Slash
 */
export function NoSponsorIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const personRoyalId = `nashkaPersonRoyal-${uid}`;
  const slashGold2Id = `nashkaSlashGold2-${uid}`;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={personRoyalId} x1="22" y1="18" x2="58" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#232B9F" />
          <stop offset="100%" stopColor="#10145F" />
        </linearGradient>
        <linearGradient id={slashGold2Id} x1="20" y1="60" x2="60" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C9A13B" />
          <stop offset="100%" stopColor="#F2C96B" />
        </linearGradient>
      </defs>

      <NashkaIconOrbit accentX={62} accentY={58} />

      {/* Traveler Silhouette */}
      <g className="origin-bottom transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <circle
          cx="40"
          cy="26.5"
          r="9.2"
          fill={`url(#${personRoyalId})`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        <path
          d="M21.5 59.5C21.5 48.2 29.4 40.8 40 40.8C50.6 40.8 58.5 48.2 58.5 59.5C58.5 61.6 56.8 63.2 54.7 63.2H25.3C23.2 63.2 21.5 61.6 21.5 59.5Z"
          fill={`url(#${personRoyalId})`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        {/* Subtle Gold Lapel Accent */}
        <path
          d="M35.5 43.2L40 48.5L44.5 43.2"
          stroke="#F2C96B"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Crisp White-Haloed Gold Slash */}
      <g className="origin-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 group-hover:-rotate-3 motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <path d="M19.5 60.5L60.5 19.5" stroke="#FFFFFF" strokeWidth="8.2" strokeLinecap="round" />
        <path d="M19.5 60.5L60.5 19.5" stroke={`url(#${slashGold2Id})`} strokeWidth="4.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * 5. بدون محرم — Refined Hijab Traveler Portrait with Gold-Trimmed Drapery & Nashka Aura
 */
export function NoMahramIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const hijabRoyalId = `nashkaHijabRoyal-${uid}`;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={hijabRoyalId} x1="22" y1="15" x2="58" y2="63" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E25A8" />
          <stop offset="100%" stopColor="#0E1257" />
        </linearGradient>
      </defs>

      <NashkaIconOrbit accentX={63} accentY={21} />

      {/* Interactive Golden Aura Ring */}
      <circle
        cx="40"
        cy="40"
        r="27"
        stroke="#C9A13B"
        strokeWidth="1.5"
        strokeDasharray="5 5"
        opacity="0"
        className="origin-center transition-all duration-500 group-hover:opacity-75 group-hover:rotate-45"
      />

      <g className="origin-bottom transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        {/* Flowing Hijab Drapery */}
        <path
          d="M40 15.5C29.4 15.5 22.2 23.6 21.6 35.2L19.5 59.5C25.2 63.2 32.2 65 40 65C47.8 65 54.8 63.2 60.5 59.5L58.4 35.2C57.8 23.6 50.6 15.5 40 15.5Z"
          fill={`url(#${hijabRoyalId})`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Delicate Inner Gold Headband Accent */}
        <path
          d="M29.2 28C32.2 24.4 36 22.8 40 22.8C44 22.8 47.8 24.4 50.8 28"
          stroke="#F2C96B"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Crisp Facial Opening */}
        <path
          d="M40 24.2C34 24.2 30 29 30 35.8C30 42.9 34.3 48.2 40 48.2C45.7 48.2 50 42.9 50 35.8C50 29 46 24.2 40 24.2Z"
          fill="#FFFFFF"
          stroke="#C9A13B"
          strokeWidth="1.8"
        />

        {/* Drapery Architectural Fold Lines */}
        <path
          d="M27.5 49.5C32 54.2 38.5 56.5 48.5 57"
          stroke="#C5E5FF"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M31.5 58.2C36 59.8 41.2 60 46.8 59"
          stroke="#F2C96B"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/**
 * 6. جميع الأعمار — Three-Generation Traveler Group with Nashka Gold Collar Crest & Horizon Arc
 */
export function AllAgesIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const leadRoyalId = `nashkaLeadRoyal-${uid}`;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={leadRoyalId} x1="28" y1="20" x2="52" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E25A8" />
          <stop offset="100%" stopColor="#10145F" />
        </linearGradient>
      </defs>

      <NashkaIconOrbit accentX={18} accentY={21} />

      {/* Ground Horizon Highlight */}
      <ellipse cx="40" cy="63" rx="24.5" ry="3.4" fill="#DCE8F8" />

      {/* Left Youth Figure */}
      <g className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-1.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <circle cx="22.5" cy="30.5" r="6" fill="#2A36BF" stroke="#FFFFFF" strokeWidth="1.4" />
        <path
          d="M12.5 57.5C12.5 49.2 16.6 43.8 22.5 43.8C28.4 43.8 32.5 49.2 32.5 57.5H12.5Z"
          fill="#2A36BF"
          stroke="#FFFFFF"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </g>

      {/* Right Adult Figure */}
      <g className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <circle cx="57.5" cy="30.5" r="6" fill="#2A36BF" stroke="#FFFFFF" strokeWidth="1.4" />
        <path
          d="M47.5 57.5C47.5 49.2 51.6 43.8 57.5 43.8C63.4 43.8 67.5 49.2 67.5 57.5H47.5Z"
          fill="#2A36BF"
          stroke="#FFFFFF"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </g>

      {/* Center Lead Figure */}
      <g className="origin-bottom transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1.5 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <circle cx="40" cy="24.5" r="7.8" fill={`url(#${leadRoyalId})`} stroke="#FFFFFF" strokeWidth="2.2" />
        <path
          d="M25.8 60.5C25.8 49.2 31.8 41.8 40 41.8C48.2 41.8 54.2 49.2 54.2 60.5H25.8Z"
          fill={`url(#${leadRoyalId})`}
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M35 43.5L40 48.6L45 43.5"
          stroke="#F2C96B"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="40" cy="53" r="1.5" fill="#F2C96B" />
      </g>
    </svg>
  );
}

/**
 * 7. إضافة الأقارب — Two Connected First-Degree Family Figures + Gold Link Crest
 */
export function FamilyRelativesIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const familyRoyalId = `nashkaFamilyRoyal-${uid}`;
  const familyGoldId = `nashkaFamilyGold-${uid}`;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={familyRoyalId} x1="20" y1="20" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E25A8" />
          <stop offset="100%" stopColor="#10145F" />
        </linearGradient>
        <linearGradient id={familyGoldId} x1="32" y1="16" x2="48" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      <NashkaIconOrbit accentX={63} accentY={20} />

      {/* Ground Highlight */}
      <ellipse cx="40" cy="62.5" rx="23" ry="3.4" fill="#DCE8F8" />

      {/* Left Primary Applicant */}
      <g className="origin-bottom transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <circle cx="29" cy="28.5" r="7.2" fill={`url(#${familyRoyalId})`} stroke="#FFFFFF" strokeWidth="1.8" />
        <path
          d="M16.5 59C16.5 49.4 21.8 43 29 43C36.2 43 41.5 49.4 41.5 59H16.5Z"
          fill={`url(#${familyRoyalId})`}
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </g>

      {/* Right First-Degree Relative */}
      <g className="origin-bottom transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <circle cx="51" cy="30.5" r="6.6" fill="#2A36BF" stroke="#FFFFFF" strokeWidth="1.8" />
        <path
          d="M39.5 59C39.5 50 44.3 44.2 51 44.2C57.7 44.2 62.5 50 62.5 59H39.5Z"
          fill="#2A36BF"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </g>

      {/* Gold Family Plus / Link Crest */}
      <g className="origin-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
        <circle cx="40" cy="21" r="6.8" fill={`url(#${familyGoldId})`} stroke="#FFFFFF" strokeWidth="1.6" />
        <path d="M40 18.2V23.8M37.2 21H42.8" stroke="#10145F" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * 8. تأمين طبي — Sovereign Royal Blue Protection Shield + Gold Rim & Crisp Medical Cross
 */
export function MedicalInsuranceIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const shieldRoyalId = `nashkaShieldRoyal-${uid}`;
  const shieldGoldId = `nashkaShieldGold-${uid}`;

  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={shieldRoyalId} x1="22" y1="16" x2="58" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E25A8" />
          <stop offset="100%" stopColor="#10145F" />
        </linearGradient>
        <linearGradient id={shieldGoldId} x1="28" y1="22" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      <NashkaIconOrbit accentX={18} accentY={58} />

      <g className="origin-center transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        {/* Sovereign Shield Body */}
        <path
          d="M40 16L60 23.2V39.2C60 51.6 51.2 60.2 40 64C28.8 60.2 20 51.6 20 39.2V23.2L40 16Z"
          fill={`url(#${shieldRoyalId})`}
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Delicate Inner Gold Rim */}
        <path
          d="M40 20.2L55.6 25.8V39C55.6 48.8 48.6 55.8 40 59.1C31.4 55.8 24.4 48.8 24.4 39V25.8L40 20.2Z"
          stroke="#F2C96B"
          strokeWidth="1.4"
          strokeOpacity="0.85"
          strokeLinejoin="round"
        />

        {/* Crisp Gold-Framed Medical Cross */}
        <path
          d="M36.8 30.5H43.2V36.3H49V42.7H43.2V48.5H36.8V42.7H31V36.3H36.8V30.5Z"
          fill={`url(#${shieldGoldId})`}
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export const BENEFIT_ICON_MAP: Record<BenefitIconKey, React.FC<BenefitIconProps>> = {
  mobility: MobilityRouteIcon,
  airport: AirportEntryExitIcon,
  umrah: KaabaUmrahIcon,
  'no-medical': NoMedicalCheckIcon,
  'no-sponsor': NoSponsorIcon,
  'no-mahram': NoMahramIcon,
  'all-ages': AllAgesIcon,
  'family-relatives': FamilyRelativesIcon,
  'medical-insurance': MedicalInsuranceIcon,
};
