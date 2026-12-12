import React from 'react';
import { Info } from 'lucide-react';
import {
  NashkaCard,
  SectionGrid,
  SectionHeader,
  SectionWrapper,
} from '../../components/layout';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import {
  REQUIRED_DOCUMENTS_CARDS,
  REQUIRED_DOCUMENTS_SECTION_CONTENT,
} from '../../constants/content';
import {
  BankStatementIcon,
  PassportDocumentIcon,
  PersonalPhotoIcon,
} from '../../components/ui/DocumentIcons';

const DOC_ICON_MAP = {
  passport: PassportDocumentIcon,
  photo: PersonalPhotoIcon,
  bank: BankStatementIcon,
} as const;

export function RequiredDocumentsSection() {
  const startStageDocs = REQUIRED_DOCUMENTS_CARDS.filter((doc) => !doc.isBiometricOnly);
  const biometricDoc = REQUIRED_DOCUMENTS_CARDS.find((doc) => doc.isBiometricOnly);

  return (
    <SectionWrapper
      id="documents"
      variant="primary"
      surface="subtle"
      layoutPattern="split"
      ariaLabelledBy="documents-heading"
    >
      <SectionHeader
        id="documents-heading"
        title={REQUIRED_DOCUMENTS_SECTION_CONTENT.title}
        align="center"
        reveal
      />

      {/* Balanced Two-Stage Layout: Stage 1 (55% Start) + Stage 2 (45% Biometric) */}
      <NashkaReveal delay={0.04}>
        <SectionGrid
          preset="split-55-45"
          gap="tight"
          align="stretch"
        >
          {/* Stage 1: Upon Application Start */}
          <NashkaCard as="div" interactive padding="standard">
            <h3 className="m-0 mb-[16px] md:mb-[20px] font-cairo font-bold text-[18px] md:text-[20px] leading-[1.35] text-[var(--color-primary)]">
              {REQUIRED_DOCUMENTS_SECTION_CONTENT.startStageTitle}
            </h3>

            <ul className="m-0 p-0 list-none flex flex-col gap-[16px]">
              {startStageDocs.map(({ id, title, description, iconKey }) => {
                const Icon = DOC_ICON_MAP[iconKey];

                return (
                  <li
                    key={id}
                    className="py-[8px] flex items-center justify-start gap-[12px] text-right"
                  >
                    <span
                      aria-hidden="true"
                      className="w-[44px] h-[44px] rounded-full bg-[var(--color-surface-canvas)] border-[1.5px] border-[var(--color-gold)] shadow-[var(--shadow-gold-emblem)] flex items-center justify-center shrink-0"
                    >
                      <Icon
                        aria-hidden="true"
                        className="w-[22px] h-[22px] text-[var(--color-primary)] shrink-0"
                        strokeWidth={1.8}
                      />
                    </span>

                    <div className="min-w-0 text-right">
                      <h4 className="m-0 font-cairo font-semibold text-[15px] md:text-[16px] leading-[1.4] text-[var(--color-text-primary)]">
                        {title}
                      </h4>
                      <p className="m-0 mt-[2px] font-cairo font-normal text-[14px] leading-[1.5] text-[var(--color-text-secondary)]">
                        {description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </NashkaCard>

          {/* Stage 2: Upon Biometric Appointment */}
          <NashkaCard as="article" interactive padding="standard" className="justify-start">
            <h3 className="m-0 mb-[16px] md:mb-[20px] font-cairo font-bold text-[18px] md:text-[20px] leading-[1.35] text-[var(--color-primary)]">
              {REQUIRED_DOCUMENTS_SECTION_CONTENT.biometricStageTitle}
            </h3>

            {biometricDoc && (
              <div className="py-[8px] flex items-center justify-start gap-[12px]">
                <span
                  aria-hidden="true"
                  className="w-[44px] h-[44px] rounded-full bg-[var(--color-surface-canvas)] border-[1.5px] border-[var(--color-gold)] shadow-[var(--shadow-gold-emblem)] flex items-center justify-center shrink-0"
                >
                  <BankStatementIcon
                    aria-hidden="true"
                    className="w-[22px] h-[22px] text-[var(--color-primary)] shrink-0"
                    strokeWidth={1.8}
                  />
                </span>

                <div className="min-w-0 text-right">
                  <h4 className="m-0 font-cairo font-semibold text-[15px] md:text-[16px] leading-[1.4] text-[var(--color-text-primary)]">
                    {biometricDoc.title}
                  </h4>
                  <p className="m-0 mt-[2px] font-cairo font-normal text-[14px] leading-[1.5] text-[var(--color-text-secondary)]">
                    {biometricDoc.description}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-[16px] flex items-start gap-[8px]">
              <Info
                aria-hidden="true"
                className="w-[16px] h-[16px] text-[var(--color-primary)] shrink-0 mt-[3px]"
                strokeWidth={1.8}
              />
              <p className="m-0 font-cairo font-normal text-[13px] md:text-[14px] leading-[1.5] text-[var(--color-text-secondary)]">
                {REQUIRED_DOCUMENTS_SECTION_CONTENT.biometricExplanatoryNote}
              </p>
            </div>
          </NashkaCard>
        </SectionGrid>
      </NashkaReveal>
    </SectionWrapper>
  );
}
