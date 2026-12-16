import React, { useId, useState } from 'react';
import { GENERATED_IMAGES } from '../../constants/content';

interface ArtworkProps {
  className?: string;
}

/**
 * 1. Egyptian Passport Cover Specimen
 * Displays the dark emerald-green Egyptian biometric passport cover inside an architectural studio plinth.
 */
export function PassportDocumentArtwork({ className = '' }: ArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const haloId = `nkDocPassHalo-${uid}`;
  const [imgError, setImgError] = useState(false);

  return (
    <div className={`nk-doc-media nk-doc-media--passport ${className}`.trim()}>
      <svg
        viewBox="0 0 180 124"
        fill="none"
        aria-hidden="true"
        className="nk-doc-media__backdrop"
      >
        <defs>
          <linearGradient id={haloId} x1="36" y1="10" x2="144" y2="114" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C9A13B" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#2E2F7F" stopOpacity="0.16" />
          </linearGradient>
        </defs>
        <circle
          cx="90"
          cy="62"
          r="52"
          stroke={`url(#${haloId})`}
          strokeWidth="1.2"
          strokeDasharray="4 5"
        />
      </svg>

      <div className="nk-doc-media__frame nk-doc-media__frame--passport nk-doc-lift">
        {!imgError ? (
          <img
            src={GENERATED_IMAGES.egyptianPassportCover}
            alt="نموذج غلاف جواز السفر المصري"
            width={460}
            height={650}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="nk-doc-media__img"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="nk-doc-media__fallback" aria-hidden="true">
            <span>جواز سفر</span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 2. Official 4x6 Studio Personal Photo Specimen
 * Displays a crisp 4x6 portrait photograph framed with subtle studio border & corner crop marks.
 */
export function PersonalPhotoArtwork({ className = '' }: ArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const cornerGradId = `nkDocPhotoCorner-${uid}`;
  const [imgError, setImgError] = useState(false);

  return (
    <div className={`nk-doc-media nk-doc-media--photo ${className}`.trim()}>
      <svg
        viewBox="0 0 180 124"
        fill="none"
        aria-hidden="true"
        className="nk-doc-media__backdrop"
      >
        <defs>
          <linearGradient id={cornerGradId} x1="40" y1="12" x2="140" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F2C96B" />
            <stop offset="100%" stopColor="#C9A13B" />
          </linearGradient>
        </defs>
        <circle
          cx="90"
          cy="62"
          r="52"
          stroke={`url(#${cornerGradId})`}
          strokeOpacity="0.26"
          strokeWidth="1.2"
          strokeDasharray="4 5"
        />
        <path d="M40 16V108" stroke="#C9A13B" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="3 3" />
        <path d="M37 16H43M37 108H43" stroke="#C9A13B" strokeWidth="1.35" strokeLinecap="round" />
      </svg>

      <div className="nk-doc-media__frame nk-doc-media__frame--photo nk-doc-lift">
        {!imgError ? (
          <img
            src={GENERATED_IMAGES.personalPhoto4x6}
            alt="نموذج صورة شخصية حديثة بمقاس 4×6 سم"
            width={440}
            height={656}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="nk-doc-media__img"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="nk-doc-media__fallback" aria-hidden="true">
            <span>4×6</span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 3. Three-Month Bank Statement Specimen
 * Displays a crisp sample bank statement template inside the exact existing biometric plinth geometry.
 */
export function BankStatementArtwork({ className = '' }: ArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const arcGradId = `nkDocBankArc-${uid}`;
  const [imgError, setImgError] = useState(false);

  return (
    <div className={`nk-doc-media nk-doc-media--bank ${className}`.trim()}>
      <svg
        viewBox="0 0 240 120"
        fill="none"
        aria-hidden="true"
        className="nk-doc-media__backdrop"
      >
        <defs>
          <linearGradient id={arcGradId} x1="36" y1="10" x2="204" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C9A13B" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#2E2F7F" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <path
          d="M28 64C28 28 58 10 120 10C182 10 212 28 212 64"
          stroke={`url(#${arcGradId})`}
          strokeWidth="1.25"
          strokeDasharray="4 5"
        />
        <rect x="64" y="14" width="96" height="94" rx="5" fill="#ECEEF8" stroke="#C6CBEB" strokeWidth="1.1" />
        <rect x="80" y="10" width="96" height="94" rx="5" fill="#FBF7EC" stroke="#E8D6A4" strokeWidth="1.1" />
      </svg>

      <div className="nk-doc-media__frame nk-doc-media__frame--bank nk-doc-lift">
        {!imgError ? (
          <img
            src={GENERATED_IMAGES.bankStatementSample}
            alt="نموذج كشف حساب بنكي لآخر 3 أشهر"
            width={480}
            height={650}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="nk-doc-media__img"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="nk-doc-media__fallback" aria-hidden="true">
            <span>كشف حساب</span>
          </div>
        )}
      </div>
    </div>
  );
}
