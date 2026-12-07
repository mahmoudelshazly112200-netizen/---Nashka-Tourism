import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Fingerprint, Info } from 'lucide-react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { NashkaIcon } from '../../components/ui/NashkaIcon';
import { APPLICATION_FORM_CONFIG } from '../../constants/brand';
import { BIOMETRIC_REQUIREMENT_CALLOUT } from '../../constants/content';
import { VisaApplicationForm } from '../../forms/VisaApplicationForm';
import { usePageMeta } from '../../hooks/usePageMeta';

export function ApplyPage() {
  usePageMeta({
    title: 'قدّم على التأشيرة السياحية السعودية | نشكا للسياحة',
    description:
      'قدّم طلب التأشيرة السياحية السعودية أونلاين مع شركة نشكا للسياحة عبر رفع جواز السفر والصورة الشخصية واستلام رقم مرجع فوري',
    robots: 'index, follow',
    canonicalPath: '/apply',
  });

  const showBankStatement = APPLICATION_FORM_CONFIG.showBankStatementRequirement;

  return (
    <CustomerLayout showPricingInFooter={false}>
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
                <span>السابق</span>
              </Link>
            </div>

            <p className="m-0 type-body-lg text-[var(--color-text-secondary)]">
              أدخل بياناتك لبدء طلبك مع نشكا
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
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 rounded-[var(--radius-sm)] bg-[var(--color-gold-soft)] border border-[var(--color-gold-border)] flex items-center justify-center shrink-0 mt-[2px]"
                  >
                    <NashkaIcon icon={Info} size="sm" tone="gold" />
                  </span>
                  <ul className="m-0 p-0 list-none flex-1 min-w-0 space-y-[var(--list-item-gap)] type-desc text-[var(--color-text-secondary)]">
                    <li className="text-[var(--color-text-primary)] font-semibold">
                      لبدء الإجراءات، أرفق{' '}
                      <strong className="text-[var(--color-primary)] font-bold">
                        صورة جواز السفر وصورة شخصية حديثة
                      </strong>
                    </li>
                    {showBankStatement && (
                      <li>
                        <strong className="text-[var(--color-text-primary)]">كشف الحساب البنكي:</strong> يُستكمل لاحقاً أثناء
                        موعد البصمة في مركز تساهيل فقط (بحد أدنى{' '}
                        <span dir="ltr" className="inline-block [unicode-bidi:isolate] font-nums font-semibold text-[var(--color-text-primary)]">
                          50,000
                        </span>{' '}
                        جنيه مصري) ولا يعوق بدء طلبك الآن
                      </li>
                    )}
                  </ul>
                </div>

                <div className="pt-[12px] border-t border-[var(--color-border-hairline)] md:pt-0 md:border-t-0 md:pr-[24px] flex items-center sm:items-start gap-[12px]">
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 rounded-[var(--radius-sm)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] flex items-center justify-center shrink-0 sm:mt-[2px]"
                  >
                    <Fingerprint className="w-4 h-4 text-[var(--color-primary)]" strokeWidth={1.9} />
                  </span>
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

            <VisaApplicationForm />
          </div>
        </section>
      </div>
    </CustomerLayout>
  );
}
