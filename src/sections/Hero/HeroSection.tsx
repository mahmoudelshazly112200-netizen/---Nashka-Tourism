import React from 'react';
import { Link } from 'react-router-dom';
import { GENERATED_IMAGES, HERO_SECTION_CONTENT } from '../../constants/content';
import { trackCtaClick } from '../../tracking/trackingManager';
import { TrustSection } from './TrustSection';

const VISA_SAMPLE_SRC = '/assets/hero/interactive/08_scene__visa.webp';

export function HeroSection() {
  const handleApplyClick = () => {
    trackCtaClick({
      button_name: 'hero_apply_now',
      button_location: 'sovereign_salon_hero',
      section_name: 'hero',
      event_source: 'hero_section',
      target_path: '/apply',
    });
  };

  return (
    <>
      <section
        id="hero"
        dir="rtl"
        lang="ar"
        aria-labelledby="hero-heading"
        className="nk-salon nashka-scroll-target"
      >
        <style>{`
#hero.nk-salon{background:#f1f6fb;color:#252d4d}
#hero .nk-salon__backdrop{inset:0}
#hero .nk-salon__arch-img{opacity:.24;filter:saturate(.55);object-position:38% center;transform:none;will-change:auto}
#hero .nk-salon__veil{background:linear-gradient(180deg,#fbfcfefe,#f4f8fce8 40%,#edf4fa70 74%,#f3f7fc)}
@media(min-width:768px){#hero .nk-salon__veil{background:linear-gradient(270deg,#fff 0%,#f8fbfded 35%,#f4f8fc75 72%,#edf4fa38),linear-gradient(0deg,#eff5fa,transparent 50%)}}

#hero .nk-salon__container{display:grid;grid-template-columns:minmax(0,1fr);max-width:1440px;gap:clamp(24px,6vw,36px);min-height:0;padding:28px 16px 68px;align-items:center;justify-items:center}
#hero .nk-salon__editorial{display:flex;flex-direction:column;align-items:center;text-align:center;width:100%;min-width:0;max-width:590px;gap:0}
#hero .nk-salon__editorial>*{order:0;max-width:100%;text-wrap:balance}
#hero .nk-salon__eyebrow{display:inline-flex;align-items:center;gap:12px;color:#67542a;font-size:clamp(14px,3vw,17px);line-height:1.65;font-weight:700;margin:0 0 6px}
#hero .nk-salon__eyebrow-rule,#hero .nk-salon__eyebrow:after{content:"";width:32px;height:2px;border-radius:2px;background:#c9a13b}
#hero .nk-salon__title{font-size:clamp(34px,10vw,54px);font-weight:800;line-height:1.32;letter-spacing:normal;color:#202755;margin:0;text-shadow:none}
#hero .nk-salon__tagline{font-size:clamp(21px,5.5vw,29px);line-height:1.55;font-weight:700;color:#36415b;margin:3px 0 0}
#hero .nk-salon__brand{color:#2e2f7f}
#hero .nk-salon__description{display:block;color:#48576b;line-height:1.65;font-size:clamp(12px,3.6vw,14.5px);font-weight:500;margin:10px 0 0;max-width:100%}
#hero .nk-salon__pillars{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;color:#3e4a63;font-size:15px;font-weight:700;line-height:1.6;border:0;margin:12px 0 0;padding:0}
#hero .nk-salon__dot{width:4px;height:4px;border-radius:50%;background:#e6bf61}
#hero .nk-salon__actions{display:flex;flex-flow:row wrap;justify-content:center;align-items:center;gap:8px 14px;width:100%;margin:19px 0 0}
#hero .nk-salon__actions>a{display:inline-flex;align-items:center;justify-content:center;width:auto;min-width:0;max-width:100%;line-height:1.55;white-space:normal;text-align:center;gap:7px;font-size:15px;min-height:48px;padding:9px 4px;border:0}
#hero .nk-salon__actions .nk-salon__cta{font-weight:800;color:white;background:#2e2f7f;padding:11px 17px;border-radius:13px;min-height:52px;box-shadow:0 4px 12px #27357317}
#hero .nk-salon__cta:hover{filter:brightness(1.06)}
#hero .nk-salon__secondary-link{color:#343c70;background:none;font-weight:650;text-decoration:none}
#hero .nk-salon__secondary-link:hover{text-decoration:underline;text-underline-offset:6px}
#hero .nk-salon__actions>a:focus-visible{outline:3px solid #5465a1;outline-offset:4px}
#hero .nk-salon__cta-arrow{color:inherit;font-size:21px}
#hero .nk-salon__secondary-arrow{color:#806326;font-size:20px}
#hero .nk-salon__stage{display:flex;order:1;width:100%;max-width:430px;aspect-ratio:1.48;align-items:center;justify-content:center;padding:0;margin:0;isolation:isolate}

#hero .nk-salon__plate{display:block;width:32%;border-radius:clamp(10px,1.6vw,20px);border:2px solid white;box-shadow:0 6px 16px #1c31591a;will-change:auto}
#hero .nk-salon__plate img{opacity:1;filter:saturate(.78)}
#hero .nk-salon__plate:after{background:linear-gradient(0deg,#16164469,transparent 60%)}
#hero .nk-salon__plate--makkah{left:2%;top:9%;right:auto;bottom:auto;aspect-ratio:4/5}
#hero .nk-salon__plate--riyadh{right:2%;bottom:9%;left:auto;top:auto;aspect-ratio:4/5}
#hero .nk-salon__folio-wrap{width:43%;margin:0}
#hero .nk-salon__folio{padding:clamp(4px,.65vw,9px);border-radius:clamp(9px,1.4vw,17px);background:#fff;border:1px solid #dce4ee;box-shadow:0 10px 30px #26365020;animation:none;transform:none;will-change:auto}
#hero .nk-salon__visa-sheet{border-radius:7px}
@media(max-width:359px){#hero .nk-salon__actions{gap:4px 9px}#hero .nk-salon__actions>a{font-size:14px}#hero .nk-salon__actions .nk-salon__cta{padding-inline:12px}}
@media(min-width:480px){#hero .nk-salon__container{padding:36px 24px 76px}#hero .nk-salon__actions{column-gap:24px}#hero .nk-salon__actions>a{font-size:17px}#hero .nk-salon__actions .nk-salon__cta{padding-inline:26px}}
@media(min-width:768px){
#hero .nk-salon__container{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(24px,4vw,62px);padding:clamp(42px,5vw,76px) 32px clamp(80px,7vw,104px);min-height:clamp(470px,44vw,660px)}

#hero .nk-salon__editorial{align-items:flex-start;text-align:right;justify-self:start}
#hero .nk-salon__eyebrow:after{display:none}
#hero .nk-salon__eyebrow{margin-bottom:10px}
#hero .nk-salon__title{font-size:clamp(40px,5.05vw,74px)}
#hero .nk-salon__tagline{font-size:clamp(24px,2.45vw,36px)}
#hero .nk-salon__description{font-size:clamp(16px,1.4vw,20px);line-height:1.8;margin-top:14px;max-width:44ch;text-wrap:pretty}
#hero .nk-salon__pillars{font-size:clamp(16px,1.3vw,18px);gap:18px;margin-top:16px}
#hero .nk-salon__actions{justify-content:flex-start;margin-top:26px;column-gap:16px}
#hero .nk-salon__actions>a{font-size:16px}
#hero .nk-salon__actions .nk-salon__cta{padding-inline:19px}
#hero .nk-salon__stage{max-width:650px;aspect-ratio:1.29}
#hero .nk-salon__folio-wrap{width:49%}
#hero .nk-salon__plate{width:31%}
}
@media(min-width:1024px){#hero .nk-salon__container{padding-inline:clamp(32px,3.33vw,48px)}#hero .nk-salon__actions{gap:28px}#hero .nk-salon__actions>a{font-size:18px;gap:12px}#hero .nk-salon__actions .nk-salon__cta{min-height:56px;padding-inline:30px}}
@media(prefers-reduced-motion:reduce){#hero .nk-salon__stage *{animation:none!important;transition:none!important}}
#hero .nk-salon__cta:before{content:none}
@media(min-width:768px) and (max-width:900px){
#hero .nk-salon__actions{gap:8px 12px}
#hero .nk-salon__actions>a{font-size:15px;gap:6px}
#hero .nk-salon__actions .nk-salon__cta{padding-inline:14px}
}
@media(min-width:560px) and (max-height:540px){
#hero .nk-salon__container{min-height:0;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);padding:16px 20px 54px;gap:18px}
#hero .nk-salon__editorial{align-items:flex-start;text-align:right}
#hero .nk-salon__eyebrow{font-size:14px;margin-bottom:2px}
#hero .nk-salon__eyebrow:after{display:none}
#hero .nk-salon__title{font-size:clamp(30px,5vw,44px)}
#hero .nk-salon__tagline{font-size:20px;margin:0}
#hero .nk-salon__description{margin-top:5px;font-size:15px;line-height:1.55}
#hero .nk-salon__pillars{margin-top:5px;font-size:14px}
#hero .nk-salon__stage{max-width:360px}
#hero .nk-salon__actions{justify-content:flex-start;margin-top:10px;gap:4px 10px}
#hero .nk-salon__actions>a{font-size:14px;gap:5px;padding:6px 2px}
#hero .nk-salon__actions .nk-salon__cta{padding:8px 12px;min-height:48px}
}
@media(max-width:370px){#hero .nk-salon__actions .nk-salon__cta{width:min(100%,260px)}}

`}</style>
        {/* Depth Layer 0: Luxury Saudi Architectural Reception Arch & Twilight Horizon */}
        <div className="nk-salon__backdrop" aria-hidden="true">
          <img
            src={GENERATED_IMAGES.heroReceptionArch}
            alt=""
            width={1376}
            height={768}
            className="nk-salon__arch-img"
            loading="eager"
            fetchPriority="high"
            decoding="sync"
            draggable={false}
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Soft veil for readable copy */}
        <div className="nk-salon__veil" aria-hidden="true" />

        <div className="nk-salon__container">
          {/* Editorial Command Column (Right in RTL Desktop/Tablet, Top on Mobile) */}
          <div className="nk-salon__editorial">
            <p className="nk-salon__eyebrow">
              <span className="nk-salon__eyebrow-rule" aria-hidden="true" />
              <span>{HERO_SECTION_CONTENT.eyebrow}</span>
            </p>

            <h1 id="hero-heading" className="nk-salon__title">
              {HERO_SECTION_CONTENT.title}
            </h1>

            <p className="nk-salon__tagline">
              رحلتك تبدأ مع <span className="nk-salon__brand">نشكا</span>
            </p>

            <p className="nk-salon__description">نتولى مراجعة مستنداتك وتجهيز طلبك بعناية، ونتابع معك جميع الإجراءات خطوة بخطوة حتى استلام التأشيرة.</p>

            <p className="nk-salon__pillars" aria-label="أغراض التأشيرة">
              <span>السياحة</span>
              <span className="nk-salon__dot" aria-hidden="true" />
              <span>العمرة</span>
              <span className="nk-salon__dot" aria-hidden="true" />
              <span>الزيارة</span>
            </p>

            <div className="nk-salon__actions">
              <Link
                to="/apply"
                onClick={handleApplyClick}
                className="nk-salon__cta"
              >
                <span>قدّم طلبك الآن</span>
                <span className="nk-salon__cta-arrow font-nums" aria-hidden="true">
                  ←
                </span>
              </Link>
              <a href="#visa-details" className="nk-salon__secondary-link">
                <span>اكتشف التفاصيل</span>
                <span className="nk-salon__secondary-arrow font-nums" aria-hidden="true">
                  ↓
                </span>
              </a>
            </div>
          </div>

          {/* Saudi visa showcase (Left in RTL Desktop/Tablet, Center Stage on Mobile) */}
          <div className="nk-salon__stage">
            {/* Spiritual Anchor Depth Plate: Makkah Al-Haram at Twilight */}
            <figure className="nk-salon__plate nk-salon__plate--makkah" aria-hidden="true">
              <img
                src={GENERATED_IMAGES.makkahHaram}
                alt=""
                loading="eager"
                decoding="async"
                draggable={false}
                referrerPolicy="no-referrer"
              />
            </figure>

            {/* Modern Tourism Depth Plate: Riyadh Kingdom Tower Boulevard */}
            <figure className="nk-salon__plate nk-salon__plate--riyadh" aria-hidden="true">
              <img
                src={GENERATED_IMAGES.riyadhSkyline}
                alt=""
                loading="eager"
                decoding="async"
                draggable={false}
                referrerPolicy="no-referrer"
              />
            </figure>

            {/* Centerpiece: Full Uncropped Privacy-Protected Original Visa Dossier */}
            <figure className="nk-salon__folio-wrap">
              <div
                className="nk-salon__folio"
                role="img"
                aria-label="نموذج توضيحي محمي البيانات لتأشيرة سياحية سعودية صادرة إلكترونيًا"
              >
                <div className="nk-salon__visa-sheet">
                  <img
                    src={VISA_SAMPLE_SRC}
                    alt=""
                    width={547}
                    height={773}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    draggable={false}
                    className="nk-salon__visa-img"
                  />
                  {/* Surgical personal-data privacy shields (photo, QR code, MRZ lines) */}
                  <span className="nk-salon__redact nk-salon__redact--photo" aria-hidden="true" />
                  <span className="nk-salon__redact nk-salon__redact--qr" aria-hidden="true" />
                  <span className="nk-salon__redact nk-salon__redact--mrz" aria-hidden="true" />
                </div>
              </div>
            </figure>
          </div>
        </div>
      </section>

      <TrustSection />
    </>
  );
}
