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
 * 1. تنقّل بحرية بكل مدن المملكة — Architectural Kingdom Silhouette, Gold Trajectory Arc & Pin Crest
 */
export function MobilityRouteIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const mapFillId = `bMapFill-${uid}`;
  const pinGoldId = `bPinGold-${uid}`;

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={mapFillId} x1="12" y1="18" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2F3FA" />
          <stop offset="100%" stopColor="#E2E5F5" />
        </linearGradient>
        <linearGradient id={pinGoldId} x1="25" y1="10" x2="39" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      {/* Architectural Horizon Halo */}
      <circle
        cx="32"
        cy="34"
        r="24"
        stroke="#C9A13B"
        strokeOpacity="0.32"
        strokeWidth="1.25"
        strokeDasharray="3.5 3.5"
      />

      {/* Saudi Kingdom Architectural Silhouette */}
      <g className="nk-bicon-float">
        <path
          d="M15 26.5L20 21L25 23L29.5 19L35 22L38.5 19L45 25L47.5 30L53.5 34.5L52.5 40.5L47 45L43 50.5L35.5 51L30 53.5L25 49L21 43L15.5 38L11.5 31.5L15 26.5Z"
          fill={`url(#${mapFillId})`}
          stroke="#2E2F7F"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Inter-City Route Trajectory */}
        <path
          d="M19.5 31C25 27.2 31.5 27.6 38.5 31.8C41.8 33.8 44.5 36.8 46.5 39.8"
          stroke="#C9A13B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="2.5 3.5"
        />
        <circle cx="19" cy="31.5" r="2.3" fill="#2E2F7F" stroke="#FFFFFF" strokeWidth="1.2" />
        <circle cx="46.5" cy="40" r="2.3" fill="#C9A13B" stroke="#FFFFFF" strokeWidth="1.2" />
      </g>

      {/* Sovereign Gold Waypoint Pin */}
      <g className="nk-bicon-lift">
        <path
          d="M32 10.5C27.1 10.5 23.2 14.4 23.2 19.3C23.2 25.3 30.2 31.8 31.3 32.8C31.7 33.2 32.3 33.2 32.7 32.8C33.8 31.8 40.8 25.3 40.8 19.3C40.8 14.4 36.9 10.5 32 10.5Z"
          fill={`url(#${pinGoldId})`}
          stroke="#1B1C54"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="19" r="3.2" fill="#1B1C54" />
        <circle cx="32" cy="19" r="1.2" fill="#F2C96B" />
      </g>
    </svg>
  );
}

/**
 * 2. ادخل وغادر عبر أي مطار دولي — Ascending Jetliner over Dual International Runway Horizon
 */
export function AirportEntryExitIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const jetNavyId = `bJetNavy-${uid}`;
  const arcGoldId = `bArcGold-${uid}`;

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={jetNavyId} x1="16" y1="14" x2="50" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E2F7F" />
          <stop offset="100%" stopColor="#1B1C54" />
        </linearGradient>
        <linearGradient id={arcGoldId} x1="12" y1="45" x2="52" y2="45" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C9A13B" />
          <stop offset="50%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      {/* International Horizon Arc & Runway Guide */}
      <path
        d="M12 45.5C17.8 40.8 24.6 38.6 32 38.6C39.4 38.6 46.2 40.8 52 45.5"
        stroke={`url(#${arcGoldId})`}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M16 51.5H48" stroke="#DFE5EC" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M24 51.5H40" stroke="#C9A13B" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3.5 3.5" />

      {/* Ascending Jetliner Silhouette */}
      <g className="nk-bicon-lift">
        <path
          d="M47.6 16.5C49.2 16.5 50.2 17.6 49.5 19.1C48.6 21.1 45.8 23.6 42.1 25.5L36 28.8L32.8 39.2C32.5 40 31.6 40.4 30.9 40L29.1 39.1C28.5 38.8 28.2 38.1 28.4 37.4L30.1 30.5L23.9 33.2L21.7 36.4C21.3 37 20.4 37.2 19.8 36.8L18.7 36.2C18.1 35.8 17.9 35.1 18.2 34.5L19.6 30.8L16.2 29.2C15.5 28.9 15.3 28 15.7 27.4L16.5 26.2C16.9 25.6 17.8 25.4 18.4 25.7L22.1 27.3L26.6 23.9L20 20C19.3 19.6 19.1 18.7 19.6 18L20.7 16.6C21.1 16 21.9 15.9 22.6 16.2L33.2 20.6L39.6 17.7C42.3 16.5 45.4 16.5 47.6 16.5Z"
          fill={`url(#${jetNavyId})`}
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="42" cy="19.9" r="1.2" fill="#F2C96B" />
        <circle cx="38" cy="21.7" r="1.1" fill="#F2C96B" />
      </g>
    </svg>
  );
}

/**
 * 3. أدِّ العمرة بتأشيرتك السياحية — Architectural Isometric Kaaba, Golden Kiswah Band & Hatim Arc
 */
export function KaabaUmrahIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const kiswahGoldId = `bKiswahGold-${uid}`;

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={kiswahGoldId} x1="14" y1="22" x2="50" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="50%" stopColor="#C9A13B" />
          <stop offset="100%" stopColor="#E6B94D" />
        </linearGradient>
      </defs>

      {/* Marble Courtyard & Hatim Arc */}
      <ellipse cx="32" cy="51.5" rx="18.5" ry="3.8" fill="#F2F3FA" />
      <path
        d="M13 46.5C13 50.2 19.5 53 27.8 53.3"
        stroke="#C9A13B"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Isometric Kaaba Structure */}
      <g className="nk-bicon-lift">
        <path d="M32 11.5L50 18.5L32 25.5L14 18.5L32 11.5Z" fill="#2E2F7F" stroke="#F2C96B" strokeWidth="1.2" />
        <path d="M32 25.5L50 18.5V44L32 51V25.5Z" fill="#232466" />
        <path d="M14 18.5L32 25.5V51L14 44V18.5Z" fill="#1B1C54" />

        {/* Golden Kiswah Calligraphic Belt */}
        <path d="M14 23.2L32 30.2L50 23.2V27.6L32 34.6L14 27.6V23.2Z" fill={`url(#${kiswahGoldId})`} />
        <path
          d="M18 24.8L28.5 29M35.5 29L46 24.8"
          stroke="#FFF8E6"
          strokeWidth="1.15"
          strokeLinecap="round"
        />

        {/* Golden Multazam Door */}
        <path
          d="M37 36.4L42.5 34.2V46.6L37 48.8V36.4Z"
          fill={`url(#${kiswahGoldId})`}
          stroke="#FFF8E6"
          strokeWidth="0.9"
        />

        {/* Kiswah Medallions */}
        <circle cx="20.5" cy="34.5" r="1.4" fill="#F2C96B" />
        <circle cx="26.2" cy="36.8" r="1.4" fill="#F2C96B" />
      </g>
    </svg>
  );
}

/**
 * 4. زُر أهلك وأقاربك بالمملكة — Hospitable Arch Framing Connected Family Silhouettes + Gold Bond
 */
export function FamilyRelativesIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const primaryPersonId = `bFamPrimary-${uid}`;
  const goldBondId = `bFamGold-${uid}`;

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={primaryPersonId} x1="16" y1="20" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E2F7F" />
          <stop offset="100%" stopColor="#1B1C54" />
        </linearGradient>
        <linearGradient id={goldBondId} x1="26" y1="13" x2="38" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2C96B" />
          <stop offset="100%" stopColor="#C9A13B" />
        </linearGradient>
      </defs>

      {/* Architectural Hospitality Canopy */}
      <path
        d="M11.5 28L32 13L52.5 28"
        stroke="#C9A13B"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx="32" cy="52" rx="19" ry="3" fill="#F2F3FA" />

      {/* Left Family Member */}
      <g className="nk-bicon-float">
        <circle cx="23" cy="28" r="5.6" fill={`url(#${primaryPersonId})`} stroke="#FFFFFF" strokeWidth="1.5" />
        <path
          d="M13 50C13 42.2 17.2 37.2 23 37.2C28.8 37.2 33 42.2 33 50H13Z"
          fill={`url(#${primaryPersonId})`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>

      {/* Right Family Member */}
      <g className="nk-bicon-float">
        <circle cx="41" cy="29.5" r="5.2" fill="#2E2F7F" stroke="#FFFFFF" strokeWidth="1.5" />
        <path
          d="M31.5 50C31.5 42.8 35.5 38.2 41 38.2C46.5 38.2 50.5 42.8 50.5 50H31.5Z"
          fill="#2E2F7F"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>

      {/* Gold Hospitality Crest */}
      <g className="nk-bicon-lift">
        <circle cx="32" cy="22" r="5.6" fill={`url(#${goldBondId})`} stroke="#FFFFFF" strokeWidth="1.5" />
        <path d="M32 19.6V24.4M29.6 22H34.4" stroke="#1B1C54" strokeWidth="1.9" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * 5. سافر دون الحاجة لكفيل — Independent Traveler Silhouette with Clean Gold Clearance Slash
 */
export function NoSponsorIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const sponsorRoyalId = `bNoSponsorRoyal-${uid}`;
  const sponsorGoldId = `bNoSponsorGold-${uid}`;

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={sponsorRoyalId} x1="18" y1="16" x2="46" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E2F7F" />
          <stop offset="100%" stopColor="#1B1C54" />
        </linearGradient>
        <linearGradient id={sponsorGoldId} x1="15" y1="49" x2="49" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C9A13B" />
          <stop offset="100%" stopColor="#F2C96B" />
        </linearGradient>
      </defs>

      <circle cx="32" cy="32" r="22" fill="#F2F3FA" />

      {/* Host/Sponsor Document Seal */}
      <g className="nk-bicon-float">
        <circle cx="32" cy="23" r="6.8" fill={`url(#${sponsorRoyalId})`} stroke="#FFFFFF" strokeWidth="1.4" />
        <path
          d="M18.5 48.5C18.5 39.8 24.3 34.2 32 34.2C39.7 34.2 45.5 39.8 45.5 48.5C45.5 50.1 44.2 51.4 42.6 51.4H21.4C19.8 51.4 18.5 50.1 18.5 48.5Z"
          fill={`url(#${sponsorRoyalId})`}
          stroke="#FFFFFF"
          strokeWidth="1.4"
        />
        <path d="M28.5 36.2L32 40.4L35.5 36.2" stroke="#F2C96B" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* White-Haloed Gold Clearance Bar */}
      <g className="nk-bicon-lift">
        <path d="M15.5 48.5L48.5 15.5" stroke="#FFFFFF" strokeWidth="6.8" strokeLinecap="round" />
        <path d="M15.5 48.5L48.5 15.5" stroke={`url(#${sponsorGoldId})`} strokeWidth="3.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * 6. سافري دون اشتراط محرم — Refined Hijab Traveler Silhouette with Gold-Trimmed Drapery & Star Crest
 */
export function NoMahramIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const hijabNavyId = `bHijabNavy-${uid}`;

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={hijabNavyId} x1="18" y1="12" x2="46" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2E2F7F" />
          <stop offset="100%" stopColor="#1B1C54" />
        </linearGradient>
      </defs>

      <circle
        cx="32"
        cy="32"
        r="22"
        stroke="#C9A13B"
        strokeOpacity="0.35"
        strokeWidth="1.4"
        strokeDasharray="4 4"
      />

      <g className="nk-bicon-lift">
        {/* Flowing Hijab Drapery */}
        <path
          d="M32 12.5C23.5 12.5 17.8 19 17.3 28.2L15.6 48.5C20.2 51.5 25.8 53 32 53C38.2 53 43.8 51.5 48.4 48.5L46.7 28.2C46.2 19 40.5 12.5 32 12.5Z"
          fill={`url(#${hijabNavyId})`}
          stroke="#FFFFFF"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />

        {/* Gold Headband Trim */}
        <path
          d="M23.5 22.5C25.8 19.6 28.8 18.2 32 18.2C35.2 18.2 38.2 19.6 40.5 22.5"
          stroke="#F2C96B"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Facial Frame */}
        <path
          d="M32 19.4C27.2 19.4 24 23.2 24 28.6C24 34.4 27.4 38.6 32 38.6C36.6 38.6 40 34.4 40 28.6C40 23.2 36.8 19.4 32 19.4Z"
          fill="#FFFFFF"
          stroke="#C9A13B"
          strokeWidth="1.6"
        />

        {/* Architectural Drapery Gold Fold */}
        <path
          d="M22.5 41.5C26.5 45 31.8 46.8 39.5 47.2"
          stroke="#F2C96B"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>

      {/* Independence Gold Star Accent */}
      <path
        d="M50 13.5L51 16L53.5 17L51 18L50 20.5L49 18L46.5 17L49 16Z"
        fill="#C9A13B"
      />
    </svg>
  );
}

/**
 * 7. قدّم طلبك دون كشف طبي — Precision Stethoscope + Gold Clearance Slash
 */
export function NoMedicalCheckIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  const uid = useId().replace(/:/g, '');
  const medGoldId = `bMedGold-${uid}`;

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={medGoldId} x1="15" y1="49" x2="49" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C9A13B" />
          <stop offset="100%" stopColor="#F2C96B" />
        </linearGradient>
      </defs>

      <circle cx="32" cy="32" r="22" fill="#F2F3FA" />

      {/* Precision Stethoscope */}
      <g className="nk-bicon-float">
        <path
          d="M19.5 16V24.8C19.5 31 24.5 36 30.7 36C36.9 36 41.9 31 41.9 24.8V16"
          stroke="#2E2F7F"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="19.5" cy="15.2" r="2.6" fill="#1B1C54" stroke="#C9A13B" strokeWidth="1.2" />
        <circle cx="41.9" cy="15.2" r="2.6" fill="#1B1C54" stroke="#C9A13B" strokeWidth="1.2" />

        <path
          d="M30.7 36V42.2C30.7 46.2 34 49.4 38 49.4C42 49.4 45.2 46.2 45.2 42.2V35.5"
          stroke="#2E2F7F"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="45.2" cy="32.5" r="5" fill="#1B1C54" stroke="#FFFFFF" strokeWidth="1.4" />
        <circle cx="45.2" cy="32.5" r="2" fill="#F2C96B" />
      </g>

      {/* White-Haloed Gold Clearance Bar */}
      <g className="nk-bicon-lift">
        <path d="M15.5 48.5L48.5 15.5" stroke="#FFFFFF" strokeWidth="6.8" strokeLinecap="round" />
        <path d="M15.5 48.5L48.5 15.5" stroke={`url(#${medGoldId})`} strokeWidth="3.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * Legacy type-compatible exports preserved cleanly in unified brand palette
 */
export function AllAgesIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <circle cx="32" cy="21" r="6" fill="#1B1C54" />
      <path d="M21 48C21 40 25.5 34.5 32 34.5C38.5 34.5 43 40 43 48H21Z" fill="#1B1C54" />
      <path d="M28 36L32 40L36 36" stroke="#C9A13B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function MedicalInsuranceIcon({ className = 'w-14 h-14' }: BenefitIconProps) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <path
        d="M32 13L48 18.8V31.6C48 41.6 41 48.6 32 51.6C23 48.6 16 41.6 16 31.6V18.8L32 13Z"
        fill="#1B1C54"
        stroke="#C9A13B"
        strokeWidth="1.8"
      />
      <path d="M29.5 24.5H34.5V29.5H39.5V34.5H34.5V39.5H29.5V34.5H24.5V29.5H29.5V24.5Z" fill="#F2C96B" />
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
