import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, MessageCircle, ShieldAlert, X } from 'lucide-react';
import { CONTACT_CONFIG } from '../../constants/brand';
import {
  AgeBracket,
  buildPreEligibilityWhatsappMessage,
  EligibilityTrackId,
  evaluatePreEligibility,
  NationalityGroup,
  ResidencyStatus,
  SupportingPermitStatus,
} from '../../utils/eligibility';
import { NashkaIcon, NashkaIconBox } from '../ui/NashkaIcon';

interface PreEligibilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyRecommendedTrack?: (trackId: EligibilityTrackId) => void;
}

export function PreEligibilityModal({
  isOpen,
  onClose,
  onApplyRecommendedTrack,
}: PreEligibilityModalProps) {
  const [nationalityGroup, setNationalityGroup] = useState<NationalityGroup>('egyptian');
  const [ageBracket, setAgeBracket] = useState<AgeBracket>('adult_18_plus');
  const [residencyStatus, setResidencyStatus] = useState<ResidencyStatus>('egypt');
  const [supportingPermit, setSupportingPermit] =
    useState<SupportingPermitStatus>('valid_used_us_uk_schengen');
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    const rafId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const needsSupportingVisaQuestion =
    nationalityGroup !== 'eligible_foreign' &&
    residencyStatus !== 'gcc' &&
    residencyStatus !== 'us_uk_eu_permanent';

  const result = evaluatePreEligibility({
    nationalityGroup,
    ageBracket,
    residencyStatus,
    supportingPermit,
  });

  const whatsappHref = CONTACT_CONFIG.getWhatsappHref(
    buildPreEligibilityWhatsappMessage(
      { nationalityGroup, ageBracket, residencyStatus, supportingPermit },
      result
    )
  );

  return (
    <div
      className="fixed inset-0 z-[var(--comp-modal-z)] flex items-center justify-center p-[var(--space-3)] md:p-[var(--space-6)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pre-eligibility-modal-title"
      dir="rtl"
    >
      <div
        className="fixed inset-0 nashka-modal-backdrop nashka-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto nashka-modal-surface">
        {/* Modal Header */}
        <div className="px-[var(--card-padding)] py-[var(--space-4)] md:py-[var(--space-5)] border-b border-[var(--comp-modal-border)] flex items-start justify-between gap-[var(--space-3)]">
          <div>
            <p className="m-0 type-eyebrow !font-bold text-[var(--color-gold-accessible)] mb-[var(--space-1)]">
              فحص الأهلية المبدئي للتأشيرة الإلكترونية
            </p>
            <h2
              id="pre-eligibility-modal-title"
              className="m-0 type-h3-panel text-[var(--color-primary)]"
            >
              ابدأ مراجعة أهليتك خلال خطوات واضحة
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة مراجعة الأهلية"
            className="w-[44px] h-[44px] min-w-[44px] min-h-[44px] rounded-[var(--comp-btn-radius)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] hover:border-[var(--color-gold)] flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            <NashkaIcon icon={X} size="sm" tone="black" />
          </button>
        </div>

        {/* Interactive Form */}
        <div className="p-[var(--card-padding)] space-y-[var(--form-gap)]">
          {/* 1. Nationality */}
          <fieldset className="space-y-[var(--form-label-gap)] border-0 p-0 m-0">
            <legend className="type-label text-[var(--color-text-primary)]">
              1. الجنسية في جواز السفر
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-[var(--space-2)] md:gap-[var(--space-3)]">
              {[
                { value: 'egyptian', label: 'مصري / مصرية' },
                { value: 'arab_other', label: 'جنسية عربية أخرى' },
                { value: 'eligible_foreign', label: 'جنسية مؤهلة مباشرة' },
              ].map((opt) => {
                const active = nationalityGroup === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setNationalityGroup(opt.value as NationalityGroup)}
                    className={[
                      'min-h-[var(--btn-h-sm)] px-[12px] md:px-[16px] py-[8px] rounded-[var(--comp-btn-radius)] border type-btn-sm text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                      active
                        ? 'bg-[var(--color-primary)] text-[var(--color-white)] border-[var(--color-primary)]'
                        : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] border-[var(--color-border-hairline)] hover:border-[var(--color-gold)]',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Age Bracket */}
          <fieldset className="space-y-[var(--form-label-gap)] border-0 p-0 m-0">
            <legend className="type-label text-[var(--color-text-primary)]">
              2. الفئة العمرية للمتقدم
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-[var(--space-2)] md:gap-[var(--space-3)]">
              {[
                { value: 'adult_18_plus', label: '18 سنة فأكثر' },
                { value: 'minor_with_guardian', label: 'أقل من 18 سنة مع ولي أمر' },
                { value: 'minor_alone', label: 'أقل من 18 سنة بمفرده' },
              ].map((opt) => {
                const active = ageBracket === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAgeBracket(opt.value as AgeBracket)}
                    className={[
                      'min-h-[var(--btn-h-sm)] px-[12px] md:px-[16px] py-[8px] rounded-[var(--comp-btn-radius)] border type-btn-sm text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                      active
                        ? 'bg-[var(--color-primary)] text-[var(--color-white)] border-[var(--color-primary)]'
                        : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] border-[var(--color-border-hairline)] hover:border-[var(--color-gold)]',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 3. Country of Residency */}
          <fieldset className="space-y-[var(--form-label-gap)] border-0 p-0 m-0">
            <legend className="type-label text-[var(--color-text-primary)]">
              3. دولة الإقامة الحالية
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-2)] md:gap-[var(--space-3)]">
              {[
                { value: 'egypt', label: 'مقيم في مصر' },
                { value: 'gcc', label: 'إقامة خليجية سارية (3+ أشهر)' },
                { value: 'us_uk_eu_permanent', label: 'إقامة دائمة (أمريكا / بريطانيا / أوروبا)' },
                { value: 'other_country', label: 'إقامة في دولة أخرى' },
              ].map((opt) => {
                const active = residencyStatus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setResidencyStatus(opt.value as ResidencyStatus)}
                    className={[
                      'min-h-[var(--btn-h-sm)] px-[12px] md:px-[16px] py-[8px] rounded-[var(--comp-btn-radius)] border type-btn-sm text-right transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                      active
                        ? 'bg-[var(--color-primary)] text-[var(--color-white)] border-[var(--color-primary)]'
                        : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] border-[var(--color-border-hairline)] hover:border-[var(--color-gold)]',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 4. Conditional Supporting Visa Check */}
          {needsSupportingVisaQuestion && (
            <fieldset className="space-y-[var(--form-label-gap)] pt-[var(--space-3)] border-t border-[var(--color-border-hairline)] border-x-0 border-b-0 p-0 m-0">
              <legend className="type-label text-[var(--color-text-primary)]">
                4. هل تمتلك تأشيرة سارية ومستخدمة مسبقًا لأمريكا أو بريطانيا أو شنغن؟
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-2)] md:gap-[var(--space-3)]">
                {[
                  {
                    value: 'valid_used_us_uk_schengen',
                    label: 'نعم، سارية ومستخدمة بختم دخول',
                  },
                  {
                    value: 'unused_or_none',
                    label: 'لا تتوفر أو لم تُستخدم بعد',
                  },
                ].map((opt) => {
                  const active = supportingPermit === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSupportingPermit(opt.value as SupportingPermitStatus)}
                      className={[
                        'min-h-[var(--btn-h-sm)] px-[12px] md:px-[16px] py-[8px] rounded-[var(--comp-btn-radius)] border type-btn-sm text-right transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                        active
                          ? 'bg-[var(--color-primary)] text-[var(--color-white)] border-[var(--color-primary)]'
                          : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] border-[var(--color-border-hairline)] hover:border-[var(--color-gold)]',
                      ].join(' ')}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* Live Result Summary */}
          <div
            data-testid="pre-eligibility-result"
            aria-live="polite"
            className={[
              'rounded-[var(--comp-card-radius)] border p-[var(--card-padding)] space-y-[var(--card-content-gap)]',
              result.isPotentiallyEligible
                ? 'bg-[var(--color-gold-soft)] border-[var(--color-gold-border)]'
                : 'bg-[var(--color-surface-subtle)] border-[var(--color-border-hairline)]',
            ].join(' ')}
          >
            <div className="flex items-start gap-[var(--card-icon-title-gap)]">
              {result.isPotentiallyEligible ? (
                <NashkaIconBox
                  icon={CheckCircle2}
                  size="sm"
                  tone="goldRing"
                  shape="circle"
                  className="shrink-0 mt-[2px]"
                />
              ) : (
                <NashkaIconBox
                  icon={ShieldAlert}
                  size="sm"
                  tone="goldRing"
                  shape="circle"
                  iconTone="gold"
                  className="shrink-0 mt-[2px]"
                />
              )}
              <div className="space-y-[var(--space-1)]">
                <h3 className="m-0 type-h4 text-[var(--color-primary)]">
                  {result.statusTitle}
                </h3>
                <p className="m-0 type-desc text-[var(--color-text-secondary)]">
                  {result.summaryText}
                </p>
                <p className="m-0 type-caption !font-bold text-[var(--color-gold-accessible)] pt-[var(--space-1)]">
                  المستند الداعم الأساسي: {result.requiredSupportingDoc}
                </p>
              </div>
            </div>
          </div>

          {/* Modal CTA Footer */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-[var(--space-3)] pt-[var(--space-4)] border-t border-[var(--color-border-hairline)]">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-[8px] min-h-[var(--btn-h-md)] py-[12px] px-[24px] rounded-[var(--comp-btn-radius)] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] text-[var(--comp-btn-gold-text)] type-btn text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{result.nextActionLabel}</span>
            </a>

            {result.recommendedTrackId && onApplyRecommendedTrack && (
              <button
                type="button"
                onClick={() => {
                  onApplyRecommendedTrack(result.recommendedTrackId!);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-[8px] min-h-[var(--btn-h-md)] py-[12px] px-[16px] rounded-[var(--comp-btn-radius)] border border-[var(--comp-btn-outline-border)] bg-[var(--comp-btn-outline-bg)] hover:bg-[var(--color-surface-subtle)] hover:border-[var(--color-gold)] text-[var(--comp-btn-outline-text)] type-btn-sm text-center cursor-pointer transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                <span>عرض شروط المسار بالصفحة</span>
                <ArrowLeft className="w-4 h-4 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
