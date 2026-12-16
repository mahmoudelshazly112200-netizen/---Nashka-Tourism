import React from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { NashkaIcon, NashkaIconComponent, NashkaIconSize } from './NashkaIcon';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'premium'
  | 'gold'
  | 'ghost'
  | 'floating'
  | 'icon'
  | 'whatsapp'
  | 'destructive'
  | 'white'
  | 'outline'
  | 'darkGlass';

export type ButtonSize = 'sm' | 'md' | 'lg';

interface BaseButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  mobileFullWidth?: boolean;
  iconShape?: 'rounded' | 'circle';
  isLoading?: boolean;
  disabled?: boolean;
  leadingIcon?: NashkaIconComponent;
  trailingIcon?: NashkaIconComponent;
  animateTrailingArrow?: boolean;
  leadingIconClassName?: string;
  trailingIconClassName?: string;
  children?: React.ReactNode;
  className?: string;
}

type ActionButtonProps = BaseButtonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseButtonProps> & {
    to?: undefined;
    href?: undefined;
  };

type RouterLinkButtonProps = BaseButtonProps & {
  to: string;
  state?: unknown;
  href?: undefined;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
};

type ExternalLinkButtonProps = BaseButtonProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseButtonProps> & {
    href: string;
    to?: undefined;
  };

export type ButtonProps = ActionButtonProps | RouterLinkButtonProps | ExternalLinkButtonProps;

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'nk-btn--primary',
  secondary: 'nk-btn--secondary',
  premium: 'nk-btn--premium',
  gold: 'nk-btn--gold',
  ghost: 'nk-btn--ghost',
  floating: 'nk-btn--floating',
  icon: 'nk-btn--icon',
  whatsapp: 'nk-btn--whatsapp',
  destructive: 'nk-btn--destructive',
  white: 'nk-btn--white',
  outline: 'nk-btn--outline',
  darkGlass: 'nk-btn--darkGlass',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'nk-btn--sm',
  md: 'nk-btn--md',
  lg: 'nk-btn--lg',
};

const BUTTON_ICON_SIZES: Record<ButtonSize, NashkaIconSize> = {
  sm: 'sm',
  md: 'button',
  lg: 'button',
};

export function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    mobileFullWidth = false,
    iconShape = 'rounded',
    isLoading = false,
    disabled = false,
    leadingIcon: LeadingIcon,
    trailingIcon: TrailingIcon,
    animateTrailingArrow = false,
    leadingIconClassName = '',
    trailingIconClassName = '',
    children,
    className = '',
  } = props;

  const isDisabled = disabled || isLoading;
  const isIconOnly = variant === 'icon';
  const iconSize: NashkaIconSize = isIconOnly ? 'md' : BUTTON_ICON_SIZES[size];

  const baseClass = [
    'nk-btn',
    VARIANT_CLASSES[variant],
    isIconOnly ? '' : SIZE_CLASSES[size],
    isIconOnly && iconShape === 'circle' ? 'nk-btn--icon-circle' : '',
    fullWidth ? 'nk-btn--full' : '',
    mobileFullWidth ? 'nk-btn--mobile-full' : '',
    isDisabled ? 'nk-btn--disabled' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {isLoading ? (
        <Loader2
          className="animate-spin shrink-0 nk-btn__icon"
          strokeWidth={2}
          aria-hidden="true"
        />
      ) : (
        LeadingIcon && (
          <NashkaIcon
            icon={LeadingIcon}
            size={iconSize}
            tone="inherit"
            className={`nk-btn__icon ${leadingIconClassName}`.trim()}
          />
        )
      )}
      {children}
      {!isLoading && TrailingIcon && (
        <NashkaIcon
          icon={TrailingIcon}
          size={iconSize}
          tone="inherit"
          className={`${animateTrailingArrow ? 'nk-btn__arrow' : 'nk-btn__icon'} ${trailingIconClassName}`.trim()}
        />
      )}
    </>
  );

  if ('to' in props && props.to !== undefined) {
    return (
      <Link
        to={props.to}
        state={props.state}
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
      mobileFullWidth: _mfw,
      iconShape: _is,
      isLoading: _il,
      disabled: _d,
      leadingIcon: _li,
      trailingIcon: _ti,
      animateTrailingArrow: _ata,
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
    mobileFullWidth: _mfw,
    iconShape: _is,
    isLoading: _il,
    disabled: _d,
    leadingIcon: _li,
    trailingIcon: _ti,
    animateTrailingArrow: _ata,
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

export interface IconButtonProps
  extends Omit<
    ActionButtonProps,
    'variant' | 'size' | 'fullWidth' | 'mobileFullWidth' | 'children'
  > {
  icon: NashkaIconComponent;
  'aria-label': string;
  shape?: 'rounded' | 'circle';
}

export function IconButton({
  icon,
  shape = 'circle',
  className = '',
  ...rest
}: IconButtonProps) {
  return (
    <Button
      variant="icon"
      iconShape={shape}
      leadingIcon={icon}
      className={className}
      {...rest}
    />
  );
}
