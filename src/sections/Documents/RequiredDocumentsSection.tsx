import React from 'react';
import {
  GENERATED_IMAGES,
  REQUIRED_DOCUMENTS_CARDS,
  REQUIRED_DOCUMENTS_SECTION_CONTENT,
} from '../../constants/content';

const DOC_MEDIA_MAP = {
  passport: {
    src: GENERATED_IMAGES.egyptianPassportCover,
    alt: 'نموذج غلاف جواز السفر المصري',
    width: 460,
    height: 650,
  },
  photo: {
    src: GENERATED_IMAGES.personalPhoto4x6,
    alt: 'نموذج صورة شخصية حديثة بمقاس 4×6 سم',
    width: 440,
    height: 656,
  },
  bank: {
    src: GENERATED_IMAGES.bankStatementSample,
    alt: 'نموذج كشف حساب بنكي لآخر 3 أشهر',
    width: 480,
    height: 650,
  },
} as const;

function renderDocDescription(id: string, description: string) {
  if (id === 'doc-bank') {
    const marker = '70,000 جنيه';
    const idx = description.indexOf(marker);
    if (idx !== -1) {
      const before = description.slice(0, idx);
      const after = description.slice(idx + marker.length);
      return (
        <>
          {before}
          <span className="dm-amount">
            <bdi dir="ltr" className="dm-num">
              70,000
            </bdi>{' '}
            جنيه
          </span>
          {after}
        </>
      );
    }
  }

  return description.split(/(\d+(?:×\d+)?)/g).map((part, idx) =>
    /^\d+(?:×\d+)?$/.test(part) ? (
      <bdi key={`n-${idx}`} dir="ltr" className="dm-num">
        {part}
      </bdi>
    ) : (
      <React.Fragment key={`t-${idx}`}>{part}</React.Fragment>
    )
  );
}

/**
 * Minimal Document Cards — Required Documents Section
 * - Two groups by submission timing (Start of Application: 2 docs | Biometric Appointment: 1 doc)
 * - Desktop/Laptop (1024px+): 3 equal vertical cards in 1 horizontal row with spanning group headers
 * - Tablet (768–1023px): 2 equal vertical cards + 1 centered bank statement card of the same width
 * - Mobile/Small Mobile (<768px): 3 compact horizontal cards (image right, text left)
 */
export function RequiredDocumentsSection() {
  const passportDoc = REQUIRED_DOCUMENTS_CARDS[0];
  const photoDoc = REQUIRED_DOCUMENTS_CARDS[1];
  const bankDoc = REQUIRED_DOCUMENTS_CARDS[2];

  const renderCard = (
    doc: (typeof REQUIRED_DOCUMENTS_CARDS)[number],
    slotClass: string
  ) => {
    const media = DOC_MEDIA_MAP[doc.iconKey];

    return (
      <article key={doc.id} className={`dm-card ${slotClass}`}>
        <div className="dm-media">
          <img
            src={media.src}
            alt={media.alt}
            width={media.width}
            height={media.height}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="dm-img"
          />
        </div>
        <div className="dm-copy">
          <h4 className="dm-doc-title m-0">{doc.title}</h4>
          <p className="dm-doc-desc m-0">
            {renderDocDescription(doc.id, doc.description)}
          </p>
        </div>
      </article>
    );
  };

  return (
    <section
      id="documents"
      dir="rtl"
      aria-labelledby="documents-heading"
      className="dm-section nashka-scroll-target"
    >
      <div className="dm-container">
        <header className="dm-header">
          <h2 id="documents-heading" className="dm-title m-0">
            {REQUIRED_DOCUMENTS_SECTION_CONTENT.title}
          </h2>
          <p className="dm-subtitle m-0">
            {REQUIRED_DOCUMENTS_SECTION_CONTENT.subtitle}
          </p>
        </header>

        <div className="dm-layout" data-testid="documents-stages">
          {/* Group 1 Heading: Start of Application */}
          <h3 className="dm-group-title dm-group-title--start m-0">
            {REQUIRED_DOCUMENTS_SECTION_CONTENT.startStageTitle}
          </h3>

          {renderCard(passportDoc, 'dm-card--passport')}
          {renderCard(photoDoc, 'dm-card--photo')}

          {/* Group 2 Heading: Biometric Appointment */}
          <h3 className="dm-group-title dm-group-title--later m-0">
            {REQUIRED_DOCUMENTS_SECTION_CONTENT.biometricStageTitle}
          </h3>

          {renderCard(bankDoc, 'dm-card--bank')}

          <p className="dm-note m-0">
            {REQUIRED_DOCUMENTS_SECTION_CONTENT.biometricExplanatoryNote}
          </p>
        </div>
      </div>
    </section>
  );
}
