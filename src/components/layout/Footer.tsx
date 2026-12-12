import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { NashkaLogo } from '../ui/NashkaLogo';
import { SectionContainer } from './SectionSystem';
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
      className="relative w-full bg-[var(--comp-footer-bg)] text-[var(--comp-footer-text)] font-cairo pt-[24px] pb-[84px] md:py-[24px] lg:py-[32px]"
    >
      <SectionContainer>
        <div className="w-full">
          {/* Row 1: Brand Identity + Direct Contact Channels */}
          <div
            data-testid="footer-main-row"
            className="flex flex-col md:flex-row items-center justify-between gap-[16px] md:gap-[24px] pb-[16px] lg:pb-[20px] border-b border-[var(--comp-footer-border)]"
          >
            {/* Right: Official White Logo + Commercial Register */}
            <div className="flex flex-col sm:flex-row items-center gap-[8px] sm:gap-[12px]">
              <Link
                to="/"
                aria-label="نشكا للسياحة — الصفحة الرئيسية"
                className="inline-flex items-center min-h-[44px] rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--comp-footer-accent)]"
              >
                <NashkaLogo
                  variant="dark"
                  imgClassName="w-[104px] md:w-[112px] lg:w-[118px] h-auto"
                />
              </Link>

              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-px h-[16px] bg-white/20"
              />

              <p className="m-0 font-cairo font-normal text-[13px] lg:text-[14px] leading-[1.4] text-[var(--royal-100)] whitespace-nowrap">
                السجل التجاري:{' '}
                <span
                  dir="ltr"
                  className="inline-block [unicode-bidi:isolate] font-nums font-semibold text-[var(--comp-footer-text)] tabular-nums"
                >
                  {commercialRegisterNo}
                </span>
              </p>
            </div>

            {/* Left: Direct Phone + Unboxed Social/Contact Icons (44x44px hit targets) */}
            <div className="flex flex-wrap items-center justify-center gap-[12px]">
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
                className="inline-flex items-center min-h-[44px] px-[8px] [unicode-bidi:isolate] font-nums font-semibold text-[14px] leading-[1.4] text-[var(--comp-footer-text)] hover:text-[var(--comp-footer-accent)] tabular-nums whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)] rounded-[6px]"
              >
                {CONTACT_CONFIG.companyPhoneIntlDisplay}
              </a>

              <div className="flex items-center gap-[8px]">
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
                  className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-[10px] text-[var(--comp-footer-accent)] hover:text-[var(--color-gold-star)] hover:bg-white/8 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)]"
                >
                  <Phone className="w-[18px] h-[18px]" strokeWidth={1.9} aria-hidden="true" />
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
                  className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-[10px] text-[var(--comp-footer-accent)] hover:text-[var(--color-gold-star)] hover:bg-white/8 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)]"
                >
                  <MessageCircle className="w-[18px] h-[18px]" strokeWidth={1.9} aria-hidden="true" />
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
                  className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-[10px] text-[var(--comp-footer-accent)] hover:text-[var(--color-gold-star)] hover:bg-white/8 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)]"
                >
                  <Mail className="w-[18px] h-[18px]" strokeWidth={1.9} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Row 2: Copyright + Essential Legal Controls (Legal above Copyright on Mobile) */}
          <div className="pt-[16px] lg:pt-[20px] flex flex-col-reverse md:flex-row items-center justify-between gap-[8px] md:gap-[16px] text-center">
            <p className="m-0 font-cairo font-normal text-[13px] leading-[1.5] text-[var(--royal-100)] tabular-nums">
              جميع الحقوق محفوظة ©{' '}
              <span
                dir="ltr"
                className="inline-block [unicode-bidi:isolate] font-nums font-semibold text-[var(--comp-footer-text)]"
              >
                {currentYear}
              </span>{' '}
              {CONTACT_CONFIG.brandNameAr}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-x-[8px] gap-y-[4px] max-w-full">
              <Link
                to="/faq#service-policy"
                className="inline-flex items-center justify-center min-h-[44px] px-[8px] font-cairo font-semibold text-[13px] leading-[1.4] text-[var(--comp-footer-text)] hover:text-[var(--comp-footer-accent)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)] rounded-[6px]"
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
                    className="inline-flex items-center justify-center min-h-[44px] px-[8px] bg-transparent border-0 font-cairo font-semibold text-[13px] leading-[1.4] text-[var(--comp-footer-text)] hover:text-[var(--comp-footer-accent)] cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--comp-footer-accent)] rounded-[6px]"
                  >
                    تفضيلات الخصوصية
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </SectionContainer>
    </footer>
  );
}
