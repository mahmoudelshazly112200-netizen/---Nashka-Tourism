import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { AlertCircle, Check } from 'lucide-react';
import {
  BackToHomeLink,
  NashkaCard,
  PageLayout,
  ResponsiveGrid,
  SectionActions,
  SectionContent,
  SectionHeader,
  SectionWrapper,
} from '../../components/layout';
import { TextField } from '../../components/ui/FormControls';
import { Button } from '../../components/ui/Button';
import {
  NavSearchDuotoneIcon,
  NavWhatsappDuotoneIcon,
  ProcessIssuedDuotoneIcon,
} from '../../components/ui/NashkaDuotoneIcons';
import { NashkaIcon, NashkaIconBox } from '../../components/ui/NashkaIcon';
import {
  ApplicationStatusBadge,
  DocumentStatusBadge,
} from '../../components/ui/StatusBadge';
import { CONTACT_CONFIG } from '../../constants/brand';
import { queryApplicationTracking } from '../../services/applicationService';
import { TrackingResultData } from '../../types/visa';
import {
  ApplicationRecordStatus,
  DocumentVerificationStatus,
} from '../../types/admin';
import { formatApplicantsLabel, formatEgpAmount } from '../../utils/formatters';
import { usePageMeta } from '../../hooks/usePageMeta';
import { trackWhatsAppClick } from '../../tracking/trackingManager';

const PROGRESS_STAGES = [
  { key: 'received', label: 'تم استلام الطلب' },
  { key: 'review', label: 'مراجعة المستندات' },
  { key: 'processing', label: 'تجهيز وحجز الموعد' },
  { key: 'completed', label: 'صدور التأشيرة' },
] as const;

function getStageProgressIndex(status: string): number {
  switch (status) {
    case ApplicationRecordStatus.NEW_SUBMISSION:
      return 0;
    case ApplicationRecordStatus.DOCUMENTS_UNDER_REVIEW:
    case ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED:
    case ApplicationRecordStatus.CUSTOMER_NO_ANSWER:
    case ApplicationRecordStatus.CUSTOMER_POSTPONED:
    case ApplicationRecordStatus.CONTACT_REQUESTED:
      return 1;
    case ApplicationRecordStatus.READY_FOR_PROCESSING:
    case ApplicationRecordStatus.REJECTED:
      return 2;
    case ApplicationRecordStatus.VISA_ISSUED:
      return 3;
    default:
      return 0;
  }
}

export function TrackPage() {
  usePageMeta({
    title: 'متابعة حالة طلب التأشيرة | نشكا للسياحة',
    description:
      'استعلم عن حالة طلب التأشيرة السياحية السعودية ومراجعة مستنداتك لدى نشكا للسياحة باستخدام رقم الطلب المرجعي ورقم الهاتف',
    robots: 'noindex, follow',
  });

  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navState =
    (location.state as { prefillReferenceId?: string; prefillPhone?: string } | null) || null;
  const initialRef = searchParams.get('ref') || navState?.prefillReferenceId || '';
  const initialPhone = navState?.prefillPhone || searchParams.get('phone') || '';

  const [referenceCode, setReferenceCode] = useState(initialRef);
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [trackingResult, setTrackingResult] = useState<TrackingResultData | null>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);
  const resultCardRef = useRef<HTMLElement>(null);

  const executeLookup = useCallback(
    async (refVal: string, phoneVal: string, focusFeedback = false) => {
      if (!refVal.trim() || !phoneVal.trim()) {
        setErrorMsg('يرجى إدخال رقم الطلب المرجعي ورقم الهاتف المسجل بالطلب للمتابعة');
        setTrackingResult(null);
        if (focusFeedback) {
          window.requestAnimationFrame(() => {
            errorAlertRef.current?.focus();
          });
        }
        return;
      }

      setIsLoading(true);
      setErrorMsg('');
      const res = await queryApplicationTracking(refVal, phoneVal);
      setIsLoading(false);

      if (res.ok === false) {
        setTrackingResult(null);
        setErrorMsg(res.error);
        if (focusFeedback) {
          window.requestAnimationFrame(() => {
            errorAlertRef.current?.focus();
          });
        }
        return;
      }

      setTrackingResult(res.tracking);
      if (focusFeedback) {
        window.requestAnimationFrame(() => {
          resultCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          resultCardRef.current?.focus({ preventScroll: true });
        });
      }
    },
    []
  );

  useEffect(() => {
    if (initialRef && initialPhone) {
      void executeLookup(initialRef, initialPhone, false);
    }
  }, [initialRef, initialPhone, executeLookup]);

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeLookup(referenceCode, phoneNumber, true);
  };

  const activeStageIdx = trackingResult ? getStageProgressIndex(trackingResult.status) : 0;
  const needsApplicantAction =
    trackingResult?.status === ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED;
  const isRejected = trackingResult?.status === ApplicationRecordStatus.REJECTED;
  const supportWhatsappMsg = trackingResult
    ? `مرحباً نشكا للسياحة، أود الاستفسار عن حالة طلب التأشيرة المرجعي رقم: ${trackingResult.referenceId}`
    : undefined;

  return (
    <PageLayout>
      <SectionWrapper variant="compact" surface="canvas" className="py-[var(--hero-stage-pt)]">
        <SectionHeader
          as="h1"
          title="متابعة حالة طلب التأشيرة السياحية"
          description="أدخل رقم الطلب المرجعي ورقم الهاتف المسجل لمتابعة حالة ملفك ومستنداتك مباشرة"
          align="start"
          spacing="none"
          actions={<BackToHomeLink />}
        />
      </SectionWrapper>

      <SectionWrapper
        variant="beforeFooter"
        surface="subtle"
        divider={false}
        className="pt-[var(--section-related-gap)] pb-[var(--last-section-footer-gap)]"
      >
        <SectionContent spacing="default">
          <NashkaCard as="div" padding="standard" equalHeight={false}>
            <form
              onSubmit={handleTrackSubmit}
              noValidate
              className="space-y-[var(--form-gap)]"
            >
              <ResponsiveGrid cols={{ base: 1, sm: 2 }} gap="compact" equalHeight={false}>
                <TextField
                  label="رقم الطلب المرجعي"
                  placeholder="مثال: NSK-2026-123456"
                  inputDir="ltr"
                  value={referenceCode}
                  onChange={(e) => {
                    setReferenceCode(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  requiredMark
                />

                <TextField
                  label="رقم الهاتف المسجل بالطلب"
                  type="tel"
                  inputMode="tel"
                  inputDir="ltr"
                  placeholder="010XXXXXXXX"
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  requiredMark
                />
              </ResponsiveGrid>

              {errorMsg && (
                <div
                  ref={errorAlertRef}
                  tabIndex={-1}
                  role="alert"
                  className="rounded-[var(--radius-md)] border border-[var(--color-error-border)] bg-[var(--color-error-bg)] p-[16px] flex items-start gap-[12px] type-error focus:outline-2 focus:outline-[var(--color-error-text)]"
                >
                  <NashkaIcon icon={AlertCircle} size="sm" tone="destructive" className="mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <SectionActions align="start" spacing="none">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  mobileFullWidth
                  isLoading={isLoading}
                  leadingIcon={NavSearchDuotoneIcon}
                >
                  <span>{isLoading ? 'جاري البحث...' : 'استعلام عن حالة الطلب'}</span>
                </Button>
              </SectionActions>
            </form>
          </NashkaCard>

          {/* Tracking Result Card */}
          {trackingResult && (
            <section
              ref={resultCardRef}
              tabIndex={-1}
              data-testid="tracking-result-card"
              aria-live="polite"
              className="bg-[var(--color-surface-canvas)] rounded-[var(--radius-lg)] border border-[var(--color-gold-border)] p-[var(--card-padding)] space-y-[var(--space-6)] shadow-[var(--shadow-card-hover)] focus:outline-none"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px] pb-[16px] border-b border-[var(--color-border-hairline)]">
                <div>
                  <span className="type-caption !font-semibold text-[var(--color-text-secondary)] block">
                    رقم المرجع الرسمي
                  </span>
                  <h2
                    className="m-0 type-h3-panel text-[var(--color-primary)] font-nums tabular-nums [unicode-bidi:isolate] [letter-spacing:0.02em] text-right mt-[4px]"
                    dir="ltr"
                  >
                    {trackingResult.referenceId}
                  </h2>
                </div>
                <ApplicationStatusBadge
                  status={trackingResult.status as ApplicationRecordStatus}
                />
              </div>

              {/* Visual 4-Stage Progress Timeline */}
              <div className="rounded-[var(--radius-panel)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] p-[16px]">
                <p className="m-0 mb-[12px] type-caption !font-bold text-[var(--color-primary)]">
                  مسار تنفيذ الطلب
                </p>
                <ol className="m-0 p-0 list-none grid grid-cols-2 sm:grid-cols-4 gap-[10px] sm:gap-[12px]">
                  {PROGRESS_STAGES.map((stage, idx) => {
                    const isCompleted = !isRejected && idx < activeStageIdx;
                    const isCurrent = idx === activeStageIdx;

                    return (
                      <li
                        key={stage.key}
                        className={[
                          'rounded-[var(--radius-control)] border px-[10px] py-[10px] flex items-center gap-[8px] type-caption transition-colors',
                          isCurrent && isRejected
                            ? 'bg-[var(--color-error-bg)] border-[var(--color-error-border)] text-[var(--color-error-text)] !font-bold'
                            : isCurrent
                            ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-[var(--color-text-inverse)] !font-bold'
                            : isCompleted
                            ? 'bg-[var(--color-surface-canvas)] border-[var(--color-gold)] text-[var(--color-primary)] !font-semibold'
                            : 'bg-[var(--color-surface-canvas)] border-[var(--color-border-hairline)] text-[var(--color-text-secondary)] font-normal',
                        ].join(' ')}
                      >
                        <span
                          aria-hidden="true"
                          className={[
                            'w-6 h-6 rounded-full flex items-center justify-center type-badge font-nums shrink-0',
                            isCurrent && isRejected
                              ? 'bg-[var(--color-error-text)] text-[var(--color-text-inverse)]'
                              : isCurrent
                              ? 'bg-[var(--color-gold)] text-[var(--color-primary-dark)]'
                              : isCompleted
                              ? 'bg-[var(--color-gold-soft)] text-[var(--color-gold-accessible)] border border-[var(--color-gold-border)]'
                              : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)] border border-[var(--color-border-hairline)]',
                          ].join(' ')}
                        >
                          {isCompleted ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : idx + 1}
                        </span>
                        <span className="leading-[var(--line-height-h2)]">{stage.label}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {(needsApplicantAction || isRejected) && (
                <div
                  role="status"
                  className={[
                    'rounded-[var(--radius-md)] border p-[16px] flex items-start gap-[12px] type-desc',
                    isRejected
                      ? 'border-[var(--color-error-border)] bg-[var(--color-error-bg)] text-[var(--color-error-text)]'
                      : 'border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]',
                  ].join(' ')}
                >
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="m-0 font-semibold">
                    {needsApplicantAction
                      ? 'يتطلب ملفك استكمال أو استبدال أحد المستندات الموضحة أدناه. تواصل معنا عبر واتساب لإرسال التحديث فوراً.'
                      : 'تعذّر إتمام الطلب بالبيانات الحالية. يرجى التواصل مع فريق نشكا للسياحة لتوضيح التفاصيل والخطوة التالية.'}
                  </p>
                </div>
              )}

              <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-[var(--color-border-hairline)] type-desc">
                <div className="p-[16px]">
                  <span className="type-caption text-[var(--color-text-secondary)] block">اسم المتقدم</span>
                  <span className="font-bold text-[var(--color-text-primary)] block mt-[4px]">
                    {trackingResult.fullName}
                  </span>
                </div>
                <div className="p-[16px]">
                  <span className="type-caption text-[var(--color-text-secondary)] block">تاريخ السفر المتوقع</span>
                  <span
                    className="font-bold text-[var(--color-text-primary)] font-nums tabular-nums [unicode-bidi:isolate] block text-right mt-[4px]"
                    dir="ltr"
                  >
                    {trackingResult.expectedTravelDate}
                  </span>
                </div>
                <div className="p-[16px]">
                  <span className="type-caption text-[var(--color-text-secondary)] block">الأفراد وإجمالي الطلب</span>
                  <span className="font-bold text-[var(--color-primary)] tabular-nums block mt-[4px]">
                    {formatApplicantsLabel(trackingResult.applicantsCount)} ·{' '}
                    <span dir="ltr" className="type-bidi-ltr">
                      {formatEgpAmount(trackingResult.totalAmountEgp)}
                    </span>{' '}
                    ج.م
                  </span>
                </div>
              </div>

              <div>
                <h3 className="m-0 type-label text-[var(--color-text-primary)] mb-[12px] flex items-center gap-[10px]">
                  <NashkaIconBox icon={ProcessIssuedDuotoneIcon} size="sm" tone="goldRing" shape="circle" interactive />
                  <span>حالة فحص المستندات المرفوعة</span>
                </h3>
                <ResponsiveGrid cols={{ base: 1, sm: 2 }} gap="compact">
                  {trackingResult.documents.map((doc) => (
                    <NashkaCard key={doc.type} as="div" interactive padding="compact" className="space-y-[8px]">
                      <div className="flex items-center justify-between gap-[12px]">
                        <span className="type-desc !font-semibold text-[var(--color-text-primary)]">
                          {doc.labelAr}
                        </span>
                        <DocumentStatusBadge
                          status={doc.verificationStatus as DocumentVerificationStatus}
                        />
                      </div>
                      {doc.replacementReason && (
                        <p className="m-0 type-caption text-[var(--color-error-text)] bg-[var(--color-error-bg)] border border-[var(--color-error-border)] rounded-[var(--radius-sm)] px-[12px] py-[8px]">
                          سبب طلب الاستبدال: {doc.replacementReason}
                        </p>
                      )}
                    </NashkaCard>
                  ))}
                </ResponsiveGrid>
              </div>

              {/* Direct Support Action Footer */}
              <div className="pt-[16px] border-t border-[var(--color-border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
                <p className="m-0 type-desc text-[var(--color-text-secondary)]">
                  هل تحتاج متابعة فورية مع مستشار التأشيرات بخصوص هذا الطلب؟
                </p>
                <Button
                  href={CONTACT_CONFIG.getWhatsappHref(supportWhatsappMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="whatsapp"
                  size="md"
                  mobileFullWidth
                  leadingIcon={NavWhatsappDuotoneIcon}
                  className="shrink-0"
                  onClick={() =>
                    trackWhatsAppClick({
                      button_name: 'track_result_whatsapp_support',
                      button_location: 'tracking_result_card',
                      section_name: 'track',
                      event_source: 'track_page',
                    })
                  }
                >
                  <span>متابعة الطلب عبر واتساب</span>
                </Button>
              </div>
            </section>
          )}
        </SectionContent>
      </SectionWrapper>
    </PageLayout>
  );
}
