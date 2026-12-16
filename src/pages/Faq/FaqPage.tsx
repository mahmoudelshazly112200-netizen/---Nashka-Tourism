import React from 'react';
import {
  BackToHomeLink,
  NashkaCard,
  PageLayout,
  SectionActions,
  SectionContent,
  SectionHeader,
  SectionWrapper,
} from '../../components/layout';
import { FaqAccordion } from '../../components/faq/FaqAccordion';
import { Button } from '../../components/ui/Button';
import {
  NavArrowRtlDuotoneIcon,
  NavPhoneDuotoneIcon,
  NavWhatsappDuotoneIcon,
} from '../../components/ui/NashkaDuotoneIcons';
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
      'إجابات تفاعلية كاملة عن تكلفة التأشيرة السياحية السعودية (7,400 جنيه)، المستندات المطلوبة، موعد البصمة، وخطوات التقديم مع نشكا للسياحة',
    robots: 'index, follow',
    canonicalPath: '/faq',
  });

  return (
    <PageLayout>
      <SectionWrapper variant="compact" surface="canvas" className="py-[var(--hero-stage-pt)]">
        <SectionHeader
          as="h1"
          title="الأسئلة الشائعة عن التأشيرة السياحية السعودية"
          description="ابحث أو صفِّ حسب الموضوع للوصول السريع إلى كل ما يخص المستندات، التكلفة المعتمدة، ومواعيد البصمة لدى مركز تساهيل"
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
          <FaqAccordion items={FAQ_ITEMS} enableFiltering columns={2} />

          <NashkaCard
            as="div"
            id="service-policy"
            equalHeight={false}
            padding="standard"
            className="scroll-mt-[calc(var(--header-h)+16px)] space-y-[var(--card-content-gap)]"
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
          </NashkaCard>

          <NashkaCard
            as="div"
            equalHeight={false}
            padding="standard"
            direction="col-to-row-md"
            className="md:items-center justify-between gap-[var(--grid-gap)]"
          >
            <div>
              <h2 className="m-0 type-h3-panel text-[var(--color-primary)]">
                جاهز لبدء طلب التأشيرة السياحية الآن؟
              </h2>
              <p className="mt-[var(--title-description-gap)] type-desc text-[var(--color-text-secondary)]">
                سجّل بياناتك وارفع صورة جواز السفر والصورة الشخصية في دقائق، أو تواصل مع مستشارينا
              </p>
            </div>
            <SectionActions align="end" spacing="none" fullWidth={false} className="shrink-0">
              <Button
                to="/apply"
                variant="primary"
                size="md"
                mobileFullWidth
                trailingIcon={NavArrowRtlDuotoneIcon}
                animateTrailingArrow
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
                <span>قدّم طلبك الآن</span>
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
                mobileFullWidth
                leadingIcon={NavWhatsappDuotoneIcon}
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
                variant="secondary"
                size="md"
                mobileFullWidth
                leadingIcon={NavPhoneDuotoneIcon}
              >
                <span className="font-nums tabular-nums [unicode-bidi:isolate]" dir="ltr">
                  {CONTACT_CONFIG.companyPhoneDisplay}
                </span>
              </Button>
            </SectionActions>
          </NashkaCard>
        </SectionContent>
      </SectionWrapper>
    </PageLayout>
  );
}
