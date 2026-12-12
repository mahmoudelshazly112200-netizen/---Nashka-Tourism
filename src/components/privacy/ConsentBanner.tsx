import React, { useEffect, useRef, useState } from 'react';
import { Check, Shield, SlidersHorizontal, X } from 'lucide-react';
import { TRACKING_CONFIG } from '../../tracking/config';
import { Button } from '../ui/Button';
import { NashkaIcon, NashkaIconBox } from '../ui/NashkaIcon';
import {
  acceptAllConsent,
  ConsentState,
  getConsentState,
  rejectOptionalConsent,
  saveCustomConsent,
  subscribeConsent,
  subscribeConsentPreferencesModal,
} from '../../tracking/consentManager';
import { handleTrackingConsentUpdated } from '../../tracking/trackingManager';

export function ConsentBanner() {
  const [consent, setConsent] = useState<ConsentState>(() => getConsentState());
  const [modalOpen, setModalOpen] = useState(false);
  const [draftAnalytics, setDraftAnalytics] = useState<boolean>(consent.analytics);
  const [draftMarketing, setDraftMarketing] = useState<boolean>(consent.marketing);
  const modalCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const unsubConsent = subscribeConsent((nextState) => {
      setConsent(nextState);
      setDraftAnalytics(nextState.analytics);
      setDraftMarketing(nextState.marketing);
      handleTrackingConsentUpdated(nextState);
    });

    const unsubModal = subscribeConsentPreferencesModal((shouldOpen) => {
      if (shouldOpen) {
        const current = getConsentState();
        setDraftAnalytics(current.analytics);
        setDraftMarketing(current.marketing);
        setModalOpen(true);
      }
    });

    return () => {
      unsubConsent();
      unsubModal();
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const rafId = window.requestAnimationFrame(() => {
      modalCloseRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [modalOpen]);

  if (!TRACKING_CONFIG.TRACKING_ENABLED || !TRACKING_CONFIG.CONSENT_REQUIRED) {
    return null;
  }

  const showInitialBanner = consent.decision === 'pending' && !modalOpen;

  const handleAcceptAll = () => {
    acceptAllConsent();
    setModalOpen(false);
  };

  const handleRejectOptional = () => {
    rejectOptionalConsent();
    setModalOpen(false);
  };

  const handleSaveCustom = () => {
    saveCustomConsent({
      analytics: draftAnalytics,
      marketing: draftMarketing,
    });
    setModalOpen(false);
  };

  return (
    <>
      {showInitialBanner && (
        <aside
          aria-label="إعدادات الخصوصية والتتبع"
          data-testid="consent-banner"
          className="fixed bottom-0 inset-x-0 md:bottom-[8px] md:inset-x-[16px] lg:bottom-[12px] lg:inset-x-[24px] md:max-w-[1024px] md:mx-auto z-[var(--comp-consent-banner-z)] rounded-none md:rounded-[var(--comp-card-radius)] bg-[var(--comp-consent-banner-bg)] backdrop-blur-md border-t border-x-0 md:border border-[var(--color-border-hairline)] shadow-[0_-8px_24px_-12px_rgba(27,28,84,0.18)] md:shadow-[0_14px_32px_-12px_rgba(27,28,84,0.18)] px-[12px] py-[8px] sm:px-[16px] sm:py-[8px] md:px-[16px] md:py-[7px] lg:px-[24px] lg:py-[8px] text-right font-cairo"
        >
          <div className="flex flex-row items-center justify-between gap-[8px] md:gap-[12px] lg:gap-[16px]">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="hidden lg:flex shrink-0">
                <NashkaIcon icon={Shield} size="md" tone="gold" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="type-caption !font-semibold text-[var(--color-text-secondary)]">
                  <span className="md:hidden block truncate">قياس اختياري للخصوصية</span>
                  <span className="hidden md:inline lg:hidden">
                    <strong className="font-bold text-[var(--color-primary)] ml-1">
                      الخصوصية:
                    </strong>
                    أدوات قياس اختيارية لتحسين التجربة دون جمع بياناتك
                  </span>
                  <span className="hidden lg:inline">
                    <strong className="font-bold text-[var(--color-primary)] ml-1.5">
                      الخصوصية وقياس الأداء:
                    </strong>
                    نستخدم أدوات قياس اختيارية لتحسين تجربتك دون جمع أي بيانات شخصية أو مستندات من نموذج الطلب
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Button
                type="button"
                variant="primary"
                size="sm"
                data-testid="consent-accept-all"
                onClick={handleAcceptAll}
                leadingIcon={Check}
                leadingIconClassName="text-[var(--color-gold)] hidden sm:inline-block"
                className="min-h-[44px] px-3 type-caption !font-bold"
              >
                <span className="sm:hidden">موافقة</span>
                <span className="hidden sm:inline">موافقة على الكل</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="consent-reject-optional"
                onClick={handleRejectOptional}
                className="min-h-[44px] px-2.5 sm:px-3 bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] type-caption !font-bold"
              >
                <span className="sm:hidden">رفض</span>
                <span className="hidden sm:inline">رفض الاختيارية</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="consent-customize"
                onClick={() => {
                  setDraftAnalytics(consent.analytics);
                  setDraftMarketing(consent.marketing);
                  setModalOpen(true);
                }}
                aria-label="تخصيص تفضيلات الخصوصية"
                className="min-h-[44px] min-w-[44px] px-2 sm:px-3 text-[var(--color-primary)] type-caption !font-bold"
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0 sm:hidden" aria-hidden="true" />
                <span className="hidden sm:inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>تخصيص</span>
                </span>
              </Button>
            </div>
          </div>
        </aside>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[var(--comp-modal-z)] flex items-center justify-center p-4 font-cairo"
          role="dialog"
          aria-modal="true"
          aria-labelledby="nashka-consent-modal-title"
          data-testid="consent-preferences-modal"
        >
          <div
            className="fixed inset-0 nashka-modal-backdrop nashka-fade-in"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-lg nashka-modal-surface p-[var(--card-padding)] space-y-[var(--space-4)] text-right max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-[12px] pb-[12px] border-b border-[var(--comp-modal-border)]">
              <div className="flex items-center gap-[var(--space-3)]">
                <NashkaIconBox icon={Shield} size="sm" tone="gold" iconTone="primary" />
                <div>
                  <h2
                    id="nashka-consent-modal-title"
                    className="type-h3 text-[var(--color-primary)]"
                  >
                    إدارة تفضيلات الخصوصية والتتبع
                  </h2>
                  <p className="type-caption text-[var(--color-text-secondary)] mt-[2px]">
                    تحكّم في أدوات التحليل والقياس الإعلاني الاختيارية في أي وقت
                  </p>
                </div>
              </div>

              <button
                ref={modalCloseRef}
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="إغلاق نافذة التفضيلات"
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-[var(--radius-control)] border border-[var(--color-border-hairline)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)] flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                <NashkaIcon icon={X} size="sm" tone="muted" />
              </button>
            </div>

            <div className="space-y-[var(--space-3)]">
              {/* Necessary Cookies */}
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] p-[var(--space-4)] flex items-start justify-between gap-[var(--space-3)]">
                <div>
                  <p className="type-label text-[var(--color-text-primary)]">الضرورية لتشغيل المنصة</p>
                  <p className="mt-[var(--space-1)] type-caption text-[var(--color-text-secondary)]">
                    مطلوبة لاستقرار التصفح وحفظ تفضيلات الخصوصية وتأمين إرسال طلب التأشيرة
                  </p>
                </div>
                <span className="type-badge text-[var(--color-gold-accessible)] shrink-0 whitespace-nowrap pt-[2px]">
                  مفعّلة دائماً
                </span>
              </div>

              {/* Analytics Category */}
              <label className="rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] hover:border-[var(--color-primary)]/40 p-[var(--space-4)] flex items-start justify-between gap-[var(--space-3)] cursor-pointer transition-colors">
                <div>
                  <span className="block type-label text-[var(--color-text-primary)]">
                    تحليلات الأداء والزيارات (GA4)
                  </span>
                  <span className="block mt-[var(--space-1)] type-caption text-[var(--color-text-secondary)]">
                    تساعدنا في فهم أداء الصفحات وخطوات التقديم دون جمع أي بيانات شخصية
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={draftAnalytics}
                  onChange={(e) => setDraftAnalytics(e.target.checked)}
                  className="mt-[4px] w-5 h-5 accent-[var(--color-primary)] shrink-0 cursor-pointer"
                />
              </label>

              {/* Marketing / Attribution Category */}
              <label className="rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] hover:border-[var(--color-primary)]/40 p-[var(--space-4)] flex items-start justify-between gap-[var(--space-3)] cursor-pointer transition-colors">
                <div>
                  <span className="block type-label text-[var(--color-text-primary)]">
                    قياس الحملات والتحويلات (Meta)
                  </span>
                  <span className="block mt-[var(--space-1)] type-caption text-[var(--color-text-secondary)]">
                    تتيح قياس فاعلية الإعلانات والتحويلات المؤكدة عبر أحداث مجمّعة وخالية من
                    البيانات الحساسة
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={draftMarketing}
                  onChange={(e) => setDraftMarketing(e.target.checked)}
                  className="mt-[4px] w-5 h-5 accent-[var(--color-primary)] shrink-0 cursor-pointer"
                />
              </label>
            </div>

            {consent.updatedAtIso && (
              <p className="type-caption text-[var(--color-text-secondary)] tabular-nums">
                آخر تحديث لتفضيلاتك:{' '}
                <span className="font-nums [unicode-bidi:isolate] inline-block font-semibold text-[var(--color-text-primary)]" dir="ltr">
                  {consent.updatedAtIso}
                </span>
              </p>
            )}

            <div className="pt-[var(--space-4)] border-t border-[var(--color-border-hairline)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-[var(--space-3)]">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRejectOptional}
                  className="flex-1 sm:flex-none bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]"
                >
                  رفض الاختيارية
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAcceptAll}
                  className="flex-1 sm:flex-none"
                >
                  قبول الكل
                </Button>
              </div>

              <Button
                type="button"
                variant="primary"
                size="sm"
                data-testid="consent-save-custom"
                onClick={handleSaveCustom}
              >
                حفظ الاختيارات
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
