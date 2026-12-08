import React, { useCallback, useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Fingerprint, Info } from 'lucide-react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { NashkaIcon } from '../../components/ui/NashkaIcon';
import { APPLICATION_FORM_CONFIG } from '../../constants/brand';
import { BIOMETRIC_REQUIREMENT_CALLOUT } from '../../constants/content';
import { OrderSuccessConfirmation } from '../../forms/OrderSuccessConfirmation';
import { VisaApplicationForm } from '../../forms/VisaApplicationForm';
import { usePageMeta } from '../../hooks/usePageMeta';
import { OrderReceiptSummary } from '../../types/visa';

export function ApplyPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const confirmedRefFromUrl = searchParams.get('confirmed')?.trim() || '';
  const isConfirmationView = Boolean(confirmedRefFromUrl);

  const navState =
    (location.state as {
      confirmedReceipt?: OrderReceiptSummary;
      confirmedPhone?: string;
    } | null) || null;

  usePageMeta(
    isConfirmationView
      ? {
          title: 'تم استلام طلب التأشيرة | نشكا للسياحة',
          description:
            'تأكيد استلام طلب التأشيرة السياحية السعودية لدى نشكا للسياحة ورقم الطلب المرجعي لمتابعة الحالة.',
          robots: 'noindex, nofollow',
        }
      : {
          title: 'قدّم على التأشيرة السياحية السعودية | نشكا للسياحة',
          description:
            'قدّم طلب التأشيرة السياحية السعودية أونلاين مع شركة نشكا للسياحة عبر رفع جواز السفر والصورة الشخصية واستلام رقم مرجع فوري',
          robots: 'index, follow',
          canonicalPath: '/apply',
        }
  );

  useEffect(() => {
    if (isConfirmationView && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [isConfirmationView, confirmedRefFromUrl]);

  const handleOrderConfirmed = useCallback(
    (receipt: OrderReceiptSummary, confirmedPhone: string) => {
      navigate(`/apply?confirmed=${encodeURIComponent(receipt.referenceId)}`, {
        replace: true,
        state: {
          confirmedReceipt: receipt,
          confirmedPhone,
        },
      });
    },
    [navigate]
  );

  const showBankStatement = APPLICATION_FORM_CONFIG.showBankStatementRequirement;

  return (
    <CustomerLayout showPricingInFooter={false}>
      {isConfirmationView ? (
        <section className="bg-[var(--color-surface-subtle)] py-[40px] md:py-[56px] lg:py-[64px] px-[12px] min-[360px]:px-[16px] md:px-[32px]">
          <OrderSuccessConfirmation
            referenceId={confirmedRefFromUrl}
            initialReceipt={navState?.confirmedReceipt}
            confirmedPhone={navState?.confirmedPhone}
          />
        </section>
      ) : (
        <div className="bg-[var(--color-surface-subtle)]">
          {/* Compact Page Header */}
          <section className="bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] py-[var(--hero-stage-pt)] border-b border-[var(--color-border-hairline)]">
            <div className="nashka-container flex flex-col gap-[var(--title-description-gap)]">
              <div className="flex flex-wrap items-center justify-between gap-x-[16px] gap-y-[8px]">
                <h1 className="m-0 type-page-h1 text-[var(--color-primary)]">
                  قدّم على تأشيرتك الآن
                </h1>

                <Link
                  to="/"
                  className="inline-flex items-center gap-[8px] type-btn-sm text-[var(--color-primary)] hover:text-[var(--color-gold-accessible)] min-h-[44px] px-[8px] -mx-[8px] rounded-[var(--radius-md)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
                >
                  <NashkaIcon icon={ArrowRight} size="sm" tone="inherit" />
                  <span>العودة للرئيسية</span>
                </Link>
              </div>

              <p className="m-0 type-body-lg text-[var(--color-text-secondary)]">
                ارفع مستنداتك في دقائق لتبدأ نشكا تجهيز ملف تأشيرتك
              </p>
            </div>
          </section>

          {/* Main Wizard Section */}
          <section className="pt-[var(--section-related-gap)] pb-[var(--last-section-footer-gap)] bg-[var(--color-surface-subtle)]">
            <div className="nashka-container space-y-[var(--section-subsection-gap)]">
              {/* Compact Reassuring Pre-Submission Notice */}
              <aside
                aria-label="معلومات أساسية قبل التقديم"
                data-testid="apply-pre-notice"
                className="rounded-[var(--radius-lg)] border border-[var(--color-gold-border)] bg-[var(--color-surface-canvas)] p-[var(--card-padding)] shadow-[var(--shadow-card)]"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--grid-gap-compact)] md:divide-x md:divide-x-reverse md:divide-[var(--color-border-hairline)]">
                  <div className="flex items-start gap-[12px]">
                    <NashkaIcon icon={Info} size="md" tone="gold" className="shrink-0 mt-[2px]" />
                    <ul className="m-0 p-0 list-none flex-1 min-w-0 space-y-[var(--list-item-gap)] type-desc text-[var(--color-text-secondary)]">
                      <li className="text-[var(--color-text-primary)] font-semibold">
                        لبدء الإجراءات، أرفق{' '}
                        <strong className="text-[var(--color-primary)] font-bold">
                          صورة جواز السفر وصورة شخصية حديثة
                        </strong>
                      </li>
                      {showBankStatement && (
                        <li>
                          <strong className="text-[var(--color-text-primary)]">كشف الحساب البنكي:</strong> يُطلب لاحقاً أثناء
                          موعد البصمة في تساهيل فقط (بحد أدنى{' '}
                          <span dir="ltr" className="inline-block [unicode-bidi:isolate] font-nums font-semibold text-[var(--color-text-primary)]">
                            50,000
                          </span>{' '}
                          جنيه) ولا يعوق بدء طلبك الآن
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="pt-[12px] border-t border-[var(--color-border-hairline)] md:pt-0 md:border-t-0 md:pr-[24px] flex items-center sm:items-start gap-[12px]">
                    <Fingerprint
                      aria-hidden="true"
                      className="w-[20px] h-[20px] text-[var(--color-primary)] shrink-0 sm:mt-[2px]"
                      strokeWidth={1.9}
                    />
                    <p className="m-0 flex-1 min-w-0 type-desc text-[var(--color-text-primary)]">
                      <span className="sm:hidden font-bold text-[var(--color-primary)]">
                        الحضور الشخصي مطلوب لتسجيل البصمة
                      </span>
                      <span className="hidden sm:inline">
                        <strong className="font-bold text-[var(--color-primary)]">
                          {BIOMETRIC_REQUIREMENT_CALLOUT.title}:
                        </strong>{' '}
                        {BIOMETRIC_REQUIREMENT_CALLOUT.description}
                      </span>
                    </p>
                  </div>
                </div>
              </aside>

              <VisaApplicationForm onOrderConfirmed={handleOrderConfirmed} />
            </div>
          </section>
        </div>
      )}
    </CustomerLayout>
  );
}
