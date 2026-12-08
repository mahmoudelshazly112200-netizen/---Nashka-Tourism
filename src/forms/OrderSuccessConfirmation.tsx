import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Check, Copy, Loader2 } from 'lucide-react';
import { CONTACT_CONFIG, VISA_SERVICE_CONFIG } from '../constants/brand';
import {
  BLUEPRINT_LIMITS,
  fetchVerifiedOrderReceipt,
  getSessionOrderReceipt,
} from '../services/applicationService';
import { OrderReceiptSummary } from '../types/visa';
import {
  buildSafeOrderReferenceShareMessage,
  formatEgpAmount,
  getOrderConfirmationStatusLabel,
} from '../utils/formatters';
import { trackCtaClick, trackWhatsAppClick } from '../tracking/trackingManager';

interface OrderSuccessConfirmationProps {
  referenceId: string;
  initialReceipt?: OrderReceiptSummary | null;
  confirmedPhone?: string;
}

type CopyState = 'idle' | 'copied' | 'manual';
type VerificationState = 'loading' | 'ready' | 'invalid';

export function OrderSuccessConfirmation({
  referenceId,
  initialReceipt,
  confirmedPhone,
}: OrderSuccessConfirmationProps) {
  const cleanRef = referenceId.trim().toUpperCase();
  const isValidRefFormat = BLUEPRINT_LIMITS.referencePattern.test(cleanRef);

  const initialMatchedReceipt = React.useMemo<OrderReceiptSummary | null>(() => {
    if (!isValidRefFormat) return null;
    if (initialReceipt && initialReceipt.referenceId.toUpperCase() === cleanRef) {
      return initialReceipt;
    }
    return getSessionOrderReceipt(cleanRef);
  }, [cleanRef, initialReceipt, isValidRefFormat]);

  const [receipt, setReceipt] = useState<OrderReceiptSummary | null>(initialMatchedReceipt);
  const [verificationState, setVerificationState] = useState<VerificationState>(() => {
    if (!isValidRefFormat) return 'invalid';
    return initialMatchedReceipt ? 'ready' : 'loading';
  });
  const [verificationError, setVerificationError] = useState<string>('');
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const referenceNodeRef = useRef<HTMLSpanElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isValidRefFormat) {
      setReceipt(null);
      setVerificationState('invalid');
      setVerificationError('رقم الطلب المرجعي غير صالح أو غير مكتمل.');
      return;
    }

    const tokenToVerify =
      initialReceipt?.referenceId.toUpperCase() === cleanRef
        ? initialReceipt.receiptToken
        : getSessionOrderReceipt(cleanRef)?.receiptToken;

    if (!tokenToVerify) {
      setReceipt(null);
      setVerificationState('invalid');
      setVerificationError('تعذر التحقق من بيانات تأكيد هذا الطلب.');
      return;
    }

    let cancelled = false;
    if (!initialMatchedReceipt) {
      setVerificationState('loading');
    }

    void fetchVerifiedOrderReceipt(cleanRef, tokenToVerify).then((res) => {
      if (cancelled) return;
      if (res.ok) {
        setReceipt(res.receipt);
        setVerificationState('ready');
        setVerificationError('');
      } else if (res.rejectedByServer || !initialMatchedReceipt) {
        setReceipt(null);
        setVerificationState('invalid');
        setVerificationError(res.error);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cleanRef, initialMatchedReceipt, initialReceipt, isValidRefFormat]);

  const scheduleCopyReset = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopyState('idle');
    }, 2600);
  };

  const selectReferenceText = () => {
    if (typeof window === 'undefined' || !referenceNodeRef.current) return;
    try {
      const selection = window.getSelection();
      if (!selection) return;
      const range = document.createRange();
      range.selectNodeContents(referenceNodeRef.current);
      selection.removeAllRanges();
      selection.addRange(range);
    } catch {
      // Ignore selection error
    }
  };

  const handleCopyReference = async () => {
    if (!receipt?.referenceId) return;
    const textToCopy = receipt.referenceId;
    let copied = false;

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(textToCopy);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const tempInput = document.createElement('textarea');
        tempInput.value = textToCopy;
        tempInput.setAttribute('readonly', '');
        tempInput.className = 'sr-only';
        document.body.appendChild(tempInput);
        tempInput.select();
        tempInput.setSelectionRange(0, textToCopy.length);
        copied = document.execCommand('copy');
        document.body.removeChild(tempInput);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopyState('copied');
      scheduleCopyReset();
    } else {
      selectReferenceText();
      setCopyState('manual');
      scheduleCopyReset();
    }
  };

  if (verificationState === 'loading') {
    return (
      <section
        aria-live="polite"
        data-testid="submission-verifying-panel"
        className="mx-auto w-full max-w-[640px] rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-[16px] min-[375px]:p-[20px] md:p-[24px] lg:p-[32px] shadow-[var(--shadow-card)] text-center"
      >
        <div className="py-[24px] flex flex-col items-center justify-center gap-[12px]">
          <Loader2
            className="w-[32px] h-[32px] text-[var(--color-primary)] animate-spin"
            aria-hidden="true"
          />
          <p className="m-0 font-cairo font-semibold text-[15px] text-[var(--color-primary-dark)]">
            جاري التحقق من بيانات تأكيد الطلب...
          </p>
        </div>
      </section>
    );
  }

  if (verificationState === 'invalid' || !receipt) {
    return (
      <section
        role="status"
        aria-live="polite"
        data-testid="submission-unverified-panel"
        className="mx-auto w-full max-w-[640px] rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-[16px] min-[375px]:p-[20px] md:p-[24px] lg:p-[32px] shadow-[var(--shadow-card)] text-center"
      >
        <div className="w-[64px] h-[64px] rounded-full bg-[var(--color-surface-subtle)] text-[var(--color-primary)] flex items-center justify-center mx-auto">
          <AlertCircle className="w-[32px] h-[32px]" strokeWidth={2} aria-hidden="true" />
        </div>

        <h1 className="m-0 mt-[16px] font-cairo font-bold text-[24px] md:text-[28px] lg:text-[30px] leading-[1.3] text-[var(--color-primary-dark)]">
          تعذر التحقق من تأكيد الطلب
        </h1>

        <p className="m-0 mt-[8px] font-cairo font-normal text-[14px] md:text-[15px] leading-[1.6] text-[var(--color-text-secondary)] max-w-[44ch] mx-auto">
          {verificationError ||
            'انتهت جلسة عرض التأكيد أو تعذر التحقق من صحة الرابط. يمكنك متابعة طلبك عبر إدخال رقم الطلب ورقم الهاتف.'}
        </p>

        <div className="mt-[24px]">
          <Link
            to={isValidRefFormat ? `/track?ref=${encodeURIComponent(cleanRef)}` : '/track'}
            className="w-full min-h-[48px] md:min-h-[50px] px-[24px] rounded-[var(--radius-md)] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-text-inverse)] font-cairo font-bold text-[15px] md:text-[16px] leading-[1.4] inline-flex items-center justify-center gap-[8px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
          >
            <span>تتبع طلبك الآن</span>
            <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-[16px] flex flex-wrap items-center justify-center gap-x-[24px] gap-y-[8px]">
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[44px] px-[8px] font-cairo font-semibold text-[13px] md:text-[14px] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
          >
            العودة للرئيسية
          </Link>
        </div>
      </section>
    );
  }

  const trackPath = `/track?ref=${encodeURIComponent(receipt.referenceId)}`;
  const trackState = confirmedPhone
    ? { prefillReferenceId: receipt.referenceId, prefillPhone: confirmedPhone }
    : { prefillReferenceId: receipt.referenceId };

  const safeWhatsappShareHref = CONTACT_CONFIG.getWhatsappHref(
    buildSafeOrderReferenceShareMessage(receipt.referenceId)
  );

  return (
    <section
      role="status"
      aria-live="polite"
      data-testid="submission-confirmed-panel"
      className="mx-auto w-full max-w-[640px] rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-[16px] min-[375px]:p-[20px] md:p-[24px] lg:p-[32px] shadow-[var(--shadow-card)] text-center"
    >
      {/* 1. Success Icon */}
      <div className="w-[64px] h-[64px] rounded-full bg-[var(--color-success-bg)] text-[var(--color-success-text)] flex items-center justify-center mx-auto">
        <Check className="w-[32px] h-[32px]" strokeWidth={2.2} aria-hidden="true" />
      </div>

      {/* 2. Confirmation Title */}
      <h1 className="m-0 mt-[16px] font-cairo font-bold text-[24px] md:text-[28px] lg:text-[30px] leading-[1.3] text-[var(--color-primary-dark)]">
        تم استلام طلبك بنجاح
      </h1>

      {/* 3. Calm Subtitle */}
      <p className="m-0 mt-[8px] font-cairo font-normal text-[14px] md:text-[15px] leading-[1.6] text-[var(--color-text-secondary)] max-w-[44ch] mx-auto">
        سيقوم فريق نشكا بمراجعة بياناتك ومستنداتك واستكمال الإجراءات.
      </p>

      {/* 4. Reference Number Highlight Block */}
      <div className="mt-[24px] rounded-[var(--radius-lg)] bg-[var(--color-surface-subtle)] p-[16px] md:p-[20px] lg:p-[24px] flex flex-col items-center text-center">
        <span className="font-cairo font-semibold text-[13px] md:text-[14px] leading-[1.4] text-[var(--color-text-secondary)]">
          رقم الطلب المرجعي
        </span>

        <span
          ref={referenceNodeRef}
          data-testid="confirmed-reference-id"
          dir="ltr"
          className="mt-[8px] font-nums font-bold text-[24px] md:text-[28px] lg:text-[30px] leading-[1.15] text-[var(--color-primary)] tabular-nums whitespace-nowrap [unicode-bidi:isolate] select-all"
        >
          {receipt.referenceId}
        </span>

        <button
          type="button"
          onClick={handleCopyReference}
          data-testid="copy-reference-button"
          className="mt-[12px] inline-flex items-center justify-center gap-[6px] min-h-[44px] px-[14px] rounded-[var(--radius-sm)] font-cairo font-semibold text-[13px] md:text-[14px] text-[var(--color-primary)] hover:bg-[var(--color-surface-canvas)] transition-colors cursor-pointer bg-transparent border-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
        >
          {copyState === 'copied' ? (
            <>
              <Check className="w-[16px] h-[16px] text-[var(--color-success-text)]" aria-hidden="true" />
              <span className="text-[var(--color-success-text)]">تم نسخ رقم الطلب.</span>
            </>
          ) : copyState === 'manual' ? (
            <span className="text-[var(--color-text-secondary)]">
              تعذر النسخ التلقائي، يمكنك تحديد الرقم أعلاه ونسخه يدويًا.
            </span>
          ) : (
            <>
              <Copy className="w-[16px] h-[16px]" aria-hidden="true" />
              <span>نسخ رقم الطلب</span>
            </>
          )}
        </button>
      </div>

      {/* 5. Concise Order Summary */}
      <dl className="m-0 mt-[24px] py-[20px] border-t border-b border-[var(--color-border-subtle)] grid grid-cols-1 sm:grid-cols-3 gap-[16px] text-center">
        <div className="flex flex-col items-center justify-center gap-[4px]">
          <dt className="font-cairo font-normal text-[13px] leading-[1.4] text-[var(--color-text-secondary)]">
            حالة الطلب
          </dt>
          <dd
            data-testid="confirmed-order-status"
            className="m-0 font-cairo font-semibold text-[16px] leading-[1.4] text-[var(--color-primary-dark)]"
          >
            {getOrderConfirmationStatusLabel(receipt.status)}
          </dd>
        </div>

        <div className="flex flex-col items-center justify-center gap-[4px]">
          <dt className="font-cairo font-normal text-[13px] leading-[1.4] text-[var(--color-text-secondary)]">
            عدد المتقدمين
          </dt>
          <dd
            data-testid="confirmed-applicants-count"
            className="m-0 font-cairo font-semibold text-[15px] leading-[1.4] text-[var(--color-primary-dark)]"
          >
            <span
              dir="ltr"
              className="inline-block [unicode-bidi:isolate] font-nums font-bold text-[20px] leading-[1.2] tabular-nums"
            >
              {receipt.applicantsCount}
            </span>{' '}
            <span className="text-[var(--color-text-secondary)]">
              {receipt.applicantsCount === 1 ? 'فرد' : 'أفراد'}
            </span>
          </dd>
        </div>

        <div className="flex flex-col items-center justify-center gap-[4px]">
          <dt className="font-cairo font-normal text-[13px] leading-[1.4] text-[var(--color-text-secondary)]">
            إجمالي التكلفة
          </dt>
          <dd
            data-testid="confirmed-total-amount"
            className="m-0 font-cairo font-semibold text-[14px] leading-[1.4] text-[var(--color-primary-dark)]"
          >
            <span
              dir="ltr"
              className="inline-block [unicode-bidi:isolate] font-nums font-bold text-[20px] leading-[1.2] tabular-nums"
            >
              {formatEgpAmount(receipt.totalAmountEgp)}
            </span>{' '}
            <span className="text-[var(--color-text-secondary)]">
              {VISA_SERVICE_CONFIG.currencyLabelAr}
            </span>
          </dd>
        </div>
      </dl>

      {/* 6. Next Step */}
      <div className="mt-[24px] text-right">
        <h2 className="m-0 font-cairo font-bold text-[15px] md:text-[16px] leading-[1.4] text-[var(--color-primary-dark)]">
          ما الخطوة التالية؟
        </h2>
        <p className="m-0 mt-[8px] font-cairo font-normal text-[14px] leading-[1.6] text-[var(--color-text-secondary)]">
          يراجع فريق نشكا طلبك، ويتواصل معك لاستكمال الإجراءات.
        </p>
      </div>

      {/* 7. Primary Action */}
      <div className="mt-[24px]">
        <Link
          to={trackPath}
          state={trackState}
          onClick={() =>
            trackCtaClick({
              button_name: 'post_submit_track_application',
              button_location: 'submission_confirmed_panel',
              section_name: 'order_confirmation',
              event_source: 'apply_page',
              target_path: '/track',
            })
          }
          className="w-full min-h-[48px] md:min-h-[50px] px-[24px] rounded-[var(--radius-md)] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-text-inverse)] font-cairo font-bold text-[15px] md:text-[16px] leading-[1.4] inline-flex items-center justify-center gap-[8px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
        >
          <span>تتبع طلبك الآن</span>
          <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
        </Link>
      </div>

      {/* 8. Secondary Links */}
      <div className="mt-[16px] flex flex-wrap items-center justify-center gap-x-[24px] gap-y-[8px]">
        <a
          href={safeWhatsappShareHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackWhatsAppClick({
              button_name: 'post_submit_whatsapp_reference',
              button_location: 'submission_confirmed_panel',
              section_name: 'order_confirmation',
              event_source: 'apply_page',
            })
          }
          className="inline-flex items-center justify-center min-h-[44px] px-[8px] font-cairo font-semibold text-[13px] md:text-[14px] text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition-colors rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
        >
          مشاركة رقم الطلب
        </a>

        <Link
          to="/"
          className="inline-flex items-center justify-center min-h-[44px] px-[8px] font-cairo font-semibold text-[13px] md:text-[14px] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
        >
          العودة للرئيسية
        </Link>
      </div>
    </section>
  );
}
