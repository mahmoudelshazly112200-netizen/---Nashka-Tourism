import React from 'react';

export type NashkaIconComponent = React.ComponentType<{
  className?: string;
  strokeWidth?: number | string;
  role?: string;
  'aria-label'?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
}>;

export type NashkaIconSize =
  | 'sm'
  | 'button'
  | 'md'
  | 'lg'
  | 'section'
  | 'compact'
  | 'standard'
  | 'detailed';

export type NashkaIconTone =
  | 'primary'
  | 'gold'
  | 'white'
  | 'muted'
  | 'black'
  | 'destructive'
  | 'inherit';

interface NashkaIconProps {
  icon: NashkaIconComponent;
  size?: NashkaIconSize;
  tone?: NashkaIconTone;
  strokeWidth?: number;
  label?: string;
  className?: string;
}

const ICON_SIZE_CLASSES: Record<NashkaIconSize, string> = {
  sm: 'w-[var(--icon-size-sm)] h-[var(--icon-size-sm)]',
  button: 'w-[var(--nk-btn-icon-size)] h-[var(--nk-btn-icon-size)]',
  md: 'w-[var(--nk-icon-std)] h-[var(--nk-icon-std)]',
  lg: 'w-[var(--nk-icon-std)] h-[var(--nk-icon-std)]',
  section: 'w-[var(--nk-icon-section)] h-[var(--nk-icon-section)]',
  compact:
    'w-[var(--icon-size-sm)] h-[var(--icon-size-sm)] md:w-[var(--nk-icon-std)] md:h-[var(--nk-icon-std)]',
  standard: 'w-[var(--nk-icon-std)] h-[var(--nk-icon-std)]',
  detailed: 'w-[var(--nk-icon-section)] h-[var(--nk-icon-section)]',
};

const ICON_TONE_CLASSES: Record<NashkaIconTone, string> = {
  primary: 'text-[var(--color-primary)]',
  gold: 'text-[var(--color-gold)]',
  white: 'text-[var(--color-white)]',
  muted: 'text-[var(--color-text-muted)]',
  black: 'text-[var(--color-text-primary)]',
  destructive: 'text-[var(--color-error-text)]',
  inherit: 'text-current',
};

/**
 * NashkaIcon
 * Unified NASHKA Soft Duotone / SVG icon wrapper enforcing 24px standard grid,
 * uniform 2px round strokes, CSS token colors, and accessibility attributes.
 */
export function NashkaIcon({
  icon: IconComponent,
  size = 'md',
  tone = 'primary',
  strokeWidth = 2,
  label,
  className = '',
}: NashkaIconProps) {
  const a11yProps = label
    ? { role: 'img', 'aria-label': label }
    : { 'aria-hidden': 'true' as const };

  return (
    <IconComponent
      className={`shrink-0 ${ICON_TONE_CLASSES[tone]} ${ICON_SIZE_CLASSES[size]} ${className}`.trim()}
      strokeWidth={strokeWidth}
      {...a11yProps}
    />
  );
}

export type NashkaIconBoxSize = 'sm' | 'md' | 'lg' | 'emblem';
export type NashkaIconBoxTone = 'soft' | 'transparent' | 'gold' | 'goldRing' | 'primary';
export type NashkaIconBoxShape = 'circle' | 'rounded';

interface NashkaIconBoxProps {
  icon: NashkaIconComponent;
  size?: NashkaIconBoxSize;
  iconSize?: NashkaIconSize;
  iconTone?: NashkaIconTone;
  tone?: NashkaIconBoxTone;
  shape?: NashkaIconBoxShape;
  interactive?: boolean;
  label?: string;
  className?: string;
}

const BOX_SIZE_CLASSES: Record<NashkaIconBoxSize, string> = {
  sm: 'nk-icon-box--sm',
  md: 'nk-icon-box--md',
  lg: 'nk-icon-box--lg',
  emblem: 'nk-icon-box--emblem',
};

const BOX_TONE_CLASSES: Record<NashkaIconBoxTone, string> = {
  soft: 'nk-icon-box--soft',
  transparent: 'nk-icon-box--transparent',
  gold: 'nk-icon-box--gold',
  goldRing: 'nk-icon-box--goldRing',
  primary: 'nk-icon-box--primary',
};

const DEFAULT_BOX_ICON_SIZE: Record<NashkaIconBoxSize, NashkaIconSize> = {
  sm: 'md',
  md: 'md',
  lg: 'section',
  emblem: 'section',
};

/**
 * NashkaIconBox
 * Unified 48px-64px Soft Duotone icon container bound to centralized CSS tokens.
 * Supports light-purple (.nk-icon-box--soft), transparent, goldRing, and hover illumination.
 */
export function NashkaIconBox({
  icon,
  size = 'sm',
  iconSize,
  iconTone,
  tone = 'soft',
  shape,
  interactive = false,
  label,
  className = '',
}: NashkaIconBoxProps) {
  const resolvedIconTone: NashkaIconTone =
    iconTone ?? (tone === 'primary' ? 'white' : 'primary');
  const resolvedShape: NashkaIconBoxShape =
    shape ?? (tone === 'goldRing' || size === 'emblem' ? 'circle' : 'rounded');

  return (
    <span
      className={[
        'nk-icon-box',
        BOX_SIZE_CLASSES[size],
        BOX_TONE_CLASSES[tone],
        resolvedShape === 'circle' ? 'nk-icon-box--circle' : '',
        interactive ? 'nk-icon-box--interactive' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden={label ? undefined : 'true'}
    >
      <NashkaIcon
        icon={icon}
        size={iconSize ?? DEFAULT_BOX_ICON_SIZE[size]}
        tone={resolvedIconTone}
        label={label}
      />
    </span>
  );
}
