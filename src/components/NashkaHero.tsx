import React, { useEffect } from 'react';

export interface NashkaHeroProps {
  /** حالة تحميل زر الإجراء */
  isLoading?: boolean;
  /** حالة تعطيل زر الإجراء */
  disabled?: boolean;
  /** معالج النقر المخصص لزر الإجراء */
  onCtaClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** رابط الوجهة عند النقر على الزر */
  ctaHref?: string;
}

const CAIRO_FONT_STYLESHEET_ID = 'nashka-hero-cairo-font';
const CAIRO_FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap';

export function NashkaHero({
  isLoading = false,
  disabled = false,
  onCtaClick,
  ctaHref = '/apply',
}: NashkaHeroProps) {
  const isButtonDisabled = disabled || isLoading;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (
      document.getElementById(CAIRO_FONT_STYLESHEET_ID) ||
      document.querySelector('link[href*="family=Cairo"]')
    ) {
      return;
    }

    const link = document.createElement('link');
    link.id = CAIRO_FONT_STYLESHEET_ID;
    link.rel = 'stylesheet';
    link.href = CAIRO_FONT_HREF;
    document.head.appendChild(link);
  }, []);

  const handleCtaClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (isButtonDisabled) {
      event.preventDefault();
      return;
    }

    if (typeof window !== 'undefined') {
      const win = window as Window & { dataLayer?: unknown[] };
      if (Array.isArray(win.dataLayer)) {
        win.dataLayer.push({
          event: 'hero_cta_click',
          cta_label: 'قدّم طلبك الآن',
          section: 'nashka_hero',
        });
      }
    }

    if (onCtaClick) {
      onCtaClick(event);
      return;
    }

    if (typeof window !== 'undefined' && ctaHref) {
      window.location.assign(ctaHref);
    }
  };

  return (
    <section
      dir="rtl"
      lang="ar"
      aria-labelledby="nashka-hero-title"
      className="w-full bg-[var(--color-surface-canvas)] font-cairo pt-[20px] md:pt-[32px] lg:pt-[48px] pb-[32px] md:pb-[40px] lg:pb-[48px]"
    >
      <div className="nashka-container">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] items-center gap-[16px] md:gap-[20px] lg:gap-[48px]">
          {/* كتلة النصوص */}
          <div className="min-w-0 flex flex-col items-center text-center lg:items-start lg:text-right">
            <p className="m-0 mb-[6px] md:mb-[8px] lg:mb-[8px] type-eyebrow text-[var(--color-gold-accessible)]">
              المملكة العربية السعودية
            </p>

            <h1
              id="nashka-hero-title"
              className="m-0 mb-[8px] md:mb-[10px] lg:mb-[12px] type-hero-h1 text-[var(--color-text-primary)] sm:whitespace-nowrap"
            >
              تأشيرة السياحة
            </h1>

            <h2 className="m-0 mb-[6px] md:mb-[8px] lg:mb-[12px] type-h3-spotlight !font-semibold text-[var(--color-primary)]">
              رحلتك تبدأ مع نشكا
            </h2>

            <p className="m-0 mb-[16px] md:mb-[20px] lg:mb-[24px] type-body text-[var(--color-text-secondary)]">
              نتولى إجراءات تأشيرتك، من تجهيز الملف إلى متابعة صدورها
            </p>

            {/* زر الإجراء بجميع حالاته الست */}
            <div className="mb-[16px] md:mb-[18px] lg:mb-[20px]">
              <button
                type="button"
                disabled={isButtonDisabled}
                aria-busy={isLoading}
                onClick={handleCtaClick}
                className={[
                  'group h-[var(--btn-h-md)] rounded-[var(--comp-btn-radius)] bg-[var(--comp-btn-primary-bg)] text-[var(--comp-btn-primary-text)] px-6 inline-flex items-center justify-center gap-[8px] transition-all duration-[var(--motion-duration-fast)]',
                  'type-btn-lg !font-semibold whitespace-nowrap',
                  'focus-visible:outline-2 focus-visible:outline-[var(--color-gold)] focus-visible:outline-offset-[3px]',
                  isButtonDisabled
                    ? 'opacity-55 cursor-not-allowed pointer-events-none'
                    : 'cursor-pointer hover:bg-[var(--comp-btn-primary-bg-hover)] active:bg-[var(--comp-btn-primary-bg-active)] active:scale-[0.985]',
                ].join(' ')}
              >
                <span>قدّم طلبك الآن</span>

                {isLoading ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="w-[18px] h-[18px] text-[var(--color-gold)] animate-spin shrink-0"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="9"
                      stroke="currentColor"
                      strokeOpacity="0.3"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M21 12a9 9 0 0 0-9-9"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="w-[18px] h-[18px] text-[var(--color-gold)] shrink-0 transition-transform duration-[var(--motion-duration-fast)] group-hover:-translate-x-[3px]"
                  >
                    <path
                      d="M19 12H5m0 0 6 6m-6-6 6-6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            </div>

            {/* عناصر الثقة */}
            <ul className="m-0 p-0 list-none flex flex-wrap items-center justify-center lg:justify-start gap-[12px] md:gap-[16px] lg:gap-[18px]">
              <li className="inline-flex items-center gap-[6px]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="w-[18px] h-[18px] md:w-[19px] md:h-[19px] lg:w-[20px] lg:h-[20px] text-[var(--color-gold)] shrink-0"
                >
                  <path
                    d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="3"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="type-desc !font-semibold text-[var(--color-primary)]">
                  شفافية
                </span>
              </li>

              <li
                aria-hidden="true"
                className="w-px h-[14px] bg-[var(--color-primary)]/20 shrink-0"
              />

              <li className="inline-flex items-center gap-[6px]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="w-[18px] h-[18px] md:w-[19px] md:h-[19px] lg:w-[20px] lg:h-[20px] text-[var(--color-gold)] shrink-0"
                >
                  <circle
                    cx="12"
                    cy="8"
                    r="6"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="type-desc !font-semibold text-[var(--color-primary)]">
                  احترافية
                </span>
              </li>

              <li
                aria-hidden="true"
                className="w-px h-[14px] bg-[var(--color-primary)]/20 shrink-0"
              />

              <li className="inline-flex items-center gap-[6px]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="w-[18px] h-[18px] md:w-[19px] md:h-[19px] lg:w-[20px] lg:h-[20px] text-[var(--color-gold)] shrink-0"
                >
                  <path
                    d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="m9 12 2 2 4-4"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="type-desc !font-semibold text-[var(--color-primary)]">
                  مصداقية
                </span>
              </li>
            </ul>
          </div>

          {/* الصورة الرئيسية */}
          <div className="w-full min-w-0">
            <picture className="block w-full">
              <source
                srcSet="/assets/hero/saudi-tourism.avif"
                type="image/avif"
                sizes="(min-width: 1024px) 46vw, 94vw"
              />
              <source
                srcSet="/assets/hero/saudi-tourism.webp"
                type="image/webp"
                sizes="(min-width: 1024px) 46vw, 94vw"
              />
              <img
                src="/assets/hero/saudi-tourism.jpg"
                alt="السياحة في المملكة العربية السعودية"
                width={640}
                height={480}
                sizes="(min-width: 1024px) 46vw, 94vw"
                loading="eager"
                fetchPriority="high"
                decoding="sync"
                referrerPolicy="no-referrer"
                className="block aspect-[4/3] w-full h-auto rounded-[16px] border border-[var(--color-border-hairline)] object-cover object-[42%_45%]"
              />
            </picture>
          </div>
        </div>
      </div>
    </section>
  );
}

export default NashkaHero;
