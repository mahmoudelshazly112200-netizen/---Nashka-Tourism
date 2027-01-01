import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Landmark, Users } from 'lucide-react';
import { GENERATED_IMAGES, HERO_SECTION_CONTENT } from '../../constants/content';
import { trackCtaClick } from '../../tracking/trackingManager';
import { Navbar } from '../../components/navigation/Navbar';
import { TrustSection } from './TrustSection';

const VISA_SAMPLE_SRC = '/assets/hero/interactive/08_scene__visa.webp';

const HERO_USAGE_FEATURES = [
  { id: 'tourism', label: 'السياحة', Icon: Compass },
  { id: 'umrah', label: 'العمرة', Icon: Landmark },
  { id: 'visit', label: 'الزيارة', Icon: Users },
] as const;

export interface HeroSectionProps {
  integratedHeader?: boolean;
}

export function HeroSection({ integratedHeader = false }: HeroSectionProps) {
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
    <div className="nashka-intro" dir="rtl">
      {integratedHeader && <Navbar integrated />}

      <section
        id="hero"
        dir="rtl"
        lang="ar"
        aria-labelledby="hero-heading"
        className="nk-salon nashka-scroll-target"
      >
        <style>{`
/* Mobile First (< 768px) — NASHKA Hero Design System */
#hero.nk-salon{
  --hero-px:16px;
  --hero-py:32px;
  --hero-eyebrow:14px;
  --hero-title:36px;
  --hero-tagline:22px;
  --hero-desc:15px;
  --hero-pillars:14px;
  --hero-visual-max:320px;
  --hero-gap:28px;
  position:relative;
  width:100%;
  min-height:0;
  height:auto;
  overflow-x:clip;
  background:#F5F8FC;
  color:#161A31;
  font-family:'Cairo','Noto Sans Arabic',system-ui,-apple-system,sans-serif;
  margin-top:var(--header-h,60px);
  scroll-margin-top:var(--header-h,60px);
}
#hero .nk-salon__backdrop{
  position:absolute;
  inset:0;
  overflow:hidden;
  pointer-events:none;
}
#hero .nk-salon__arch-img{
  opacity:.10;
  filter:saturate(.35);
  object-position:38% center;
  transform:none;
  will-change:auto;
}
#hero .nk-salon__veil{
  position:absolute;
  inset:0;
  pointer-events:none;
  background:linear-gradient(180deg,rgba(255,255,255,.97) 0%,rgba(245,248,252,.94) 52%,rgba(245,248,252,.84) 82%,#F5F8FC 100%);
}
#hero .nk-salon__container{
  position:relative;
  z-index:1;
  display:grid;
  grid-template-columns:minmax(0,1fr);
  width:100%;
  max-width:100%;
  min-height:0;
  height:auto;
  margin-inline:auto;
  box-sizing:border-box;
  gap:var(--hero-gap);
  padding:var(--hero-py) var(--hero-px);
  align-items:start;
  justify-items:center;
}
#hero .nk-salon__editorial{
  display:flex;
  flex-direction:column;
  align-items:center;
  text-align:center;
  width:100%;
  min-width:0;
  max-width:600px;
  gap:0;
  animation:none;
}
#hero .nk-salon__editorial>*{
  order:0;
  max-width:100%;
}
#hero .nk-salon__eyebrow{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:8px;
  color:#1F1C8C;
  font-size:var(--hero-eyebrow);
  line-height:1.4;
  font-weight:600;
  letter-spacing:normal;
  margin:0 0 8px;
  padding:0;
}
#hero .nk-salon__eyebrow-rule{
  content:"";
  display:inline-block;
  width:24px;
  height:2px;
  border-radius:2px;
  background:#1F1C8C;
  flex-shrink:0;
}
#hero .nk-salon__eyebrow:after{
  content:none;
  display:none;
}
#hero .nk-salon__title{
  font-size:var(--hero-title);
  font-weight:800;
  line-height:1.2;
  letter-spacing:normal;
  color:#14134F;
  margin:0 0 8px;
  padding:0;
  text-shadow:none;
  text-wrap:balance;
}
#hero .nk-salon__tagline{
  font-size:var(--hero-tagline);
  line-height:1.35;
  font-weight:700;
  letter-spacing:normal;
  color:#161A31;
  margin:0 0 16px;
  padding:0;
  text-wrap:balance;
}
#hero .nk-salon__brand{
  color:#1F1C8C;
}
#hero .nk-salon__description{
  display:block;
  color:#161A31;
  line-height:1.65;
  font-size:var(--hero-desc);
  font-weight:400;
  letter-spacing:normal;
  white-space:normal;
  margin:0 0 24px;
  padding:0;
  max-width:52ch;
  text-wrap:pretty;
}
#hero .nk-salon__pillars{
  display:flex;
  flex-direction:row;
  flex-wrap:nowrap;
  align-items:center;
  justify-content:center;
  gap:8px;
  list-style:none;
  border:0;
  margin:0 0 24px;
  padding:0;
  max-width:100%;
}
#hero .nk-salon__feature{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:6px;
  height:36px;
  padding:0 12px;
  border-radius:8px;
  background:#C1E8FA;
  color:#1F1C8C;
  font-size:var(--hero-pillars);
  font-weight:600;
  line-height:1;
  white-space:nowrap;
  flex-shrink:0;
  box-sizing:border-box;
}
#hero .nk-salon__feature-icon{
  width:18px;
  height:18px;
  color:#1F1C8C;
  flex-shrink:0;
}
#hero .nk-salon__actions{
  display:flex;
  flex-direction:column;
  flex-wrap:nowrap;
  justify-content:center;
  align-items:stretch;
  gap:12px;
  width:100%;
  margin:0;
  padding:0;
}
#hero .nk-salon__actions>a{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:8px;
  width:100%;
  min-width:0;
  height:56px;
  min-height:56px;
  padding:0 20px;
  border-radius:10px;
  font-size:16px;
  font-weight:700;
  line-height:1.25;
  white-space:nowrap;
  text-align:center;
  text-decoration:none;
  box-sizing:border-box;
  transition:background-color .18s cubic-bezier(.16,1,.3,1),color .18s cubic-bezier(.16,1,.3,1),border-color .18s cubic-bezier(.16,1,.3,1),box-shadow .18s cubic-bezier(.16,1,.3,1),transform .18s cubic-bezier(.16,1,.3,1);
}
#hero .nk-salon__actions .nk-salon__cta{
  color:#FFFFFF;
  background:#1F1C8C;
  border:0;
  box-shadow:0 4px 16px rgba(20,19,79,0.08);
}
#hero .nk-salon__cta:before{content:none}
#hero .nk-salon__cta:hover{
  background:#191773;
  box-shadow:0 6px 20px rgba(20,19,79,0.14);
}
#hero .nk-salon__cta:active{
  transform:translateY(1px);
}
#hero .nk-salon__actions .nk-salon__secondary-link{
  color:#1F1C8C;
  background:transparent;
  border:1.5px solid #1F1C8C;
}
#hero .nk-salon__secondary-link:hover{
  background:rgba(193,232,250,0.35);
  text-decoration:none;
}
#hero .nk-salon__secondary-link:active{
  transform:translateY(1px);
}
#hero .nk-salon__actions>a:focus-visible{
  outline:3px solid #1F1C8C;
  outline-offset:3px;
}
#hero .nk-salon__cta-arrow{
  color:inherit;
  font-size:18px;
  line-height:1;
}
#hero .nk-salon__secondary-arrow{
  color:#1F1C8C;
  font-size:18px;
  line-height:1;
}
#hero .nk-salon__stage{
  display:flex;
  order:1;
  position:relative;
  width:100%;
  max-width:var(--hero-visual-max);
  aspect-ratio:1.36;
  align-items:center;
  justify-content:center;
  padding:0;
  margin:0 auto;
  isolation:isolate;
}
#hero .nk-salon__plate{
  display:block;
  position:absolute;
  width:31%;
  border-radius:12px;
  border:2px solid #FFFFFF;
  box-shadow:0 4px 16px rgba(20,19,79,0.08);
  will-change:auto;
}
#hero .nk-salon__plate img{opacity:1;filter:saturate(.78)}
#hero .nk-salon__plate:after{background:linear-gradient(0deg,rgba(20,19,79,0.42),transparent 60%)}
#hero .nk-salon__plate--makkah{left:2%;top:8%;right:auto;bottom:auto;aspect-ratio:4/5}
#hero .nk-salon__plate--riyadh{right:2%;bottom:8%;left:auto;top:auto;aspect-ratio:4/5}
#hero .nk-salon__folio-wrap{width:46%;margin:0;position:relative;z-index:2}
#hero .nk-salon__folio{
  padding:6px;
  border-radius:12px;
  background:#FFFFFF;
  border:1px solid #DCE3EF;
  box-shadow:0 4px 16px rgba(20,19,79,0.10);
  animation:none;
  transform:none;
  will-change:auto;
}
#hero .nk-salon__visa-sheet{border-radius:8px}
#hero .nk-salon__redact{
  background:#F0F4FA;
  border:1px solid #DCE3EF;
  backdrop-filter:none;
  -webkit-backdrop-filter:none;
  border-radius:4px;
}
#hero .nk-salon__redact--photo{top:9.3%;left:4.4%;width:24.1%;height:18.4%}
#hero .nk-salon__redact--qr{top:82.1%;left:41.7%;width:14.6%;height:8.9%}
#hero .nk-salon__redact--mrz{top:91.3%;left:20.5%;width:58.5%;height:5.7%}

/* Very small phones (320px–359px): guarantee 3 chips remain in 1 row with zero overflow */
@media(max-width:359px){
  #hero .nk-salon__pillars{gap:6px}
  #hero .nk-salon__feature{padding:0 8px;gap:4px}
}

/* Tablet (768px–1023px): min-height 540px, padding 48px/32px, right-aligned & vertically centered */
@media(min-width:768px){
  #hero.nk-salon{
    --hero-px:32px;
    --hero-py:48px;
    --hero-eyebrow:16px;
    --hero-title:48px;
    --hero-tagline:24px;
    --hero-desc:16px;
    --hero-pillars:14px;
    --hero-visual-max:320px;
    --hero-gap:24px;
    min-height:540px;
    display:flex;
    align-items:center;
  }
  #hero .nk-salon__veil{
    background:linear-gradient(270deg,rgba(255,255,255,.98) 0%,rgba(255,255,255,.95) 48%,rgba(245,248,252,.84) 76%,rgba(245,248,252,.78) 100%),linear-gradient(0deg,#F5F8FC 0%,transparent 28%);
  }
  #hero .nk-salon__container{
    grid-template-columns:minmax(0,1.28fr) minmax(0,0.72fr);
    max-width:100%;
    min-height:540px;
    align-items:center;
    justify-items:stretch;
  }
  #hero .nk-salon__editorial{
    align-items:flex-start;
    text-align:right;
    justify-self:start;
    max-width:none;
    width:100%;
  }
  #hero .nk-salon__eyebrow{justify-content:flex-start}
  #hero .nk-salon__eyebrow-rule{order:1}
  #hero .nk-salon__description{max-width:46ch}
  #hero .nk-salon__pillars{justify-content:flex-start}
  #hero .nk-salon__actions{
    flex-direction:row;
    flex-wrap:wrap;
    align-items:center;
    justify-content:flex-start;
    width:auto;
    gap:12px;
  }
  #hero .nk-salon__actions .nk-salon__cta{
    width:200px;
    padding:0 16px;
  }
  #hero .nk-salon__actions .nk-salon__secondary-link{
    width:180px;
    padding:0 16px;
  }
  #hero .nk-salon__stage{
    justify-self:end;
    margin:0;
    margin-inline-start:auto;
    aspect-ratio:1.3;
  }
  #hero .nk-salon__plate{border-radius:12px}
  #hero .nk-salon__folio-wrap{width:49%}
  #hero .nk-salon__folio{padding:8px;border-radius:12px}
}

/* Desktop (1024px+): 1440px max, 600px min-height, 48px gap/px, 64px py, 600px text / 620px visual */
@media(min-width:1024px){
  #hero.nk-salon{
    --hero-px:48px;
    --hero-py:64px;
    --hero-eyebrow:18px;
    --hero-title:64px;
    --hero-tagline:30px;
    --hero-desc:18px;
    --hero-pillars:15px;
    --hero-visual-max:620px;
    --hero-gap:48px;
    min-height:600px;
  }
  #hero .nk-salon__container{
    grid-template-columns:minmax(0,600px) minmax(0,620px);
    max-width:1440px;
    min-height:600px;
    gap:48px;
    justify-content:center;
    align-items:center;
  }
  #hero .nk-salon__editorial{
    max-width:600px;
    width:100%;
    justify-self:start;
    align-items:flex-start;
    text-align:right;
  }
  #hero .nk-salon__eyebrow{margin-bottom:8px}
  #hero .nk-salon__title{margin-bottom:4px}
  #hero .nk-salon__tagline{margin-bottom:16px}
  #hero .nk-salon__description{max-width:50ch;margin-bottom:24px}
  #hero .nk-salon__pillars{margin-bottom:24px}
  #hero .nk-salon__actions{flex-wrap:nowrap;margin-bottom:0}
  #hero .nk-salon__stage{
    width:100%;
    max-width:620px;
    justify-self:stretch;
    margin:0;
    aspect-ratio:1.26;
  }
  #hero .nk-salon__plate{width:32%}
  #hero .nk-salon__plate--makkah{left:0;top:6%}
  #hero .nk-salon__plate--riyadh{right:0;bottom:6%}
  #hero .nk-salon__folio-wrap{width:54%}
}

@media(prefers-reduced-motion:reduce){
  #hero .nk-salon__stage *,
  #hero .nk-salon__actions>a{
    animation:none!important;
    transition:none!important;
  }
}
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

            <p className="nk-salon__description">
              نتولى مراجعة مستنداتك وتجهيز طلبك بعناية، ونتابع معك جميع الإجراءات خطوة بخطوة حتى استلام التأشيرة.
            </p>

            <ul className="nk-salon__pillars" aria-label="مميزات الاستخدام">
              {HERO_USAGE_FEATURES.map(({ id, label, Icon }) => (
                <li key={id} className="nk-salon__feature">
                  <Icon
                    size={18}
                    strokeWidth={1.75}
                    className="nk-salon__feature-icon"
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </li>
              ))}
            </ul>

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

          {/* Saudi visa showcase (Left in RTL Desktop/Tablet, Below Actions on Mobile) */}
          <div className="nk-salon__stage">
            {/* Spiritual Anchor Depth Plate: Makkah Al-Haram & Madinah Montage */}
            <figure className="nk-salon__plate nk-salon__plate--makkah" aria-hidden="true">
              <img
                src="/assets/hero/hero-plate-makkah.webp"
                alt=""
                width={480}
                height={640}
                loading="eager"
                decoding="async"
                draggable={false}
              />
            </figure>

            {/* Modern Tourism Depth Plate: Riyadh Landmarks Montage */}
            <figure className="nk-salon__plate nk-salon__plate--riyadh" aria-hidden="true">
              <img
                src="/assets/hero/hero-plate-riyadh.webp"
                alt=""
                width={480}
                height={640}
                loading="eager"
                decoding="async"
                draggable={false}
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
    </div>
  );
}
