import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';
import { NashkaIcon } from '../../../components/ui/NashkaIcon';

interface AdminSlideOverDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminSlideOverDrawer({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'max-w-[540px]',
  footer,
  children,
}: AdminSlideOverDrawerProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[var(--z-drawer)] flex justify-end"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#1B1C54]/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel anchored to the left (end in RTL) */}
      <div
        className={[
          'relative z-10 w-full h-full bg-white border-r border-[#DFE5EC] shadow-2xl flex flex-col',
          widthClass,
        ].join(' ')}
      >
        <header className="px-5 py-4 border-b border-[#DFE5EC] bg-[#F7F8FB] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 id={titleId} className="text-base sm:text-lg font-bold text-[#1B1C54] leading-snug">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#4B5565] font-medium truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق اللوحة الجانبية"
            className="w-10 h-10 min-w-[44px] min-h-[44px] rounded-xl border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] text-[#1B1C54] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <NashkaIcon icon={X} size="sm" tone="primary" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {footer && (
          <footer className="px-5 py-3.5 border-t border-[#DFE5EC] bg-[#F7F8FB] shrink-0">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
