import React from 'react';

const BARCODE_WIDTH_CLASSES = [
  'w-[2px]',
  'w-[1px]',
  'w-[3px]',
  'w-[1px]',
  'w-[2px]',
  'w-[2px]',
  'w-[1px]',
  'w-[3px]',
  'w-[1px]',
  'w-[1px]',
  'w-[2px]',
  'w-[3px]',
  'w-[1px]',
  'w-[2px]',
  'w-[1px]',
  'w-[2px]',
  'w-[3px]',
  'w-[1px]',
  'w-[2px]',
  'w-[1px]',
  'w-[1px]',
  'w-[3px]',
  'w-[2px]',
  'w-[1px]',
  'w-[2px]',
  'w-[1px]',
  'w-[3px]',
  'w-[1px]',
  'w-[2px]',
  'w-[2px]',
  'w-[1px]',
  'w-[2px]',
] as const;

export function HeroVisaCard() {
  return (
    <div
      aria-hidden="true"
      dir="rtl"
      className="pointer-events-none select-none w-[182px] min-[390px]:w-[196px] sm:w-[224px] md:w-[202px] lg:w-[252px] xl:w-[268px] rounded-xl bg-white/95 backdrop-blur-md shadow-[0_20px_50px_rgba(10,12,45,0.42)] border border-white/80 p-2 lg:p-3 text-[#1B1C54]"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-1.5 pb-1.5 lg:pb-2 border-b border-[#1B1C54]/10">
        <span className="font-cairo font-bold text-[12px] leading-tight text-[#1B1C54] whitespace-nowrap">
          المملكة العربية السعودية
        </span>
        <span
          dir="ltr"
          className="shrink-0 rounded-md bg-[#1B1C54] text-[#E5C158] font-inter font-bold text-[12px] leading-none px-1.5 py-1 tabular-nums"
        >
          KSA VISA
        </span>
      </div>

      {/* Avatar Placeholder + Sample Non-PII Fields */}
      <div className="mt-1.5 lg:mt-2 flex items-center gap-1.5 lg:gap-2">
        {/* Neutral Silhouette Avatar Placeholder (Zero Face PII) */}
        <div className="hidden min-[390px]:flex md:hidden lg:flex shrink-0 w-[30px] h-[38px] lg:w-[38px] lg:h-[48px] rounded-lg bg-[#EEF1FA] border border-[#1B1C54]/12 items-center justify-center overflow-hidden">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="w-4 h-4 lg:w-6 lg:h-6 text-[#2E2F7F]/55"
          >
            <circle cx="12" cy="8.5" r="3.5" fill="currentColor" />
            <path
              d="M5.5 19.5c0-3.2 2.9-5.5 6.5-5.5s6.5 2.3 6.5 5.5"
              fill="currentColor"
            />
          </svg>
        </div>

        <dl className="min-w-0 flex-1 space-y-0.5 lg:space-y-1 text-right m-0">
          <div className="flex items-baseline justify-between gap-1 whitespace-nowrap">
            <dt className="text-[12px] leading-[1.35] text-[#4B5565] font-normal">
              نوع التأشيرة:
            </dt>
            <dd className="m-0 text-[12px] leading-[1.35] font-bold text-[#1B1C54]">
              زيارة سياحية
            </dd>
          </div>

          <div className="flex items-baseline justify-between gap-1 whitespace-nowrap">
            <dt className="text-[12px] leading-[1.35] text-[#4B5565] font-normal">
              مرات الدخول:
            </dt>
            <dd className="m-0 text-[12px] leading-[1.35] font-bold text-[#1B1C54]">
              سفرة واحدة
            </dd>
          </div>

          <div className="flex items-baseline justify-between gap-1 whitespace-nowrap">
            <dt className="text-[12px] leading-[1.35] text-[#4B5565] font-normal">
              مدة الإقامة:
            </dt>
            <dd className="m-0 text-[12px] leading-[1.35] font-bold text-[#1B1C54]">
              حتى <span className="font-nums">90</span> يومًا
            </dd>
          </div>
        </dl>
      </div>

      {/* Status Row */}
      <div className="mt-2 flex items-center justify-between gap-1.5 pt-1.5 lg:pt-2 border-t border-[#1B1C54]/10">
        <span className="text-[12px] font-semibold text-[#4B5565]">
          الحالة:
        </span>
        <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] border border-[#A7F3D0] text-[#15803D] font-bold text-[12px] leading-none px-2 py-1">
          <svg
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className="w-3 h-3 shrink-0"
          >
            <path
              d="M3.5 8.5L6.5 11.5L12.5 5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>جاهزة للإصدار</span>
        </span>
      </div>

      {/* Decorative CSS Barcode Lines Only (No MRZ, No QR, No Personal Data) */}
      <div
        dir="ltr"
        className="mt-2 pt-1.5 border-t border-dashed border-[#1B1C54]/15 flex items-end justify-between gap-[2px] h-[14px] lg:h-[16px] opacity-65"
      >
        {BARCODE_WIDTH_CLASSES.map((widthClass, idx) => (
          <span
            key={idx}
            className={`block h-full bg-[#1B1C54] rounded-[0.5px] ${widthClass}`}
          />
        ))}
      </div>
    </div>
  );
}
