import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  Globe,
  Info,
  MessageCircle,
  Minus,
  PlaneLanding,
  Plus,
  Repeat,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { PreEligibilityModal } from '../../components/evisa/PreEligibilityModal';
import { FormattedFaqAnswer } from '../../components/faq/FormattedFaqAnswer';
import { CONTACT_CONFIG } from '../../constants/brand';
import { GENERATED_IMAGES } from '../../constants/content';
import {
  ELIGIBILITY_TRACKS,
  EVISA_BIOMETRIC_COMPARISON,
  EVISA_CORE_DOCUMENTS,
  EVISA_FAQ_ITEMS,
  EVISA_INCLUSIONS,
  EVISA_NAV_LINKS,
  EVISA_OVERVIEW_CARDS,
  EVISA_SERVICE_PRICE_EGP,
  EVISA_SEVEN_STEPS,
  EVISA_TRAVEL_CONTACT_FIELDS,
} from '../../constants/electronicVisaContent';
import { EligibilityTrackId } from '../../utils/eligibility';
import { formatEgpAmount } from '../../utils/formatters';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  trackCtaClick,
  trackWhatsAppClick,
} from '../../tracking/trackingManager';

const OVERVIEW_ICONS = {
  calendar: CalendarDays,
  clock: Clock,
  repeat: Repeat,
  globe: Globe,
} as const;

const PERMITTED_ACTIVITIES = [
  'السياحة وحضور الفعاليات والمواسم الترفيهية',
  'أداء مناسك العمرة (خارج موسم الحج)',
  'زيارة الأهل والأصدقاء والتنقل بين مدن المملكة',
] as const;

const RESTRICTIONS = [
  'لا تُستخدم لأداء فريضة الحج',
  'يُمنع العمل بأجر أو ممارسة نشاط تجاري غير مصرح',
  'دخول مكة المكرمة يقتصر على المسلمين وفق الضوابط',
] as const;

const MIN_TRAVELERS = 1;
const MAX_TRAVELERS = 10;

export function ElectronicTouristVisaPage() {
  usePageMeta({
    title: 'التأشيرة السياحية السعودية الإلكترونية — الشروط والمتطلبات | نشكا للسياحة',
    description:
      'دليل شامل لشروط ومتطلبات التأشيرة السياحية السعودية الإلكترونية: المسارات المؤهلة (أمريكا، بريطانيا، شنغن، الإقامة الدائمة والخليجية)، المستندات المطلوبة، التكلفة، وفحص الأهلية الفوري.',
    canonicalPath: '/saudi-electronic-tourist-visa',
    robots: 'index, follow',
  });

  const [isEligibilityOpen, setIsEligibilityOpen] = useState(false);
  const [activeTrackId, setActiveTrackId] =
    useState<EligibilityTrackId>('supporting-visas');
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [openConditionId, setOpenConditionId] = useState<string>(
    EVISA_BIOMETRIC_COMPARISON.expandableConditions[0].id
  );
  const [openFaqId, setOpenFaqId] = useState<string | null>(EVISA_FAQ_ITEMS[0].id);
  const [travelers, setTravelers] = useState(1);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const faqRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeTrack =
    ELIGIBILITY_TRACKS.find((t) => t.id === activeTrackId) ?? ELIGIBILITY_TRACKS[0];
  const activeStep = EVISA_SEVEN_STEPS[activeStepIndex] ?? EVISA_SEVEN_STEPS[0];
  const totalSteps = EVISA_SEVEN_STEPS.length;

  const formattedUnitPrice = formatEgpAmount(EVISA_SERVICE_PRICE_EGP);
  const formattedTotalPrice = formatEgpAmount(EVISA_SERVICE_PRICE_EGP * travelers);

  const readinessKeys = ['passport', 'photo', 'supporting'] as const;
  const checkedCount = readinessKeys.filter((k) => checkedItems[k]).length;

  const toggleReadiness = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const trackWhatsappHref = CONTACT_CONFIG.getWhatsappHref(
    `مرحباً نشكا للسياحة، أرغب في الاستفسار عن التأشيرة السياحية السعودية الإلكترونية عبر مسار (${activeTrack.title}).`
  );

  const handleFaqKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    const len = EVISA_FAQ_ITEMS.length;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      faqRefs.current[(idx + 1) % len]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      faqRefs.current[(idx - 1 + len) % len]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      faqRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      faqRefs.current[len - 1]?.focus();
    }
  };

  const goStep = (idx: number) => {
    setActiveStepIndex(((idx % totalSteps) + totalSteps) % totalSteps);
  };

  return (
    <CustomerLayout
      navLinks={EVISA_NAV_LINKS}
      headerCtaLabel="افحص أهليتك"
      onHeaderCtaClick={() => setIsEligibilityOpen(true)}
      hasDarkHero
    >
      <div id="evisa-page" dir="rtl" className="ev-page">
        {/* 1. DARK ARCHITECTURAL HERO */}
        <section className="ev-hero" aria-labelledby="evisa-hero-title">
          <div className="ev-container ev-hero-grid">
            <div className="ev-hero-copy">
              <span className="ev-eyebrow">المملكة العربية السعودية · مسار إلكتروني</span>
              <h1 id="evisa-hero-title" className="ev-hero-title m-0">
                التأشيرة السياحية الإلكترونية
              </h1>
              <p className="ev-hero-lead m-0">
                إصدار إلكتروني بالكامل دون زيارة مراكز البصمة قبل السفر لمن تنطبق
                عليهم شروط أحد المسارات الأربعة المعتمدة: الجنسيات المؤهلة، أو
                تأشيرة أمريكا/بريطانيا/شنغن المستخدمة، أو الإقامة الدائمة، أو
                الإقامة الخليجية السارية.
              </p>

              <div className="ev-hero-actions">
                <button
                  type="button"
                  onClick={() => {
                    trackCtaClick({
                      button_name: 'evisa_hero_check_eligibility',
                      button_location: 'evisa_hero',
                      section_name: 'evisa_hero',
                      event_source: 'evisa_page',
                    });
                    setIsEligibilityOpen(true);
                  }}
                  className="ev-btn ev-btn--sky"
                >
                  <Sparkles className="ev-btn-icon" strokeWidth={1.9} aria-hidden="true" />
                  <span>افحص أهليتك الآن</span>
                </button>

                <a href="#eligibility" className="ev-btn ev-btn--ghost-light">
                  <span>استعرض الشروط والمسارات</span>
                  <ArrowLeft className="ev-btn-icon" strokeWidth={2} aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Key Facts Overview Grid */}
            <aside className="ev-overview-panel" aria-label="ملخص مواصفات التأشيرة الإلكترونية">
              <div className="ev-overview-grid">
                {EVISA_OVERVIEW_CARDS.map((card) => {
                  const Icon =
                    OVERVIEW_ICONS[card.iconKey as keyof typeof OVERVIEW_ICONS] ?? Globe;
                  return (
                    <div key={card.id} className="ev-overview-item">
                      <span className="ev-overview-icon-box" aria-hidden="true">
                        <Icon className="ev-overview-icon" strokeWidth={1.75} />
                      </span>
                      <span className="ev-overview-label">{card.label}</span>
                      <strong className="ev-overview-value">{card.value}</strong>
                      <p className="ev-overview-note m-0">{card.note}</p>
                    </div>
                  );
                })}
              </div>
            </aside>
          </div>
        </section>

        {/* 2. INTERACTIVE 4-TRACK ELIGIBILITY EXPLORER */}
        <section
          id="eligibility"
          aria-labelledby="evisa-eligibility-heading"
          className="ev-section ev-section--white nashka-scroll-target"
        >
          <div className="ev-container">
            <header className="ev-section-head">
              <div>
                <h2 id="evisa-eligibility-heading" className="ev-h2 m-0">
                  شروط ومسارات الأهلية الأربعة
                </h2>
                <p className="ev-sub m-0">
                  يكفي استيفاء مسار واحد فقط من المسارات التالية للتقديم إلكترونيًا.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEligibilityOpen(true)}
                className="ev-link-action"
              >
                <span>أداة التحقق السريع من الأهلية</span>
                <ArrowLeft className="ev-btn-icon" strokeWidth={2} aria-hidden="true" />
              </button>
            </header>

            <div className="ev-tracks-layout">
              <div
                className="ev-track-tabs"
                role="tablist"
                aria-label="مسارات التأهل للتأشيرة الإلكترونية"
              >
                {ELIGIBILITY_TRACKS.map((track) => {
                  const isActive = track.id === activeTrackId;
                  return (
                    <button
                      key={track.id}
                      id={`evisa-track-tab-${track.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls="evisa-track-panel"
                      onClick={() => setActiveTrackId(track.id)}
                      className={
                        isActive ? 'ev-track-tab ev-track-tab--active' : 'ev-track-tab'
                      }
                    >
                      <span dir="ltr" className="ev-track-num tabular-nums">
                        {track.numberLabel}
                      </span>
                      <span className="ev-track-tab-copy">
                        <strong className="ev-track-tab-title">{track.title}</strong>
                        <span className="ev-track-tab-hint">{track.shortHint}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <article
                key={activeTrack.id}
                id="evisa-track-panel"
                role="tabpanel"
                aria-labelledby={`evisa-track-tab-${activeTrack.id}`}
                aria-live="polite"
                className="ev-track-panel"
              >
                <div className="ev-track-panel-top">
                  <span dir="ltr" className="ev-track-panel-num tabular-nums">
                    {activeTrack.numberLabel} / 04
                  </span>
                  <h3 className="ev-track-panel-title m-0">{activeTrack.title}</h3>
                  <p className="ev-track-panel-summary m-0">{activeTrack.summary}</p>
                </div>

                <div className="ev-track-conditions">
                  <h4 className="ev-track-subhead m-0">الشروط الأساسية لهذا المسار</h4>
                  <ul className="ev-check-list m-0 p-0 list-none">
                    {activeTrack.conditions.map((cond, idx) => (
                      <li key={idx} className="ev-check-item">
                        <span className="ev-check-dot" aria-hidden="true">
                          <Check className="ev-check-svg" strokeWidth={2.4} />
                        </span>
                        <span>{cond}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="ev-support-doc-box">
                  <FileCheck2 className="ev-support-icon" strokeWidth={1.8} aria-hidden="true" />
                  <div>
                    <strong className="ev-support-title">
                      {activeTrack.supportingDocumentTitle}
                    </strong>
                    <p className="ev-support-detail m-0">
                      {activeTrack.supportingDocumentDetail}
                    </p>
                  </div>
                </div>

                <div className="ev-track-panel-actions">
                  <a
                    href={trackWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackWhatsAppClick({
                        button_name: `evisa_track_${activeTrack.id}_whatsapp`,
                        button_location: 'evisa_eligibility_panel',
                        section_name: 'evisa_eligibility',
                        event_source: 'evisa_page',
                      })
                    }
                    className="ev-btn ev-btn--primary"
                  >
                    <MessageCircle className="ev-btn-icon" strokeWidth={2} aria-hidden="true" />
                    <span>تأكيد هذا المسار عبر واتساب</span>
                  </a>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 3. REQUIRED DOCUMENTS & INTERACTIVE READINESS CHECKLIST */}
        <section
          id="evisa-documents"
          aria-labelledby="evisa-docs-heading"
          className="ev-section ev-section--soft nashka-scroll-target"
        >
          <div className="ev-container">
            <header className="ev-section-head">
              <div>
                <h2 id="evisa-docs-heading" className="ev-h2 m-0">
                  المستندات والمتطلبات الأساسية
                </h2>
                <p className="ev-sub m-0">
                  مستندات بسيطة تُرسل إلكترونيًا لمراجعة أهليتك وتجهيز طلبك بدقة.
                </p>
              </div>
              <span className="ev-readiness-summary" aria-live="polite">
                جاهزيتك: <bdi dir="ltr" className="tabular-nums">{checkedCount} / 3</bdi> مستندات
              </span>
            </header>

            <div className="ev-docs-grid">
              <div className="ev-docs-cards">
                {EVISA_CORE_DOCUMENTS.map((doc) => {
                  const isPassport = doc.id === 'passport';
                  const imgSrc = isPassport
                    ? GENERATED_IMAGES.egyptianPassportCover
                    : GENERATED_IMAGES.personalPhoto4x6;
                  const imgAlt = isPassport
                    ? 'نموذج جواز السفر المطلوب للتأشيرة الإلكترونية'
                    : 'نموذج الصورة الشخصية بمقاس 4×6 سم';
                  const isChecked = Boolean(checkedItems[doc.id]);

                  return (
                    <article
                      key={doc.id}
                      className={isChecked ? 'ev-doc-card ev-doc-card--done' : 'ev-doc-card'}
                    >
                      <div className="ev-doc-thumb">
                        <img
                          src={imgSrc}
                          alt={imgAlt}
                          width={isPassport ? 460 : 440}
                          height={isPassport ? 650 : 656}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="ev-doc-img"
                        />
                      </div>
                      <div className="ev-doc-copy">
                        <span dir="ltr" className="ev-doc-num tabular-nums">
                          {doc.numberLabel}
                        </span>
                        <h3 className="ev-doc-title m-0">{doc.title}</h3>
                        <p className="ev-doc-desc m-0">{doc.description}</p>
                        <button
                          type="button"
                          aria-pressed={isChecked}
                          onClick={() => toggleReadiness(doc.id)}
                          className={
                            isChecked ? 'ev-ready-btn ev-ready-btn--active' : 'ev-ready-btn'
                          }
                        >
                          <Check className="ev-ready-icon" strokeWidth={2.4} aria-hidden="true" />
                          <span>{isChecked ? 'جاهز لديّ' : 'حدّد كجاهز'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}

                {/* Dynamic Supporting Document Card linked to selected eligibility track */}
                <article
                  className={
                    checkedItems.supporting
                      ? 'ev-doc-card ev-doc-card--support ev-doc-card--done'
                      : 'ev-doc-card ev-doc-card--support'
                  }
                >
                  <div className="ev-doc-support-emblem" aria-hidden="true">
                    <ShieldCheck className="ev-doc-support-svg" strokeWidth={1.75} />
                  </div>
                  <div className="ev-doc-copy">
                    <span className="ev-doc-num">03 · {activeTrack.title}</span>
                    <h3 className="ev-doc-title m-0">
                      {activeTrack.supportingDocumentTitle}
                    </h3>
                    <p className="ev-doc-desc m-0">
                      {activeTrack.supportingDocumentDetail}
                    </p>
                    <button
                      type="button"
                      aria-pressed={Boolean(checkedItems.supporting)}
                      onClick={() => toggleReadiness('supporting')}
                      className={
                        checkedItems.supporting
                          ? 'ev-ready-btn ev-ready-btn--active'
                          : 'ev-ready-btn'
                      }
                    >
                      <Check className="ev-ready-icon" strokeWidth={2.4} aria-hidden="true" />
                      <span>{checkedItems.supporting ? 'جاهز لديّ' : 'حدّد كجاهز'}</span>
                    </button>
                  </div>
                </article>
              </div>

              <aside className="ev-info-box" aria-label="البيانات المطلوبة مع المستندات">
                <h3 className="ev-info-box-title m-0">بيانات التواصل والسفر المطلوبة</h3>
                <p className="ev-info-box-sub m-0">
                  تُستكمل هذه البيانات بدقة لتطابق تذكرة السفر واستلام نسخة التأشيرة.
                </p>
                <ul className="ev-info-list m-0 p-0 list-none">
                  {EVISA_TRAVEL_CONTACT_FIELDS.map((field, idx) => (
                    <li key={idx} className="ev-info-item">
                      <span dir="ltr" className="ev-info-idx tabular-nums">
                        0{idx + 1}
                      </span>
                      <span>{field}</span>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          </div>
        </section>

        {/* 4. BIOMETRICS, ALLOWED ACTIVITIES & IMPORTANT CONDITIONS */}
        <section
          id="evisa-conditions"
          aria-labelledby="evisa-cond-heading"
          className="ev-section ev-section--white nashka-scroll-target"
        >
          <div className="ev-container">
            <header className="ev-section-head">
              <div>
                <h2 id="evisa-cond-heading" className="ev-h2 m-0">
                  البصمة والضوابط التنظيمية
                </h2>
                <p className="ev-sub m-0">
                  الفرق بين إجراءات ما قبل السفر وعند الوصول، وما تسمح به التأشيرة.
                </p>
              </div>
            </header>

            <div className="ev-compare-grid">
              <article className="ev-compare-card ev-compare-card--sky">
                <div className="ev-compare-head">
                  <Globe className="ev-compare-icon" strokeWidth={1.8} aria-hidden="true" />
                  <div>
                    <h3 className="ev-compare-title m-0">
                      {EVISA_BIOMETRIC_COMPARISON.beforeTravel.title}
                    </h3>
                    <span className="ev-compare-sub">
                      {EVISA_BIOMETRIC_COMPARISON.beforeTravel.subtitle}
                    </span>
                  </div>
                </div>
                <ul className="ev-check-list m-0 p-0 list-none">
                  {EVISA_BIOMETRIC_COMPARISON.beforeTravel.points.map((pt, idx) => (
                    <li key={idx} className="ev-check-item">
                      <span className="ev-check-dot ev-check-dot--dark" aria-hidden="true">
                        <Check className="ev-check-svg" strokeWidth={2.4} />
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="ev-compare-card ev-compare-card--neutral">
                <div className="ev-compare-head">
                  <PlaneLanding className="ev-compare-icon" strokeWidth={1.8} aria-hidden="true" />
                  <div>
                    <h3 className="ev-compare-title m-0">
                      {EVISA_BIOMETRIC_COMPARISON.onArrival.title}
                    </h3>
                    <span className="ev-compare-sub">
                      {EVISA_BIOMETRIC_COMPARISON.onArrival.subtitle}
                    </span>
                  </div>
                </div>
                <ul className="ev-check-list m-0 p-0 list-none">
                  {EVISA_BIOMETRIC_COMPARISON.onArrival.points.map((pt, idx) => (
                    <li key={idx} className="ev-check-item">
                      <span className="ev-check-dot" aria-hidden="true">
                        <Check className="ev-check-svg" strokeWidth={2.4} />
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>

            {/* Permitted vs Restricted Strip */}
            <div className="ev-rules-grid">
              <div className="ev-rules-col">
                <h3 className="ev-rules-title m-0">
                  <BadgeCheck className="ev-rules-icon ev-rules-icon--ok" strokeWidth={1.9} aria-hidden="true" />
                  <span>الأنشطة المسموح بها</span>
                </h3>
                <ul className="ev-rules-list m-0 p-0 list-none">
                  {PERMITTED_ACTIVITIES.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="ev-rules-col">
                <h3 className="ev-rules-title m-0">
                  <Info className="ev-rules-icon ev-rules-icon--warn" strokeWidth={1.9} aria-hidden="true" />
                  <span>ضوابط ومحظورات مهمة</span>
                </h3>
                <ul className="ev-rules-list m-0 p-0 list-none">
                  {RESTRICTIONS.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Expandable Conditions Accordion */}
            <div className="ev-cond-accordion">
              {EVISA_BIOMETRIC_COMPARISON.expandableConditions.map((cond) => {
                const isOpen = openConditionId === cond.id;
                return (
                  <div
                    key={cond.id}
                    data-state={isOpen ? 'open' : 'closed'}
                    className={isOpen ? 'ev-cond-row ev-cond-row--open' : 'ev-cond-row'}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenConditionId(isOpen ? '' : cond.id)}
                      className="ev-cond-trigger"
                    >
                      <span>{cond.title}</span>
                      <ChevronDown className="ev-cond-chevron" strokeWidth={2} aria-hidden="true" />
                    </button>
                    <div className="ev-cond-panel" aria-hidden={!isOpen}>
                      <div className="ev-cond-panel-inner">
                        <p className="ev-cond-body m-0">{cond.body}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. INTERACTIVE 7-STEP PROCESS (ROYAL BAND) */}
        <section
          id="evisa-steps"
          aria-labelledby="evisa-steps-heading"
          className="ev-section ev-section--royal nashka-scroll-target"
        >
          <div className="ev-container">
            <header className="ev-section-head ev-section-head--light">
              <div>
                <h2 id="evisa-steps-heading" className="ev-h2 ev-h2--light m-0">
                  رحلة استخراج التأشيرة الإلكترونية
                </h2>
                <p className="ev-sub ev-sub--light m-0">
                  سبع خطوات منظمة من فحص الأهلية حتى استلام التأشيرة الرسمية.
                </p>
              </div>
            </header>

            <div className="ev-steps-selector" role="tablist" aria-label="خطوات استخراج التأشيرة الإلكترونية">
              {EVISA_SEVEN_STEPS.map((step, idx) => {
                const isActive = idx === activeStepIndex;
                return (
                  <button
                    key={step.stepNumber}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveStepIndex(idx)}
                    className={isActive ? 'ev-step-pill ev-step-pill--active' : 'ev-step-pill'}
                  >
                    <span dir="ltr" className="ev-step-num tabular-nums">
                      {step.stepNumber}
                    </span>
                    <span className="ev-step-name">{step.title}</span>
                  </button>
                );
              })}
            </div>

            <article key={activeStep.stepNumber} className="ev-step-stage" aria-live="polite">
              <div className="ev-step-stage-copy">
                <span className="ev-step-stage-kicker">
                  الخطوة <bdi dir="ltr" className="tabular-nums">{activeStep.stepNumber} / 0{totalSteps}</bdi>
                </span>
                <h3 className="ev-step-stage-title m-0">{activeStep.title}</h3>
                <p className="ev-step-stage-short m-0">{activeStep.shortDesc}</p>
                <p className="ev-step-stage-desc m-0">{activeStep.details}</p>
              </div>

              <div className="ev-step-stage-nav">
                <button
                  type="button"
                  onClick={() => goStep(activeStepIndex - 1)}
                  aria-label="الخطوة السابقة"
                  className="ev-step-arrow"
                >
                  <ChevronRight className="ev-btn-icon" strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => goStep(activeStepIndex + 1)}
                  aria-label="الخطوة التالية"
                  className="ev-step-arrow"
                >
                  <ChevronLeft className="ev-btn-icon" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* 6. PRICING & INCLUSIONS WITH TRAVELER CALCULATOR */}
        <section
          id="evisa-pricing"
          aria-labelledby="evisa-pricing-heading"
          className="ev-section ev-section--soft nashka-scroll-target"
        >
          <div className="ev-container ev-pricing-wrap">
            <header className="ev-section-head ev-section-head--center">
              <h2 id="evisa-pricing-heading" className="ev-h2 m-0">
                تكلفة التأشيرة الإلكترونية
              </h2>
              <p className="ev-sub m-0">
                سعر واضح للفرد الواحد شامل مراجعة الأهلية والرسوم الحكومية والتأمين الطبي.
              </p>
            </header>

            <div className="ev-pricing-card">
              <div className="ev-price-side">
                <div className="ev-price-figure">
                  <span dir="ltr" className="ev-price-num tabular-nums">
                    {formattedUnitPrice}
                  </span>
                  <span className="ev-price-unit">جنيه مصري / للفرد</span>
                </div>

                <div className="ev-calc-box">
                  <div className="ev-calc-row">
                    <span>عدد المسافرين</span>
                    <div className="ev-stepper">
                      <button
                        type="button"
                        onClick={() => setTravelers((v) => Math.max(MIN_TRAVELERS, v - 1))}
                        disabled={travelers <= MIN_TRAVELERS}
                        aria-label="تقليل عدد المسافرين"
                        className="ev-step-btn"
                      >
                        <Minus className="ev-step-btn-icon" strokeWidth={2.2} aria-hidden="true" />
                      </button>
                      <span dir="ltr" className="ev-step-val tabular-nums" aria-live="polite">
                        {travelers}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTravelers((v) => Math.min(MAX_TRAVELERS, v + 1))}
                        disabled={travelers >= MAX_TRAVELERS}
                        aria-label="زيادة عدد المسافرين"
                        className="ev-step-btn"
                      >
                        <Plus className="ev-step-btn-icon" strokeWidth={2.2} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {travelers > 1 ? (
                    <div className="ev-calc-total" aria-live="polite">
                      <span>الإجمالي التقديري</span>
                      <strong>
                        <bdi dir="ltr" className="tabular-nums">{formattedTotalPrice}</bdi> ج.م
                      </strong>
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => setIsEligibilityOpen(true)}
                  className="ev-btn ev-btn--primary ev-btn--full"
                >
                  افحص أهليتك قبل الحجز
                </button>

                <Link to="/apply" className="ev-alt-route-link">
                  لا تستوفي شروط التأشيرة الإلكترونية؟ قدّم على السياحية العادية
                </Link>
              </div>

              <div className="ev-inclusions-side">
                <h3 className="ev-inclusions-title m-0">السعر يشمل</h3>
                <ul className="ev-inclusions-list m-0 p-0 list-none">
                  {EVISA_INCLUSIONS.map((item, idx) => (
                    <li key={idx} className="ev-inclusion-item">
                      <span className="ev-check-dot" aria-hidden="true">
                        <Check className="ev-check-svg" strokeWidth={2.4} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FAQ ACCORDION */}
        <section
          id="evisa-faq"
          aria-labelledby="evisa-faq-heading"
          className="ev-section ev-section--white nashka-scroll-target"
        >
          <div className="ev-container ev-faq-wrap">
            <header className="ev-section-head ev-section-head--center">
              <h2 id="evisa-faq-heading" className="ev-h2 m-0">
                الأسئلة الشائعة حول التأشيرة الإلكترونية
              </h2>
              <p className="ev-sub m-0">إجابات واضحة لأهم الاستفسارات قبل التقديم.</p>
            </header>

            <div className="ev-faq-list">
              {EVISA_FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    data-state={isOpen ? 'open' : 'closed'}
                    className={isOpen ? 'ev-faq-item ev-faq-item--open' : 'ev-faq-item'}
                  >
                    <h3 className="m-0 font-normal">
                      <button
                        ref={(el) => {
                          faqRefs.current[idx] = el;
                        }}
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                        onKeyDown={(e) => handleFaqKeyDown(e, idx)}
                        className="ev-faq-trigger"
                      >
                        <span>{item.question}</span>
                        <ChevronDown className="ev-cond-chevron" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </h3>
                    <div className="ev-cond-panel" aria-hidden={!isOpen}>
                      <div className="ev-cond-panel-inner">
                        <div className="ev-faq-answer">
                          <FormattedFaqAnswer answer={item.answer} variant="v1" />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 8. FINAL CONVERSION STRIP */}
        <section className="ev-final-cta" aria-labelledby="evisa-final-cta-heading">
          <div className="ev-container ev-final-cta-row">
            <div>
              <h2 id="evisa-final-cta-heading" className="ev-final-title m-0">
                هل تنطبق عليك شروط التأشيرة الإلكترونية؟
              </h2>
              <p className="ev-final-sub m-0">
                استخدم أداة الفحص السريع خلال دقيقة أو تواصل مع فريق نشكا لتأكيد مسارك.
              </p>
            </div>
            <div className="ev-final-actions">
              <button
                type="button"
                onClick={() => setIsEligibilityOpen(true)}
                className="ev-btn ev-btn--sky"
              >
                افحص أهليتك الآن
              </button>
              <Link to="/apply" className="ev-btn ev-btn--ghost-light">
                مسار التأشيرة العادية
              </Link>
            </div>
          </div>
        </section>

        <PreEligibilityModal
          isOpen={isEligibilityOpen}
          onClose={() => setIsEligibilityOpen(false)}
          onApplyRecommendedTrack={(trackId) => {
            setActiveTrackId(trackId);
            document
              .getElementById('eligibility')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      </div>
    </CustomerLayout>
  );
}
