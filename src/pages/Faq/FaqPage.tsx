import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MessageCircle, Phone } from 'lucide-react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { FaqAccordion } from '../../components/faq/FaqAccordion';
import { Button } from '../../components/ui/Button';
import { NashkaIcon } from '../../components/ui/NashkaIcon';
import { CONTACT_CONFIG } from '../../constants/brand';
import { FAQ_ITEMS } from '../../constants/content';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  trackCtaClick,
  trackPhoneClick,
  trackWhatsAppClick,
} from '../../tracking/trackingManager';

export function FaqPage() {
  usePageMeta({
    title: 'الأسئلة الشائعة حول التأشيرة السياحية السعودية | نشكا للسياحة',
    description:
      'إجابات تفاعلية كاملة عن تكلفة التأشيرة السياحية السعودية (9,500 جنيه)، المستندات المطلوبة، موعد البصمة، وخطوات التقديم مع نشكا للسياحة',
    robots: 'index, follow',
    canonicalPath: '/faq',
  });

  return (
    <CustomerLayout>
      <section className="bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] py-[var(--hero-stage-pt)] border-b border-[var(--color-border-hairline)]">
        <div className="nashka-container">
          <div className="flex flex-wrap items-center justify-between gap-x-[16px] gap-y-[8px]">
            <h1 className="m-0 type-page-h1 text-[var(--color-primary)]">
              الأسئلة الشائعة عن التأشيرة السياحية السعودية
            </h1>
            <Link
              to="/"
              className="inline-flex items-center gap-[8px] type-btn-sm text-[var(--color-primary)] hover:text-[var(--color-gold-accessible)] min-h-[44px] px-[8px] -mx-[8px] rounded-[var(--radius-md)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
            >
              <NashkaIcon icon={ArrowRight} size="sm" tone="inherit" />
              <span>العودة إلى الصفحة الرئيسية</span>
            </Link>
          </div>
          <p className="m-0 mt-[var(--title-description-gap)] type-body-lg text-[var(--color-text-secondary)] md:max-w-2xl">
            ابحث أو صفِّ حسب الموضوع للوصول السريع إلى كل ما يخص المستندات، التكلفة المعتمدة،
            ومواعيد البصمة لدى مركز تساهيل
          </p>
        </div>
      </section>

      <section className="pt-[var(--section-related-gap)] pb-[var(--last-section-footer-gap)] bg-[var(--color-surface-subtle)]">
        <div className="nashka-container space-y-[var(--section-subsection-gap)]">
          <FaqAccordion items={FAQ_ITEMS} enableFiltering columns={1} />

          <div
            id="service-policy"
            className="scroll-mt-[calc(var(--header-h)+16px)] rounded-[var(--radius-lg)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] space-y-[var(--card-content-gap)] shadow-[var(--shadow-card)]"
          >
            <h2 className="m-0 type-h3-panel text-[var(--color-primary)]">
              ضوابط وسياسة الخدمة والخصوصية
            </h2>
            <ul className="m-0 space-y-[var(--list-item-gap)] type-body type-prose text-[var(--color-text-secondary)] list-disc pr-[20px]">
              <li>تُستخدم بيانات ومستندات المتقدم حصريًا لتجهيز طلب التأشيرة وحجز موعد البصمة</li>
              <li>تخضع الموافقة النهائية على إصدار التأشيرة للجهات المختصة بالمملكة العربية السعودية</li>
              <li>
                تخضع الرسوم وسياسة الاسترداد لطبيعة الخدمات المنفذة والرسوم المدفوعة للجهات ومقدمي
                الخدمات، ويتم توضيح الشروط قبل بدء الإجراءات
              </li>
            </ul>
          </div>

          <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] flex flex-col md:flex-row md:items-center justify-between gap-[var(--grid-gap)] shadow-[var(--shadow-card)]">
            <div>
              <h2 className="m-0 type-h3-panel text-[var(--color-primary)]">
                جاهز لبدء طلب التأشيرة السياحية الآن؟
              </h2>
              <p className="mt-[var(--title-description-gap)] type-desc text-[var(--color-text-secondary)]">
                سجّل بياناتك وارفع صورة جواز السفر والصورة الشخصية في دقائق، أو تواصل مع مستشارينا
              </p>
            </div>
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-[12px] shrink-0">
              <Button
                to="/apply"
                variant="primary"
                size="md"
                trailingIcon={ArrowLeft}
                onClick={() =>
                  trackCtaClick({
                    button_name: 'faq_page_start_application',
                    button_location: 'faq_page_bottom_cta',
                    section_name: 'faq_page',
                    event_source: 'faq_page',
                    target_path: '/apply',
                  })
                }
              >
                <span>ابدأ الطلب الآن</span>
              </Button>
              <Button
                href={CONTACT_CONFIG.getWhatsappHref()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackWhatsAppClick({
                    button_name: 'faq_page_whatsapp',
                    button_location: 'faq_page_bottom_cta',
                    section_name: 'faq_page',
                    event_source: 'faq_page',
                  })
                }
                variant="whatsapp"
                size="md"
                leadingIcon={MessageCircle}
                leadingIconClassName="text-[var(--color-gold)]"
              >
                <span>تواصل واتساب</span>
              </Button>
              <Button
                href={CONTACT_CONFIG.getPhoneHref()}
                onClick={() =>
                  trackPhoneClick({
                    button_name: 'faq_page_phone',
                    button_location: 'faq_page_bottom_cta',
                    section_name: 'faq_page',
                    event_source: 'faq_page',
                  })
                }
                variant="outline"
                size="md"
                leadingIcon={Phone}
              >
                <span className="font-nums tabular-nums [unicode-bidi:isolate]" dir="ltr">
                  {CONTACT_CONFIG.companyPhoneDisplay}
                </span>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </CustomerLayout>
  );
}
