import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Download, Eye, FileText, X } from 'lucide-react';
import {
  AdminApplicationRecord,
  AdminDocumentItem,
  DocumentVerificationStatus,
} from '../../../types/admin';
import { formatFileSize } from '../../../utils/formatters';
import { DocumentStatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { NashkaIcon } from '../../../components/ui/NashkaIcon';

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
  canReviewDocuments: boolean;
  onClosePreview: () => void;
  onUpdateDocumentStatus: (
    record: AdminApplicationRecord,
    docId: string,
    verificationStatus: DocumentVerificationStatus,
    replacementReason?: string
  ) => Promise<boolean>;
}

export function InlineDocumentViewer({
  preview,
  application,
  documentItem,
  isLoadingPreview,
  canReviewDocuments,
  onClosePreview,
  onUpdateDocumentStatus,
}: InlineDocumentViewerProps) {
  const [showReplaceForm, setShowReplaceForm] = useState(false);
  const [replacementReason, setReplacementReason] = useState('');
  const [localError, setLocalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setShowReplaceForm(false);
    setReplacementReason(documentItem?.replacementReason || '');
    setLocalError('');
  }, [preview?.documentId, application?.id, documentItem?.replacementReason]);

  if (isLoadingPreview) {
    return (
      <div className="bg-white rounded-2xl border border-[#E8EDF4] p-6 min-h-[320px] flex flex-col items-center justify-center text-center gap-3">
        <NashkaIcon icon={Eye} size="lg" tone="primary" />
        <p className="text-sm font-bold text-[#0B0B0D]">جاري تحميل معاينة المستند الآمنة...</p>
        <p className="text-xs text-[#5A657D]">يتم التحقق من صلاحية الجلسة وفك تشفير الملف</p>
      </div>
    );
  }

  if (!preview || !application || !documentItem) {
    return (
      <div className="bg-[#F4F8FC] rounded-2xl border border-dashed border-[#C5E5FF] p-6 min-h-[280px] flex flex-col items-center justify-center text-center gap-2.5">
        <NashkaIcon icon={FileText} size="lg" tone="muted" />
        <p className="text-sm font-bold text-[#0B0B0D]">لوحة المعاينة والاعتماد المباشر</p>
        <p className="text-xs text-[#5A657D] max-w-xs leading-[1.65]">
          اختر «معاينة المستند» من القائمة لعرض الملف هنا مع إمكانية الاعتماد أو طلب الاستبدال
          في نفس الشاشة
        </p>
      </div>
    );
  }

  const handleApprove = async () => {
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

  return (
    <div className="bg-white rounded-2xl border border-[#161A8D]/25 shadow-sm overflow-hidden flex flex-col">
      {/* Viewer Header */}
      <div className="px-4 py-3.5 bg-[#F4F8FC] border-b border-[#E8EDF4] flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold text-[#0B0B0D]">
              {documentItem.labelAr}
            </h3>
            <DocumentStatusBadge status={documentItem.verificationStatus} />
          </div>
          <p className="text-xs font-bold text-[#161A8D]">
            {application.fullName}{' '}
            <span className="font-nums tabular-nums text-[#8B6918] mx-1" dir="ltr">
              ({application.referenceId})
            </span>
          </p>
          <p className="text-[12px] text-[#5A657D] font-nums truncate text-right" dir="ltr">
            {documentItem.fileName} ({formatFileSize(documentItem.fileSizeBytes)})
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            href={preview.blobUrl}
            download={preview.fileName}
            variant="outline"
            size="sm"
            leadingIcon={Download}
            aria-label="تنزيل نسخة المستند"
            className="min-h-[40px]"
          >
            <span className="hidden sm:inline">تنزيل</span>
          </Button>
          <button
            type="button"
            onClick={onClosePreview}
            aria-label="إغلاق المعاينة"
            className="w-10 h-10 rounded-[var(--radius-btn)] border border-[#E8EDF4] bg-white text-[#5A657D] hover:text-[#161A8D] flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161A8D]"
          >
            <NashkaIcon icon={X} size="sm" tone="inherit" />
          </button>
        </div>
      </div>

      {/* Inline File Preview Area */}
      <div className="p-4 bg-[#F8FAFD] border-b border-[#E8EDF4] flex items-center justify-center min-h-[260px] max-h-[420px] overflow-auto">
        {preview.mimeType === 'application/pdf' ? (
          <iframe
            src={preview.blobUrl}
            title={preview.labelAr}
            className="w-full h-[360px] rounded-lg border border-[#E8EDF4] bg-white"
          />
        ) : (
          <img
            src={preview.blobUrl}
            alt={preview.labelAr}
            className="max-w-full max-h-[380px] object-contain rounded-lg border border-[#E8EDF4] bg-white"
          />
        )}
      </div>

      {/* Existing Replacement Reason Notice */}
      {documentItem.verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED &&
        documentItem.replacementReason && (
          <div className="px-4 py-2.5 bg-[#FDECEE] border-b border-[#DC3545]/25 text-xs text-[#991B1B] font-semibold flex items-start gap-2">
            <NashkaIcon icon={AlertCircle} size="sm" tone="destructive" className="mt-0.5 shrink-0" />
            <span>سبب طلب الاستبدال المسجل: {documentItem.replacementReason}</span>
          </div>
        )}

      {/* Decision Controls directly beside preview */}
      <div className="p-4 space-y-3 bg-white">
        {canReviewDocuments ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="primary"
                size="md"
                fullWidth
                leadingIcon={Check}
                isLoading={isSubmitting}
                onClick={() => void handleApprove()}
                className="min-h-[44px]"
              >
                <span>اعتماد المستند</span>
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="md"
                fullWidth
                disabled={isSubmitting}
                onClick={() => {
                  setLocalError('');
                  setShowReplaceForm((prev) => !prev);
                }}
                className="min-h-[44px]"
              >
                <span>طلب استبدال</span>
              </Button>
            </div>

            {showReplaceForm && (
              <form
                onSubmit={(e) => void handleConfirmReplace(e)}
                className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2.5"
              >
                <label
                  htmlFor={`inline-replace-reason-${documentItem.id}`}
                  className="block text-xs font-bold text-[#991B1B]"
                >
                  سبب طلب الاستبدال (يظهر للعميل في صفحة المتابعة)
                </label>
                <input
                  id={`inline-replace-reason-${documentItem.id}`}
                  type="text"
                  value={replacementReason}
                  onChange={(e) => setReplacementReason(e.target.value)}
                  maxLength={300}
                  placeholder="مثال: الصورة غير واضحة أو الخلفية غير بيضاء"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#FECACA] bg-white text-sm text-[#0B0B0D] focus:outline-none focus:border-[#991B1B]"
                />
                {localError && <p className="text-xs font-bold text-[#991B1B]">{localError}</p>}
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="submit"
                    variant="destructive"
                    size="sm"
                    isLoading={isSubmitting}
                    className="min-h-[44px] sm:min-h-[38px]"
                  >
                    تأكيد طلب الاستبدال
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowReplaceForm(false)}
                    className="min-h-[44px] sm:min-h-[38px]"
                  >
                    إلغاء
                  </Button>
                </div>
              </form>
            )}
          </>
        ) : (
          <p className="text-xs font-semibold text-[#5A657D]">
            عرض للمعاينة فقط — صلاحية اعتماد أو طلب استبدال المستندات مخصصة لمراجع المستندات
            ومدير العمليات
          </p>
        )}
      </div>
    </div>
  );
}
