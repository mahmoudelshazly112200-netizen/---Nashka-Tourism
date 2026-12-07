import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileSearch,
  HelpCircle,
  Mail,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { Button } from '../../components/ui/Button';
import { SelectField, TextAreaField, TextField } from '../../components/ui/FormControls';
import { NashkaIcon } from '../../components/ui/NashkaIcon';
import { CONTACT_CONFIG, VISA_SERVICE_CONFIG } from '../../constants/brand';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  trackCtaClick,
  trackEmailClick,
  trackPhoneClick,
  trackWhatsAppClick,
} from '../../tracking/trackingManager';
import { formatEgpAmount } from '../../utils/formatters';

const INQUIRY_TOPIC_OPTIONS = [
  { value: 'new_visa', label: 'تقديم طلب تأشيرة سياحية جديد' },
  { value: 'documents_biometrics', label: 'الاستفسار عن المستندات وموعد تساهيل' },
  { value: 'track_existing', label: 'متابعة حالة طلب حالي' },
  { value: 'general', label: 'استفسار عام عن الخدمات والرسوم' },
];

export function ContactPage() {
  usePageMeta({
    title: 'تواصل معنا | نشكا للسياحة',
    description:
      'تواصل مع فريق نشكا للسياحة عبر الهاتف أو واتساب أو البريد الإلكتروني للاستفسار عن التأشيرة السياحية السعودية ومتابعة الطلبات',
    robots: 'index, follow',
    canonicalPath: '/contact',
  });

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('new_visa');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<{
    fullName?: string;
    phone?: string;
    message?: string;
  }>({});
  const [submittedWhatsappUrl, setSubmittedWhatsappUrl] = useState('');

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { fullName?: string; phone?: string; message?: string } = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = 'يرجى إدخال الاسم الكامل';
    }
    const cleanPhoneDigits = phone.replace(/[^\d]/g, '');
    if (cleanPhoneDigits.length < 8) {
      nextErrors.phone = 'يرجى إدخال رقم هاتف أو واتساب صحيح';
    }
    if (!message.trim() || message.trim().length < 5) {
      nextErrors.message = 'يرجى كتابة تفاصيل استفسارك باختصار';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmittedWhatsappUrl('');
      return;
    }

    setErrors({});
    const topicLabel =
      INQUIRY_TOPIC_OPTIONS.find((opt) => opt.value === topic)?.label ||
      'استفسار عن التأشيرة السياحية';

    const composedMessage = [
      'مرحباً نشكا للسياحة، لديّ استفسار عبر صفحة تواصل معنا:',
      `الاسم: ${fullName.trim()}`,
      `الهاتف: ${phone.trim()}`,
      `الموضوع: ${topicLabel}`,
      `الرسالة: ${message.trim()}`,
    ].join('\n');

    const whatsappHref = CONTACT_CONFIG.getWhatsappHref(composedMessage);
    setSubmittedWhatsappUrl(whatsappHref);

    trackWhatsAppClick({
      button_name: 'contact_page_form_whatsapp',
      button_location: 'contact_page_form',
      section_name: 'contact_page',
      event_source: 'contact_page',
    });
  };

  return (
    <CustomerLayout>
      {/* Top Architectural Page Header */}
      <section className="bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] py-[var(--hero-stage-pt)] border-b border-[var(--color-border-hairline)]">
        <div className="nashka-container">
          <div className="flex flex-wrap items-center justify-between gap-x-[16px] gap-y-[8px]">
            <div>
              <p className="m-0 type-eyebrow !font-bold text-[var(--color-gold-accessible)]">
                خدمة عملاء نشكا للسياحة
              </p>
              <h1 className="m-0 mt-[var(--hero-eyebrow-h1-gap)] type-page-h1 text-[var(--color-primary)]">
                تواصل معنا
              </h1>
            </div>

            <Link
              to="/"
              className="inline-flex items-center gap-[8px] type-btn-sm text-[var(--color-primary)] hover:text-[var(--color-gold-accessible)] min-h-[44px] px-[8px] -mx-[8px] rounded-[var(--radius-md)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
            >
              <NashkaIcon icon={ArrowRight} size="sm" tone="inherit" />
              <span>العودة إلى الصفحة الرئيسية</span>
            </Link>
          </div>

          <p className="m-0 mt-[var(--title-description-gap)] type-body-lg text-[var(--color-text-secondary)] max-w-2xl">
            فريقنا متاح للرد على جميع استفساراتك حول التأشيرة السياحية السعودية، المستندات
            المطلوبة، ومواعيد البصمة عبر القنوات المباشرة التالية
          </p>
        </div>
      </section>

      {/* Main Content Stage */}
      <section className="pt-[var(--section-related-gap)] pb-[var(--last-section-footer-gap)] bg-[var(--color-surface-subtle)]">
        <div className="nashka-container space-y-[var(--section-subsection-gap)]">
          {/* 3 Direct Communication Channel Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-[var(--grid-gap)]">
            {/* WhatsApp Channel */}
            <article className="rounded-[var(--radius-lg)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] shadow-[var(--shadow-card)] flex flex-col justify-between gap-[var(--card-content-gap)]">
              <div>
                <div className="w-11 h-11 rounded-[var(--radius-md)] bg-[var(--color-gold-soft)] border border-[var(--color-gold-border)] flex items-center justify-center">
                  <NashkaIcon icon={MessageCircle} size="md" tone="gold" />
                </div>
                <h2 className="mt-[var(--card-icon-title-gap)] type-h3 text-[var(--color-primary)]">
                  واتساب المباشر
                </h2>
                <p className="mt-[var(--card-title-desc-gap)] type-desc text-[var(--color-text-secondary)]">
                  أسرع وسيلة للاستفسار الفوري وإرسال الأسئلة حول المستندات والمواعيد
                </p>
                <p
                  dir="ltr"
                  className="mt-[12px] type-numeral font-nums text-[var(--color-text-primary)] tabular-nums [unicode-bidi:isolate] text-right"
                >
                  {CONTACT_CONFIG.whatsappIntlDisplay}
                </p>
              </div>

              <Button
                href={CONTACT_CONFIG.getWhatsappHref()}
                target="_blank"
                rel="noopener noreferrer"
                variant="whatsapp"
                size="md"
                fullWidth
                leadingIcon={MessageCircle}
                leadingIconClassName="text-[var(--color-gold)]"
                onClick={() =>
                  trackWhatsAppClick({
                    button_name: 'contact_page_whatsapp_card',
                    button_location: 'contact_channels_grid',
                    section_name: 'contact_page',
                    event_source: 'contact_page',
                  })
                }
              >
                <span>مراسلة عبر واتساب</span>
              </Button>
            </article>

            {/* Phone Channel */}
            <article className="rounded-[var(--radius-lg)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] shadow-[var(--shadow-card)] flex flex-col justify-between gap-[var(--card-content-gap)]">
              <div>
                <div className="w-11 h-11 rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] flex items-center justify-center">
                  <NashkaIcon icon={Phone} size="md" tone="primary" />
                </div>
                <h2 className="mt-[var(--card-icon-title-gap)] type-h3 text-[var(--color-primary)]">
                  الاتصال الهاتفي
                </h2>
                <p className="mt-[var(--card-title-desc-gap)] type-desc text-[var(--color-text-secondary)]">
                  تحدث مباشرة مع مستشار التأشيرات لتوضيح الإجراءات والرسوم المعتمدة
                </p>
                <p
                  dir="ltr"
                  className="mt-[12px] type-numeral font-nums text-[var(--color-text-primary)] tabular-nums [unicode-bidi:isolate] text-right"
                >
                  {CONTACT_CONFIG.companyPhoneIntlDisplay}
                </p>
              </div>

              <Button
                href={CONTACT_CONFIG.getPhoneHref()}
                variant="primary"
                size="md"
                fullWidth
                leadingIcon={Phone}
                leadingIconClassName="text-[var(--color-gold)]"
                onClick={() =>
                  trackPhoneClick({
                    button_name: 'contact_page_phone_card',
                    button_location: 'contact_channels_grid',
                    section_name: 'contact_page',
                    event_source: 'contact_page',
                  })
                }
              >
                <span>اتصال مباشر الآن</span>
              </Button>
            </article>

            {/* Email Channel */}
            <article className="rounded-[var(--radius-lg)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] shadow-[var(--shadow-card)] flex flex-col justify-between gap-[var(--card-content-gap)]">
              <div>
                <div className="w-11 h-11 rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] flex items-center justify-center">
                  <NashkaIcon icon={Mail} size="md" tone="primary" />
                </div>
                <h2 className="mt-[var(--card-icon-title-gap)] type-h3 text-[var(--color-primary)]">
                  البريد الإلكتروني الرسمي
                </h2>
                <p className="mt-[var(--card-title-desc-gap)] type-desc text-[var(--color-text-secondary)]">
                  لاستفسارات الشركات والمراسلات الرسمية ومتابعة الملاحظات المكتوبة
                </p>
                <p
                  dir="ltr"
                  className="mt-[12px] type-desc font-english !font-bold text-[var(--color-text-primary)] break-all [unicode-bidi:isolate] text-right"
                >
                  {CONTACT_CONFIG.email}
                </p>
              </div>

              <Button
                href={`mailto:${CONTACT_CONFIG.email}`}
                variant="outline"
                size="md"
                fullWidth
                leadingIcon={Mail}
                onClick={() =>
                  trackEmailClick({
                    button_name: 'contact_page_email_card',
                    button_location: 'contact_channels_grid',
                    section_name: 'contact_page',
                    event_source: 'contact_page',
                  })
                }
              >
                <span>إرسال بريد إلكتروني</span>
              </Button>
            </article>
          </div>

          {/* Inquiry Form + Company Summary Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--grid-gap)] items-start">
            {/* Quick Direct Inquiry Form */}
            <form
              onSubmit={handleInquirySubmit}
              noValidate
              className="lg:col-span-7 rounded-[var(--radius-lg)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] shadow-[var(--shadow-card)] space-y-[var(--form-gap)]"
            >
              <div className="border-b border-[var(--color-border-hairline)] pb-[16px]">
                <h2 className="m-0 type-h3-panel text-[var(--color-primary)]">
                  أرسل استفسارك مباشرة
                </h2>
                <p className="mt-[var(--title-description-gap)] type-desc text-[var(--color-text-secondary)]">
                  اكتب بياناتك ورسالتك وسيتم تجهيزها وإرسالها فورًا لفريق نشكا عبر واتساب
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--form-gap)]">
                <TextField
                  label="الاسم الكامل"
                  placeholder="أدخل اسمك الكامل"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  error={errors.fullName}
                  requiredMark
                />

                <TextField
                  label="رقم الهاتف أو الواتساب"
                  type="tel"
                  inputMode="tel"
                  inputDir="ltr"
                  placeholder="010XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  error={errors.phone}
                  requiredMark
                />
              </div>

              <SelectField
                label="موضوع الاستفسار"
                options={INQUIRY_TOPIC_OPTIONS}
                value={topic}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setTopic(e.target.value)}
              />

              <TextAreaField
                label="تفاصيل الاستفسار"
                placeholder="اكتب استفسارك حول التأشيرة السياحية أو عدد المسافرين أو موعد السفر المقترح"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                error={errors.message}
                requiredMark
              />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-[12px] pt-[var(--space-1)]">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  trailingIcon={Send}
                  trailingIconClassName="text-[var(--color-gold)]"
                >
                  <span>تجهيز الاستفسار عبر واتساب</span>
                </Button>
              </div>

              {submittedWhatsappUrl && (
                <div
                  role="status"
                  className="rounded-[var(--radius-md)] bg-[var(--color-success-bg)] border border-[var(--color-success-border)] p-[16px] flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]"
                >
                  <div className="flex items-start gap-[12px]">
                    <CheckCircle2 className="w-5 h-5 text-[var(--color-success-text)] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="type-label text-[var(--color-text-primary)]">
                        تم تجهيز رسالة استفسارك بنجاح
                      </p>
                      <p className="type-caption text-[var(--color-text-secondary)] mt-[4px]">
                        اضغط على زر فتح واتساب لإرسال رسالتك الجاهزة مباشرة لفريق نشكا
                      </p>
                    </div>
                  </div>
                  <Button
                    href={submittedWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="whatsapp"
                    size="sm"
                    leadingIcon={MessageCircle}
                    leadingIconClassName="text-[var(--color-gold)]"
                  >
                    <span>فتح واتساب</span>
                  </Button>
                </div>
              )}
            </form>

            {/* Official Info & Helpful Self-Service Shortcuts */}
            <aside className="lg:col-span-5 space-y-[var(--grid-gap-compact)]">
              <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] shadow-[var(--shadow-card)] space-y-[var(--card-content-gap)]">
                <div className="flex items-center gap-[12px] border-b border-[var(--color-border-hairline)] pb-[12px]">
                  <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] flex items-center justify-center shrink-0">
                    <NashkaIcon icon={Building2} size="sm" tone="primary" />
                  </div>
                  <div>
                    <h2 className="m-0 type-h3 text-[var(--color-primary)]">
                      بيانات نشكا للسياحة الرسمية
                    </h2>
                    <p className="m-0 type-caption text-[var(--color-text-secondary)]">
                      {CONTACT_CONFIG.brandNameAr} ·{' '}
                      <span className="font-english inline-block [unicode-bidi:isolate]" dir="ltr">
                        {CONTACT_CONFIG.brandNameEn}
                      </span>
                    </p>
                  </div>
                </div>

                <ul className="space-y-[var(--list-item-gap)] type-desc text-[var(--color-text-primary)] m-0 p-0 list-none">
                  <li className="flex items-center justify-between gap-[8px] py-[8px] border-b border-[var(--color-surface-subtle)]">
                    <span className="text-[var(--color-text-secondary)]">الخدمة الرئيسية</span>
                    <span className="font-bold text-[var(--color-primary)]">
                      {VISA_SERVICE_CONFIG.serviceNameAr}
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-[8px] py-[8px] border-b border-[var(--color-surface-subtle)]">
                    <span className="text-[var(--color-text-secondary)]">التكلفة المعتمدة للفرد</span>
                    <span className="font-bold tabular-nums text-[var(--color-text-primary)]">
                      <span dir="ltr" className="inline-block [unicode-bidi:isolate] font-nums tabular-nums">
                        {formatEgpAmount(VISA_SERVICE_CONFIG.pricePerPersonEgp)}
                      </span>{' '}
                      {VISA_SERVICE_CONFIG.currencyLabelAr}
                    </span>
                  </li>
                  {CONTACT_CONFIG.commercialRegisterNo && (
                    <li className="flex items-center justify-between gap-[8px] py-[8px] border-b border-[var(--color-surface-subtle)]">
                      <span className="text-[var(--color-text-secondary)]">السجل التجاري</span>
                      <span className="font-nums font-bold tabular-nums [unicode-bidi:isolate]" dir="ltr">
                        {CONTACT_CONFIG.commercialRegisterNo}
                      </span>
                    </li>
                  )}
                  {CONTACT_CONFIG.tourismLicenseNo && (
                    <li className="flex items-center justify-between gap-[8px] py-[8px]">
                      <span className="text-[var(--color-text-secondary)]">الترخيص السياحي</span>
                      <span className="font-nums font-bold tabular-nums [unicode-bidi:isolate]" dir="ltr">
                        {CONTACT_CONFIG.tourismLicenseNo}
                      </span>
                    </li>
                  )}
                </ul>

                <div className="rounded-[var(--radius-md)] bg-[var(--color-gold-soft)] border border-[var(--color-gold-border)] p-[16px] flex items-start gap-[12px]">
                  <ShieldCheck className="w-4 h-4 text-[var(--color-gold-accessible)] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="m-0 type-caption text-[var(--color-text-secondary)]">
                    مراجعة مستنداتك مبدئيًا مجانية بالكامل قبل بدء الإجراءات، مع متابعة مستمرة
                    لموعد تساهيل حتى استلام التأشيرة
                  </p>
                </div>
              </div>

              {/* Quick Self-Service Links */}
              <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] shadow-[var(--shadow-card)] space-y-[var(--card-content-gap)]">
                <h2 className="m-0 type-h3 text-[var(--color-primary)]">
                  خدمات سريعة قد تهمك
                </h2>
                <div className="grid grid-cols-1 gap-[12px]">
                  <Link
                    to="/apply"
                    onClick={() =>
                      trackCtaClick({
                        button_name: 'contact_page_go_apply',
                        button_location: 'contact_quick_links',
                        section_name: 'contact_page',
                        event_source: 'contact_page',
                        target_path: '/apply',
                      })
                    }
                    className="flex items-center justify-between gap-[12px] min-h-[48px] px-[16px] py-[12px] rounded-[var(--radius-md)] bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-text-inverse)] type-btn transition-colors"
                  >
                    <span>ابدأ تقديم طلب التأشيرة الآن</span>
                    <ArrowLeft className="w-4 h-4 text-[var(--color-gold)] shrink-0" aria-hidden="true" />
                  </Link>

                  <Link
                    to="/track"
                    className="flex items-center justify-between gap-[12px] min-h-[48px] px-[16px] py-[12px] rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] hover:border-[var(--color-gold)] text-[var(--color-primary)] type-btn transition-colors"
                  >
                    <span className="inline-flex items-center gap-[8px]">
                      <FileSearch className="w-4 h-4 text-[var(--color-gold-accessible)] shrink-0" aria-hidden="true" />
                      <span>متابعة حالة طلب قائم</span>
                    </span>
                    <ArrowLeft className="w-4 h-4 text-[var(--color-gold-accessible)] shrink-0" aria-hidden="true" />
                  </Link>

                  <Link
                    to="/faq"
                    className="flex items-center justify-between gap-[12px] min-h-[48px] px-[16px] py-[12px] rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] hover:border-[var(--color-gold)] text-[var(--color-primary)] type-btn transition-colors"
                  >
                    <span className="inline-flex items-center gap-[8px]">
                      <HelpCircle className="w-4 h-4 text-[var(--color-gold-accessible)] shrink-0" aria-hidden="true" />
                      <span>تصفح الأسئلة الشائعة</span>
                    </span>
                    <ArrowLeft className="w-4 h-4 text-[var(--color-gold-accessible)] shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </CustomerLayout>
  );
}
