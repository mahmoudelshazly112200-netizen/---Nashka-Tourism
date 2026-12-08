import React from 'react';

export type NashkaLogoVariant = 'light' | 'dark' | 'mark';
export type NashkaLogoSize = 'sm' | 'md' | 'lg' | 'header';

interface NashkaLogoProps {
  variant?: NashkaLogoVariant;
  size?: NashkaLogoSize;
  desktopSize?: NashkaLogoSize;
  className?: string;
  imgClassName?: string;
}

const HORIZONTAL_SIZE_CLASSES: Record<NashkaLogoSize, string> = {
  sm: 'h-8 sm:h-9',
  md: 'h-8 min-[375px]:h-9 sm:h-11',
  lg: 'h-12 sm:h-14',
  header: 'h-8 md:h-9 lg:h-10 min-[1440px]:h-11 min-[1920px]:h-[54px]',
};

const DESKTOP_OVERRIDE_CLASSES: Record<NashkaLogoSize, string> = {
  sm: 'lg:h-9',
  md: 'lg:h-11',
  lg: 'lg:h-[52px] xl:h-[56px]',
  header: 'lg:h-10 min-[1440px]:h-11 min-[1920px]:h-[54px]',
};

const MARK_SIZE_CLASSES: Record<NashkaLogoSize, string> = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-14 h-14',
  header: 'w-8 h-8 md:w-9 md:h-9 min-[1440px]:w-11 min-[1440px]:h-11',
};

/**
 * Official Nashka Tourism brand logo component using transparent PNG assets.
 * - `light`: Dark ink + Royal-Blue horizontal lockup on transparent PNG for light headers.
 * - `dark`: White-ink horizontal lockup on transparent PNG for Royal-Blue Footer / Admin Sidebar / Auth Gate.
 * - `mark`: Square standalone 'N' emblem (PROFILE_PICTURE-19).
 */
export function NashkaLogo({
  variant = 'light',
  size = 'md',
  desktopSize,
  className = '',
  imgClassName,
}: NashkaLogoProps) {
  const horizontalSizeClass = [
    HORIZONTAL_SIZE_CLASSES[size],
    desktopSize ? DESKTOP_OVERRIDE_CLASSES[desktopSize] : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (variant === 'mark') {
    return (
      <span
        dir="ltr"
        className={[
          'inline-flex items-center justify-center rounded-xl overflow-hidden bg-[var(--color-primary-dark)] shrink-0 select-none',
          MARK_SIZE_CLASSES[size],
          className,
        ].join(' ')}
      >
        <img
          src="/assets/aistudio/PROFILE_PICTURE-19_980081a6.jpg"
          alt="شعار نشكا للسياحة — Nashka Tourism"
          width={44}
          height={44}
          className="w-full h-full object-cover"
          decoding="async"
        />
      </span>
    );
  }

  if (variant === 'dark') {
    return (
      <span
        dir="ltr"
        className={[
          'inline-flex items-center shrink-0 select-none',
          className,
        ].join(' ')}
      >
        <img
          src="/assets/nashka-logo-white-transparent.png"
          alt="نشكا للسياحة — Nashka Tourism"
          width={210}
          height={54}
          className={[
            'object-contain block pointer-events-none',
            imgClassName ? imgClassName : `w-auto ${horizontalSizeClass}`,
          ].join(' ')}
          decoding="async"
        />
      </span>
    );
  }

  return (
    <span
      dir="ltr"
      className={[
        'inline-flex items-center shrink-0 select-none',
        className,
      ].join(' ')}
    >
      <img
        src="/assets/nashka-logo-light-transparent.png"
        alt="نشكا للسياحة — Nashka Tourism"
        width={210}
        height={54}
        className={[
          'object-contain block pointer-events-none',
          imgClassName ? imgClassName : `w-auto ${horizontalSizeClass}`,
        ].join(' ')}
        decoding="async"
      />
    </span>
  );
}
