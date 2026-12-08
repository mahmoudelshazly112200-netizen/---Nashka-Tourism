import React, { useState } from 'react';
import { Check, Info } from 'lucide-react';
import {
  PreparationItemId,
  togglePreparationItem,
} from '../../utils/checklist';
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
  const [checkedIds, setCheckedIds] = useState<PreparationItemId[]>([]);

  const handleToggleItem = (id: PreparationItemId) => {
    setCheckedIds((prev) => togglePreparationItem(prev, id));
  };

  const startStageDocs = REQUIRED_DOCUMENTS_CARDS.filter((doc) => !doc.isBiometricOnly);
  const biometricDoc = REQUIRED_DOCUMENTS_CARDS.find((doc) => doc.isBiometricOnly);

  return (
    <section
      id="documents"
      dir="rtl"
      aria-labelledby="documents-heading"
      className="relative w-full bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] border-b border-[var(--color-border-hairline)] pt-[32px] pb-[32px] md:pt-[40px] md:pb-[40px] lg:pt-[48px] lg:pb-[48px] scroll-mt-[var(--section-scroll-margin)]"
    >
      <div className="nashka-container">
        <NashkaReveal>
          <h2
            id="documents-heading"
            className="m-0 mb-[20px] md:mb-[24px] text-center font-cairo font-bold text-[24px] md:text-[28px] lg:text-[32px] leading-[1.3] text-[var(--color-primary)]"
          >
            {REQUIRED_DOCUMENTS_SECTION_CONTENT.title}
          </h2>
        </NashkaReveal>

        {/* Balanced Two-Stage Layout: Stage 1 (55% Start) + Stage 2 (45% Biometric) */}
        <NashkaReveal
          delay={0.04}
          className="w-full max-w-[1120px] mx-auto grid grid-cols-1 md:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] gap-[12px] md:gap-[16px] lg:gap-[24px] items-stretch"
        >
          {/* Stage 1: Upon Application Start */}
          <div className="rounded-[16px] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[16px] md:p-[20px] lg:p-[24px] flex flex-col text-right">
            <h3 className="m-0 mb-[16px] md:mb-[20px] font-cairo font-bold text-[18px] md:text-[20px] leading-[1.35] text-[var(--color-primary)]">
              {REQUIRED_DOCUMENTS_SECTION_CONTENT.startStageTitle}
            </h3>

            <div className="flex flex-col gap-[16px]">
              {startStageDocs.map(({ id, title, description, iconKey }) => {
                const Icon = DOC_ICON_MAP[iconKey];
                const itemId = id as PreparationItemId;
                const isChecked = checkedIds.includes(itemId);

                return (
                  <button
                    key={id}
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    onClick={() => handleToggleItem(itemId)}
                    className="group w-full min-h-[48px] py-[8px] px-[8px] rounded-[12px] flex items-center justify-start gap-[12px] text-right bg-transparent hover:bg-[var(--color-surface-subtle)] border-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
                  >
                    <span
                      aria-hidden="true"
                      className={[
                        'w-[22px] h-[22px] rounded-[6px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors duration-150',
                        isChecked
                          ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-[var(--color-white)]'
                          : 'bg-[var(--color-surface-canvas)] border-[var(--comp-checkbox-border)] group-hover:border-[var(--color-primary)] text-transparent',
                      ].join(' ')}
                    >
                      <Check className="w-[14px] h-[14px]" strokeWidth={2.4} />
                    </span>

                    <Icon
                      aria-hidden="true"
                      className="w-[24px] h-[24px] text-[var(--color-primary)] shrink-0"
                      strokeWidth={1.8}
                    />

                    <div className="min-w-0 text-right">
                      <span className="block font-cairo font-semibold text-[15px] md:text-[16px] leading-[1.4] text-[var(--color-text-primary)]">
                        {title}
                      </span>
                      <span className="block mt-[2px] font-cairo font-normal text-[14px] leading-[1.5] text-[var(--color-text-secondary)]">
                        {description}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stage 2: Upon Biometric Appointment */}
          <article className="rounded-[16px] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[16px] md:p-[20px] lg:p-[24px] flex flex-col justify-start text-right">
            <h3 className="m-0 mb-[16px] md:mb-[20px] font-cairo font-bold text-[18px] md:text-[20px] leading-[1.35] text-[var(--color-primary)]">
              {REQUIRED_DOCUMENTS_SECTION_CONTENT.biometricStageTitle}
            </h3>

            {biometricDoc && (
              <div className="py-[8px] flex items-center justify-start gap-[12px]">
                <BankStatementIcon
                  aria-hidden="true"
                  className="w-[24px] h-[24px] text-[var(--color-primary)] shrink-0"
                  strokeWidth={1.8}
                />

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
          </article>
        </NashkaReveal>
      </div>
    </section>
  );
}
