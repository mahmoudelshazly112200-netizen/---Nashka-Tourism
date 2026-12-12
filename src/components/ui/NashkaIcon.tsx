import React from 'react';

export type NashkaIconComponent = React.ComponentType<{
  className?: string;
  strokeWidth?: number | string;
  role?: string;
  'aria-label'?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
}>;

export type NashkaIconSize = 'sm' | 'md' | 'lg' | 'compact' | 'standard' | 'detailed';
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
  sm: 'w-4 h-4',
  md: 'w-[var(--icon-size-sm)] h-[var(--icon-size-sm)]',
  lg: 'w-[22px] h-[22px]',
  compact: 'w-[var(--icon-size-sm)] h-[var(--icon-size-sm)] sm:w-[var(--icon-size-md)] sm:h-[var(--icon-size-md)]',
  standard: 'w-[var(--icon-size-md)] h-[var(--icon-size-md)] sm:w-[22px] sm:h-[22px] lg:w-[var(--icon-size-lg)] lg:h-[var(--icon-size-lg)]',
  detailed: 'w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10',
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
 * Unified Lucide outline icon wrapper enforcing consistent sizes,
 * uniform stroke weight, brand palette tokens, and accessibility attributes.
 */
export function NashkaIcon({
  icon: IconComponent,
  size = 'md',
  tone = 'primary',
  strokeWidth = 1.85,
  label,
  className = '',
}: NashkaIconProps) {
  const a11yProps = label
    ? { role: 'img', 'aria-label': label }
    : { 'aria-hidden': 'true' as const };

  return (
    <IconComponent
      className={`shrink-0 ${ICON_TONE_CLASSES[tone]} ${ICON_SIZE_CLASSES[size]} ${className}`}
      strokeWidth={strokeWidth}
      {...a11yProps}
    />
  );
}

export type NashkaIconBoxSize = 'sm' | 'md' | 'lg' | 'emblem';
export type NashkaIconBoxTone = 'soft' | 'gold' | 'goldRing' | 'primary';
export type NashkaIconBoxShape = 'circle' | 'rounded';

interface NashkaIconBoxProps {
  icon: NashkaIconComponent;
  size?: NashkaIconBoxSize;
  iconSize?: NashkaIconSize;
  iconTone?: NashkaIconTone;
  tone?: NashkaIconBoxTone;
  shape?: NashkaIconBoxShape;
  label?: string;
  className?: string;
}

const BOX_SIZE_CLASSES: Record<NashkaIconBoxSize, string> = {
  sm: 'w-9 h-9',
  md: 'w-[var(--icon-box-sm)] h-[var(--icon-box-sm)]',
  lg: 'w-[var(--icon-box-md)] h-[var(--icon-box-md)]',
  emblem: 'w-[52px] h-[52px] sm:w-[56px] sm:h-[56px]',
};

const BOX_TONE_CLASSES: Record<NashkaIconBoxTone, string> = {
  soft: 'bg-[var(--comp-icon-box-bg)] border border-[var(--color-border-hairline)]',
  gold: 'bg-[var(--comp-icon-box-gold-bg)] border border-[var(--comp-icon-box-gold-border)]',
  goldRing:
    'bg-[var(--color-surface-canvas)] border-[1.5px] border-[var(--color-gold)] shadow-[var(--shadow-gold-emblem)]',
  primary: 'bg-[var(--color-primary)] border border-[var(--color-primary)]',
};

const DEFAULT_BOX_ICON_SIZE: Record<NashkaIconBoxSize, NashkaIconSize> = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  emblem: 'lg',
};

/**
 * NashkaIconBox
 * Unified icon container bound to Component Tokens (--comp-icon-box-*).
 * Supports circular gold-ringed Nashka emblem (goldRing) and rounded containers.
 */
export function NashkaIconBox({
  icon,
  size = 'sm',
  iconSize,
  iconTone,
  tone = 'soft',
  shape,
  label,
  className = '',
}: NashkaIconBoxProps) {
  const resolvedIconTone: NashkaIconTone =
    iconTone ?? (tone === 'primary' ? 'white' : 'primary');
  const resolvedShape: NashkaIconBoxShape =
    shape ?? (tone === 'goldRing' || size === 'emblem' ? 'circle' : 'rounded');
  const radiusClass =
    resolvedShape === 'circle'
      ? 'rounded-full'
      : 'rounded-[var(--comp-icon-box-radius)]';

  return (
    <span
      className={`inline-flex items-center justify-center ${radiusClass} shrink-0 select-none ${BOX_SIZE_CLASSES[size]} ${BOX_TONE_CLASSES[tone]} ${className}`}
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
