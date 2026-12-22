import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';

export type AdminButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type AdminButtonSize = 'sm' | 'md' | 'lg';
export type AdminTone =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'primary'
  | 'gold';

interface AdminButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  leadingIcon?: React.ComponentType<{ size?: number; className?: string }>;
  trailingIcon?: React.ComponentType<{ size?: number; className?: string }>;
  loading?: boolean;
  fullWidth?: boolean;
}

const BUTTON_VARIANT_CLASS: Record<AdminButtonVariant, string> = {
  primary:
    'bg-[var(--admin-primary)] text-white border border-[var(--admin-primary)] hover:bg-[var(--admin-primary-hover)] disabled:opacity-50',
  secondary:
    'bg-[var(--admin-surface)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] hover:bg-[var(--admin-surface-muted)] hover:border-[var(--admin-border-strong)] disabled:opacity-50',
  ghost:
    'bg-transparent text-[var(--admin-text-secondary)] border border-transparent hover:bg-[var(--admin-surface-subtle)] hover:text-[var(--admin-text-primary)] disabled:opacity-45',
  danger:
    'bg-[var(--admin-danger)] text-white border border-[var(--admin-danger)] hover:opacity-90 disabled:opacity-50',
};

const BUTTON_SIZE_CLASS: Record<AdminButtonSize, string> = {
  sm: 'min-h-[34px] px-3 py-1.5 text-[13px]',
  md: 'min-h-[40px] px-4 py-2 text-[14px]',
  lg: 'min-h-[44px] px-5 py-2.5 text-[14px]',
};

export function AdminButton({
  variant = 'secondary',
  size = 'md',
  leadingIcon: LeadingIcon,
  trailingIcon: TrailingIcon,
  loading = false,
  fullWidth = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: AdminButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={[
        'inline-flex items-center justify-center gap-2 font-semibold rounded-[var(--admin-radius-btn)] admin-transition cursor-pointer disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--admin-primary)]',
        BUTTON_VARIANT_CLASS[variant],
        BUTTON_SIZE_CLASS[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin shrink-0" aria-hidden="true" />
      ) : (
        LeadingIcon && <LeadingIcon size={16} className="shrink-0" aria-hidden="true" />
      )}
      {children}
      {TrailingIcon && !loading && (
        <TrailingIcon size={16} className="shrink-0" aria-hidden="true" />
      )}
    </button>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
      <div className="min-w-0">
        <h1 className="text-[24px] leading-tight font-bold text-[var(--admin-text-primary)]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[13px] text-[var(--admin-text-secondary)] mt-1">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'primary',
  onClick,
  active = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tone?: AdminTone;
  onClick?: () => void;
  active?: boolean;
}) {
  const iconToneClass: Record<AdminTone, string> = {
    primary: 'text-[var(--admin-primary)]',
    gold: 'text-[var(--admin-gold-text)]',
    success: 'text-[var(--admin-success)]',
    warning: 'text-[var(--admin-warning)]',
    danger: 'text-[var(--admin-danger)]',
    info: 'text-[var(--admin-info)]',
    neutral: 'text-[var(--admin-text-secondary)]',
  };

  const ContainerTag = onClick ? 'button' : 'div';

  return (
    <ContainerTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={[
        'admin-card p-5 text-right w-full admin-transition',
        onClick
          ? 'cursor-pointer hover:border-[var(--admin-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--admin-primary)]'
          : '',
        active ? 'border-[var(--admin-primary)] ring-1 ring-[var(--admin-primary)]/20' : '',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-[14px] font-semibold text-[var(--admin-text-secondary)] truncate">
          {label}
        </span>
        <Icon size={24} className={`shrink-0 ${iconToneClass[tone]}`} aria-hidden="true" />
      </div>
      <div className="text-[28px] leading-none font-bold font-nums text-[var(--admin-text-primary)]">
        {value}
      </div>
      {hint && (
        <p className="text-[12px] text-[var(--admin-text-secondary)] mt-2 truncate">{hint}</p>
      )}
    </ContainerTag>
  );
}

export function SectionCard({
  title,
  subtitle,
  icon: Icon,
  actions,
  children,
  className = '',
  noPadding = false,
}: {
  title?: string;
  subtitle?: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}) {
  return (
    <section className={`admin-card ${className}`}>
      {(title || actions) && (
        <header className="px-5 py-4 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {Icon && (
              <Icon
                size={20}
                className="text-[var(--admin-primary)] shrink-0"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              {title && (
                <h2 className="text-[18px] leading-snug font-bold text-[var(--admin-text-primary)] truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-[12px] text-[var(--admin-text-secondary)] mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
        </header>
      )}
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </section>
  );
}

const BADGE_STYLE: Record<
  AdminTone,
  { container: string; defaultIcon: React.ComponentType<{ size?: number; className?: string }> }
> = {
  success: {
    container:
      'bg-[var(--admin-success-bg)] text-[var(--admin-success)] border-[var(--admin-success-border)]',
    defaultIcon: CheckCircle2,
  },
  warning: {
    container:
      'bg-[var(--admin-warning-bg)] text-[var(--admin-warning)] border-[var(--admin-warning-border)]',
    defaultIcon: AlertTriangle,
  },
  danger: {
    container:
      'bg-[var(--admin-danger-bg)] text-[var(--admin-danger)] border-[var(--admin-danger-border)]',
    defaultIcon: AlertCircle,
  },
  info: {
    container:
      'bg-[var(--admin-info-bg)] text-[var(--admin-info)] border-[var(--admin-info-border)]',
    defaultIcon: Info,
  },
  neutral: {
    container:
      'bg-[var(--admin-neutral-bg)] text-[var(--admin-neutral-text)] border-[var(--admin-border)]',
    defaultIcon: Info,
  },
  primary: {
    container:
      'bg-[var(--admin-primary-tint)] text-[var(--admin-primary)] border-[var(--admin-primary-border)]',
    defaultIcon: Info,
  },
  gold: {
    container:
      'bg-[var(--admin-gold-soft)] text-[var(--admin-gold-text)] border-[var(--admin-gold)]/35',
    defaultIcon: Info,
  },
};

export function AdminBadge({
  tone = 'neutral',
  label,
  icon,
  className = '',
}: {
  tone?: AdminTone;
  label: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  className?: string;
}) {
  const cfg = BADGE_STYLE[tone];
  const Icon = icon || cfg.defaultIcon;
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--admin-radius-btn)] border text-[12px] font-semibold leading-none whitespace-nowrap',
        cfg.container,
        className,
      ].join(' ')}
    >
      <Icon size={13} className="shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export interface ActionMenuItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
  hidden?: boolean;
}

export function ActionMenu({
  items,
  label = 'خيارات إضافية',
}: {
  items: ActionMenuItem[];
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const visibleItems = items.filter((item) => !item.hidden);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (visibleItems.length === 0) return null;

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        title={label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className="w-9 h-9 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-muted)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] inline-flex items-center justify-center cursor-pointer admin-transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--admin-primary)]"
      >
        <MoreHorizontal size={16} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full mt-1.5 min-w-[190px] bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-[var(--admin-radius-card)] shadow-[var(--admin-shadow-popover)] p-1.5 z-40"
          onClick={(e) => e.stopPropagation()}
        >
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                className={[
                  'w-full px-3 py-2 rounded-[var(--admin-radius-btn)] text-[13px] font-semibold flex items-center gap-2 text-right cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed admin-transition',
                  item.destructive
                    ? 'text-[var(--admin-danger)] hover:bg-[var(--admin-danger-bg)]'
                    : 'text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-subtle)]',
                ].join(' ')}
              >
                {Icon && <Icon size={16} className="shrink-0" aria-hidden="true" />}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'بحث...',
  ariaLabel = 'حقل البحث',
  dir = 'rtl',
  className = '',
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  dir?: 'rtl' | 'ltr';
  className?: string;
}) {
  return (
    <div className={`relative flex-1 min-w-[200px] ${className}`}>
      <Search
        size={18}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-secondary)] pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        dir={dir}
        className="admin-field w-full h-10 pr-10 pl-9 text-[14px]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          title="مسح البحث"
          aria-label="مسح البحث"
          className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-[var(--admin-radius-btn)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-surface-subtle)] flex items-center justify-center cursor-pointer"
        >
          <X size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function FilterPanel({
  primaryControls,
  secondaryControls,
  secondaryLabel = 'فلاتر متقدمة',
  activeSecondaryCount = 0,
  onResetFilters,
  hasActiveFilters = false,
}: {
  primaryControls: React.ReactNode;
  secondaryControls?: React.ReactNode;
  secondaryLabel?: string;
  activeSecondaryCount?: number;
  onResetFilters?: () => void;
  hasActiveFilters?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="admin-card p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {primaryControls}
        {secondaryControls && (
          <AdminButton
            variant="secondary"
            size="md"
            leadingIcon={SlidersHorizontal}
            trailingIcon={ChevronDown}
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            <span>{secondaryLabel}</span>
            {activeSecondaryCount > 0 && (
              <span className="font-nums text-[12px] px-1.5 py-0.5 rounded bg-[var(--admin-primary-tint)] text-[var(--admin-primary)]">
                {activeSecondaryCount}
              </span>
            )}
          </AdminButton>
        )}
        {hasActiveFilters && onResetFilters && (
          <AdminButton variant="ghost" size="sm" onClick={onResetFilters}>
            إعادة تعيين الفلاتر
          </AdminButton>
        )}
      </div>

      {expanded && secondaryControls && (
        <div className="pt-3 border-t border-[var(--admin-border)] flex flex-wrap items-center gap-3">
          {secondaryControls}
        </div>
      )}
    </div>
  );
}

export function AdminModal({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  maxWidthClass = 'max-w-lg',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      onClick={onClose}
      dir="rtl"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidthClass} bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-[var(--admin-radius-card)] shadow-[var(--admin-shadow-popover)] overflow-hidden`}
      >
        <div className="px-5 py-4 border-b border-[var(--admin-border)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              id={titleId}
              className="text-[18px] font-bold text-[var(--admin-text-primary)]"
            >
              {title}
            </h3>
            {subtitle && (
              <p className="text-[12px] text-[var(--admin-text-secondary)] mt-1">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            title="إغلاق"
            aria-label="إغلاق"
            className="w-8 h-8 rounded-[var(--admin-radius-btn)] text-[var(--admin-text-secondary)] hover:bg-[var(--admin-surface-subtle)] flex items-center justify-center cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>

        {footer && (
          <div className="px-5 py-3.5 bg-[var(--admin-surface-muted)] border-t border-[var(--admin-border)] flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  consequenceNote,
  confirmLabel = 'تأكيد الإجراء',
  cancelLabel = 'إلغاء',
  tone = 'danger',
  requireReason = false,
  reasonLabel = 'سبب الإجراء (إلزامي)',
  reasonPlaceholder = 'اكتب السبب بوضوح لتوثيقه في سجل النشاط...',
  minReasonLength = 4,
  confirmPhrase,
  confirmPhraseLabel,
  loading = false,
  errorMessage = null,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  consequenceNote?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary' | 'warning';
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  minReasonLength?: number;
  confirmPhrase?: string;
  confirmPhraseLabel?: string;
  loading?: boolean;
  errorMessage?: string | null;
  onConfirm: (reason: string) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState('');
  const [phraseInput, setPhraseInput] = useState('');
  const titleId = useId();

  useEffect(() => {
    if (!open) {
      setReason('');
      setPhraseInput('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const trimmedReason = reason.trim();
  const reasonValid = !requireReason || trimmedReason.length >= minReasonLength;
  const phraseValid = !confirmPhrase || phraseInput.trim() === confirmPhrase;
  const canSubmit = reasonValid && phraseValid && !loading;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      onClick={() => !loading && onCancel()}
      dir="rtl"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-[var(--admin-radius-card)] shadow-[var(--admin-shadow-popover)] overflow-hidden"
      >
        <div className="p-5 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle
              size={22}
              className={
                tone === 'danger'
                  ? 'text-[var(--admin-danger)] shrink-0 mt-0.5'
                  : tone === 'warning'
                  ? 'text-[var(--admin-warning)] shrink-0 mt-0.5'
                  : 'text-[var(--admin-primary)] shrink-0 mt-0.5'
              }
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1.5">
              <h3
                id={titleId}
                className="text-[18px] font-bold text-[var(--admin-text-primary)]"
              >
                {title}
              </h3>
              <p className="text-[14px] text-[var(--admin-text-secondary)] leading-relaxed">
                {description}
              </p>
            </div>
          </div>

          {consequenceNote && (
            <div className="p-3 rounded-[var(--admin-radius-btn)] bg-[var(--admin-surface-muted)] border border-[var(--admin-border)] text-[13px] text-[var(--admin-text-primary)]">
              {consequenceNote}
            </div>
          )}

          {requireReason && (
            <div className="space-y-1.5">
              <label className="block text-[13px] font-semibold text-[var(--admin-text-primary)]">
                {reasonLabel}
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={reasonPlaceholder}
                className="admin-field w-full p-2.5 text-[14px] resize-none"
              />
              {trimmedReason.length > 0 && trimmedReason.length < minReasonLength && (
                <p className="text-[12px] text-[var(--admin-danger)]">
                  يجب كتابة {minReasonLength} أحرف على الأقل لتوثيق السبب.
                </p>
              )}
            </div>
          )}

          {confirmPhrase && (
            <div className="space-y-1.5">
              <label className="block text-[13px] font-semibold text-[var(--admin-text-primary)]">
                {confirmPhraseLabel || `اكتب "${confirmPhrase}" للمتابعة:`}
              </label>
              <input
                type="text"
                value={phraseInput}
                onChange={(e) => setPhraseInput(e.target.value)}
                placeholder={confirmPhrase}
                className="admin-field w-full h-10 px-3 text-[14px]"
              />
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-[var(--admin-radius-btn)] bg-[var(--admin-danger-bg)] border border-[var(--admin-danger-border)] flex items-start gap-2 text-[13px] text-[var(--admin-danger)]"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed font-medium">{errorMessage}</p>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-[var(--admin-surface-muted)] border-t border-[var(--admin-border)] flex items-center justify-end gap-2">
          <AdminButton variant="secondary" size="md" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </AdminButton>
          <AdminButton
            variant={tone === 'danger' ? 'danger' : 'primary'}
            size="md"
            loading={loading}
            disabled={!canSubmit}
            onClick={() => onConfirm(trimmedReason)}
          >
            {confirmLabel}
          </AdminButton>
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-10 px-4 text-center flex flex-col items-center justify-center gap-3">
      <Icon
        size={28}
        className="text-[var(--admin-text-secondary)]"
        aria-hidden="true"
      />
      <div className="space-y-1 max-w-md">
        <p className="text-[15px] font-bold text-[var(--admin-text-primary)]">{title}</p>
        {description && (
          <p className="text-[13px] text-[var(--admin-text-secondary)] leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export function LoadingState({
  label = 'جاري تحميل البيانات...',
  rows = 4,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <div className="p-5 space-y-3" aria-busy="true" aria-label={label}>
      <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--admin-text-secondary)]">
        <Loader2 size={16} className="animate-spin text-[var(--admin-primary)]" />
        <span>{label}</span>
      </div>
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="h-10 rounded-[var(--admin-radius-btn)] bg-[var(--admin-surface-subtle)] animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({
  title = 'تعذر تحميل البيانات',
  message,
  onRetry,
  retryLabel = 'إعادة المحاولة',
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div className="p-6 text-center flex flex-col items-center justify-center gap-3 border border-[var(--admin-danger-border)] bg-[var(--admin-danger-bg)] rounded-[var(--admin-radius-card)]">
      <AlertCircle size={26} className="text-[var(--admin-danger)]" aria-hidden="true" />
      <div className="space-y-1 max-w-lg">
        <p className="text-[15px] font-bold text-[var(--admin-danger)]">{title}</p>
        <p className="text-[13px] text-[var(--admin-text-primary)]">{message}</p>
      </div>
      {onRetry && (
        <AdminButton variant="secondary" size="sm" leadingIcon={RefreshCw} onClick={onRetry}>
          {retryLabel}
        </AdminButton>
      )}
    </div>
  );
}

export function PermissionGuard({
  allowed,
  deniedMessage = 'ليست لديك الصلاحية اللازمة لعرض هذا القسم.',
  showDeniedNotice = false,
  children,
}: {
  allowed: boolean;
  deniedMessage?: string;
  showDeniedNotice?: boolean;
  children: React.ReactNode;
}) {
  if (allowed) return <>{children}</>;
  if (!showDeniedNotice) return null;

  return (
    <div className="admin-card p-6 flex items-center gap-3 border-[var(--admin-warning-border)] bg-[var(--admin-warning-bg)]">
      <ShieldAlert size={20} className="text-[var(--admin-warning)] shrink-0" aria-hidden="true" />
      <p className="text-[14px] font-semibold text-[var(--admin-text-primary)]">{deniedMessage}</p>
    </div>
  );
}
