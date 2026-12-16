import React, { useEffect, useRef, useState } from 'react';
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
import { Button } from '../ui/Button';
import {
  DocInfoDuotoneIcon,
  NavArrowRtlDuotoneIcon,
  NavCloseDuotoneIcon,
  NavWhatsappDuotoneIcon,
  TrustVerifiedDuotoneIcon,
} from '../ui/NashkaDuotoneIcons';
import { NashkaIconBox } from '../ui/NashkaIcon';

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
            className="nk-btn nk-btn--icon nk-btn--icon-circle w-[44px] h-[44px] min-w-[44px] min-h-[44px] shrink-0"
          >
            <NavCloseDuotoneIcon className="nk-btn__icon" aria-hidden="true" />
          </button>
        </div>

        {/* Interactive Form */}
        <div className="p-[var(--card-padding)] space-y-[var(--form-gap)]">
          {/* 1. Nationality */}
          <div role="group" aria-labelledby="pre-q1-label" className="min-w-0">
            <p id="pre-q1-label" className="m-0 type-label text-[var(--color-text-primary)] mb-[var(--form-label-gap)]">
              1. الجنسية في جواز السفر
            </p>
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
          </div>

          {/* 2. Age Bracket */}
          <div role="group" aria-labelledby="pre-q2-label" className="min-w-0">
            <p id="pre-q2-label" className="m-0 type-label text-[var(--color-text-primary)] mb-[var(--form-label-gap)]">
              2. الفئة العمرية للمتقدم
            </p>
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
          </div>

          {/* 3. Country of Residency */}
          <div role="group" aria-labelledby="pre-q3-label" className="min-w-0">
            <p id="pre-q3-label" className="m-0 type-label text-[var(--color-text-primary)] mb-[var(--form-label-gap)]">
              3. دولة الإقامة الحالية
            </p>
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
          </div>

          {/* 4. Conditional Supporting Visa Check */}
          {needsSupportingVisaQuestion && (
            <div
              role="group"
              aria-labelledby="pre-q4-label"
              className="pt-[var(--space-3)] border-t border-[var(--color-border-hairline)] min-w-0"
            >
              <p id="pre-q4-label" className="m-0 type-label text-[var(--color-text-primary)] mb-[var(--form-label-gap)]">
                4. هل تمتلك تأشيرة سارية ومستخدمة مسبقًا لأمريكا أو بريطانيا أو شنغن؟
              </p>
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
            </div>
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
                  icon={TrustVerifiedDuotoneIcon}
                  size="sm"
                  tone="goldRing"
                  shape="circle"
                  className="shrink-0 mt-[2px]"
                />
              ) : (
                <NashkaIconBox
                  icon={DocInfoDuotoneIcon}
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
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-[var(--space-3)] pt-[var(--space-4)] border-t border-[var(--color-border-hairline)]">
            <Button
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              variant="premium"
              size="md"
              leadingIcon={NavWhatsappDuotoneIcon}
              mobileFullWidth
              className="sm:!px-5"
            >
              <span>{result.nextActionLabel}</span>
            </Button>

            {result.recommendedTrackId && onApplyRecommendedTrack && (
              <Button
                type="button"
                variant="secondary"
                size="md"
                trailingIcon={NavArrowRtlDuotoneIcon}
                animateTrailingArrow
                mobileFullWidth
                className="sm:!px-4"
                onClick={() => {
                  onApplyRecommendedTrack(result.recommendedTrackId!);
                  onClose();
                }}
              >
                <span>عرض شروط المسار بالصفحة</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
