import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Eye,
  FileText,
  Maximize2,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AdminApplicationRecord,
  AdminDocumentItem,
  DocumentVerificationStatus,
} from '../../../types/admin';
import { formatFileSize } from '../../../utils/formatters';
import { DocumentStatusBadge } from '../../../components/ui/StatusBadge';
import { AdminButton, ErrorState, InlineAlert, LoadingState } from '../../../components/admin';

export interface ActiveInlinePreview {
  applicationId: string;
  documentId: string;
  docType: 'passport' | 'personal_photo';
  labelAr: string;
  fileName: string;
  blobUrl: string;
  mimeType: string;
}

interface InlineDocumentViewerProps {
  preview: ActiveInlinePreview | null;
  application: AdminApplicationRecord | null;
  documentItem: AdminDocumentItem | null;
  isLoadingPreview: boolean;
  previewError?: string | null;
  onRetryPreview?: () => void;
  canReviewDocuments: boolean;
  hideDecisionControls?: boolean;
  onPrevDoc?: () => void;
  onNextDoc?: () => void;
  hasPrevDoc?: boolean;
  hasNextDoc?: boolean;
  onClosePreview: () => void;
  onUpdateDocumentStatus: (
    record: AdminApplicationRecord,
    docId: string,
    verificationStatus: DocumentVerificationStatus,
    replacementReason?: string
  ) => Promise<boolean>;
}

const PRESET_REPLACEMENT_REASONS = [
  'صورة غير واضحة',
  'الجواز منتهي أو مقصوص',
  'الخلفية ليست بيضاء',
  'صورة قديمة',
];

export function InlineDocumentViewer({
  preview,
  application,
  documentItem,
  isLoadingPreview,
  previewError = null,
  onRetryPreview,
  canReviewDocuments,
  hideDecisionControls = false,
  onPrevDoc,
  onNextDoc,
  hasPrevDoc = false,
  hasNextDoc = false,
  onClosePreview,
  onUpdateDocumentStatus,
}: InlineDocumentViewerProps) {
  const [showReplaceForm, setShowReplaceForm] = useState(false);
  const [replacementReason, setReplacementReason] = useState('');
  const [localError, setLocalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [fitToWidth, setFitToWidth] = useState(true);

  useEffect(() => {
    setShowReplaceForm(false);
    setReplacementReason(documentItem?.replacementReason || '');
    setLocalError('');
    setZoomPercent(100);
    setRotationDeg(0);
    setFitToWidth(true);
  }, [preview?.documentId, application?.id, documentItem?.replacementReason]);

  if (isLoadingPreview) {
    return (
      <div className="admin-card p-6 min-h-[420px] flex flex-col items-center justify-center">
        <LoadingState label="جاري تحميل معاينة المستند الآمنة..." rows={3} />
      </div>
    );
  }

  if (previewError) {
    return (
      <div className="admin-card p-6 min-h-[420px] flex items-center justify-center">
        <ErrorState
          title="تعذر تحميل معاينة المستند"
          message={previewError}
          onRetry={onRetryPreview}
        />
      </div>
    );
  }

  if (!preview || !application || !documentItem) {
    return (
      <div className="admin-card p-6 min-h-[420px] flex flex-col items-center justify-center text-center gap-2.5 bg-[var(--admin-surface-muted)]">
        <Eye size={28} className="text-[var(--admin-text-secondary)]" aria-hidden="true" />
        <p className="text-[14px] font-bold text-[var(--admin-primary-dark)]">
          لوحة معاينة المستندات
        </p>
        <p className="text-[13px] text-[var(--admin-text-secondary)] max-w-xs leading-relaxed">
          اختر أي مستند من قائمة المراجعة لعرضه هنا مع أدوات التكبير والتدوير والاعتماد.
        </p>
      </div>
    );
  }

  const handleApprove = async () => {
    if (!preview || previewError) return;
    setLocalError('');
    setIsSubmitting(true);
    try {
      await onUpdateDocumentStatus(
        application,
        documentItem.id,
        DocumentVerificationStatus.APPROVED
      );
      setShowReplaceForm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReplace = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReason = replacementReason.trim();
    if (cleanReason.length < 4) {
      setLocalError('يرجى كتابة سبب واضح لطلب استبدال المستند (4 أحرف على الأقل)');
      return;
    }
    setLocalError('');
    setIsSubmitting(true);
    try {
      const ok = await onUpdateDocumentStatus(
        application,
        documentItem.id,
        DocumentVerificationStatus.REPLACEMENT_REQUIRED,
        cleanReason
      );
      if (ok) {
        setShowReplaceForm(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isPdf = preview.mimeType === 'application/pdf';

  return (
    <div className="admin-card overflow-hidden flex flex-col">
      {/* Header & Viewer Controls Toolbar */}
      <div className="px-4 py-3 bg-[var(--admin-surface-muted)] border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <FileText size={16} className="text-[var(--admin-primary)] shrink-0" aria-hidden="true" />
            <h3 className="text-[14px] font-bold text-[var(--admin-primary-dark)]">
              {documentItem.labelAr}
            </h3>
            <DocumentStatusBadge status={documentItem.verificationStatus} />
          </div>
          <p className="text-[12px] text-[var(--admin-text-secondary)] font-nums truncate text-right mt-0.5" dir="ltr">
            {documentItem.fileName} ({formatFileSize(documentItem.fileSizeBytes)})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {!isPdf && (
            <>
              <button
                type="button"
                onClick={() => {
                  setFitToWidth(false);
                  setZoomPercent((z) => Math.max(50, z - 25));
                }}
                aria-label="تصغير"
                title="تصغير"
                className="w-8 h-8 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-subtle)] text-[var(--admin-primary-dark)] flex items-center justify-center cursor-pointer"
              >
                <ZoomOut size={16} aria-hidden="true" />
              </button>
              <span className="text-[12px] font-nums font-bold text-[var(--admin-primary-dark)] w-12 text-center">
                {fitToWidth ? 'ملاءمة' : `${zoomPercent}%`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setFitToWidth(false);
                  setZoomPercent((z) => Math.min(250, z + 25));
                }}
                aria-label="تكبير"
                title="تكبير"
                className="w-8 h-8 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-subtle)] text-[var(--admin-primary-dark)] flex items-center justify-center cursor-pointer"
              >
                <ZoomIn size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setRotationDeg((d) => (d + 90) % 360)}
                aria-label="تدوير 90 درجة"
                title="تدوير 90 درجة"
                className="w-8 h-8 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-subtle)] text-[var(--admin-primary-dark)] flex items-center justify-center cursor-pointer"
              >
                <RotateCw size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFitToWidth(true);
                  setZoomPercent(100);
                  setRotationDeg(0);
                }}
                aria-label="ملاءمة للعرض"
                title="ملاءمة للعرض"
                className="w-8 h-8 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-subtle)] text-[var(--admin-primary-dark)] flex items-center justify-center cursor-pointer"
              >
                <Maximize2 size={16} aria-hidden="true" />
              </button>
            </>
          )}

          {(onPrevDoc || onNextDoc) && (
            <div className="inline-flex items-center gap-1 mx-1">
              <button
                type="button"
                disabled={!hasPrevDoc}
                onClick={onPrevDoc}
                aria-label="المستند السابق"
                title="المستند السابق"
                className="w-8 h-8 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-subtle)] disabled:opacity-40 text-[var(--admin-primary-dark)] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={!hasNextDoc}
                onClick={onNextDoc}
                aria-label="المستند التالي"
                title="المستند التالي"
                className="w-8 h-8 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-subtle)] disabled:opacity-40 text-[var(--admin-primary-dark)] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft size={16} aria-hidden="true" />
              </button>
            </div>
          )}

          <a
            href={preview.blobUrl}
            download={preview.fileName}
            aria-label="تنزيل نسخة المستند"
            title="تنزيل"
            className="h-8 px-2.5 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-subtle)] text-[12px] font-semibold text-[var(--admin-primary-dark)] inline-flex items-center gap-1"
          >
            <Download size={15} aria-hidden="true" />
            <span className="hidden sm:inline">تنزيل</span>
          </a>

          <button
            type="button"
            onClick={onClosePreview}
            aria-label="إغلاق المعاينة"
            title="إغلاق"
            className="w-8 h-8 rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-primary)] flex items-center justify-center cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Stage Area */}
      <div className="p-4 bg-[var(--admin-surface-subtle)] border-b border-[var(--admin-border)] flex items-center justify-center min-h-[380px] max-h-[560px] overflow-auto">
        {isPdf ? (
          <iframe
            src={preview.blobUrl}
            title={preview.labelAr}
            className="w-full h-[480px] rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)]"
          />
        ) : (
          <div className="flex items-center justify-center p-2">
            <img
              src={preview.blobUrl}
              alt={preview.labelAr}
              style={{
                transform: `rotate(${rotationDeg}deg) scale(${fitToWidth ? 1 : zoomPercent / 100})`,
                transformOrigin: 'center center',
              }}
              className={[
                'object-contain rounded-[var(--admin-radius-btn)] border border-[var(--admin-border)] bg-[var(--admin-surface)] admin-transition',
                fitToWidth ? 'max-w-full max-h-[480px]' : 'max-w-none max-h-none',
              ].join(' ')}
            />
          </div>
        )}
      </div>

      {/* Saved Replacement Reason Banner */}
      {documentItem.verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED &&
        documentItem.replacementReason && (
          <div className="p-3 border-b border-[var(--admin-border)]">
            <InlineAlert
              type="error"
              title="سبب طلب الاستبدال المسجل"
              message={documentItem.replacementReason}
            />
          </div>
        )}

      {/* Optional Embedded Decision Controls (used inside ApplicationsTab inline view) */}
      {!hideDecisionControls && (
        <div className="p-4 space-y-3 bg-[var(--admin-surface)]">
          {canReviewDocuments ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <AdminButton
                  variant="primary"
                  size="md"
                  fullWidth
                  leadingIcon={Check}
                  loading={isSubmitting}
                  disabled={!preview || Boolean(previewError)}
                  onClick={() => void handleApprove()}
                >
                  اعتماد المستند
                </AdminButton>
                <AdminButton
                  variant="danger"
                  size="md"
                  fullWidth
                  disabled={isSubmitting}
                  onClick={() => {
                    setLocalError('');
                    setShowReplaceForm((prev) => !prev);
                  }}
                >
                  طلب استبدال
                </AdminButton>
              </div>

              {showReplaceForm && (
                <form
                  onSubmit={(e) => void handleConfirmReplace(e)}
                  className="p-3.5 rounded-[var(--admin-radius-card)] bg-[var(--admin-danger-bg)] border border-[var(--admin-danger-border)] space-y-2.5"
                >
                  <label
                    htmlFor={`inline-replace-reason-${documentItem.id}`}
                    className="block text-[12px] font-bold text-[var(--admin-danger)]"
                  >
                    سبب طلب الاستبدال
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_REPLACEMENT_REASONS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setReplacementReason(preset)}
                        className="px-2 py-1 rounded-[var(--admin-radius-btn)] bg-[var(--admin-surface)] border border-[var(--admin-danger-border)] text-[12px] font-semibold text-[var(--admin-danger)] cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    id={`inline-replace-reason-${documentItem.id}`}
                    type="text"
                    value={replacementReason}
                    onChange={(e) => setReplacementReason(e.target.value)}
                    maxLength={300}
                    placeholder="اكتب السبب الواضح لإبلاغ العميل..."
                    className="admin-field w-full h-10 px-3 text-[13px]"
                  />
                  {localError && (
                    <p className="text-[12px] font-semibold text-[var(--admin-danger)] flex items-center gap-1">
                      <AlertCircle size={14} aria-hidden="true" />
                      <span>{localError}</span>
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <AdminButton type="submit" variant="danger" size="sm" loading={isSubmitting}>
                      تأكيد طلب الاستبدال
                    </AdminButton>
                    <AdminButton
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowReplaceForm(false)}
                    >
                      إلغاء
                    </AdminButton>
                  </div>
                </form>
              )}
            </>
          ) : (
            <p className="text-[12px] font-semibold text-[var(--admin-text-secondary)]">
              عرض للمعاينة فقط — صلاحية اعتماد أو طلب استبدال المستندات مخصصة لمراجع المستندات
              ومدير العمليات.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
