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

const documentStyles = `
#documents .nd-flow{display:grid;gap:16px;max-width:1080px;margin:clamp(22px,3vw,34px) auto 0;color:#242958;font-family:var(--font-arabic,'Cairo'),sans-serif}
#documents .nd-stage{min-width:0;border-radius:22px;padding:clamp(16px,2.3vw,28px);background:#fff;display:flex;flex-direction:column}
#documents .nd-heading{margin:0;display:flex;align-items:center;gap:12px;font-size:clamp(18px,1.7vw,22px);font-weight:800;line-height:1.6}
#documents .nd-heading:after{content:'';flex:1;height:1px;background:#e4e7f0}
#documents .nd-number{display:grid;place-items:center;height:36px;width:36px;border-radius:12px;background:#eef2fa;color:#2e2f7f;font-size:15px;font-weight:700}
#documents .nd-later .nd-number{background:#faf4e6;color:#85641e}
#documents .nd-list{list-style:none;padding:0;margin:12px 0 0;display:grid;flex:1;align-items:stretch}
#documents .nd-entry{display:flex;align-items:center;gap:clamp(10px,2vw,20px);padding:15px 0;min-width:0}
#documents .nd-entry+.nd-entry{border-top:1px solid #edf0f6}
#documents .nd-art{width:clamp(62px,20vw,104px);aspect-ratio:1;flex:none;display:grid;place-items:center}
#documents .nd-art{position:relative;isolation:isolate}
#documents .nd-art .nd-image,#documents .nd-art .nk-doc-media__frame{position:absolute!important;inset:0!important;display:grid!important;place-items:center;width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;transform:none!important;animation:none!important;overflow:visible!important}
#documents .nd-art svg,#documents .nd-art *:before,#documents .nd-art *:after{display:none!important}
#documents .nd-art img{position:absolute!important;inset:0!important;object-fit:contain!important;width:100%!important;height:100%!important;transform:none!important;border-radius:0!important;filter:drop-shadow(0 3px 4px #17235315)}
#documents .nd-text{min-width:0;text-wrap:balance}
#documents .nd-text h4{margin:0;font-size:clamp(16px,1.45vw,19px);font-weight:800;line-height:1.6;color:#262e64}
#documents .nd-text p{margin:4px 0 0;font-size:clamp(14px,1.18vw,16px);line-height:1.75;color:#505d73;font-weight:500}
#documents .nd-note{display:flex;align-items:center;justify-content:center;gap:8px;background:#fbf8f0;color:#66522a;border-radius:12px;padding:10px 12px;margin:2px 0 0;font-size:14px;font-weight:600;line-height:1.7;text-wrap:pretty}
#documents .nd-note svg{width:20px;height:20px;flex:none}
#documents .nd-note__desktop{display:none}
#documents .nd-note__mobile{display:inline}
@media(min-width:600px){
#documents .nd-note__desktop{display:inline}
#documents .nd-note__mobile{display:none}
#documents .nd-start .nd-list{grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}
#documents .nd-start .nd-entry{flex-direction:column;text-align:center;justify-content:center;padding:10px;gap:12px}
#documents .nd-start .nd-entry+.nd-entry{border-top:0;border-inline-start:1px solid #edf0f6}
#documents .nd-start .nd-art{width:120px}
#documents .nd-later .nd-entry{justify-content:center}
}
@media(min-width:920px){
#documents .nd-flow:has(.nd-later){grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:22px}
#documents .nd-later .nd-art{width:clamp(90px,9vw,116px)}
}
`;

export function RequiredDocumentsSection() {
  const startStageDocs = REQUIRED_DOCUMENTS_CARDS.filter((doc) => !doc.isBiometricOnly);
  const biometricDoc = REQUIRED_DOCUMENTS_CARDS.find((doc) => doc.isBiometricOnly);

  const stages = [
    { id: 'start', title: REQUIRED_DOCUMENTS_SECTION_CONTENT.startStageTitle, docs: startStageDocs },
    { id: 'later', title: REQUIRED_DOCUMENTS_SECTION_CONTENT.biometricStageTitle, docs: biometricDoc ? [biometricDoc] : [] },
  ].filter(stage => stage.docs.length > 0);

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

      <style>{documentStyles}</style>
      <NashkaReveal delay={0.04}>
        <div dir="rtl" data-testid="documents-stages" className="nd-flow">
          {stages.map((stage, index) => (
            <article key={stage.id} className={'nd-stage nd-' + stage.id} aria-labelledby={'nd-' + stage.id}>
              <h3 className="nd-heading" id={'nd-' + stage.id}>
                <span className="nd-number font-nums" aria-hidden="true" dir="ltr">{String(index + 1).padStart(2, '0')}</span>
                {stage.title}
              </h3>
              <ul className="nd-list" role="list">
                {stage.docs.map(({ id, title, description, iconKey }) => {
                  const Artwork = DOC_ARTWORK_MAP[iconKey];
                  return (
                    <li key={id} className="nd-entry">
                      <div className="nd-art"><Artwork className="nd-image" /></div>
                      <div className="nd-text">
                        <h4>{renderWithTabularNumerals(title)}</h4>
                        <p>{renderWithTabularNumerals(description)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {stage.id === 'later' && (
                <p className="nd-note">
                  <DocInfoDuotoneIcon aria-hidden="true" className="nd-info" />
                  <span className="nd-note__mobile">غير مطلوب عند بدء التقديم</span>
                  <span className="nd-note__desktop">{REQUIRED_DOCUMENTS_SECTION_CONTENT.biometricExplanatoryNote}</span>
                </p>
              )}
            </article>
          ))}
        </div>
      </NashkaReveal>
    </SectionWrapper>
  );
}
