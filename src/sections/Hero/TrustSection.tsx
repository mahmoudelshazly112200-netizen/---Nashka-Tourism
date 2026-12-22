import React from 'react';
import { Link } from 'react-router-dom';
import { HERO_TRUST_RAIL } from '../../constants/content';

const symbols: Record<string, React.ReactNode> = {
  'شركة مرخصة': (
    <>
      <path d="m14 26-3 13 7-3 4 5 2-11m10-4 3 13-7-3-4 5-2-11" />
      <path fill="white" d="M24 5c3 0 4 3 7 3s4 2 5 5 3 4 2 7-3 4-4 7-4 2-7 4-5 1-8-1-6-1-7-5-3-4-2-8 3-4 4-7 5-1 7-4q1-1 3-1Z" />
      <path className="nt-gold" d="m18 18 4 4 8-8" />
    </>
  ),
  'خبرة متخصصة': (
    <>
      <circle cx="21" cy="15" r="8" />
      <path d="M6 39v-3c0-7 7-11 15-11 3 0 5 .5 7 1.5M6 39h18" />
      <path className="nt-gold" fill="#fff9eb" d="m35 24 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.8-5.4 2.8 1-6.1-4.4-4.3 6.1-.9Z" />
    </>
  ),
  'ضمان الإصدار': (
    <>
      <path d="M24 5c5 4 10 6 16 7v10c0 9-7 16-16 21C15 38 8 31 8 22V12c6-1 11-3 16-7Z" />
      <path className="nt-gold" d="m16.5 23 5.2 5.2L32 17.8" />
    </>
  ),
  'ضمان الاسترداد': (
    <>
      <path d="M40 22v-4a4 4 0 0 0-4-4H11a4 4 0 0 1-1-7l19-3 1.5 10M7 11v16m14 12h15a4 4 0 0 0 4-4v-4" />
      <path d="M42 22h-8a4.5 4.5 0 0 0 0 9h8Z" />
      <circle cx="35" cy="26.5" r="1" fill="currentColor" stroke="none" />
      <path className="nt-gold" d="m11 26-6 6 6 6M6 32h8c6 0 8 4 8 10" />
    </>
  ),
};

const railStyles = `
#trust.nt-rail{position:relative;z-index:4;display:flow-root;background:linear-gradient(#f4f8fc,#fff);padding:0 14px 22px;font-family:var(--font-arabic,'Cairo'),sans-serif;color:#252e56}
.nt-rail .nt-inner{max-width:1344px;margin:-22px auto 0}
.nt-rail .nt-list{list-style:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin:0;padding:6px 0;background:white;border-radius:20px;box-shadow:0 5px 22px rgba(40,56,91,.055)}
.nt-rail .nt-item{display:flex;align-items:center;justify-content:center;flex-direction:column;position:relative;gap:7px;margin:0;padding:16px 4px;min-width:0;text-align:center}
.nt-rail .nt-item:nth-child(even)::before,.nt-rail .nt-item:nth-child(n+3)::after{content:"";position:absolute;background:#e3eaf2;pointer-events:none}
.nt-rail .nt-item:nth-child(even)::before{inset-inline-start:0;top:19%;height:62%;width:1px}
.nt-rail .nt-item:nth-child(n+3)::after{inset-inline:12%;top:0;height:1px}
.nt-rail .nt-symbol{display:grid;place-items:center;position:relative;isolation:isolate;flex:none;width:46px;height:46px;color:#303779}
.nt-rail .nt-symbol::before{content:"";position:absolute;z-index:-1;inset:4px 5px 0;background:#f0f5fb;border-radius:50% 50% 9px 9px}
.nt-rail .nt-symbol svg{width:38px;height:38px;display:block}
.nt-rail .nt-gold{stroke:#a27a24}
.nt-rail .nt-label{font-size:clamp(15px,3.9vw,17px);font-weight:700;line-height:1.65;text-wrap:balance}
.nt-rail .nt-note{font-size:13px;line-height:1.65;margin:10px auto 0;max-width:68ch;text-align:center;color:#526077;text-wrap:balance}
.nt-rail .nt-note a{display:inline-block;color:#333b79;font-weight:600;text-decoration:underline;text-underline-offset:4px;text-decoration-color:#aebbd2}
.nt-rail .nt-note a:focus-visible{outline:2px solid #2e2f7f;outline-offset:3px;border-radius:3px}
@media(min-width:600px){
 #trust.nt-rail{padding-inline:24px;padding-bottom:26px}
 .nt-rail .nt-inner{margin-top:-30px}
 .nt-rail .nt-list{grid-template-columns:repeat(4,minmax(0,1fr));padding-block:10px}
 .nt-rail .nt-item:nth-child(n+3)::after{display:none}
 .nt-rail .nt-item+.nt-item::before{content:"";position:absolute;inset-inline-start:0;width:1px;height:50%;top:25%;background:#e3eaf2}
 .nt-rail .nt-label{font-size:clamp(15px,1.95vw,18px)}
}
@media(min-width:960px){
 #trust.nt-rail{padding-inline:clamp(32px,4vw,56px)}
 .nt-rail .nt-inner{margin-top:-36px}
 .nt-rail .nt-item{flex-direction:row;gap:clamp(10px,1vw,18px);padding:17px 8px}
 .nt-rail .nt-symbol{width:52px;height:52px}
 .nt-rail .nt-symbol svg{width:43px;height:43px}
}
`;

export function TrustSection() {
  return (
    <section id="trust" dir="rtl" aria-label="الثقة في نشكا" className="nt-rail nashka-scroll-target">
      <style>{railStyles}</style>
      <div className="nt-inner">
        <ul data-testid="hero-trust-rail" className="nt-list" role="list">
          {HERO_TRUST_RAIL.map(({ id, title }) => (
            <li key={id} className="nt-item">
              <span className="nt-symbol" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                  {symbols[title.trim()]}
                </svg>
              </span>
              <span className="nt-label">{title}</span>
            </li>
          ))}
        </ul>
        <p className="nt-note" data-testid="trust-policy-disclosure">
          الضمانات وفق <Link to="/faq#service-policy">شروط الخدمة</Link>، وقرار الإصدار للجهات المختصة.
        </p>
      </div>
    </section>
  );
}
