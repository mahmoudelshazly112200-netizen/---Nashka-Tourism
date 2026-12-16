import React from 'react';
import { DocInfoDuotoneIcon } from '../../components/ui/NashkaDuotoneIcons';
import { SectionHeader, SectionWrapper } from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import {
  REQUIRED_DOCUMENTS_CARDS,
  REQUIRED_DOCUMENTS_SECTION_CONTENT,
} from '../../constants/content';
import {
  BankStatementArtwork,
  PassportDocumentArtwork,
  PersonalPhotoArtwork,
} from './DocumentArtworks';
import {
  SignatureCornerOrbit,
  SignatureDossierBridge,
} from '../../components/ui/NashkaSignatureShapes';

const DOC_ARTWORK_MAP = {
  passport: PassportDocumentArtwork,
  photo: PersonalPhotoArtwork,
  bank: BankStatementArtwork,
} as const;

const NUMERIC_TOKEN_REGEX = /(\d+(?:,\d+)*(?:×\d+)?)/g;

function renderWithTabularNumerals(text: string) {
  return text.split(NUMERIC_TOKEN_REGEX).map((part, idx) => {
    if (!part) return null;
    if (/^\d+(?:,\d+)*(?:×\d+)?$/.test(part)) {
      return (
        <bdi
          key={`num-${idx}`}
          dir="ltr"
          className="font-nums font-semibold text-[var(--color-primary-dark)] inline-block [unicode-bidi:isolate]"
        >
          {part}
        </bdi>
      );
    }
    return <React.Fragment key={`txt-${idx}`}>{part}</React.Fragment>;
  });
}

export function RequiredDocumentsSection() {
  const startStageDocs = REQUIRED_DOCUMENTS_CARDS.filter((doc) => !doc.isBiometricOnly);
  const biometricDoc = REQUIRED_DOCUMENTS_CARDS.find((doc) => doc.isBiometricOnly);

  return (
    <SectionWrapper
      id="documents"
      variant="primary"
      surface="subtle"
      layoutPattern="split"
      className="nashka-documents"
      ariaLabelledBy="documents-heading"
    >
      <SectionHeader
        id="documents-heading"
        title={REQUIRED_DOCUMENTS_SECTION_CONTENT.title}
        align="center"
        headingVariant="featured"
        goldRule
        reveal
      />

      {/* Two-Stage Chronological Architectural Dossier: Start Application (7fr) + Biometric Appointment (5fr) */}
      <NashkaReveal delay={0.04}>
        <div
          dir="rtl"
          data-testid="documents-stages"
          className="docs-stages"
        >
          {/* Stage 1: Required Upon Application Start */}
          <article className="doc-stage doc-stage--start">
            <header className="doc-stage__head">
              <span className="doc-stage__bar" aria-hidden="true" />
              <h3 className="doc-stage__title">
                {REQUIRED_DOCUMENTS_SECTION_CONTENT.startStageTitle}
              </h3>
            </header>

            <ul className="doc-stage__grid">
              {startStageDocs.map(({ id, title, description, iconKey }) => {
                const Artwork = DOC_ARTWORK_MAP[iconKey];

                return (
                  <li key={id} className="doc-specimen">
                    <div className="doc-specimen__plinth">
                      <Artwork className="doc-specimen__svg" />
                    </div>

                    <div className="doc-specimen__copy">
                      <h4 className="doc-specimen__title">{title}</h4>
                      <p className="doc-specimen__desc">
                        {renderWithTabularNumerals(description)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </article>

          <SignatureDossierBridge className="docs-stages__bridge" />

          {/* Stage 2: Required Later at Biometric Appointment */}
          {biometricDoc && (
            <article className="doc-stage doc-stage--biometric">
              <SignatureCornerOrbit className="doc-stage__orbit" />
              <header className="doc-stage__head">
                <span className="doc-stage__bar doc-stage__bar--gold" aria-hidden="true" />
                <h3 className="doc-stage__title">
                  {REQUIRED_DOCUMENTS_SECTION_CONTENT.biometricStageTitle}
                </h3>
              </header>

              <div className="doc-stage__biometric-body">
                <div className="doc-specimen doc-specimen--bank">
                  <div className="doc-specimen__plinth doc-specimen__plinth--bank">
                    <BankStatementArtwork className="doc-specimen__svg doc-specimen__svg--bank" />
                  </div>

                  <div className="doc-specimen__copy">
                    <h4 className="doc-specimen__title">
                      {renderWithTabularNumerals(biometricDoc.title)}
                    </h4>
                    <p className="doc-specimen__desc">
                      {renderWithTabularNumerals(biometricDoc.description)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="doc-stage__note">
                <DocInfoDuotoneIcon
                  aria-hidden="true"
                  className="doc-stage__note-icon"
                />
                <p className="doc-stage__note-text">
                  {REQUIRED_DOCUMENTS_SECTION_CONTENT.biometricExplanatoryNote}
                </p>
              </div>
            </article>
          )}
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
