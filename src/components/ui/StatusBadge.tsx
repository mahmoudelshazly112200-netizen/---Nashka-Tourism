import React from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileSearch,
  PhoneCall,
  PhoneOff,
  Send,
  XCircle,
} from 'lucide-react';
import { ApplicationRecordStatus, DocumentVerificationStatus } from '../../types/admin';
import { getApplicationStatusLabel, getDocumentStatusLabel } from '../../utils/formatters';

interface ApplicationStatusBadgeProps {
  status: ApplicationRecordStatus;
}

export function ApplicationStatusBadge({ status }: ApplicationStatusBadgeProps) {
  const config: Record<
    ApplicationRecordStatus,
    { colorClass: string; Icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }
  > = {
    [ApplicationRecordStatus.NEW_SUBMISSION]: {
      colorClass: 'text-[var(--color-primary)] bg-[var(--royal-50)] border-[var(--color-secondary)]',
      Icon: Clock,
    },
    [ApplicationRecordStatus.DOCUMENTS_UNDER_REVIEW]: {
      colorClass: 'text-[var(--color-gold-accessible)] bg-[var(--color-gold-soft)] border-[var(--color-gold-border)]',
      Icon: FileSearch,
    },
    [ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED]: {
      colorClass: 'text-[var(--color-warning-text)] bg-[var(--color-warning-bg)] border-[var(--color-warning-border)]',
      Icon: AlertCircle,
    },
    [ApplicationRecordStatus.CUSTOMER_NO_ANSWER]: {
      colorClass: 'text-[var(--color-warning-text)] bg-[var(--color-warning-bg)] border-[var(--color-warning-border)]',
      Icon: PhoneOff,
    },
    [ApplicationRecordStatus.CUSTOMER_POSTPONED]: {
      colorClass: 'text-[var(--color-gold-accessible)] bg-[var(--color-gold-soft)] border-[var(--color-gold-border)]',
      Icon: CalendarClock,
    },
    [ApplicationRecordStatus.CONTACT_REQUESTED]: {
      colorClass: 'text-[var(--color-primary)] bg-[var(--color-sky-surface)] border-[var(--royal-200)]',
      Icon: PhoneCall,
    },
    [ApplicationRecordStatus.READY_FOR_PROCESSING]: {
      colorClass: 'text-[var(--color-primary)] bg-[var(--color-sky-surface)] border-[var(--royal-200)]',
      Icon: Send,
    },
    [ApplicationRecordStatus.VISA_ISSUED]: {
      colorClass: 'text-[var(--color-success-text)] bg-[var(--color-success-bg)] border-[var(--color-success-border)]',
      Icon: CheckCircle2,
    },
    [ApplicationRecordStatus.REJECTED]: {
      colorClass: 'text-[var(--color-error-text)] bg-[var(--color-error-bg)] border-[var(--color-error-border)]',
      Icon: XCircle,
    },
  };

  const { colorClass, Icon } = config[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--comp-badge-radius)] border text-[length:var(--comp-badge-min-text)] leading-[var(--line-height-badge)] font-bold whitespace-nowrap ${colorClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
      <span>{getApplicationStatusLabel(status)}</span>
    </span>
  );
}

interface DocumentStatusBadgeProps {
  status: DocumentVerificationStatus;
}

export function DocumentStatusBadge({ status }: DocumentStatusBadgeProps) {
  const config: Record<
    DocumentVerificationStatus,
    { colorClass: string; Icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }
  > = {
    [DocumentVerificationStatus.PENDING]: {
      colorClass: 'text-[var(--color-primary)] bg-[var(--royal-50)] border-[var(--color-secondary)]',
      Icon: Clock,
    },
    [DocumentVerificationStatus.APPROVED]: {
      colorClass: 'text-[var(--color-success-text)] bg-[var(--color-success-bg)] border-[var(--color-success-border)]',
      Icon: CheckCircle2,
    },
    [DocumentVerificationStatus.REPLACEMENT_REQUIRED]: {
      colorClass: 'text-[var(--color-error-text)] bg-[var(--color-error-bg)] border-[var(--color-error-border)]',
      Icon: AlertCircle,
    },
  };

  const { colorClass, Icon } = config[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--comp-badge-radius)] border text-[length:var(--comp-badge-min-text)] leading-[var(--line-height-badge)] font-bold whitespace-nowrap ${colorClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
      <span>{getDocumentStatusLabel(status)}</span>
    </span>
  );
}
