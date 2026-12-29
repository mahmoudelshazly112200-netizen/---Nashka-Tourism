import React from 'react';
import { Link } from 'react-router-dom';

interface FooterProps {
  showPricingNote?: boolean;
}

/**
 * Minimal Brand Footer — Nashka Tourism
 * Top row: Nashka Logo (RTL right) + Legal Links (RTL left)
 * Bottom center: Full dynamic copyright notice
 */
export function Footer(_props: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      dir="rtl"
      className="nashka-single-footer"
      data-testid="site-footer"
    >
      <div className="nsf-inner">
        {/* Top Row: Brand Logo & Legal Links */}
        <div className="nsf-row" data-testid="footer-main-row">
          <Link
            to="/"
            aria-label="نشكا للسياحة — الصفحة الرئيسية"
            className="nsf-logo-link"
          >
            <img
              src="/assets/nashka-logo-white-transparent.png"
              alt="نشكا للسياحة"
              width={960}
              height={250}
              className="nsf-logo-img"
              decoding="async"
            />
          </Link>

          <nav className="nsf-legal" aria-label="الروابط القانونية">
            <Link to="/faq#service-policy" className="nsf-link">
              الخصوصية
            </Link>
            <span className="nsf-sep" aria-hidden="true">
              |
            </span>
            <Link to="/faq#service-policy" className="nsf-link">
              الشروط
            </Link>
          </nav>
        </div>

        {/* Bottom Centered Copyright */}
        <div className="nsf-bottom" data-testid="footer-bottom-row">
          <p className="nsf-copyright" data-testid="footer-copyright">
            جميع الحقوق محفوظة{' '}
            <span dir="ltr" className="nsf-copy-symbol">
              © {currentYear}
            </span>{' '}
            نشكا للسياحة
          </p>
        </div>
      </div>
    </footer>
  );
}
