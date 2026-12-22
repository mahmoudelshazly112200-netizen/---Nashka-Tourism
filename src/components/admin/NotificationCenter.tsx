import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type AdminNotificationType = 'success' | 'warning' | 'error' | 'info';

export interface AdminNotificationPayload {
  type: AdminNotificationType;
  title: string;
  message?: string;
  durationMs?: number;
  persistent?: boolean;
}

interface AdminNotificationItem extends AdminNotificationPayload {
  id: string;
  createdAt: number;
}

interface NotificationContextValue {
  notify: (payload: AdminNotificationPayload) => void;
  dismiss: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

const TONE_META: Record<
  AdminNotificationType,
  {
    container: string;
    iconColor: string;
    Icon: React.ComponentType<{ size?: number; className?: string }>;
  }
> = {
  success: {
    container:
      'bg-[var(--admin-surface)] border-[var(--admin-success-border)] text-[var(--admin-text-primary)]',
    iconColor: 'text-[var(--admin-success)]',
    Icon: CheckCircle2,
  },
  warning: {
    container:
      'bg-[var(--admin-surface)] border-[var(--admin-warning-border)] text-[var(--admin-text-primary)]',
    iconColor: 'text-[var(--admin-warning)]',
    Icon: AlertTriangle,
  },
  error: {
    container:
      'bg-[var(--admin-surface)] border-[var(--admin-danger-border)] text-[var(--admin-text-primary)]',
    iconColor: 'text-[var(--admin-danger)]',
    Icon: AlertCircle,
  },
  info: {
    container:
      'bg-[var(--admin-surface)] border-[var(--admin-info-border)] text-[var(--admin-text-primary)]',
    iconColor: 'text-[var(--admin-info)]',
    Icon: Info,
  },
};

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const lastEventMapRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setItems([]);
  }, []);

  const notify = useCallback(
    (payload: AdminNotificationPayload) => {
      const now = Date.now();
      const dedupeKey = `${payload.type}::${payload.title}::${payload.message || ''}`;
      const previous = lastEventMapRef.current.get(dedupeKey) || 0;
      // Prevent duplicate toast storms within 3 seconds
      if (now - previous < 3000) return;
      lastEventMapRef.current.set(dedupeKey, now);

      const id = `toast_${now}_${Math.random().toString(36).slice(2, 7)}`;
      const duration = payload.persistent
        ? 0
        : payload.durationMs ?? (payload.type === 'error' ? 6000 : 4500);

      setItems((prev) => [...prev.slice(-2), { ...payload, id, createdAt: now }]);

      if (duration > 0) {
        window.setTimeout(() => {
          dismiss(id);
        }, duration);
      }
    },
    [dismiss]
  );

  const value = useMemo<NotificationContextValue>(
    () => ({ notify, dismiss, clearAll }),
    [notify, dismiss, clearAll]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {/* Non-overlapping notification stack on bottom-left in RTL */}
      <div
        aria-live="polite"
        className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 w-[min(380px,calc(100vw-2rem))] pointer-events-none"
        dir="rtl"
      >
        {items.map((item) => {
          const meta = TONE_META[item.type];
          const Icon = meta.Icon;
          return (
            <div
              key={item.id}
              role={item.type === 'error' ? 'alert' : 'status'}
              className={[
                'pointer-events-auto border rounded-[var(--admin-radius-card)] shadow-[var(--admin-shadow-popover)] p-3.5 flex items-start gap-3',
                meta.container,
              ].join(' ')}
            >
              <Icon size={18} className={`shrink-0 mt-0.5 ${meta.iconColor}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold leading-snug">{item.title}</p>
                {item.message && (
                  <p className="text-[12px] text-[var(--admin-text-secondary)] mt-0.5 leading-relaxed">
                    {item.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                title="إغلاق التنبيه"
                aria-label="إغلاق التنبيه"
                className="w-7 h-7 rounded-[var(--admin-radius-btn)] text-[var(--admin-text-secondary)] hover:bg-[var(--admin-surface-subtle)] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotificationCenter(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    return {
      notify: () => undefined,
      dismiss: () => undefined,
      clearAll: () => undefined,
    };
  }
  return ctx;
}

export function InlineAlert({
  type = 'info',
  title,
  message,
  action,
  onDismiss,
  className = '',
}: {
  type?: AdminNotificationType;
  title: string;
  message?: string;
  action?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}) {
  const styles: Record<AdminNotificationType, string> = {
    success:
      'bg-[var(--admin-success-bg)] border-[var(--admin-success-border)] text-[var(--admin-success)]',
    warning:
      'bg-[var(--admin-warning-bg)] border-[var(--admin-warning-border)] text-[var(--admin-warning)]',
    error:
      'bg-[var(--admin-danger-bg)] border-[var(--admin-danger-border)] text-[var(--admin-danger)]',
    info: 'bg-[var(--admin-info-bg)] border-[var(--admin-info-border)] text-[var(--admin-info)]',
  };
  const Icon = TONE_META[type].Icon;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`border rounded-[var(--admin-radius-card)] p-3.5 flex items-start justify-between gap-3 ${styles[type]} ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[13px] font-bold">{title}</p>
          {message && (
            <p className="text-[12px] text-[var(--admin-text-primary)] mt-0.5 leading-relaxed">
              {message}
            </p>
          )}
        </div>
      </div>
      {(action || onDismiss) && (
        <div className="flex items-center gap-1.5 shrink-0">
          {action}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              title="إغلاق التنبيه"
              aria-label="إغلاق التنبيه"
              className="w-7 h-7 rounded-[var(--admin-radius-btn)] text-current opacity-75 hover:opacity-100 hover:bg-black/5 flex items-center justify-center cursor-pointer"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function CriticalAlert({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return <InlineAlert type="error" title={title} message={message} action={action} />;
}
