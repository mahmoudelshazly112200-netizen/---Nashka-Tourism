import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { NashkaLogo } from '../ui/NashkaLogo';
import { TRACKING_CONFIG } from '../../tracking/config';
import { openConsentPreferences } from '../../tracking/consentManager';
import {
  trackEmailClick,
  trackPhoneClick,
  trackWhatsAppClick,
} from '../../tracking/trackingManager';

interface FooterProps {
  showPricingNote?: boolean;
}

export function Footer(_props: FooterProps) {
  const currentYear = new Date().getFullYear();
  const commercialRegisterNo = CONTACT_CONFIG.commercialRegisterNo || '233848';

  return (
    <footer
      dir="rtl"
      className="relative w-full bg-[var(--comp-footer-bg)] text-[var(--comp-footer-text)] font-cairo pt-[32px] pb-[88px] md:py-[48px]"
    >
      <div className="nashka-container">
        {/* Row 1: Brand Identity + Direct Contact Channels */}
        <div
          data-testid="footer-main-row"
          className="flex flex-col md:flex-row items-center justify-between gap-[16px] md:gap-[32px] lg:gap-[48px] pb-[24px] border-b border-[var(--comp-footer-border)]"
        >
          {/* Logo & Commercial Register */}
          <div className="flex flex-col sm:flex-row items-center gap-[12px] sm:gap-[16px]">
            <Link
              to="/"
              aria-label="نشكا للسياحة — الصفحة الرئيسية"
              className="inline-flex items-center min-h-[var(--btn-h-sm)] rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--comp-footer-accent)]"
            >
              <NashkaLogo
                variant="dark"
                imgClassName="w-[132px] md:w-[148px] lg:w-[160px] h-auto"
              />
            </Link>

            <span
              aria-hidden="true"
              className="hidden sm:inline-block w-px h-[24px] bg-white/20"
            />

            <p className="m-0 type-desc text-[var(--royal-100)] whitespace-nowrap">
              السجل التجاري:{' '}
              <span
                dir="ltr"
                className="inline-block [unicode-bidi:isolate] font-nums font-semibold text-[var(--comp-footer-text)] tabular-nums"
              >
                {commercialRegisterNo}
              </span>
            </p>
          </div>

          {/* Clear Contact Strip (Phone Number + 3 Accessible Gold Channel Buttons) */}
          <div className="flex flex-wrap items-center justify-center gap-[12px] sm:gap-[16px]">
            <a
              href={CONTACT_CONFIG.getPhoneHref()}
              onClick={() =>
                trackPhoneClick({
                  button_name: 'footer_phone_link',
                  button_location: 'footer_contact_channels',
                  section_name: 'footer',
                  event_source: 'footer',
                })
              }
              dir="ltr"
              className="inline-flex items-center min-h-[var(--btn-h-sm)] px-2 [unicode-bidi:isolate] type-btn font-nums text-[var(--comp-footer-text)] hover:text-[var(--comp-footer-accent)] tabular-nums whitespace-nowrap transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)] rounded-[var(--radius-sm)]"
            >
              {CONTACT_CONFIG.companyPhoneIntlDisplay}
            </a>

            <span aria-hidden="true" className="hidden sm:inline-block w-px h-[20px] bg-white/20" />

            <div className="flex items-center gap-[12px]">
              <a
                href={CONTACT_CONFIG.getPhoneHref()}
                aria-label="الاتصال الهاتفي"
                title="الهاتف"
                onClick={() =>
                  trackPhoneClick({
                    button_name: 'footer_phone_icon',
                    button_location: 'footer_contact_icons',
                    section_name: 'footer',
                    event_source: 'footer',
                  })
                }
                className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-[var(--radius-control)] bg-white/8 border border-[var(--comp-footer-border)] text-[var(--comp-footer-accent)] hover:bg-[var(--comp-btn-gold-bg)] hover:border-[var(--comp-btn-gold-bg)] hover:text-[var(--comp-btn-gold-text)] transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)]"
              >
                <Phone
                  className="w-[18px] h-[18px]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </a>

              <a
                href={CONTACT_CONFIG.getWhatsappHref()}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="تواصل عبر واتساب"
                title="واتساب"
                onClick={() =>
                  trackWhatsAppClick({
                    button_name: 'footer_whatsapp_icon',
                    button_location: 'footer_contact_icons',
                    section_name: 'footer',
                    event_source: 'footer',
                  })
                }
                className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-[var(--radius-control)] bg-white/8 border border-[var(--comp-footer-border)] text-[var(--comp-footer-accent)] hover:bg-[var(--comp-btn-gold-bg)] hover:border-[var(--comp-btn-gold-bg)] hover:text-[var(--comp-btn-gold-text)] transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)]"
              >
                <MessageCircle
                  className="w-[18px] h-[18px]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </a>

              <a
                href={`mailto:${CONTACT_CONFIG.email}`}
                aria-label="إرسال بريد إلكتروني"
                title={CONTACT_CONFIG.email.toLowerCase()}
                onClick={() =>
                  trackEmailClick({
                    button_name: 'footer_email_icon',
                    button_location: 'footer_contact_icons',
                    section_name: 'footer',
                    event_source: 'footer',
                  })
                }
                className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-[var(--radius-control)] bg-white/8 border border-[var(--comp-footer-border)] text-[var(--comp-footer-accent)] hover:bg-[var(--comp-btn-gold-bg)] hover:border-[var(--comp-btn-gold-bg)] hover:text-[var(--comp-btn-gold-text)] transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)]"
              >
                <Mail
                  className="w-[18px] h-[18px]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </a>
            </div>
          </div>
        </div>

        {/* Row 2: Centered Copyright + Essential Legal Controls */}
        <div className="pt-[24px] flex flex-col sm:flex-row items-center justify-center gap-x-[16px] gap-y-[8px] text-center">
          <p className="m-0 type-caption text-[var(--comp-footer-text-muted)] tabular-nums">
            جميع الحقوق محفوظة ©{' '}
            <span dir="ltr" className="inline-block [unicode-bidi:isolate] font-nums font-semibold text-[var(--comp-footer-text)]">
              {currentYear}
            </span>{' '}
            {CONTACT_CONFIG.brandNameAr}
          </p>

          <span
            aria-hidden="true"
            className="hidden sm:inline-block w-px h-[16px] bg-white/25"
          />

          <div className="flex flex-wrap items-center justify-center gap-x-[8px] gap-y-[4px] max-w-full">
            <Link
              to="/faq#service-policy"
              className="inline-flex items-center justify-center min-h-[var(--btn-h-sm)] px-2 type-caption !font-semibold text-[var(--comp-footer-text)] hover:text-[var(--comp-footer-accent)] text-center transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)] rounded-[var(--radius-xs)]"
            >
              سياسة الخدمة
            </Link>

            {TRACKING_CONFIG.TRACKING_ENABLED && TRACKING_CONFIG.CONSENT_REQUIRED && (
              <>
                <span aria-hidden="true" className="text-[var(--royal-300)]">
                  ·
                </span>
                <button
                  type="button"
                  data-testid="footer-privacy-preferences-btn"
                  onClick={openConsentPreferences}
                  className="inline-flex items-center justify-center min-h-[var(--btn-h-sm)] px-2 bg-transparent border-0 type-caption !font-semibold text-[var(--comp-footer-text)] hover:text-[var(--comp-footer-accent)] text-center cursor-pointer transition-colors duration-[var(--motion-duration-base)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)] rounded-[var(--radius-xs)]"
                >
                  تفضيلات الخصوصية
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
