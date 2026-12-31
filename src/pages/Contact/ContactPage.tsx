import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  ExternalLink,
  Home,
  Loader2,
  Mail,
  MapPin,
  PhoneCall,
  Send,
} from 'lucide-react';
import contactHeroBanner from '../../assets/images/contact_hero_travelers_1798742132276.jpg';
import { PageLayout } from '../../components/layout';
import { CONTACT_CONFIG } from '../../constants/brand';
import { usePageMeta } from '../../hooks/usePageMeta';
import { TRACKING_CONFIG } from '../../tracking/config';
import { getConsentState, subscribeConsent } from '../../tracking/consentManager';
import {
  trackCtaClick,
  trackEmailClick,
  trackPhoneClick,
} from '../../tracking/trackingManager';

const OFFICE_ADDRESS_AR =
  '5 شارع محمد الشرقاوي، متفرع من شارع اللبيني، الملك فيصل، الجيزة';

const OFFICE_HOURS_AR = 'من 10 صباحًا حتى 7 مساءً';

const GOOGLE_MAPS_LINK_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  OFFICE_ADDRESS_AR
)}`;

const GOOGLE_MAPS_EMBED_URL = `https://maps.google.com/maps?q=${encodeURIComponent(
  OFFICE_ADDRESS_AR
)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

const SERVICE_OPTIONS = [
  { value: '', label: 'اختر الخدمة المطلوبة' },
  { value: 'tourist_visa', label: 'التأشيرة السياحية السعودية' },
  { value: 'electronic_tourist_visa', label: 'التأشيرة السياحية الإلكترونية' },
  { value: 'umrah_visa', label: 'تأشيرة العمرة' },
  { value: 'other', label: 'استفسار آخر' },
] as const;

type FormErrors = {
  fullName?: string;
  phone?: string;
  email?: string;
  service?: string;
  message?: string;
  form?: string;
};

type SubmitSuccessState = {
  inquiryId: string;
  receivedAtIso: string;
};

function normalizeDigitsForValidation(value: string): string {
  return value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\s\-()]/g, '');
}

function canAutoLoadMapFromConsent(): boolean {
  if (!TRACKING_CONFIG.CONSENT_REQUIRED) return true;
  const consent = getConsentState();
  if (consent.decision === 'pending') return false;
  return Boolean(consent.analytics || consent.marketing);
}

export function ContactPage() {
  usePageMeta({
    title: 'تواصل معنا | نشكا للسياحة',
    description:
      'تواصل مع فريق نشكا للسياحة للاستفسار عن خدمات التأشيرات السعودية ومتابعة طلباتك عبر الهاتف أو البريد الإلكتروني أو زيارة المقر الرئيسي.',
    robots: 'index, follow',
    canonicalPath: '/contact',
  });

  const baseId = useId();
  const fullNameId = `${baseId}-full-name`;
  const phoneId = `${baseId}-phone`;
  const emailId = `${baseId}-email`;
  const serviceId = `${baseId}-service`;
  const messageId = `${baseId}-message`;
  const websiteId = `${baseId}-website`;

  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successState, setSuccessState] = useState<SubmitSuccessState | null>(null);

  const [mapAllowedByConsent, setMapAllowedByConsent] = useState<boolean>(() =>
    canAutoLoadMapFromConsent()
  );
  const [mapManuallyEnabled, setMapManuallyEnabled] = useState(false);

  const submitLockRef = useRef(false);
  const errorStatusRef = useRef<HTMLParagraphElement>(null);
  const successStatusRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    setMapAllowedByConsent(canAutoLoadMapFromConsent());
    const unsubscribe = subscribeConsent(() => {
      setMapAllowedByConsent(canAutoLoadMapFromConsent());
    });
    return unsubscribe;
  }, []);

  const shouldRenderMapIframe = mapAllowedByConsent || mapManuallyEnabled;
  const hasVisibleErrors = Boolean(
    errors.form ||
      errors.fullName ||
      errors.phone ||
      errors.email ||
      errors.service ||
      errors.message
  );

  const validateClientForm = (): FormErrors => {
    const next: FormErrors = {};
    const trimmedName = fullName.trim();
    const compactPhone = normalizeDigitsForValidation(phone.trim());
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 3) {
      next.fullName = 'يرجى إدخال الاسم بالكامل (3 أحرف على الأقل)';
    }
    if (!/^\+?\d{8,15}$/.test(compactPhone)) {
      next.phone = 'يرجى إدخال رقم هاتف صحيح';
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      next.email = 'يرجى إدخال بريد إلكتروني صحيح';
    }
    if (!service) {
      next.service = 'يرجى اختيار الخدمة المطلوبة';
    }
    if (trimmedMessage.length < 10) {
      next.message = 'يرجى كتابة تفاصيل استفسارك (10 أحرف على الأقل)';
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitLockRef.current || isSubmitting) return;

    const clientErrors = validateClientForm();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setSuccessState(null);
      window.requestAnimationFrame(() => {
        errorStatusRef.current?.focus();
      });
      return;
    }

    setErrors({});
    setSuccessState(null);
    setIsSubmitting(true);
    submitLockRef.current = true;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          service,
          message: message.trim(),
          website: honeypot,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        inquiryId?: string;
        receivedAtIso?: string;
        error?: string;
        fieldErrors?: Partial<FormErrors>;
      } | null;

      if (!response.ok || !payload?.ok || !payload.inquiryId) {
        setErrors({
          ...(payload?.fieldErrors || {}),
          form:
            payload?.error ||
            'تعذر إرسال رسالتك حاليًا. يرجى التحقق من البيانات والمحاولة مرة أخرى.',
        });
        window.requestAnimationFrame(() => {
          errorStatusRef.current?.focus();
        });
        return;
      }

      setSuccessState({
        inquiryId: payload.inquiryId,
        receivedAtIso: payload.receivedAtIso || new Date().toISOString(),
      });
      setFullName('');
      setPhone('');
      setEmail('');
      setService('');
      setMessage('');
      setHoneypot('');

      // Fire non-PII event strictly after confirmed server receipt
      trackCtaClick({
        button_name: 'contact_inquiry_submitted',
        button_location: 'contact_page_form',
        section_name: 'contact_inquiry_section',
        event_source: 'contact_page',
      });

      window.requestAnimationFrame(() => {
        successStatusRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
        successStatusRef.current?.focus();
      });
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      setErrors({
        form: isTimeout
          ? 'انتهت مهلة الاتصال بالخادم، يرجى المحاولة مرة أخرى.'
          : 'تعذر الاتصال بالخادم حاليًا، يرجى المحاولة مرة أخرى.',
      });
      window.requestAnimationFrame(() => {
        errorStatusRef.current?.focus();
      });
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmitting(false);
      submitLockRef.current = false;
    }
  };

  return (
    <PageLayout>
      <div className="contact-page" dir="rtl">
        {/* 02. Panoramic Hero Banner */}
        <div className="contact-hero-shell">
          <div className="contact-hero" role="region" aria-labelledby="contact-page-title">
            {!heroImageFailed && (
              <img
                src={contactHeroBanner}
                alt="مسافران يحملان جوازات السفر وتذاكر الصعود استعدادًا لرحلتهما"
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setHeroImageFailed(true)}
                className="contact-hero-image"
              />
            )}

            <div className="contact-container contact-hero-content">
              <h1 id="contact-page-title" className="contact-hero-title">
                تواصل معنا
              </h1>

              <nav aria-label="مسار الصفحة">
                <ol className="contact-breadcrumb">
                  <li>
                    <Link to="/">
                      <Home aria-hidden="true" />
                      <span>الرئيسية</span>
                    </Link>
                  </li>
                  <li aria-hidden="true">/</li>
                  <li aria-current="page">تواصل معنا</li>
                </ol>
              </nav>
            </div>
          </div>
        </div>

        {/* 03 & 04. Contact Channels Intro + 4 Equal Cards */}
        <section
          className="contact-section contact-channels"
          aria-labelledby="contact-channels-heading"
        >
          <div className="contact-container">
            <div className="contact-section-heading">
              <span className="contact-eyebrow">قنوات التواصل</span>
              <h2 id="contact-channels-heading" className="contact-section-title">
                نحن هنا لمساعدتك في كل خطوة
              </h2>
              <p className="contact-section-description">
                تواصل مع فريق نشكا للاستفسار عن خدمات التأشيرات ومتابعة طلباتك.
              </p>
            </div>

            <div className="contact-cards-grid">
              {/* Card 1: Phone */}
              <a
                href={CONTACT_CONFIG.getPhoneHref()}
                className="contact-card"
                onClick={() =>
                  trackPhoneClick({
                    button_name: 'contact_card_phone',
                    button_location: 'contact_channels_grid',
                    section_name: 'contact_channels',
                    event_source: 'contact_page',
                  })
                }
              >
                <span className="contact-card-icon" aria-hidden="true">
                  <PhoneCall />
                </span>
                <h3 className="contact-card-title">اتصل بنا</h3>
                <p className="contact-card-description">
                  <span dir="ltr" className="contact-card-value">
                    {CONTACT_CONFIG.companyPhoneIntlDisplay}
                  </span>
                </p>
              </a>

              {/* Card 2: Email */}
              <a
                href={`mailto:${CONTACT_CONFIG.email}`}
                className="contact-card"
                onClick={() =>
                  trackEmailClick({
                    button_name: 'contact_card_email',
                    button_location: 'contact_channels_grid',
                    section_name: 'contact_channels',
                    event_source: 'contact_page',
                  })
                }
              >
                <span className="contact-card-icon" aria-hidden="true">
                  <Mail />
                </span>
                <h3 className="contact-card-title">البريد الإلكتروني</h3>
                <p className="contact-card-description">
                  <span dir="ltr" className="contact-card-value">
                    {CONTACT_CONFIG.email}
                  </span>
                </p>
              </a>

              {/* Card 3: HQ Address */}
              <a
                href={GOOGLE_MAPS_LINK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-card"
              >
                <span className="contact-card-icon" aria-hidden="true">
                  <MapPin />
                </span>
                <h3 className="contact-card-title">المقر الرئيسي</h3>
                <p className="contact-card-description">{OFFICE_ADDRESS_AR}</p>
              </a>

              {/* Card 4: Working Hours (no invented working days) */}
              <div className="contact-card">
                <span className="contact-card-icon" aria-hidden="true">
                  <Clock />
                </span>
                <h3 className="contact-card-title">مواعيد العمل</h3>
                <p className="contact-card-description">{OFFICE_HOURS_AR}</p>
              </div>
            </div>
          </div>
        </section>

        {/* 05. Two-Column Inquiry Form & Google Map */}
        <section
          className="contact-section contact-main-section"
          aria-labelledby="contact-form-heading"
        >
          <div className="contact-container">
            <div className="contact-main-grid">
              {/* Form Column (Right in RTL) */}
              <div className="contact-form-panel">
                <div className="contact-form-heading">
                  <span className="contact-eyebrow">أرسل استفسارك</span>
                  <h2 id="contact-form-heading" className="contact-section-title">
                    كيف يمكننا مساعدتك؟
                  </h2>
                  <p className="contact-section-description">
                    اترك بياناتك واستفسارك، وسيتواصل معك فريقنا في أقرب وقت خلال مواعيد العمل.
                  </p>
                </div>

                <form className="contact-form" onSubmit={handleSubmit} noValidate>
                  {/* Anti-bot honeypot field */}
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor={websiteId}>الموقع الإلكتروني</label>
                    <input
                      id={websiteId}
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  {hasVisibleErrors && (
                    <p
                      ref={errorStatusRef}
                      tabIndex={-1}
                      role="alert"
                      className="contact-form-status contact-form-status--error"
                    >
                      {errors.form || 'يرجى مراجعة الحقول الموضحة أدناه قبل الإرسال.'}
                    </p>
                  )}

                  {successState && (
                    <p
                      ref={successStatusRef}
                      tabIndex={-1}
                      role="status"
                      className="contact-form-status contact-form-status--success"
                    >
                      تم استلام رسالتك بنجاح برقم مرجعي{' '}
                      <span dir="ltr" className="contact-card-value">
                        {successState.inquiryId}
                      </span>{' '}
                      وسيتواصل معك فريقنا خلال مواعيد العمل.
                    </p>
                  )}

                  <div className="contact-form-grid">
                    {/* Full Name */}
                    <div className="contact-field">
                      <label htmlFor={fullNameId} className="contact-label">
                        الاسم بالكامل{' '}
                        <span className="contact-required" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <input
                        id={fullNameId}
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        placeholder="أدخل اسمك بالكامل"
                        className="contact-input"
                        value={fullName}
                        aria-invalid={Boolean(errors.fullName)}
                        aria-describedby={errors.fullName ? `${fullNameId}-error` : undefined}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName || errors.form) {
                            setErrors((prev) => ({ ...prev, fullName: undefined, form: undefined }));
                          }
                        }}
                      />
                      {errors.fullName && (
                        <p id={`${fullNameId}-error`} className="contact-field-error" role="alert">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    {/* Phone */}
                    <div className="contact-field">
                      <label htmlFor={phoneId} className="contact-label">
                        رقم الهاتف{' '}
                        <span className="contact-required" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <input
                        id={phoneId}
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="010XXXXXXXX"
                        className="contact-input"
                        value={phone}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? `${phoneId}-error` : undefined}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone || errors.form) {
                            setErrors((prev) => ({ ...prev, phone: undefined, form: undefined }));
                          }
                        }}
                      />
                      {errors.phone && (
                        <p id={`${phoneId}-error`} className="contact-field-error" role="alert">
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    {/* Optional Email */}
                    <div className="contact-field">
                      <label htmlFor={emailId} className="contact-label">
                        البريد الإلكتروني (اختياري)
                      </label>
                      <input
                        id={emailId}
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        placeholder="name@example.com"
                        className="contact-input"
                        value={email}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? `${emailId}-error` : undefined}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email || errors.form) {
                            setErrors((prev) => ({ ...prev, email: undefined, form: undefined }));
                          }
                        }}
                      />
                      {errors.email && (
                        <p id={`${emailId}-error`} className="contact-field-error" role="alert">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    {/* Service */}
                    <div className="contact-field">
                      <label htmlFor={serviceId} className="contact-label">
                        الخدمة المطلوبة{' '}
                        <span className="contact-required" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <select
                        id={serviceId}
                        name="service"
                        className="contact-select"
                        value={service}
                        aria-invalid={Boolean(errors.service)}
                        aria-describedby={errors.service ? `${serviceId}-error` : undefined}
                        onChange={(e) => {
                          setService(e.target.value);
                          if (errors.service || errors.form) {
                            setErrors((prev) => ({ ...prev, service: undefined, form: undefined }));
                          }
                        }}
                      >
                        {SERVICE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      {errors.service && (
                        <p id={`${serviceId}-error`} className="contact-field-error" role="alert">
                          {errors.service}
                        </p>
                      )}
                    </div>

                    {/* Message */}
                    <div className="contact-field contact-field-full">
                      <label htmlFor={messageId} className="contact-label">
                        تفاصيل الاستفسار{' '}
                        <span className="contact-required" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <textarea
                        id={messageId}
                        name="message"
                        rows={5}
                        placeholder="اكتب استفسارك حول الخدمة المطلوبة أو موعد السفر المقترح"
                        className="contact-textarea"
                        value={message}
                        aria-invalid={Boolean(errors.message)}
                        aria-describedby={errors.message ? `${messageId}-error` : undefined}
                        onChange={(e) => {
                          setMessage(e.target.value);
                          if (errors.message || errors.form) {
                            setErrors((prev) => ({ ...prev, message: undefined, form: undefined }));
                          }
                        }}
                      />
                      {errors.message && (
                        <p id={`${messageId}-error`} className="contact-field-error" role="alert">
                          {errors.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="contact-submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting || undefined}
                  >
                    {isSubmitting ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Send aria-hidden="true" />
                    )}
                    <span>{isSubmitting ? 'جاري الإرسال...' : 'إرسال الرسالة'}</span>
                  </button>
                </form>
              </div>

              {/* Map Column (Left in RTL) */}
              <div className="contact-map-panel">
                {shouldRenderMapIframe ? (
                  <iframe
                    src={GOOGLE_MAPS_EMBED_URL}
                    title="خريطة موقع المقر الرئيسي لشركة نشكا للسياحة"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                ) : (
                  <div className="contact-map-consent">
                    <span className="contact-card-icon" aria-hidden="true">
                      <MapPin />
                    </span>
                    <h3 className="contact-card-title">موقع المقر الرئيسي</h3>
                    <p className="contact-card-description">{OFFICE_ADDRESS_AR}</p>
                    <p className="contact-card-description">
                      لحماية خصوصيتك، لا يتم تحميل خريطة Google التفاعلية إلا بعد موافقتك.
                    </p>
                    <button
                      type="button"
                      className="contact-map-consent-btn"
                      onClick={() => setMapManuallyEnabled(true)}
                    >
                      عرض الخريطة التفاعلية
                    </button>
                  </div>
                )}

                <a
                  href={GOOGLE_MAPS_LINK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-map-link"
                >
                  <ExternalLink size={14} aria-hidden="true" />
                  <span>عرض الموقع على الخريطة</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageLayout>
  );
}
