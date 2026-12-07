import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  Clock,
  Crown,
  FileCheck2,
  Fingerprint,
  Globe,
  Info,
  MessageCircle,
  Phone,
  PlaneLanding,
  Repeat,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { SectionHeader } from '../../components/common/SectionHeader';
import { FaqAccordion } from '../../components/faq/FaqAccordion';
import { PreEligibilityModal } from '../../components/evisa/PreEligibilityModal';
import { Button } from '../../components/ui/Button';
import { NashkaIcon } from '../../components/ui/NashkaIcon';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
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
import { usePageMeta } from '../../hooks/usePageMeta';
import { EligibilityTrackId } from '../../utils/eligibility';
import { formatEgpAmount } from '../../utils/formatters';
import { ArrowRtlLineIcon } from '../../sections/Hero/HeroIcons';

const OVERVIEW_ICONS = {
  calendar: Calendar,
  clock: Clock,
  repeat: Repeat,
  globe: Globe,
} as const;

export function ElectronicTouristVisaPage() {
  const [selectedTrackId, setSelectedTrackId] = useState<EligibilityTrackId>('supporting-visas');
  const [activeStepNumber, setActiveStepNumber] = useState<string>('01');
  const [openConditionId, setOpenConditionId] = useState<string | null>(
    EVISA_BIOMETRIC_COMPARISON.expandableConditions[0].id
  );
  const [isEligibilityModalOpen, setIsEligibilityModalOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  usePageMeta({
    title: 'التأشيرة السياحية السعودية الإلكترونية | نشكا للسياحة',
    description:
      'ابدأ مراجعة أهليتك للتأشيرة السياحية السعودية الإلكترونية مع نشكا للسياحة: صلاحية سنة واحدة متعددة الدخول عبر 4 مسارات مؤهلة وبسعر خدمة 9,500 جنيه شامل الرسوم والتأمين',
    robots: 'index, follow',
    canonicalPath: '/saudi-electronic-tourist-visa',
  });

  const selectedTrack =
    ELIGIBILITY_TRACKS.find((track) => track.id === selectedTrackId) ?? ELIGIBILITY_TRACKS[0];
  const activeStep =
    EVISA_SEVEN_STEPS.find((step) => step.stepNumber === activeStepNumber) ?? EVISA_SEVEN_STEPS[0];

  const handleOpenEligibilityModal = () => setIsEligibilityModalOpen(true);

  return (
    <CustomerLayout
      navLinks={EVISA_NAV_LINKS}
      headerCtaLabel="ابدأ مراجعة أهليتك"
      onHeaderCtaClick={handleOpenEligibilityModal}
      hasDarkHero
      showPricingInFooter={false}
    >
      <div className="nashka-flow-page" dir="rtl">
        {/* ====================================================================
            HERO: Elevated Royal Architectural Showcase (+10-15% taller than Home Hero),
            Riyadh Skyline & Kingdom Tower Framed Clearly + Interactive Preview
           ==================================================================== */}
        <section
          id="evisa-hero"
          aria-label="تأشيرة السعودية الإلكترونية"
          className="relative w-full flex flex-col justify-between bg-gradient-to-br from-[var(--color-primary-dark)] via-[var(--color-primary-hover)] to-[var(--color-primary)] text-[var(--color-text-inverse)] font-cairo border-b border-[var(--color-gold)]/35"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              background: 'var(--gradient-dark-hero-ambient)',
            }}
          />

          <div className="relative z-10 nashka-container pt-[calc(var(--header-h)+var(--hero-stage-pt))] pb-[var(--hero-stage-pb)] flex-1 flex items-center">
            <div className="w-full flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_var(--hero-img-w)] items-center gap-[var(--hero-split-gap)]">
              {/* Right Column: Copy & Primary Gold CTA */}
              <div className="w-full flex flex-col items-start text-right min-w-0">
                <div className="flex items-center gap-[var(--space-2)] type-eyebrow !font-bold text-[var(--color-gold-star)]">
                  <span className="w-[28px] h-[2px] bg-[var(--color-gold)] shrink-0" aria-hidden="true" />
                  <span>نشكا للسياحة</span>
                  <span aria-hidden="true" className="text-[var(--color-gold)]">·</span>
                  <span>المسار الإلكتروني المعتمد</span>
                </div>

                <h1 className="mt-[var(--hero-eyebrow-h1-gap)] type-hero-h1 text-[var(--color-text-inverse)] [text-wrap:balance]">
                  تأشيرة السعودية الإلكترونية
                </h1>

                <p className="font-cairo mt-[var(--hero-h1-lead-gap)] text-[length:var(--hero-lead-size)] font-semibold leading-[1.40] text-[var(--color-gold-star)]">
                  إجراءات إلكترونية معتمدة <span className="text-[var(--color-text-inverse)]">لسفر ميسّر من مصر</span>
                </p>

                <p className="font-cairo mt-[var(--hero-lead-desc-gap)] w-full text-[length:var(--hero-desc-size)] leading-[1.50] max-w-[44ch] text-[var(--color-text-inverse-muted)] font-normal">
                  سافر إلى السعودية بإجراءات إلكترونية مبسطة وصلاحية تصل إلى سنة واحدة متعددة الدخول
                </p>

                <div className="mt-[var(--hero-gap)] w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-start gap-[var(--space-3)]">
                  <button
                    type="button"
                    data-testid="evisa-hero-eligibility-cta"
                    onClick={handleOpenEligibilityModal}
                    className="group inline-flex items-center justify-center gap-[8px] w-full sm:w-auto min-w-[232px] lg:min-w-[252px] min-h-[48px] px-[24px] py-[12px] type-btn-lg bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] rounded-[12px] shadow-[var(--shadow-gold-emblem)] motion-safe:hover:-translate-y-0.5 motion-safe:transition-all motion-safe:duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring-dark)] whitespace-nowrap select-none cursor-pointer"
                  >
                    <span>ابدأ مراجعة أهليتك</span>
                    <ArrowRtlLineIcon className="w-[18px] h-[18px] text-[var(--comp-btn-gold-text)] shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:-translate-x-1" />
                  </button>
                </div>

                <div className="mt-[var(--cta-gap)] flex flex-wrap items-center gap-x-[var(--hero-trust-row-gap)] gap-y-[var(--space-2)] type-caption text-[var(--color-text-inverse-muted)]">
                  <span className="inline-flex items-center gap-[var(--hero-trust-icon-gap)] whitespace-nowrap">
                    <span className="w-[6px] h-[6px] rounded-full bg-[var(--color-gold)] shrink-0" aria-hidden="true" />
                    <span>تقديم إلكتروني بالكامل</span>
                  </span>
                  <span className="inline-flex items-center gap-[var(--hero-trust-icon-gap)] whitespace-nowrap">
                    <span className="w-[6px] h-[6px] rounded-full bg-[var(--color-gold)] shrink-0" aria-hidden="true" />
                    <span>بدون بصمة قبل السفر</span>
                  </span>
                  <span className="inline-flex items-center gap-[var(--hero-trust-icon-gap)] whitespace-nowrap">
                    <span className="w-[6px] h-[6px] rounded-full bg-[var(--color-gold)] shrink-0" aria-hidden="true" />
                    <span>شامل التأمين الطبي</span>
                  </span>
                </div>
              </div>

              {/* Left Column: Framed Kingdom Tower Showcase (Below Copy on Mobile/Tablet, Left on Desktop) */}
              <div className="w-full max-w-[var(--hero-img-w)] lg:w-[var(--hero-img-w)] mx-auto lg:mx-0 min-w-0 shrink-0">
                <div className="relative overflow-hidden rounded-[20px] border border-[var(--color-gold)]/55 bg-[var(--color-primary-dark)] shadow-[var(--shadow-modal)]">
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    {!heroImgFailed ? (
                      <img
                        src={GENERATED_IMAGES.riyadhSkyline}
                        alt="أفق مدينة الرياض وبرج المملكة ليلاً"
                        loading="eager"
                        fetchPriority="high"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-full object-cover object-[28%_42%]"
                      />
                    ) : (
                      <div className="w-full h-full bg-[var(--color-primary-dark)] flex items-center justify-center text-[var(--color-gold-star)] font-cairo font-bold">
                        الرياض · برج المملكة
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-[image:var(--gradient-journey-scrim)]"
                    />
                    <div className="absolute inset-x-0 bottom-0 z-10 px-[var(--card-padding)] pb-[var(--space-4)] pt-[var(--space-6)] flex items-end justify-between gap-[var(--space-3)] [text-shadow:var(--shadow-journey-text)]">
                      <div>
                        <p className="m-0 type-h3-panel text-[var(--color-text-inverse)]">
                          الرياض · برج المملكة
                        </p>
                        <p className="m-0 type-desc text-[var(--color-text-inverse-muted)]">
                          متاحة عبر 4 مسارات مؤهلة بتأكيد إلكتروني فوري للملف
                        </p>
                      </div>
                      <span className="type-badge text-[var(--color-gold-star)] tabular-nums shrink-0">
                        <span dir="ltr" className="inline-block [unicode-bidi:isolate] font-nums">
                          {formatEgpAmount(EVISA_SERVICE_PRICE_EGP)}
                        </span>{' '}
                        ج.م
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width Bottom Royal Architectural Fact Rail */}
          <div className="relative z-10 border-t border-white/15 bg-[var(--color-midnight-navy)]/70 backdrop-blur-sm">
            <div className="nashka-container">
              <dl className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/12 border-x border-white/12">
                {[
                  { num: '01', value: 'سنة واحدة', label: 'صلاحية ممتدة من تاريخ الإصدار' },
                  { num: '02', value: 'حتى 90 يومًا', label: 'مدة الإقامة المسموحة في السنة' },
                  { num: '03', value: 'متعددة الدخول', label: 'حرية الدخول والخروج طوال العام' },
                  {
                    num: '04',
                    value: `${formatEgpAmount(EVISA_SERVICE_PRICE_EGP)} ج.م`,
                    label: 'شاملة الرسوم الحكومية والتأمين الطبي',
                  },
                ].map((spec) => (
                  <div
                    key={spec.num}
                    className="bg-[var(--color-primary-dark)]/90 px-[var(--card-padding)] py-[var(--space-3)] md:py-[var(--space-4)] flex flex-col justify-between gap-[var(--space-1)]"
                  >
                    <div className="flex items-center justify-between gap-[var(--space-2)]">
                      <dt className="type-h4 text-[var(--color-gold-star)] tabular-nums">
                        {spec.value}
                      </dt>
                      <span
                        dir="ltr"
                        className="type-badge font-nums text-[var(--royal-200)] tabular-nums [unicode-bidi:isolate] shrink-0"
                      >
                        {spec.num}
                      </span>
                    </div>
                    <dd className="m-0 type-caption text-[var(--color-text-inverse-muted)]">
                      {spec.label}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* ====================================================================
            SECTION 1 — نظرة عامة على التأشيرة (4 Square 1:1 Cards)
           ==================================================================== */}
        <section id="evisa-overview" className="nashka-section--after-hero bg-[var(--color-surface-canvas)] border-b border-[var(--color-border-hairline)]">
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="نظرة عامة على التأشيرة"
                title="ملخص التأشيرة الإلكترونية"
                description="أبرز بيانات التأشيرة المعتمدة من الصلاحية والإقامة وحتى طريقة التقديم"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal delay={0.05}>
              <div
                data-testid="evisa-overview-grid"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[var(--grid-gap-compact)]"
              >
                {EVISA_OVERVIEW_CARDS.map((card, idx) => {
                  const IconComponent = OVERVIEW_ICONS[card.iconKey];
                  const numLabel = String(idx + 1).padStart(2, '0');
                  return (
                    <article
                      key={card.id}
                      className="group relative sm:aspect-square rounded-[20px] bg-[var(--color-surface-subtle)] hover:bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] hover:border-[var(--color-gold)] p-[var(--card-padding)] flex flex-col justify-between text-right shadow-[var(--shadow-card)] transition-all duration-200 overflow-hidden"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-l from-transparent via-[var(--color-gold)] to-transparent opacity-45 group-hover:opacity-100 transition-opacity"
                      />

                      <div className="flex items-center justify-between gap-[var(--space-2)] w-full">
                        <span
                          className="w-[40px] h-[40px] rounded-[12px] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] text-[var(--color-primary)] flex items-center justify-center shrink-0"
                          aria-hidden="true"
                        >
                          <IconComponent className="w-[20px] h-[20px]" strokeWidth={1.9} />
                        </span>
                        <span
                          dir="ltr"
                          className="type-badge font-nums text-[var(--color-gold-accessible)] tabular-nums [unicode-bidi:isolate]"
                        >
                          {numLabel}
                        </span>
                      </div>

                      <div className="my-auto pt-[var(--space-3)] space-y-[var(--card-title-desc-gap)]">
                        <p className="m-0 type-h3-spotlight text-[var(--color-primary)] tabular-nums">
                          {card.value}
                        </p>
                        <h3 className="m-0 type-h4 text-[var(--color-text-primary)]">
                          {card.label}
                        </h3>
                        <p className="m-0 type-desc text-[var(--color-text-secondary)]">
                          {card.note}
                        </p>
                      </div>

                      <div
                        aria-hidden="true"
                        className="mt-[var(--space-3)] h-[2px] w-[32px] rounded-full bg-[var(--color-gold)]/65 group-hover:w-[56px] group-hover:bg-[var(--color-gold)] transition-all"
                      />
                    </article>
                  );
                })}
              </div>
            </NashkaReveal>
          </div>
        </section>

        <section
          id="eligibility"
          className="nashka-section bg-[var(--color-surface-subtle)] border-b border-[var(--color-border-hairline)]"
        >
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="اختر حالتك قبل التقديم"
                title="مسارات الأهلية الأربعة"
                description="اضغط على أي مسار لعرض كامل شروطه والمستند المطلوب له"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal delay={0.05}>
              <div
                role="tablist"
                aria-label="مسارات الأهلية للتأشيرة الإلكترونية"
                data-testid="evisa-eligibility-grid"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[var(--grid-gap)]"
              >
                {ELIGIBILITY_TRACKS.map((track) => {
                  const isSelected = selectedTrackId === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      aria-controls="evisa-eligibility-details-panel"
                      onClick={() => setSelectedTrackId(track.id)}
                      className={[
                        'group relative sm:aspect-square rounded-[20px] border p-[var(--card-padding)] flex flex-col justify-between text-right transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
                        isSelected
                          ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-[var(--color-gold)] shadow-[var(--shadow-btn-primary)]'
                          : 'bg-[var(--color-surface-canvas)] hover:bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] border-[var(--color-border-hairline)] hover:border-[var(--color-gold)] shadow-[var(--shadow-card)]',
                      ].join(' ')}
                    >
                      <span
                        aria-hidden="true"
                        className={[
                          'pointer-events-none absolute top-0 inset-x-0 h-[3px] bg-gradient-to-l from-transparent via-[var(--color-gold)] to-transparent transition-opacity',
                          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-75',
                        ].join(' ')}
                      />

                      <div className="flex items-center justify-between gap-[var(--space-2)] w-full">
                        <span
                          dir="ltr"
                          className={[
                            'w-[36px] h-[36px] rounded-[8px] flex items-center justify-center type-badge font-nums tabular-nums [unicode-bidi:isolate] border',
                            isSelected
                              ? 'bg-[var(--color-gold)] border-[var(--color-gold)] text-[var(--color-primary-dark)]'
                              : 'bg-[var(--color-gold-soft)] border-[var(--color-gold)]/50 text-[var(--color-gold-accessible)]',
                          ].join(' ')}
                        >
                          {track.numberLabel}
                        </span>
                        <UserCheck
                          className={[
                            'w-[20px] h-[20px] shrink-0',
                            isSelected ? 'text-[var(--color-gold-star)]' : 'text-[var(--color-primary)]/70',
                          ].join(' ')}
                          aria-hidden="true"
                        />
                      </div>

                      <div className="my-auto pt-[var(--space-3)] space-y-[var(--card-title-desc-gap)]">
                        <h3
                          className={[
                            'm-0 type-h3-panel',
                            isSelected ? 'text-[var(--color-text-inverse)]' : 'text-[var(--color-primary)]',
                          ].join(' ')}
                        >
                          {track.title}
                        </h3>
                        <p
                          className={[
                            'm-0 type-desc',
                            isSelected ? 'text-[var(--color-text-inverse-muted)]' : 'text-[var(--color-text-secondary)]',
                          ].join(' ')}
                        >
                          {track.shortHint}
                        </p>
                      </div>

                      <span
                        className={[
                          'mt-[var(--space-3)] type-badge inline-flex items-center gap-[var(--space-2)]',
                          isSelected ? 'text-[var(--color-gold-star)]' : 'text-[var(--color-primary)]',
                        ].join(' ')}
                      >
                        <span>{isSelected ? 'المسار المختار' : 'عرض الشروط'}</span>
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </NashkaReveal>

            {/* Expanded Full Conditions Panel Below Grid + Eligibility Action */}
            <NashkaReveal delay={0.08} className="mt-[var(--section-subsection-gap)]">
              <div
                id="evisa-eligibility-details-panel"
                role="tabpanel"
                data-testid="evisa-track-details"
                className="rounded-[20px] bg-[var(--color-surface-canvas)] border border-[var(--color-gold)]/65 p-[var(--card-padding)] lg:p-[var(--space-8)] shadow-[var(--shadow-card-hover)] space-y-[var(--space-5)]"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-[var(--space-4)] pb-[var(--space-4)] border-b border-[var(--color-border-hairline)]">
                  <div>
                    <p className="m-0 type-eyebrow !font-bold text-[var(--color-gold-accessible)] mb-[var(--space-1)]">
                      شروط المسار المختار ({selectedTrack.numberLabel})
                    </p>
                    <h3 className="m-0 type-h3-spotlight text-[var(--color-primary)]">
                      {selectedTrack.title}
                    </h3>
                    <p className="m-0 mt-[var(--card-title-desc-gap)] type-body type-prose text-[var(--color-text-secondary)]">
                      {selectedTrack.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenEligibilityModal}
                    className="inline-flex items-center justify-center gap-[8px] min-h-[48px] px-[24px] py-[12px] rounded-[12px] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] type-btn transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
                  >
                    <span>ابدأ مراجعة أهليتك</span>
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <ul className="m-0 p-0 list-none grid grid-cols-1 md:grid-cols-3 gap-[var(--grid-gap-compact)]">
                  {selectedTrack.conditions.map((condition, idx) => (
                    <li
                      key={condition}
                      className="rounded-[12px] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] p-[var(--space-4)] flex items-start gap-[var(--space-3)]"
                    >
                      <span
                        dir="ltr"
                        className="type-badge font-nums text-[var(--color-gold-accessible)] bg-[var(--color-surface-canvas)] border border-[var(--color-gold)]/45 w-[24px] h-[24px] rounded-[8px] flex items-center justify-center shrink-0 mt-[2px] tabular-nums [unicode-bidi:isolate]"
                      >
                        {idx + 1}
                      </span>
                      <span className="type-desc text-[var(--color-text-primary)]">
                        {condition}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </NashkaReveal>
          </div>
        </section>

        <section
          id="evisa-documents"
          className="nashka-section bg-[var(--color-surface-canvas)] border-b border-[var(--color-border-hairline)]"
        >
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="مستندات واضحة قبل الرفع"
                title="المستندات المطلوبة"
                description="جواز السفر والصورة الشخصية، إلى جانب مستند الأهلية حسب مسارك"
                align="center"
              />
            </NashkaReveal>

            {/* 3 Primary Document Cards */}
            <NashkaReveal delay={0.05}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-[var(--grid-gap)] items-stretch">
                {EVISA_CORE_DOCUMENTS.map((doc) => (
                  <article
                    key={doc.id}
                    className="rounded-[20px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-[var(--card-padding)] flex flex-col justify-between shadow-[var(--shadow-card)]"
                  >
                    <div className="flex items-center justify-between gap-[var(--space-2)] mb-[var(--space-4)]">
                      <span className="w-[40px] h-[40px] rounded-[12px] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] text-[var(--color-primary)] flex items-center justify-center">
                        <FileCheck2 className="w-[20px] h-[20px]" />
                      </span>
                      <span
                        dir="ltr"
                        className="type-badge font-nums text-[var(--color-gold-accessible)] bg-[var(--color-gold-soft)] border border-[var(--color-gold)]/50 px-[12px] py-[4px] rounded-[8px] tabular-nums [unicode-bidi:isolate]"
                      >
                        {doc.numberLabel}
                      </span>
                    </div>
                    <div>
                      <h3 className="m-0 type-h3-panel text-[var(--color-primary)]">
                        {doc.title}
                      </h3>
                      <p className="m-0 mt-[var(--card-title-desc-gap)] type-body text-[var(--color-text-secondary)]">
                        {doc.description}
                      </p>
                    </div>
                    <p className="m-0 mt-[var(--space-4)] pt-[var(--space-3)] border-t border-[var(--color-border-hairline)] type-badge text-[var(--color-primary)]">
                      مستند أساسي لجميع المسارات
                    </p>
                  </article>
                ))}

                {/* Dynamic 3rd Card Linked to Active Eligibility Track */}
                <article
                  data-testid="evisa-dynamic-supporting-doc"
                  className="rounded-[20px] border border-[var(--color-gold)] bg-[var(--color-gold-soft)]/80 p-[var(--card-padding)] flex flex-col justify-between shadow-[var(--shadow-card-hover)]"
                >
                  <div className="flex items-center justify-between gap-[var(--space-2)] mb-[var(--space-4)]">
                    <span className="w-[40px] h-[40px] rounded-[12px] bg-[var(--color-primary)] text-[var(--color-gold-star)] flex items-center justify-center">
                      <ShieldCheck className="w-[20px] h-[20px]" />
                    </span>
                    <span
                      dir="ltr"
                      className="type-badge font-nums text-[var(--color-primary-dark)] bg-[var(--color-gold)] px-[12px] py-[4px] rounded-[8px] tabular-nums [unicode-bidi:isolate]"
                    >
                      03
                    </span>
                  </div>

                  <div>
                    <p className="m-0 type-eyebrow !font-bold text-[var(--color-gold-accessible)] mb-[var(--space-1)]">
                      مستند المسار: {selectedTrack.title}
                    </p>
                    <h3 className="m-0 type-h3-panel text-[var(--color-primary)]">
                      {selectedTrack.supportingDocumentTitle}
                    </h3>
                    <p className="m-0 mt-[var(--card-title-desc-gap)] type-body text-[var(--color-text-secondary)]">
                      {selectedTrack.supportingDocumentDetail}
                    </p>
                  </div>

                  <div className="mt-[var(--space-4)] pt-[var(--space-3)] border-t border-[var(--color-gold)]/35 grid grid-cols-2 sm:flex sm:flex-wrap gap-[var(--space-2)]">
                    {ELIGIBILITY_TRACKS.map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => setSelectedTrackId(track.id)}
                        className={[
                          'min-h-[44px] px-[12px] py-[8px] rounded-[12px] type-badge text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
                          selectedTrackId === track.id
                            ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)]'
                            : 'bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] text-[var(--color-text-primary)] hover:border-[var(--color-gold)]',
                        ].join(' ')}
                      >
                        {track.title}
                      </button>
                    ))}
                  </div>
                </article>
              </div>
            </NashkaReveal>

            {/* Distinct Separated Travel & Contact Review Data Block */}
            <NashkaReveal delay={0.08} className="mt-[var(--section-subsection-gap)]">
              <div className="rounded-[16px] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] p-[var(--card-padding)]">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-[var(--space-4)]">
                  <div className="space-y-[var(--space-1)]">
                    <h3 className="m-0 type-h3 text-[var(--color-primary)]">
                      بيانات التواصل والسفر (ضمن مراجعة الملف)
                    </h3>
                    <p className="m-0 type-desc text-[var(--color-text-secondary)]">
                      تُراجع هذه البيانات للتنسيق وإرسال التأشيرة دون معاملتها كمستندات مرفوعة:
                    </p>
                  </div>
                  <ul className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-2)] md:gap-[var(--space-3)] lg:max-w-2xl">
                    {EVISA_TRAVEL_CONTACT_FIELDS.map((field) => (
                      <li
                        key={field}
                        className="flex items-center gap-[var(--space-2)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] rounded-[12px] px-[12px] md:px-[16px] py-[8px] type-badge text-[var(--color-text-primary)]"
                      >
                        <span className="w-[6px] h-[6px] rounded-full bg-[var(--color-gold)] shrink-0" aria-hidden="true" />
                        <span>{field}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </NashkaReveal>
          </div>
        </section>

        <section
          id="evisa-pricing"
          className="nashka-section bg-[var(--color-surface-subtle)] border-b border-[var(--color-border-hairline)]"
        >
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="شفافية كاملة قبل التقديم"
                title="خدمات نشكا والتكلفة"
                description="سعر واضح لخدمة التأشيرة الإلكترونية شامل الرسوم الحكومية والتأمين الطبي"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal
              delay={0.05}
              className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--grid-gap)] items-stretch"
            >
              {/* Right: Royal Blue Fee Card */}
              <article className="lg:col-span-5 relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary-hover)] to-[var(--color-midnight-navy)] text-[var(--color-text-inverse)] border border-[var(--color-gold)]/80 shadow-[var(--shadow-dark-stage)] flex flex-col justify-between p-[var(--space-6)] md:p-[var(--space-8)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-[var(--color-gold)] to-transparent"
                />

                <header className="relative z-10 flex items-center gap-[var(--space-3)] pb-[var(--space-5)] border-b border-white/15">
                  <span
                    className="w-[44px] h-[44px] rounded-[12px] bg-[var(--color-gold)] text-[var(--color-primary-dark)] flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <Crown className="w-[20px] h-[20px]" />
                  </span>
                  <div>
                    <p className="m-0 type-h4 text-[var(--color-text-inverse)]">
                      سعر خدمة نشكا
                    </p>
                    <p className="m-0 type-caption text-[var(--color-text-inverse-muted)]">
                      للتأشيرة السياحية السعودية الإلكترونية
                    </p>
                  </div>
                </header>

                <div className="relative z-10 py-[var(--space-8)] sm:py-[var(--space-10)] flex flex-col items-center text-center my-auto">
                  <div
                    data-testid="evisa-price-value"
                    className="inline-flex items-baseline justify-center gap-[var(--space-3)]"
                  >
                    <span
                      dir="ltr"
                      className="font-display-nums text-[length:var(--text-price-hero)] font-bold text-[var(--color-text-inverse)] leading-[var(--line-height-numeral)] tabular-nums [unicode-bidi:isolate]"
                    >
                      {formatEgpAmount(EVISA_SERVICE_PRICE_EGP)}
                    </span>
                    <span className="inline-flex flex-col items-start leading-[var(--line-height-numeral)]">
                      <span className="type-h3-panel text-[var(--color-gold-star)]">
                        ج.م
                      </span>
                      <span
                        dir="ltr"
                        className="font-english type-badge text-[var(--color-text-inverse-muted)] [unicode-bidi:isolate]"
                      >
                        EGP
                      </span>
                    </span>
                  </div>

                  <p className="m-0 mt-[var(--space-4)] type-label text-[var(--color-gold-star)]">
                    شامل الرسوم الحكومية والتأمين الطبي
                  </p>
                  <p className="m-0 mt-[var(--space-2)] type-caption text-[var(--color-text-inverse-muted)] max-w-xs">
                    يتم تأكيد شمول الرسوم الحكومية والتأمين الطبي وإجمالي التكلفة بوضوح قبل بدء الطلب
                  </p>
                </div>

                <div className="relative z-10 pt-[var(--space-5)] border-t border-white/15">
                  <button
                    type="button"
                    onClick={handleOpenEligibilityModal}
                    className="w-full min-h-[48px] px-[24px] py-[12px] rounded-[12px] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] type-btn flex items-center justify-center gap-[8px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring-dark)]"
                  >
                    <span>ابدأ مراجعة أهليتك</span>
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>

              {/* Left: 6 Service Inclusions */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-[var(--space-4)]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--grid-gap-compact)] flex-1">
                  {EVISA_INCLUSIONS.map((item, idx) => (
                    <article
                      key={item}
                      className="rounded-[20px] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] hover:border-[var(--color-gold)] p-[var(--card-padding)] flex flex-col justify-between shadow-[var(--shadow-card)] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-[var(--space-2)] mb-[var(--space-3)]">
                        <span className="w-[36px] h-[36px] rounded-[8px] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] text-[var(--color-primary)] flex items-center justify-center">
                          <ShieldCheck className="w-4 h-4" />
                        </span>
                        <span
                          dir="ltr"
                          className="type-badge font-nums text-[var(--color-gold-accessible)] tabular-nums [unicode-bidi:isolate]"
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <h3 className="m-0 type-h4 text-[var(--color-text-primary)]">
                        {item}
                      </h3>
                    </article>
                  ))}
                </div>

                <div className="rounded-[16px] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] px-[16px] py-[12px] flex items-start gap-[12px]">
                  <Info className="w-4 h-4 text-[var(--color-gold-accessible)] shrink-0 mt-[4px]" aria-hidden="true" />
                  <p className="m-0 type-desc text-[var(--color-text-secondary)]">
                    سعر خدمة نشكا ({formatEgpAmount(EVISA_SERVICE_PRICE_EGP)} ج.م) يشمل الرسوم الحكومية
                    ووثيقة التأمين الطبي المعتمدة قبل بدء رفع الطلب، دون أي مصاريف مخفية
                  </p>
                </div>
              </div>
            </NashkaReveal>
          </div>
        </section>

        <section
          id="evisa-steps"
          className="nashka-section bg-[var(--color-surface-canvas)] border-b border-[var(--color-border-hairline)]"
        >
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="مسار تقديم منظم من البداية حتى الإصدار"
                title="خطوات التقديم السبع"
                description="اضغط على أي مرحلة لعرض شرحها التفصيلي ضمن مسار التأشيرة الإلكترونية"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal delay={0.05}>
              <div className="relative">
                {/* Thin Gold Connecting Line on Desktop */}
                <div
                  aria-hidden="true"
                  className="hidden xl:block absolute top-[26px] inset-x-10 h-[2px] bg-gradient-to-l from-[var(--color-gold)]/35 via-[var(--color-gold)] to-[var(--color-gold)]/35 z-0"
                />
                {/* Vertical Gold Connecting Path on Mobile */}
                <div
                  aria-hidden="true"
                  className="sm:hidden absolute top-6 bottom-6 right-[31px] w-[2px] bg-gradient-to-b from-[var(--color-gold)] via-[var(--color-gold)]/70 to-[var(--color-gold)]/35 z-0"
                />

                <ol className="m-0 p-0 list-none relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-[var(--space-3)]">
                  {EVISA_SEVEN_STEPS.map((step) => {
                    const isActive = activeStepNumber === step.stepNumber;
                    return (
                      <li key={step.stepNumber} className="flex">
                        <button
                          type="button"
                          aria-expanded={isActive}
                          onClick={() => setActiveStepNumber(step.stepNumber)}
                          className={[
                            'w-full rounded-[16px] border p-[var(--space-4)] text-right flex flex-col justify-between transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]',
                            isActive
                              ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-[var(--color-gold)] shadow-[var(--shadow-btn-primary)]'
                              : step.highlighted
                                ? 'bg-[var(--color-gold-soft)] text-[var(--color-text-primary)] border-[var(--color-gold)] hover:bg-[var(--color-surface-canvas)]'
                                : 'bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] border-[var(--color-border-hairline)] hover:border-[var(--color-gold)]',
                          ].join(' ')}
                        >
                          <div className="flex items-center justify-between gap-[var(--space-2)] w-full mb-[var(--space-3)]">
                            <span
                              dir="ltr"
                              className={[
                                'w-[32px] h-[32px] rounded-[8px] type-badge font-nums tabular-nums [unicode-bidi:isolate] flex items-center justify-center shrink-0',
                                isActive
                                  ? 'bg-[var(--color-gold)] text-[var(--color-primary-dark)]'
                                  : step.highlighted
                                    ? 'bg-[var(--color-primary)] text-[var(--color-gold-star)]'
                                    : 'bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] text-[var(--color-primary)]',
                              ].join(' ')}
                            >
                              {step.stepNumber}
                            </span>
                            {step.highlighted && !isActive && (
                              <span className="type-badge text-[var(--color-gold-accessible)]">
                                نقطة البداية
                              </span>
                            )}
                          </div>
                          <div>
                            <h3
                              className={[
                                'm-0 type-h4',
                                isActive ? 'text-[var(--color-text-inverse)]' : 'text-[var(--color-primary)]',
                              ].join(' ')}
                            >
                              {step.title}
                            </h3>
                            <p
                              className={[
                                'm-0 mt-[var(--space-1)] type-caption',
                                isActive ? 'text-[var(--color-text-inverse-muted)]' : 'text-[var(--color-text-secondary)]',
                              ].join(' ')}
                            >
                              {step.shortDesc}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Active Stage Explanation Box */}
              <div
                data-testid="evisa-active-step-panel"
                className="mt-[var(--section-subsection-gap)] rounded-[16px] bg-[var(--color-surface-canvas)] border border-[var(--color-gold)]/65 p-[var(--card-padding)] flex flex-col sm:flex-row sm:items-center justify-between gap-[var(--space-4)] shadow-[var(--shadow-card-hover)]"
              >
                <div className="space-y-[var(--space-1)]">
                  <p className="m-0 type-eyebrow !font-bold text-[var(--color-gold-accessible)]">
                    تفاصيل المرحلة {activeStep.stepNumber}
                  </p>
                  <h3 className="m-0 type-h3 text-[var(--color-primary)]">
                    {activeStep.title}
                  </h3>
                  <p className="m-0 type-body type-prose text-[var(--color-text-secondary)]">
                    {activeStep.details}
                  </p>
                </div>
                {activeStep.highlighted && (
                  <button
                    type="button"
                    onClick={handleOpenEligibilityModal}
                    className="inline-flex items-center justify-center gap-[8px] min-h-[48px] px-[24px] py-[12px] rounded-[12px] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] type-btn shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
                  >
                    <span>افحص أهليتك الآن</span>
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </NashkaReveal>
          </div>
        </section>

        <section
          id="evisa-biometrics"
          className="nashka-section bg-[var(--color-surface-subtle)] border-b border-[var(--color-border-hairline)]"
        >
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="ضوابط السفر والدخول"
                title="البصمة والاشتراطات"
                description="الفرق الواضح بين إجراءات التقديم قبل السفر والتسجيل الحيوي عند الوصول"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal delay={0.05} className="space-y-[var(--section-subsection-gap)]">
              {/* Two-Part Comparison Card */}
              <div className="rounded-[20px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[var(--color-border-hairline)] shadow-[var(--shadow-ledger)]">
                {/* Part 1: قبل السفر */}
                <div className="p-[var(--card-padding)] lg:p-[var(--space-8)] space-y-[var(--space-3)]">
                  <div className="flex items-center gap-[var(--space-3)]">
                    <span className="w-[40px] h-[40px] rounded-[12px] bg-[var(--color-primary)] text-[var(--color-gold-star)] flex items-center justify-center shrink-0">
                      <Globe className="w-[20px] h-[20px]" />
                    </span>
                    <div>
                      <h3 className="m-0 type-h3 text-[var(--color-primary)]">
                        {EVISA_BIOMETRIC_COMPARISON.beforeTravel.title}
                      </h3>
                      <p className="m-0 type-badge text-[var(--color-gold-accessible)]">
                        {EVISA_BIOMETRIC_COMPARISON.beforeTravel.subtitle}
                      </p>
                    </div>
                  </div>
                  <ul className="m-0 p-0 list-none space-y-[var(--list-item-gap)] pt-[var(--space-1)]">
                    {EVISA_BIOMETRIC_COMPARISON.beforeTravel.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-start gap-[var(--space-2)] type-body text-[var(--color-text-primary)]"
                      >
                        <span className="w-[6px] h-[6px] rounded-full bg-[var(--color-gold)] shrink-0 mt-[10px]" aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Part 2: عند الوصول */}
                <div className="p-[var(--card-padding)] lg:p-[var(--space-8)] space-y-[var(--space-3)] bg-[var(--color-surface-canvas)]">
                  <div className="flex items-center gap-[var(--space-3)]">
                    <span className="w-[40px] h-[40px] rounded-[12px] bg-[var(--color-gold-soft)] border border-[var(--color-gold)] text-[var(--color-gold-accessible)] flex items-center justify-center shrink-0">
                      <PlaneLanding className="w-[20px] h-[20px]" />
                    </span>
                    <div>
                      <h3 className="m-0 type-h3 text-[var(--color-primary)]">
                        {EVISA_BIOMETRIC_COMPARISON.onArrival.title}
                      </h3>
                      <p className="m-0 type-badge text-[var(--color-gold-accessible)]">
                        {EVISA_BIOMETRIC_COMPARISON.onArrival.subtitle}
                      </p>
                    </div>
                  </div>
                  <ul className="m-0 p-0 list-none space-y-[var(--list-item-gap)] pt-[var(--space-1)]">
                    {EVISA_BIOMETRIC_COMPARISON.onArrival.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-start gap-[var(--space-2)] type-body text-[var(--color-text-primary)]"
                      >
                        <Fingerprint className="w-4 h-4 text-[var(--color-gold-accessible)] shrink-0 mt-[4px]" aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Expandable Additional Conditions */}
              <div className="space-y-[var(--grid-gap-faq)]">
                {EVISA_BIOMETRIC_COMPARISON.expandableConditions.map((cond) => {
                  const isOpen = openConditionId === cond.id;
                  return (
                    <div
                      key={cond.id}
                      className="rounded-[16px] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenConditionId(isOpen ? null : cond.id)}
                        className="w-full min-h-[48px] px-[var(--card-padding)] py-[12px] text-right flex items-center justify-between gap-[var(--space-3)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
                      >
                        <span className="type-h4 text-[var(--color-primary)]">
                          {cond.title}
                        </span>
                        <ChevronDown
                          className={[
                            'w-4 h-4 text-[var(--color-gold-accessible)] shrink-0 transition-transform duration-200',
                            isOpen ? 'rotate-180' : '',
                          ].join(' ')}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-[var(--card-padding)] pb-[var(--card-padding)] pt-[var(--space-3)] border-t border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)]">
                          <p className="m-0 type-prose type-body text-[var(--color-text-secondary)]">
                            {cond.body}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </NashkaReveal>
          </div>
        </section>

        <section
          id="evisa-faq"
          className="nashka-section bg-[var(--color-surface-canvas)] border-b border-[var(--color-border-hairline)]"
        >
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="إجابات واضحة ومباشرة"
                title="الأسئلة الشائعة"
                description="الأهلية للمصريين، البصمة، المستندات، والتكلفة الكاملة للتأشيرة الإلكترونية"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal delay={0.05}>
              <FaqAccordion items={EVISA_FAQ_ITEMS} columns={1} enableFiltering={false} />
            </NashkaReveal>
          </div>
        </section>

        {/* ====================================================================
            SECTION 8 — الدعوة الختامية والتذييل
           ==================================================================== */}
        <section className="nashka-section--before-footer bg-[var(--color-surface-canvas)]">
          <div className="nashka-container">
            <NashkaReveal>
              <div className="relative overflow-hidden rounded-[20px] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] p-[var(--space-6)] md:p-[var(--space-8)] lg:p-[var(--space-12)] border border-[var(--color-gold)]/65 shadow-[var(--shadow-ledger)]">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-[var(--grid-gap)] items-center">
                  <div className="md:col-span-7 text-right">
                    <p className="m-0 type-eyebrow !font-bold text-[var(--color-gold-accessible)] mb-[var(--space-2)]">
                      مراجعة فورية للأهلية مع فريق نشكا
                    </p>
                    <h2 className="m-0 type-section-h2 text-[var(--color-primary)]">
                      جاهز للتحقق من أهليتك للتأشيرة الإلكترونية؟
                    </h2>
                    <p className="m-0 mt-[var(--space-2)] type-body-lg text-[var(--color-text-secondary)]">
                      أجب عن أسئلة الأهلية المبدئية أو تواصل مباشرة عبر واتساب لتحديد مسارك الصحيح
                    </p>
                  </div>

                  <div className="md:col-span-5 flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center md:items-stretch lg:items-center justify-end gap-[var(--space-3)]">
                    <button
                      type="button"
                      onClick={handleOpenEligibilityModal}
                      className="inline-flex items-center justify-center gap-[8px] min-h-[48px] px-[24px] py-[12px] rounded-[12px] bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] type-btn transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)]"
                    >
                      <span>ابدأ مراجعة أهليتك</span>
                      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <Button
                      href={CONTACT_CONFIG.getWhatsappHref()}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="outline"
                      size="lg"
                      leadingIcon={MessageCircle}
                      leadingIconClassName="text-[var(--color-gold-accessible)]"
                    >
                      <span>تواصل عبر واتساب</span>
                    </Button>
                  </div>
                </div>

                <div className="mt-[var(--space-5)] pt-[var(--space-4)] border-t border-[var(--color-border-hairline)] flex flex-wrap items-center gap-x-[var(--space-5)] gap-y-[var(--space-2)] type-desc text-[var(--color-text-secondary)]">
                  <a
                    href={CONTACT_CONFIG.getPhoneHref()}
                    className="inline-flex items-center gap-[var(--space-2)] min-h-[44px] py-[8px] hover:text-[var(--color-primary)]"
                  >
                    <NashkaIcon icon={Phone} size="sm" tone="gold" />
                    <span>هاتف الشركة:</span>
                    <span dir="ltr" className="font-nums font-bold text-[var(--color-text-primary)] tabular-nums [unicode-bidi:isolate]">
                      {CONTACT_CONFIG.companyPhoneDisplay}
                    </span>
                  </a>
                  <a
                    href={CONTACT_CONFIG.getWhatsappHref()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-[var(--space-2)] min-h-[44px] py-[8px] hover:text-[var(--color-primary)]"
                  >
                    <NashkaIcon icon={MessageCircle} size="sm" tone="gold" />
                    <span>واتساب الاستفسارات:</span>
                    <span dir="ltr" className="font-nums font-bold text-[var(--color-text-primary)] tabular-nums [unicode-bidi:isolate]">
                      {CONTACT_CONFIG.whatsappDisplay}
                    </span>
                  </a>
                </div>
              </div>
            </NashkaReveal>
          </div>
        </section>
      </div>

      <PreEligibilityModal
        isOpen={isEligibilityModalOpen}
        onClose={() => setIsEligibilityModalOpen(false)}
        onApplyRecommendedTrack={(trackId) => {
          setSelectedTrackId(trackId);
          document.getElementById('eligibility')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />
    </CustomerLayout>
  );
}
