import React from 'react';
import { Link } from 'react-router-dom';
import { CONTACT_CONFIG } from '../../constants/brand';
import { NashkaLogo } from '../ui/NashkaLogo';
import { SectionContainer } from './SectionSystem';
import {
  NavMailDuotoneIcon,
  NavPhoneDuotoneIcon,
  NavWhatsappDuotoneIcon,
} from '../ui/NashkaDuotoneIcons';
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
    <footer dir="rtl" className="nashka-footer" data-testid="site-footer">
      <div className="nk-footer-top-rule" aria-hidden="true" />

      <SectionContainer>
        <div className="nk-footer-inner">
          {/* Main 2-Zone Architectural Row: Brand Identity & Direct Contact */}
          <div data-testid="footer-main-row" className="nk-footer-grid">
            {/* Right (RTL Start): Brand Identity & Official Commercial Registration */}
            <div className="nk-footer-brand">
              <Link
                to="/"
                aria-label="نشكا للسياحة — الصفحة الرئيسية"
                className="nk-footer-logo-link"
              >
                <NashkaLogo variant="dark" imgClassName="h-[34px] lg:h-[38px] w-auto" />
              </Link>

              <p className="nk-footer-cr">
                <span>السجل التجاري:</span>{' '}
                <span dir="ltr" className="nk-footer-cr-num">
                  {commercialRegisterNo}
                </span>
              </p>
            </div>

            {/* Left (RTL End): Clickable Direct Contact Channels */}
            <div className="nk-footer-contact-col">
              <ul className="nk-footer-contact-list" aria-label="قنوات التواصل المباشر">
                <li>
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
                    className="nk-footer-contact-link"
                  >
                    <span className="nk-footer-contact-icon" aria-hidden="true">
                      <NavPhoneDuotoneIcon className="w-[20px] h-[20px]" />
                    </span>
                    <span dir="ltr" className="nk-footer-contact-ltr">
                      {CONTACT_CONFIG.companyPhoneIntlDisplay}
                    </span>
                  </a>
                </li>

                <li>
                  <a
                    href={CONTACT_CONFIG.getWhatsappHref()}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackWhatsAppClick({
                        button_name: 'footer_whatsapp_icon',
                        button_location: 'footer_contact_channels',
                        section_name: 'footer',
                        event_source: 'footer',
                      })
                    }
                    className="nk-footer-contact-link"
                  >
                    <span className="nk-footer-contact-icon" aria-hidden="true">
                      <NavWhatsappDuotoneIcon className="w-[20px] h-[20px]" />
                    </span>
                    <span>واتساب</span>
                  </a>
                </li>

                <li>
                  <a
                    href={`mailto:${CONTACT_CONFIG.email}`}
                    onClick={() =>
                      trackEmailClick({
                        button_name: 'footer_email_icon',
                        button_location: 'footer_contact_channels',
                        section_name: 'footer',
                        event_source: 'footer',
                      })
                    }
                    className="nk-footer-contact-link"
                  >
                    <span className="nk-footer-contact-icon" aria-hidden="true">
                      <NavMailDuotoneIcon className="w-[20px] h-[20px]" />
                    </span>
                    <span dir="ltr" className="nk-footer-contact-email">
                      {CONTACT_CONFIG.email}
                    </span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright & Legal Bar (FAB-Safe Clearance) */}
          <div className="nk-footer-bottom" data-testid="footer-bottom-row">
            <p className="nk-footer-copyright">
              جميع الحقوق محفوظة ©{' '}
              <span dir="ltr" className="nk-footer-year">
                {currentYear}
              </span>{' '}
              {CONTACT_CONFIG.brandNameAr}
            </p>

            <div className="nk-footer-legal">
              <Link to="/faq#service-policy" className="nk-footer-legal-link">
                سياسة الخدمة
              </Link>

              {TRACKING_CONFIG.TRACKING_ENABLED && TRACKING_CONFIG.CONSENT_REQUIRED && (
                <>
                  <span aria-hidden="true" className="nk-footer-legal-sep">
                    ·
                  </span>
                  <button
                    type="button"
                    data-testid="footer-privacy-preferences-btn"
                    onClick={openConsentPreferences}
                    className="nk-footer-legal-btn"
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
