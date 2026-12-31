import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { CrmOrderStatus, CrmPaymentStatus } from '../../../types/crm';
import {
  CRM_ORDER_STATUS_META,
  CRM_PAYMENT_STATUS_LABELS,
} from '../../../utils/crmHelpers';

export function CrmOrderStatusBadge({ status }: { status: CrmOrderStatus }) {
  const meta = CRM_ORDER_STATUS_META[status];
  return <span className={`crm-badge ${meta.toneClass}`}>{meta.shortAr}</span>;
}

export function CrmPaymentBadge({ status }: { status: CrmPaymentStatus }) {
  const tone =
    status === 'paid'
      ? 'crm-badge--green'
      : status === 'partial'
      ? 'crm-badge--amber'
      : 'crm-badge--red';
  return <span className={`crm-badge ${tone}`}>{CRM_PAYMENT_STATUS_LABELS[status]}</span>;
}

interface CrmDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  wide?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function CrmDrawer({
  open,
  onClose,
  title,
  subtitle,
  wide = false,
  footer,
  children,
}: CrmDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="crm-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="crm-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className={wide ? 'crm-drawer crm-drawer--wide' : 'crm-drawer'}>
        <header className="crm-drawer-head">
          <div className="min-w-0">
            <h2 className="crm-drawer-title m-0 truncate">{title}</h2>
            {subtitle && <p className="crm-drawer-sub m-0 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="crm-icon-btn"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="crm-drawer-body">{children}</div>
        {footer && <footer className="crm-drawer-foot">{footer}</footer>}
      </aside>
    </div>
  );
}

interface CrmModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function CrmModal({ open, onClose, title, subtitle, children }: CrmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="crm-modal-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="crm-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="crm-modal">
        <header className="crm-drawer-head">
          <div className="min-w-0">
            <h2 className="crm-drawer-title m-0 truncate">{title}</h2>
            {subtitle && <p className="crm-drawer-sub m-0 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="crm-icon-btn"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="crm-modal-body">{children}</div>
      </div>
    </div>
  );
}

interface CrmEmptyStateProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function CrmEmptyState({ icon: Icon, title, description, action }: CrmEmptyStateProps) {
  return (
    <div className="crm-empty">
      <div className="crm-empty-icon" aria-hidden="true">
        <Icon size={28} />
      </div>
      <h3 className="crm-empty-title m-0">{title}</h3>
      <p className="crm-empty-desc m-0">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
