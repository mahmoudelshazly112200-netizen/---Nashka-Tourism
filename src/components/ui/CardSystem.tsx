import React from 'react';

/* ============================================================================
   CARD SYSTEM — Unified Elevation, Hairline Framing & Equal-Height Discipline
   ============================================================================ */

export type CardVariant = 'standard' | 'subtle' | 'featured' | 'ledger' | 'media';
export type CardPadding = 'none' | 'compact' | 'standard' | 'spacious';
export type CardDirection = 'col' | 'row' | 'row-to-col-lg' | 'col-to-row-md';
export type CardHiddenBelow = 'sm' | 'md' | 'lg';
export type CardSurfaceOverride = 'default' | 'goldSoft';

export interface NashkaCardProps {
  as?: 'article' | 'div' | 'li' | 'aside' | 'section' | 'figure';
  variant?: CardVariant;
  padding?: CardPadding;
  direction?: CardDirection;
  hiddenBelow?: CardHiddenBelow;
  surface?: CardSurfaceOverride;
  interactive?: boolean;
  equalHeight?: boolean;
  goldAccent?: boolean;
  className?: string;
  style?: React.CSSProperties;
  testId?: string;
  id?: string;
  role?: string;
  tabIndex?: number;
  ariaLive?: 'off' | 'polite' | 'assertive';
  ariaLabel?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  standard:
    'bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] shadow-[var(--shadow-card)]',
  subtle:
    'bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] shadow-[var(--shadow-card)]',
  featured:
    'text-[var(--color-text-inverse)] shadow-[var(--shadow-dark-stage)]',
  ledger:
    'bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] shadow-[var(--shadow-ledger)] overflow-hidden',
  media:
    'relative overflow-hidden bg-[var(--color-surface-dark)] shadow-[var(--shadow-card)]',
};

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: 'p-0',
  compact: 'p-[var(--space-4)]',
  standard: 'p-[var(--card-padding)]',
  spacious: 'p-[var(--card-padding)] lg:p-8',
};

const DIRECTION_CLASSES: Record<CardDirection, string> = {
  col: 'flex-col',
  row: 'flex-row',
  'row-to-col-lg': 'flex-row lg:flex-col',
  'col-to-row-md': 'flex-col md:flex-row',
};

const HIDDEN_BELOW_DISPLAY_CLASSES: Record<CardHiddenBelow, string> = {
  sm: 'hidden sm:flex',
  md: 'hidden md:flex',
  lg: 'hidden lg:flex',
};

export function NashkaCard({
  as = 'article',
  variant = 'standard',
  padding = variant === 'ledger' || variant === 'media' ? 'none' : 'standard',
  direction = 'col',
  hiddenBelow,
  surface = 'default',
  interactive = false,
  equalHeight = true,
  goldAccent = false,
  className = '',
  style,
  testId,
  id,
  role,
  tabIndex,
  ariaLive,
  ariaLabel,
  onClick,
  onKeyDown,
  children,
}: NashkaCardProps) {
  const Component = as;
  const resolvedStyle =
    variant === 'featured' && !style?.background
      ? { ...style, background: 'var(--gradient-royal-stage)' }
      : style;

  const displayClass = hiddenBelow ? HIDDEN_BELOW_DISPLAY_CLASSES[hiddenBelow] : 'flex';
  const borderClass = goldAccent
    ? 'border border-[var(--color-gold)]/65'
    : variant === 'featured'
      ? 'border border-[var(--color-gold)]/50'
      : 'border border-[var(--color-border-hairline)]';

  const resolvedVariantClass =
    surface === 'goldSoft'
      ? 'bg-[var(--color-gold-soft)]/60 text-[var(--color-text-primary)] shadow-[var(--shadow-card)]'
      : VARIANT_CLASSES[variant];

  const classes = [
    'rounded-[var(--radius-card)] text-right transition-[border-color,box-shadow,background-color] duration-[var(--motion-duration-fast)]',
    displayClass,
    DIRECTION_CLASSES[direction],
    resolvedVariantClass,
    borderClass,
    PADDING_CLASSES[padding],
    equalHeight ? 'h-full' : '',
    interactive
      ? 'hover:border-[var(--color-gold)] hover:shadow-[var(--shadow-card-hover)]'
      : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component
      id={id}
      data-testid={testId}
      role={role}
      tabIndex={tabIndex}
      aria-live={ariaLive}
      aria-label={ariaLabel}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={classes}
      style={resolvedStyle}
    >
      {children}
    </Component>
  );
}

export function CardHeader({
  className = '',
  divided = false,
  children,
}: {
  className?: string;
  divided?: boolean;
  children: React.ReactNode;
}) {
  return (
    <header
      className={[
        divided ? 'pb-[var(--space-4)] border-b border-[var(--color-border-hairline)]' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </header>
  );
}

export function CardBody({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={['flex-1 min-w-0', className].filter(Boolean).join(' ')}>{children}</div>;
}

export function CardFooter({
  className = '',
  divided = true,
  children,
}: {
  className?: string;
  divided?: boolean;
  children: React.ReactNode;
}) {
  return (
    <footer
      className={[
        'mt-auto',
        divided ? 'pt-[var(--space-4)] border-t border-[var(--color-border-subtle)]' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </footer>
  );
}

export function FeaturedCard(props: Omit<NashkaCardProps, 'variant'>) {
  return <NashkaCard {...props} variant="featured" />;
}

export function LedgerCard(props: Omit<NashkaCardProps, 'variant'>) {
  return <NashkaCard {...props} variant="ledger" />;
}

export function MediaCard(props: Omit<NashkaCardProps, 'variant'>) {
  return <NashkaCard {...props} variant="media" />;
}

export const CardSystem = {
  Card: NashkaCard,
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
  Featured: FeaturedCard,
  Ledger: LedgerCard,
  Media: MediaCard,
} as const;
