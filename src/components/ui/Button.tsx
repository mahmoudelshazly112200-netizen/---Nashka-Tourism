import React from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { NashkaIcon, NashkaIconComponent, NashkaIconSize } from './NashkaIcon';

export type ButtonVariant =
  | 'primary'
  | 'gold'
  | 'darkGlass'
  | 'secondary'
  | 'ghost'
  | 'whatsapp'
  | 'destructive'
  | 'white'
  | 'outline';

export type ButtonSize = 'sm' | 'md' | 'lg';

interface BaseButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  isLoading?: boolean;
  disabled?: boolean;
  leadingIcon?: NashkaIconComponent;
  trailingIcon?: NashkaIconComponent;
  leadingIconClassName?: string;
  trailingIconClassName?: string;
  children: React.ReactNode;
  className?: string;
}

type ActionButtonProps = BaseButtonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseButtonProps> & {
    to?: undefined;
    href?: undefined;
  };

type RouterLinkButtonProps = BaseButtonProps & {
  to: string;
  href?: undefined;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
};

type ExternalLinkButtonProps = BaseButtonProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseButtonProps> & {
    href: string;
    to?: undefined;
  };

export type ButtonProps = ActionButtonProps | RouterLinkButtonProps | ExternalLinkButtonProps;

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--comp-btn-primary-bg)] text-[var(--comp-btn-primary-text)] hover:bg-[var(--comp-btn-primary-bg-hover)] active:bg-[var(--comp-btn-primary-bg-active)] border border-transparent focus-visible:outline-[var(--color-primary)]',
  gold:
    'bg-[var(--comp-btn-gold-bg)] text-[var(--comp-btn-gold-text)] hover:bg-[var(--comp-btn-gold-bg-hover)] active:bg-[var(--color-gold-active)] border border-transparent focus-visible:outline-[var(--color-primary)]',
  darkGlass:
    'bg-white/[0.1] backdrop-blur-md text-[var(--color-white)] hover:bg-white/[0.18] active:bg-white/[0.24] border border-white/25 focus-visible:outline-[var(--color-gold)]',
  secondary:
    'bg-[var(--comp-btn-secondary-bg)] text-[var(--comp-btn-secondary-text)] hover:bg-[var(--comp-btn-secondary-bg-hover)] active:bg-[var(--royal-200)] border border-[var(--color-secondary)] focus-visible:outline-[var(--color-primary)]',
  ghost:
    'bg-transparent text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] active:bg-[var(--color-sky-surface)] border border-transparent focus-visible:outline-[var(--color-primary)]',
  whatsapp:
    'bg-[var(--comp-btn-primary-bg)] text-[var(--comp-btn-primary-text)] hover:bg-[var(--comp-btn-primary-bg-hover)] active:bg-[var(--comp-btn-primary-bg-active)] border border-[var(--color-gold)]/60 focus-visible:outline-[var(--color-gold)]',
  destructive:
    'bg-[var(--comp-btn-destructive-bg)] text-[var(--comp-btn-destructive-text)] hover:bg-[var(--color-error-hover)] hover:text-[var(--color-white)] active:bg-[var(--color-error-hover)] active:text-[var(--color-white)] border border-[var(--color-error-border)] focus-visible:outline-[var(--color-error-text)]',
  white:
    'bg-[var(--color-white)] text-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] active:bg-[var(--color-sky-surface)] border border-transparent font-bold focus-visible:outline-[var(--color-gold)]',
  outline:
    'bg-[var(--comp-btn-outline-bg)] text-[var(--comp-btn-outline-text)] border border-[var(--color-control-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface-subtle)] active:bg-[var(--color-sky-surface)] focus-visible:outline-[var(--color-primary)]',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-[var(--btn-h-sm)] px-[var(--space-4)] py-[var(--space-2)] type-btn-sm rounded-[var(--comp-btn-radius)] gap-[var(--btn-gap)]',
  md: 'min-h-[var(--btn-h-md)] px-[var(--space-6)] py-[var(--space-3)] type-btn rounded-[var(--comp-btn-radius)] gap-[var(--btn-gap)]',
  lg: 'min-h-[var(--hero-btn-h)] px-[var(--space-6)] py-[var(--space-3)] type-btn-lg rounded-[var(--comp-btn-radius)] gap-[var(--btn-gap)]',
};

const buttonIconSizes: Record<ButtonSize, NashkaIconSize> = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
};

export function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    isLoading = false,
    disabled = false,
    leadingIcon: LeadingIcon,
    trailingIcon: TrailingIcon,
    leadingIconClassName = '',
    trailingIconClassName = '',
    children,
    className = '',
  } = props;

  const isDisabled = disabled || isLoading;
  const iconSize = buttonIconSizes[size];

  const baseClass = [
    'inline-flex items-center justify-center font-bold transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-out)]',
    'whitespace-nowrap shrink-0 cursor-pointer select-none',
    'focus-visible:outline-2 focus-visible:outline-offset-2',
    'active:translate-y-[0.5px]',
    isDisabled ? 'opacity-60 cursor-not-allowed pointer-events-none' : '',
    'disabled:opacity-60 disabled:cursor-not-allowed',
    variantStyles[variant],
    sizeStyles[size],
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {isLoading ? (
        <Loader2
          className={`animate-spin shrink-0 ${
            size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-[22px] h-[22px]' : 'w-[18px] h-[18px]'
          }`}
          strokeWidth={1.85}
          aria-hidden="true"
        />
      ) : (
        LeadingIcon && (
          <NashkaIcon
            icon={LeadingIcon}
            size={iconSize}
            tone="inherit"
            className={leadingIconClassName}
          />
        )
      )}
      {children}
      {!isLoading && TrailingIcon && (
        <NashkaIcon
          icon={TrailingIcon}
          size={iconSize}
          tone="inherit"
          className={trailingIconClassName}
        />
      )}
    </>
  );

  if ('to' in props && props.to !== undefined) {
    return (
      <Link
        to={props.to}
        aria-disabled={isDisabled || undefined}
        aria-busy={isLoading || undefined}
        tabIndex={isDisabled ? -1 : undefined}
        onClick={(e) => {
          if (isDisabled) {
            e.preventDefault();
            return;
          }
          props.onClick?.(e);
        }}
        className={baseClass}
      >
        {content}
      </Link>
    );
  }

  if ('href' in props && props.href !== undefined) {
    const {
      href,
      variant: _v,
      size: _s,
      fullWidth: _fw,
      isLoading: _il,
      disabled: _d,
      leadingIcon: _li,
      trailingIcon: _ti,
      leadingIconClassName: _lic,
      trailingIconClassName: _tic,
      children: _c,
      className: _cn,
      onClick,
      ...anchorRest
    } = props;
    return (
      <a
        href={href}
        aria-disabled={isDisabled || undefined}
        aria-busy={isLoading || undefined}
        tabIndex={isDisabled ? -1 : anchorRest.tabIndex}
        onClick={(e) => {
          if (isDisabled) {
            e.preventDefault();
            return;
          }
          onClick?.(e);
        }}
        className={baseClass}
        {...anchorRest}
      >
        {content}
      </a>
    );
  }

  const {
    variant: _v,
    size: _s,
    fullWidth: _fw,
    isLoading: _il,
    disabled: _d,
    leadingIcon: _li,
    trailingIcon: _ti,
    leadingIconClassName: _lic,
    trailingIconClassName: _tic,
    children: _c,
    className: _cn,
    type = 'button',
    ...buttonRest
  } = props;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={baseClass}
      {...buttonRest}
    >
      {content}
    </button>
  );
}
