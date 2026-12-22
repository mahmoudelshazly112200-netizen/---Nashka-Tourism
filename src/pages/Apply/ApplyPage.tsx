import React, { useCallback, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BackToHomeLink,
  NashkaCard,
  PageLayout,
  SectionContent,
  SectionHeader,
  SectionWrapper,
} from '../../components/layout';
import {
  DocInfoDuotoneIcon,
  VisaFingerprintDuotoneIcon,
} from '../../components/ui/NashkaDuotoneIcons';
import { NashkaIconBox } from '../../components/ui/NashkaIcon';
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
    <PageLayout showPricingInFooter={false}>
      {isConfirmationView ? (
        <SectionWrapper
          variant="primary"
          surface="subtle"
          layoutPattern="centered"
          divider={false}
          className="py-[40px] md:py-[56px] lg:py-[64px]"
        >
          <OrderSuccessConfirmation
            referenceId={confirmedRefFromUrl}
            initialReceipt={navState?.confirmedReceipt}
            confirmedPhone={navState?.confirmedPhone}
          />
        </SectionWrapper>
      ) : (
        <div className="bg-[var(--color-surface-subtle)]">
          {/* Compact Page Header */}
          <SectionWrapper variant="compact" surface="canvas" className="py-[var(--hero-stage-pt)]">
            <SectionHeader
              as="h1"
              title="قدّم على تأشيرتك الآن"
              description="ارفع مستنداتك في دقائق لتبدأ نشكا تجهيز ملف تأشيرتك"
              align="start"
              spacing="none"
              actions={<BackToHomeLink />}
            />
          </SectionWrapper>

          {/* Main Wizard Section */}
          <SectionWrapper
            variant="beforeFooter"
            surface="subtle"
            layoutPattern="split"
            divider={false}
            className="pt-[var(--section-related-gap)] pb-[var(--last-section-footer-gap)]"
          >
            <SectionContent spacing="default">
              {/* Compact Reassuring Pre-Submission Notice */}
              <NashkaCard
                as="aside"
                goldAccent
                equalHeight={false}
                testId="apply-pre-notice"
                aria-label="معلومات أساسية قبل التقديم"
              >
                <div
                  className={
                    showBankStatement
                      ? 'grid grid-cols-1 md:grid-cols-2 gap-[16px] md:gap-0 md:divide-x md:divide-x-reverse md:divide-[var(--color-border-hairline)] items-center'
                      : 'flex flex-col md:flex-row md:items-center md:justify-between gap-[14px] md:gap-[28px]'
                  }
                >
                  <div
                    className={
                      showBankStatement
                        ? 'flex items-start gap-[12px] md:pl-[24px]'
                        : 'flex items-center gap-[12px] min-w-0'
                    }
                  >
                    <NashkaIconBox icon={DocInfoDuotoneIcon} size="md" tone="goldRing" shape="circle" />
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

                  <div
                    className={
                      showBankStatement
                        ? 'pt-[12px] border-t border-[var(--color-border-hairline)] md:pt-0 md:border-t-0 md:pr-[24px] flex items-center sm:items-start gap-[12px]'
                        : 'pt-[12px] border-t border-[var(--color-border-hairline)] md:pt-0 md:border-t-0 md:border-r md:border-[var(--color-border-hairline)] md:pr-[28px] flex items-center gap-[12px] shrink-0'
                    }
                  >
                    <NashkaIconBox icon={VisaFingerprintDuotoneIcon} size="md" tone="soft" shape="circle" />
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
              </NashkaCard>

              <VisaApplicationForm onOrderConfirmed={handleOrderConfirmed} />
            </SectionContent>
          </SectionWrapper>
        </div>
      )}
    </PageLayout>
  );
}
