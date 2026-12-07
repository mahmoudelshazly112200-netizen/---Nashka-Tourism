import React, { useState } from 'react';
import { Check, Info } from 'lucide-react';
import {
  PreparationItemId,
  togglePreparationItem,
} from '../../utils/checklist';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { NashkaSection } from '../../components/layout/NashkaSection';
import { SectionHeading } from '../../components/ui/SectionHeading';
import {
  BankStatementIcon,
  PassportDocumentIcon,
  PersonalPhotoIcon,
} from '../../components/ui/DocumentIcons';

const START_STAGE_DOCUMENTS: readonly {
  id: PreparationItemId;
  title: string;
  spec: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number | string }>;
}[] = [
  {
    id: 'doc-passport',
    title: 'صورة جواز السفر',
    spec: 'ساري لمدة 6 أشهر على الأقل',
    Icon: PassportDocumentIcon,
  },
  {
    id: 'doc-photo',
    title: 'صورة شخصية',
    spec: 'حديثة بمقاس 4×6 سم',
    Icon: PersonalPhotoIcon,
  },
] as const;

export function RequiredDocumentsSection() {
  const [checkedIds, setCheckedIds] = useState<PreparationItemId[]>([]);

  const handleToggleItem = (id: PreparationItemId) => {
    setCheckedIds((prev) => togglePreparationItem(prev, id));
  };

  return (
    <NashkaSection
      id="documents"
      ariaLabelledBy="documents-heading"
      variant="primary"
      surface="subtle"
    >
      <SectionHeading id="documents-heading" title="المستندات المطلوبة" />

      {/* Balanced Two-Stage Grid: Stage 1 (Start) + Stage 2 (Biometric) */}
      <NashkaReveal
        delay={0.04}
        className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--grid-gap-compact)] items-stretch"
      >
        {/* Stage 1: Upon Application Start */}
        <div className="lg:col-span-7 rounded-[16px] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] shadow-[var(--shadow-card)] flex flex-col">
          <h3 className="m-0 pb-[var(--space-3)] border-b border-[var(--color-border-hairline)] type-h3-panel text-[var(--color-primary)]">
            عند بدء التقديم
          </h3>

          {/* Interactive Document Rows */}
          <div className="flex-1 flex flex-col divide-y divide-[var(--color-border-hairline)]">
            {START_STAGE_DOCUMENTS.map(({ id, title, spec, Icon }) => {
              const isChecked = checkedIds.includes(id);

              return (
                <button
                  key={id}
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => handleToggleItem(id)}
                  className="[container-type:inline-size] group w-full flex items-center justify-between gap-[var(--card-icon-title-gap)] py-[var(--space-4)] px-0 rounded-[12px] hover:bg-[var(--color-surface-subtle)]/75 text-right bg-transparent border-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
                >
                  {/* Right: Document Icon Tile */}
                  <span
                    aria-hidden="true"
                    className={[
                      'inline-flex items-center justify-center w-[44px] h-[44px] md:w-[48px] md:h-[48px] rounded-[12px] border transition-colors duration-150 shrink-0',
                      isChecked
                        ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-[var(--color-gold)]'
                        : 'bg-[var(--color-surface-subtle)] border-[var(--color-border-hairline)] text-[var(--color-primary)] group-hover:border-[var(--color-gold-border)]',
                    ].join(' ')}
                  >
                    <Icon className="w-[22px] h-[22px] md:w-[24px] md:h-[24px]" strokeWidth={1.9} />
                  </span>

                  {/* Center: Document Title & Essential Specification */}
                  <div className="flex-1 min-w-0">
                    <span className="block type-h3 text-[var(--color-text-primary)]">
                      {title}
                    </span>
                    <span className="block mt-[var(--card-title-desc-gap)] type-desc text-[var(--color-text-secondary)]">
                      {spec}
                    </span>
                  </div>

                  {/* Left: Checkbox (WCAG 1.4.11 >= 3:1 control border) */}
                  <span
                    aria-hidden="true"
                    className={[
                      'w-[24px] h-[24px] rounded-[8px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors duration-150',
                      isChecked
                        ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-[var(--color-white)]'
                        : 'bg-[var(--color-surface-canvas)] border-[var(--comp-checkbox-border)] group-hover:border-[var(--color-primary)] text-transparent',
                    ].join(' ')}
                  >
                    <Check className="w-[16px] h-[16px]" strokeWidth={2.5} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage 2: Upon Biometric Appointment */}
        <article className="[container-type:inline-size] lg:col-span-5 rounded-[16px] bg-[var(--color-gold-soft)]/65 border border-[var(--color-gold-border)] p-[var(--card-padding)] shadow-[var(--shadow-card)] flex flex-col">
          <h3 className="m-0 pb-[var(--space-3)] border-b border-[var(--color-gold-border)] type-h3-panel text-[var(--color-primary)]">
            عند إجراء البصمة
          </h3>

          {/* Centered Elevated Document Tile */}
          <div className="flex-1 flex items-center py-[var(--space-4)]">
            <div className="w-full rounded-[12px] bg-[var(--color-surface-canvas)] border border-[var(--color-gold-border)] p-[var(--card-padding)] flex items-center gap-[var(--card-icon-title-gap)]">
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-[48px] h-[48px] rounded-[12px] bg-[var(--color-gold-soft)] border border-[var(--color-gold-border)] text-[var(--color-gold-accessible)] shrink-0"
              >
                <BankStatementIcon
                  className="w-[24px] h-[24px]"
                  strokeWidth={1.9}
                />
              </span>

              <div className="flex-1 min-w-0">
                <h4 className="m-0 type-h3 text-[var(--color-text-primary)]">
                  كشف حساب بنكي لآخر 3 أشهر
                </h4>
                <p className="m-0 mt-[var(--card-title-desc-gap)] type-desc text-[var(--color-text-secondary)]">
                  برصيد يبدأ من 50,000 جنيه
                </p>
              </div>
            </div>
          </div>

          {/* Concise Biometric Timing Notice */}
          <div className="pt-[var(--card-content-gap)] border-t border-[var(--color-gold-border)] flex items-center gap-[8px]">
            <Info
              aria-hidden="true"
              className="w-[18px] h-[18px] text-[var(--color-gold-accessible)] shrink-0"
              strokeWidth={2}
            />
            <p className="m-0 type-desc !font-semibold text-[var(--color-primary)]">
              كشف الحساب البنكي غير مطلوب عند بدء التقديم
            </p>
          </div>
        </article>
      </NashkaReveal>
    </NashkaSection>
  );
}
