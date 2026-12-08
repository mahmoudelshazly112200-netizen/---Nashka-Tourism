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
      <div className="bg-white rounded-2xl border border-[#DFE5EC] p-6 min-h-[380px] flex flex-col items-center justify-center text-center gap-3">
        <NashkaIcon icon={Eye} size="lg" tone="primary" />
        <p className="text-sm font-bold text-[#1B1C54]">جاري تحميل معاينة المستند الآمنة...</p>
        <p className="text-xs text-[#4B5565]">يتم التحقق من صلاحية الجلسة وتجهيز الملف للمعاينة</p>
      </div>
    );
  }

  if (!preview || !application || !documentItem) {
    return (
      <div className="bg-[#F7F8FB] rounded-2xl border border-dashed border-[#C6CBEB] p-6 min-h-[380px] flex flex-col items-center justify-center text-center gap-2.5">
        <NashkaIcon icon={FileText} size="lg" tone="muted" />
        <p className="text-sm font-bold text-[#1B1C54]">لوحة معاينة المستندات</p>
        <p className="text-xs text-[#4B5565] max-w-xs leading-[1.65]">
          اختر أي مستند من قائمة المراجعة لعرضه هنا مع أدوات التكبير والتدوير والاعتماد الفوري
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

  const isPdf = preview.mimeType === 'application/pdf';

  return (
    <div className="bg-white rounded-2xl border border-[#DFE5EC] shadow-xs overflow-hidden flex flex-col">
      {/* Header & Viewer Controls Toolbar */}
      <div className="px-4 py-3 bg-[#F7F8FB] border-b border-[#DFE5EC] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-[#1B1C54]">{documentItem.labelAr}</h3>
            <DocumentStatusBadge status={documentItem.verificationStatus} />
          </div>
          <p className="text-[11px] text-[#4B5565] font-nums truncate text-right mt-0.5" dir="ltr">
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
                className="w-8 h-8 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] text-[#1B1C54] flex items-center justify-center cursor-pointer"
              >
                <NashkaIcon icon={ZoomOut} size="sm" tone="primary" />
              </button>
              <span className="text-[11px] font-nums font-bold text-[#1B1C54] w-11 text-center">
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
                className="w-8 h-8 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] text-[#1B1C54] flex items-center justify-center cursor-pointer"
              >
                <NashkaIcon icon={ZoomIn} size="sm" tone="primary" />
              </button>
              <button
                type="button"
                onClick={() => setRotationDeg((d) => (d + 90) % 360)}
                aria-label="تدوير 90 درجة"
                title="تدوير 90 درجة"
                className="w-8 h-8 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] text-[#1B1C54] flex items-center justify-center cursor-pointer"
              >
                <NashkaIcon icon={RotateCw} size="sm" tone="primary" />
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
                className="w-8 h-8 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] text-[#1B1C54] flex items-center justify-center cursor-pointer"
              >
                <NashkaIcon icon={Maximize2} size="sm" tone="primary" />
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
                title="السابق"
                className="w-8 h-8 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] disabled:opacity-40 text-[#1B1C54] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
              >
                <NashkaIcon icon={ArrowRight} size="sm" tone="primary" />
              </button>
              <button
                type="button"
                disabled={!hasNextDoc}
                onClick={onNextDoc}
                aria-label="المستند التالي"
                title="التالي"
                className="w-8 h-8 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] disabled:opacity-40 text-[#1B1C54] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
              >
                <NashkaIcon icon={ArrowLeft} size="sm" tone="primary" />
              </button>
            </div>
          )}

          <a
            href={preview.blobUrl}
            download={preview.fileName}
            aria-label="تنزيل نسخة المستند"
            title="تنزيل"
            className="h-8 px-2.5 rounded-lg border border-[#DFE5EC] bg-white hover:bg-[#EDF1F6] text-xs font-bold text-[#1B1C54] inline-flex items-center gap-1"
          >
            <NashkaIcon icon={Download} size="sm" tone="primary" />
            <span className="hidden sm:inline">تنزيل</span>
          </a>

          <button
            type="button"
            onClick={onClosePreview}
            aria-label="إغلاق المعاينة"
            className="w-8 h-8 rounded-lg border border-[#DFE5EC] bg-white text-[#4B5565] hover:text-[#2E2F7F] flex items-center justify-center cursor-pointer"
          >
            <NashkaIcon icon={X} size="sm" tone="inherit" />
          </button>
        </div>
      </div>

      {/* Stage Area */}
      <div className="p-4 bg-[#EDF1F6]/65 border-b border-[#DFE5EC] flex items-center justify-center min-h-[340px] max-h-[540px] overflow-auto">
        {isPdf ? (
          <iframe
            src={preview.blobUrl}
            title={preview.labelAr}
            className="w-full h-[460px] rounded-lg border border-[#DFE5EC] bg-white"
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
                'object-contain rounded-lg border border-[#DFE5EC] bg-white shadow-sm transition-transform duration-150',
                fitToWidth ? 'max-w-full max-h-[460px]' : 'max-w-none max-h-none',
              ].join(' ')}
            />
          </div>
        )}
      </div>

      {/* Replacement Notice */}
      {documentItem.verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED &&
        documentItem.replacementReason && (
          <div className="px-4 py-2.5 bg-[#FEF2F2] border-b border-[#FECACA] text-xs text-[#991B1B] font-semibold flex items-start gap-2">
            <NashkaIcon icon={AlertCircle} size="sm" tone="destructive" className="mt-0.5 shrink-0" />
            <span>سبب طلب الاستبدال المسجل: {documentItem.replacementReason}</span>
          </div>
        )}

      {/* Optional Embedded Decision Controls (used inside ApplicationsTab inline view) */}
      {!hideDecisionControls && (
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
                    سبب طلب الاستبدال
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_REPLACEMENT_REASONS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setReplacementReason(preset)}
                        className="px-2 py-1 rounded-md bg-white border border-[#FECACA] text-[11px] font-bold text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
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
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#FECACA] bg-white text-sm text-[#161616] focus:outline-none focus:border-[#991B1B]"
                  />
                  {localError && <p className="text-xs font-bold text-[#991B1B]">{localError}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="submit"
                      variant="destructive"
                      size="sm"
                      isLoading={isSubmitting}
                    >
                      تأكيد طلب الاستبدال
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowReplaceForm(false)}
                    >
                      إلغاء
                    </Button>
                  </div>
                </form>
              )}
            </>
          ) : (
            <p className="text-xs font-semibold text-[#4B5565]">
              عرض للمعاينة فقط — صلاحية اعتماد أو طلب استبدال المستندات مخصصة لمراجع المستندات
              ومدير العمليات
            </p>
          )}
        </div>
      )}
    </div>
  );
}
