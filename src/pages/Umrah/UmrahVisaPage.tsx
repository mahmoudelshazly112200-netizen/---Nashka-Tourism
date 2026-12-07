import React, { useState } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CustomerLayout } from '../../components/layout/CustomerLayout';
import { SectionHeader } from '../../components/common/SectionHeader';
import { FaqAccordion } from '../../components/faq/FaqAccordion';
import { Button } from '../../components/ui/Button';
import { NashkaIcon } from '../../components/ui/NashkaIcon';
import { NashkaReveal } from '../../components/ui/NashkaReveal';
import { ResilientImage } from '../../components/ui/ResilientImage';
import { CONTACT_CONFIG } from '../../constants/brand';
import { GENERATED_IMAGES } from '../../constants/content';
import {
  UMRAH_BENEFITS,
  UMRAH_DOCUMENTS,
  UMRAH_FAQ_ITEMS,
  UMRAH_NAV_LINKS,
  UMRAH_OVERVIEW_SPECS,
  UMRAH_STEPS,
  UMRAH_WHATSAPP_MESSAGE,
} from '../../constants/umrahContent';
import { usePageMeta } from '../../hooks/usePageMeta';
import { ArrowRtlLineIcon } from '../../sections/Hero/HeroIcons';

export function UmrahVisaPage() {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  usePageMeta({
    title: 'تأشيرة العمرة | نشكا للسياحة',
    description:
      'خدمة مخصصة لاستخراج تأشيرة العمرة عبر نشكا للسياحة: تجهيز ومراجعة المستندات، التأمين الطبي، وإرشادات نسك ومتابعة مستمرة حتى صدور التأشيرة',
    robots: 'index, follow',
    canonicalPath: '/umrah-visa',
  });

  const umrahWhatsappHref = CONTACT_CONFIG.getWhatsappHref(UMRAH_WHATSAPP_MESSAGE);

  return (
    <CustomerLayout
      navLinks={UMRAH_NAV_LINKS}
      headerCtaLabel="احجز تأشيرة العمرة"
      headerCtaHref={umrahWhatsappHref}
      hasDarkHero
      showPricingInFooter={false}
    >
      <div className="nashka-flow-page" dir="rtl">
        {/* ====================================================================
            HERO: Framed Haramain Editorial Showcase (Strictly Isolated for Umrah)
           ==================================================================== */}
        <section
          id="umrah-hero"
          aria-label="تأشيرة العمرة"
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
              <div className="w-full flex flex-col items-start text-right min-w-0">
                <div className="flex items-center gap-[var(--space-2)] type-eyebrow !font-bold text-[var(--color-gold-star)]">
                  <span className="w-[28px] h-[2px] bg-[var(--color-gold)] shrink-0" aria-hidden="true" />
                  <span>نشكا للسياحة</span>
                  <span aria-hidden="true" className="text-[var(--color-gold)]">·</span>
                  <span>خدمة ضيوف الرحمن</span>
                </div>

                <h1 className="mt-[var(--hero-eyebrow-h1-gap)] type-hero-h1 text-[var(--color-text-inverse)]">
                  تأشيرة العمرة
                </h1>

                <p className="font-cairo mt-[var(--hero-h1-lead-gap)] text-[length:var(--hero-lead-size)] font-semibold leading-[1.40] text-[var(--color-gold-star)]">
                  رحلتك إلى بيت الله الحرام بتنظيم موثوق
                </p>

                <p className="font-cairo mt-[var(--hero-lead-desc-gap)] w-full text-[length:var(--hero-desc-size)] leading-[1.50] max-w-[44ch] text-[var(--color-text-inverse-muted)]">
                  نجهّز ملف تأشيرة العمرة بدقة كاملة، وننسّق التأمين الطبي ومواعيد المتابعة حتى
                  استلام التأشيرة والاستعداد للسفر
                </p>

                <div className="mt-[var(--hero-gap)] w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-start gap-[var(--space-3)]">
                  <a
                    href={umrahWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center justify-center gap-[8px] w-full sm:w-auto min-w-[225px] min-h-[48px] px-[24px] py-[12px] type-btn-lg bg-[var(--comp-btn-gold-bg)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--comp-btn-gold-bg-active)] text-[var(--comp-btn-gold-text)] rounded-[var(--radius-md)] shadow-[var(--shadow-gold-emblem)] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring-dark)]"
                  >
                    <span>احجز تأشيرة العمرة الآن</span>
                    <ArrowRtlLineIcon className="w-[18px] h-[18px] text-[var(--comp-btn-gold-text)] shrink-0" />
                  </a>

                  <a
                    href={CONTACT_CONFIG.getPhoneHref()}
                    className="inline-flex items-center justify-center gap-[8px] min-h-[48px] px-[24px] py-[12px] rounded-[var(--radius-md)] border border-white/25 bg-white/5 hover:bg-white/10 type-btn text-[var(--color-text-inverse)] hover:text-[var(--color-gold-star)] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring-dark)]"
                  >
                    <Phone className="w-4 h-4 text-[var(--color-gold-star)]" aria-hidden="true" />
                    <span>تواصل مع مستشار العمرة</span>
                  </a>
                </div>

                <div className="mt-[var(--cta-gap)] flex flex-wrap items-center gap-x-[var(--hero-trust-row-gap)] gap-y-[var(--space-2)] type-caption text-[var(--color-text-inverse-muted)]">
                  <span className="inline-flex items-center gap-[var(--hero-trust-icon-gap)] whitespace-nowrap">
                    <span className="w-[6px] h-[6px] rounded-full bg-[var(--color-gold)] shrink-0" aria-hidden="true" />
                    <span>مراجعة فورية للملف</span>
                  </span>
                  <span className="inline-flex items-center gap-[var(--hero-trust-icon-gap)] whitespace-nowrap">
                    <span className="w-[6px] h-[6px] rounded-full bg-[var(--color-gold)] shrink-0" aria-hidden="true" />
                    <span>التأمين الطبي المعتمد</span>
                  </span>
                  <span className="inline-flex items-center gap-[var(--hero-trust-icon-gap)] whitespace-nowrap">
                    <span className="w-[6px] h-[6px] rounded-full bg-[var(--color-gold)] shrink-0" aria-hidden="true" />
                    <span>إرشادات نسك</span>
                  </span>
                </div>
              </div>

              <div className="w-full max-w-[var(--hero-img-w)] lg:w-[var(--hero-img-w)] mx-auto lg:mx-0 min-w-0 shrink-0">
                <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-gold)]/55 bg-[var(--color-surface-dark)] shadow-[var(--shadow-dark-stage)]">
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    {!heroImgFailed ? (
                      <img
                        src={GENERATED_IMAGES.umrahCourtyard}
                        alt="رحاب المسجد الحرام وأجواء العمرة المباركة"
                        loading="eager"
                        fetchPriority="high"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full bg-[var(--color-surface-dark)] flex items-center justify-center text-[var(--color-gold-star)] font-cairo font-bold">
                        مكة المكرمة والمدينة المنورة
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%]"
                      style={{ background: 'var(--gradient-journey-scrim)' }}
                    />
                    <div className="absolute inset-x-0 bottom-0 z-10 px-[var(--card-padding)] pb-[var(--space-4)] pt-[var(--space-6)] flex items-end justify-between gap-[var(--space-3)]">
                      <div>
                        <p
                          style={{ textShadow: 'var(--shadow-journey-text)' }}
                          className="m-0 type-h3-panel text-[var(--color-text-inverse)]"
                        >
                          مكة المكرمة والمدينة المنورة
                        </p>
                        <p
                          style={{ textShadow: 'var(--shadow-journey-text)' }}
                          className="m-0 type-desc text-[var(--color-text-inverse-muted)]"
                        >
                          تنسيق كامل لملف العمرة والتأمين الطبي وتصاريح نسك
                        </p>
                      </div>
                      <span className="type-badge text-[var(--color-gold-star)] shrink-0">
                        تنظيم معتمد
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width Bottom Umrah Architectural Fact Rail */}
          <div className="relative z-10 border-t border-white/15 bg-[var(--color-primary-dark)]/60 backdrop-blur-sm">
            <div className="nashka-container">
              <dl className="m-0 grid grid-cols-2 lg:grid-cols-4 gap-px bg-white/12 border-x border-white/12">
                {UMRAH_OVERVIEW_SPECS.map((spec, idx) => (
                  <div
                    key={spec.id}
                    className="bg-[var(--color-primary-dark)]/90 px-[var(--card-padding)] py-[var(--space-3)] md:py-[var(--space-4)] flex flex-col justify-between gap-[var(--space-1)]"
                  >
                    <div className="flex items-center justify-between gap-[var(--space-2)]">
                      <dt className="type-h4 text-[var(--color-gold-star)]">
                        {spec.value}
                      </dt>
                      <span
                        dir="ltr"
                        className="type-badge font-nums text-[var(--royal-200)] tabular-nums [unicode-bidi:isolate] shrink-0"
                      >
                        {String(idx + 1).padStart(2, '0')}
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
            UMRAH OVERVIEW SPECS
           ==================================================================== */}
        <section className="nashka-section--after-hero bg-[var(--color-surface-canvas)] border-b border-[var(--color-border-hairline)]">
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="خدمة مخصصة لضيوف الرحمن"
                title="معلومات تأشيرة العمرة"
                description="تنظيم إداري دقيق يراعي متطلبات العمرة الرسمية وموسم السفر"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal delay={0.05}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[var(--grid-gap-compact)]">
                {UMRAH_OVERVIEW_SPECS.map((spec, idx) => (
                  <article
                    key={spec.id}
                    className="rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] hover:border-[var(--color-gold)] p-[var(--card-padding)] flex flex-col justify-between transition-colors shadow-[var(--shadow-card)]"
                  >
                    <div className="flex items-center justify-between gap-[var(--space-2)] mb-[var(--space-3)]">
                      <span className="w-[36px] h-[36px] rounded-[var(--radius-md)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] text-[var(--color-primary)] flex items-center justify-center">
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <span
                        dir="ltr"
                        className="type-badge font-nums text-[var(--color-gold-accessible)] tabular-nums [unicode-bidi:isolate]"
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <div>
                      <p className="m-0 type-h3-panel text-[var(--color-primary)]">
                        {spec.value}
                      </p>
                      <h3 className="m-0 mt-[var(--card-num-title-gap)] type-h4 text-[var(--color-text-primary)]">
                        {spec.label}
                      </h3>
                      <p className="m-0 mt-[var(--card-title-desc-gap)] type-desc text-[var(--color-text-secondary)]">
                        {spec.note}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </NashkaReveal>
          </div>
        </section>

        <section
          id="umrah-benefits"
          className="nashka-section bg-[var(--color-surface-subtle)] border-b border-[var(--color-border-hairline)]"
        >
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="رعاية متكاملة من نشكا"
                title="مزايا تأشيرة العمرة"
                description="اهتمام بالتفاصيل وتيسير الإجراءات لتتفرغ للعبادة والطمأنينة"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal delay={0.05}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[var(--grid-gap)]">
                {UMRAH_BENEFITS.map((benefit) => (
                  <article
                    key={benefit.numberLabel}
                    className="rounded-[var(--radius-xl)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] hover:border-[var(--color-gold)] p-[var(--card-padding)] flex flex-col justify-between shadow-[var(--shadow-card)]"
                  >
                    <div className="flex items-center justify-between gap-[var(--space-2)] mb-[var(--space-3)]">
                      <span className="w-[36px] h-[36px] rounded-[var(--radius-md)] bg-[var(--color-gold-soft)] border border-[var(--color-gold-border)] text-[var(--color-gold-accessible)] flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                      <span
                        dir="ltr"
                        className="type-badge font-nums text-[var(--color-gold-accessible)] tabular-nums [unicode-bidi:isolate]"
                      >
                        {benefit.numberLabel}
                      </span>
                    </div>
                    <div>
                      <h3 className="m-0 type-h3 text-[var(--color-primary)]">
                        {benefit.title}
                      </h3>
                      <p className="m-0 mt-[var(--card-title-desc-gap)] type-desc text-[var(--color-text-secondary)]">
                        {benefit.description}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </NashkaReveal>

            {/* Haramain Showcase Diptych */}
            <NashkaReveal delay={0.08} className="mt-[var(--section-subsection-gap)] grid grid-cols-1 md:grid-cols-2 gap-[var(--grid-gap)]">
              {[
                {
                  city: 'مكة المكرمة',
                  landmark: 'المسجد الحرام والكعبة المشرفة',
                  img: GENERATED_IMAGES.makkahHaram,
                },
                {
                  city: 'المدينة المنورة',
                  landmark: 'المسجد النبوي الشريف والروضة الشريفة',
                  img: GENERATED_IMAGES.madinahMosque,
                },
              ].map((place) => (
                <article
                  key={place.city}
                  className="relative h-[220px] sm:h-[260px] rounded-[var(--radius-xl)] overflow-hidden border border-[var(--color-gold)]/50 shadow-[var(--shadow-dark-stage)]"
                >
                  <ResilientImage
                    src={place.img}
                    alt={`${place.city} — ${place.landmark}`}
                    fallbackLabel={place.city}
                    containerClassName="absolute inset-0 w-full h-full"
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
                    style={{ background: 'var(--gradient-journey-scrim)' }}
                  />
                  <div className="relative z-10 h-full flex flex-col justify-end p-[var(--card-padding)] text-[var(--color-text-inverse)]">
                    <h3
                      style={{ textShadow: 'var(--shadow-journey-text)' }}
                      className="m-0 type-h3-panel"
                    >
                      {place.city}
                    </h3>
                    <p
                      style={{ textShadow: 'var(--shadow-journey-text)' }}
                      className="m-0 mt-[var(--space-1)] type-desc text-[var(--color-text-inverse-muted)] inline-flex items-center gap-[var(--space-2)]"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[var(--color-gold-star)]" aria-hidden="true" />
                      <span>{place.landmark}</span>
                    </p>
                  </div>
                </article>
              ))}
            </NashkaReveal>
          </div>
        </section>

        <section
          id="umrah-documents"
          className="nashka-section bg-[var(--color-surface-canvas)] border-b border-[var(--color-border-hairline)]"
        >
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="متطلبات ميسرة"
                title="المستندات المطلوبة للعمرة"
                description="جهّز أوراقك الأساسية ليقوم فريقنا بمراجعتها فورًا وبدء الإجراءات"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal delay={0.05}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-[var(--grid-gap)]">
                {UMRAH_DOCUMENTS.map((doc) => (
                  <article
                    key={doc.numberLabel}
                    className="rounded-[var(--radius-xl)] border border-[var(--color-border-hairline)] bg-[var(--color-surface-canvas)] p-[var(--card-padding)] flex flex-col justify-between shadow-[var(--shadow-card)]"
                  >
                    <div className="flex items-center justify-between gap-[var(--space-2)] mb-[var(--space-4)]">
                      <span className="w-[40px] h-[40px] rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] text-[var(--color-primary)] flex items-center justify-center">
                        <FileCheck2 className="w-[20px] h-[20px]" />
                      </span>
                      <span
                        dir="ltr"
                        className="type-badge font-nums text-[var(--color-gold-accessible)] bg-[var(--color-gold-soft)] border border-[var(--color-gold-border)] px-[12px] py-[4px] rounded-[var(--radius-sm)] tabular-nums [unicode-bidi:isolate]"
                      >
                        {doc.numberLabel}
                      </span>
                    </div>
                    <div>
                      <h3 className="m-0 type-h3 text-[var(--color-primary)]">
                        {doc.title}
                      </h3>
                      <p className="m-0 mt-[var(--card-title-desc-gap)] type-body text-[var(--color-text-secondary)]">
                        {doc.description}
                      </p>
                    </div>
                    <p className="m-0 mt-[var(--space-4)] pt-[var(--space-3)] border-t border-[var(--color-border-hairline)] type-badge text-[var(--color-gold-accessible)]">
                      {doc.timing}
                    </p>
                  </article>
                ))}
              </div>
            </NashkaReveal>
          </div>
        </section>

        <section
          id="umrah-steps"
          className="nashka-section bg-[var(--color-surface-subtle)] border-b border-[var(--color-border-hairline)]"
        >
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="خطوات واضحة ومرتبة"
                title="خطوات التقديم لتأشيرة العمرة"
                description="نرافقك خطوة بخطوة من تجهيز الملف حتى استلام التأشيرة"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal delay={0.05}>
              <ol className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[var(--grid-gap-compact)]">
                {UMRAH_STEPS.map((step) => (
                  <li
                    key={step.stepNumber}
                    className="rounded-[var(--radius-xl)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--card-padding)] flex flex-col justify-between shadow-[var(--shadow-card)]"
                  >
                    <div className="flex items-center justify-between gap-[var(--space-2)] mb-[var(--space-3)]">
                      <span className="type-badge text-[var(--color-primary-dark)] bg-[var(--color-gold)] px-[12px] py-[4px] rounded-[var(--radius-sm)] tabular-nums">
                        المرحلة {step.stepNumber}
                      </span>
                      <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="m-0 type-h3 text-[var(--color-primary)]">
                        {step.title}
                      </h3>
                      <p className="m-0 mt-[var(--card-title-desc-gap)] type-desc text-[var(--color-text-secondary)]">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </NashkaReveal>
          </div>
        </section>

        <section id="umrah-faq" className="nashka-section bg-[var(--color-surface-canvas)] border-b border-[var(--color-border-hairline)]">
          <div className="nashka-container">
            <NashkaReveal>
              <SectionHeader
                kicker="استفسارات المعتمرين"
                title="الأسئلة الشائعة عن تأشيرة العمرة"
                description="أبرز الإجابات حول المستندات والتنظيم وإجراءات السفر للعمرة"
                align="center"
              />
            </NashkaReveal>

            <NashkaReveal delay={0.05}>
              <FaqAccordion items={UMRAH_FAQ_ITEMS} columns={1} enableFiltering={false} />
            </NashkaReveal>
          </div>
        </section>

        {/* ====================================================================
            CLOSING UMRAH CTA
           ==================================================================== */}
        <section className="nashka-section--before-footer bg-[var(--color-surface-subtle)]">
          <div className="nashka-container">
            <NashkaReveal>
              <div className="rounded-[var(--radius-xl)] bg-[var(--color-surface-canvas)] border border-[var(--color-gold-border)] p-[var(--space-6)] md:p-[var(--space-8)] lg:p-[var(--space-12)] shadow-[var(--shadow-card-hover)]">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-[var(--grid-gap)] items-center">
                  <div className="md:col-span-7">
                    <p className="m-0 type-eyebrow !font-bold text-[var(--color-gold-accessible)] mb-[var(--space-2)]">
                      خدمة حجز ومتابعة تأشيرة العمرة
                    </p>
                    <h2 className="m-0 type-section-h2 text-[var(--color-primary)]">
                      جاهز لترتيب رحلة العمرة؟
                    </h2>
                    <p className="m-0 mt-[var(--space-2)] type-body-lg text-[var(--color-text-secondary)]">
                      تواصل مع فريق نشكا لتحديد الموعد المناسب ومراجعة أوراقك قبل البدء
                    </p>
                  </div>
                  <div className="md:col-span-5 flex flex-col sm:flex-row md:flex-col lg:flex-row justify-end gap-[var(--space-3)]">
                    <Button
                      href={umrahWhatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="whatsapp"
                      size="lg"
                      leadingIcon={MessageCircle}
                      leadingIconClassName="text-[var(--color-gold)]"
                    >
                      <span>تواصل عبر واتساب</span>
                    </Button>
                    <Button
                      href={CONTACT_CONFIG.getPhoneHref()}
                      variant="outline"
                      size="lg"
                      leadingIcon={Phone}
                    >
                      <span dir="ltr" className="font-nums tabular-nums [unicode-bidi:isolate]">
                        {CONTACT_CONFIG.companyPhoneDisplay}
                      </span>
                    </Button>
                  </div>
                </div>
              </div>
            </NashkaReveal>
          </div>
        </section>
      </div>
    </CustomerLayout>
  );
}
