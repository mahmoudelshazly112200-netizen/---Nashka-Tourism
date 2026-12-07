import React, { useMemo, useState } from 'react';
import { Check, Eye, FileText, Search } from 'lucide-react';
import {
  AdminApplicationRecord,
  DocumentVerificationStatus,
} from '../../../types/admin';
import { formatFileSize } from '../../../utils/formatters';
import { DocumentStatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { NashkaIcon } from '../../../components/ui/NashkaIcon';
import { ActiveInlinePreview, InlineDocumentViewer } from './InlineDocumentViewer';

interface DocumentsReviewTabProps {
  records: AdminApplicationRecord[];
  canReviewDocuments: boolean;
  inlinePreview: ActiveInlinePreview | null;
  isOpeningDocKey: string | null;
  onOpenDocumentPreview: (
    appId: string,
    documentId: string,
    docType: 'passport' | 'personal_photo',
    storedFileName: string | undefined,
    labelAr: string,
    fileName: string
  ) => Promise<void>;
  onCloseDocumentPreview: () => void;
  onDocumentReviewUpdate: (
    record: AdminApplicationRecord,
    docId: string,
    verificationStatus: DocumentVerificationStatus,
    replacementReason?: string
  ) => Promise<boolean>;
}

type DocFilterStatus = 'pending' | 'all' | 'approved' | 'replacement_required';

const DOC_FILTER_TABS: { value: DocFilterStatus; label: string }[] = [
  { value: 'pending', label: 'بانتظار الفحص' },
  { value: 'all', label: 'جميع المستندات' },
  { value: 'approved', label: 'معتمد' },
  { value: 'replacement_required', label: 'يلزم الاستبدال' },
];

export function DocumentsReviewTab({
  records,
  canReviewDocuments,
  inlinePreview,
  isOpeningDocKey,
  onOpenDocumentPreview,
  onCloseDocumentPreview,
  onDocumentReviewUpdate,
}: DocumentsReviewTabProps) {
  const [docStatusFilter, setDocStatusFilter] = useState<DocFilterStatus>('pending');
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [replacePromptDocId, setReplacePromptDocId] = useState<string | null>(null);
  const [replacePromptReason, setReplacePromptReason] = useState('');
  const [replacePromptError, setReplacePromptError] = useState('');
  const [isUpdatingDocId, setIsUpdatingDocId] = useState<string | null>(null);

  const filteredApplicationsWithDocs = useMemo(() => {
    const q = docSearchQuery.trim().toLowerCase();
    return records
      .filter((app) => {
        if (!q) return true;
        return (
          app.referenceId.toLowerCase().includes(q) ||
          app.fullName.toLowerCase().includes(q)
        );
      })
      .map((app) => {
        const matchingDocs = app.documents.filter((d) =>
          docStatusFilter === 'all' ? true : d.verificationStatus === docStatusFilter
        );
        return { app, matchingDocs };
      })
      .filter((item) => item.matchingDocs.length > 0);
  }, [records, docSearchQuery, docStatusFilter]);

  const previewApplication = useMemo(
    () =>
      inlinePreview
        ? records.find((r) => r.id === inlinePreview.applicationId) || null
        : null,
    [records, inlinePreview]
  );

  const previewDocumentItem = useMemo(() => {
    if (!previewApplication || !inlinePreview) return null;
    return (
      previewApplication.documents.find((d) => d.id === inlinePreview.documentId) || null
    );
  }, [previewApplication, inlinePreview]);

  const handleQuickApprove = async (app: AdminApplicationRecord, docId: string) => {
    setIsUpdatingDocId(docId);
    try {
      await onDocumentReviewUpdate(app, docId, DocumentVerificationStatus.APPROVED);
      if (replacePromptDocId === docId) {
        setReplacePromptDocId(null);
        setReplacePromptReason('');
      }
    } finally {
      setIsUpdatingDocId(null);
    }
  };

  const handleQuickReplaceSubmit = async (
    e: React.FormEvent,
    app: AdminApplicationRecord,
    docId: string
  ) => {
    e.preventDefault();
    const cleanReason = replacePromptReason.trim();
    if (cleanReason.length < 4) {
      setReplacePromptError('يرجى إدخال سبب طلب الاستبدال (4 أحرف على الأقل)');
      return;
    }
    setReplacePromptError('');
    setIsUpdatingDocId(docId);
    try {
      const ok = await onDocumentReviewUpdate(
        app,
        docId,
        DocumentVerificationStatus.REPLACEMENT_REQUIRED,
        cleanReason
      );
      if (ok) {
        setReplacePromptDocId(null);
        setReplacePromptReason('');
      }
    } finally {
      setIsUpdatingDocId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Filter Controls */}
      <div className="bg-white rounded-2xl border border-[#E8EDF4] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#0B0B0D]">
              قائمة المستندات بانتظار الفحص
            </h1>
            <p className="text-xs sm:text-sm text-[#5A657D] mt-0.5">
              عاين جواز السفر والصورة الشخصية واعتمدها أو اطلب الاستبدال في نفس الشاشة دون تغيير
              حالة الطلب تلقائياً
            </p>
          </div>

          <div className="relative">
            <NashkaIcon
              icon={Search}
              size="sm"
              tone="muted"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={docSearchQuery}
              onChange={(e) => setDocSearchQuery(e.target.value)}
              placeholder="ابحث برقم الطلب أو اسم العميل..."
              aria-label="البحث في المستندات برقم الطلب أو اسم العميل"
              className="w-full sm:w-72 min-h-[44px] pr-10 pl-3.5 py-2 rounded-xl border border-[#E8EDF4] text-base sm:text-sm text-[#0B0B0D] focus:outline-none focus:border-[#161A8D]"
            />
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {DOC_FILTER_TABS.map((tab) => {
            const isActive = docStatusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setDocStatusFilter(tab.value)}
                className={[
                  'min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer',
                  isActive
                    ? 'bg-[#161A8D] text-white border-[#161A8D]'
                    : 'bg-[#F4F8FC] text-[#334155] border-[#E8EDF4] hover:border-[#161A8D]/40',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Split Workspace on Desktop / Stacked Inline on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Inline Preview & Decision Column (Appears First on Mobile when active so user immediately sees preview + decision) */}
        <div className="lg:col-span-5 lg:order-2 lg:sticky lg:top-20">
          <InlineDocumentViewer
            preview={inlinePreview}
            application={previewApplication}
            documentItem={previewDocumentItem}
            isLoadingPreview={Boolean(isOpeningDocKey)}
            canReviewDocuments={canReviewDocuments}
            onClosePreview={onCloseDocumentPreview}
            onUpdateDocumentStatus={onDocumentReviewUpdate}
          />
        </div>

        {/* Document Review Queue */}
        <div className="lg:col-span-7 lg:order-1 space-y-4">
          {filteredApplicationsWithDocs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E8EDF4] p-8 text-center text-sm text-[#5A657D]">
              لا توجد مستندات مطابقة للتصفية المحددة حالياً
            </div>
          ) : (
            filteredApplicationsWithDocs.map(({ app, matchingDocs }) => (
              <div
                key={app.id}
                className="bg-white rounded-2xl border border-[#E8EDF4] p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EDF4] pb-3">
                  <span className="font-bold text-[#0B0B0D] text-base">{app.fullName}</span>
                  <span
                    className="text-xs font-bold text-[#8B6918] font-nums tabular-nums"
                    dir="ltr"
                  >
                    {app.referenceId}
                  </span>
                </div>

                <div className="space-y-3">
                  {matchingDocs.map((docItem) => {
                    const docKey = `${app.id}-${docItem.type}`;
                    const isOpening = isOpeningDocKey === docKey;
                    const isPreviewingThisDoc =
                      inlinePreview?.applicationId === app.id &&
                      inlinePreview?.documentId === docItem.id;
                    const isPromptOpen = replacePromptDocId === docItem.id;

                    return (
                      <div
                        key={docItem.id}
                        className={[
                          'p-4 rounded-xl border space-y-3 transition-colors',
                          isPreviewingThisDoc
                            ? 'bg-[#EFF4FF]/60 border-[#161A8D]'
                            : 'bg-[#F4F8FC] border-[#E8EDF4]',
                        ].join(' ')}
                      >
                        {/* Document Type + Status Prioritized Above Filename */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <NashkaIcon
                              icon={FileText}
                              size="md"
                              tone="primary"
                              className="mt-0.5 shrink-0"
                            />
                            <div className="min-w-0 space-y-0.5">
                              <p className="text-sm sm:text-base font-bold text-[#0B0B0D]">
                                {docItem.labelAr}
                              </p>
                              <p
                                className="text-[12px] text-[#5A657D] font-nums truncate text-right"
                                dir="ltr"
                              >
                                {docItem.fileName} · {formatFileSize(docItem.fileSizeBytes)}
                              </p>
                            </div>
                          </div>
                          <DocumentStatusBadge status={docItem.verificationStatus} />
                        </div>

                        {docItem.verificationStatus ===
                          DocumentVerificationStatus.REPLACEMENT_REQUIRED &&
                          docItem.replacementReason && (
                            <p className="text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                              سبب الاستبدال: {docItem.replacementReason}
                            </p>
                          )}

                        {/* Actions: Preview First, Full-Width >= 44px on Mobile */}
                        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 pt-2 border-t border-[#E8EDF4]">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            leadingIcon={Eye}
                            isLoading={isOpening}
                            onClick={() =>
                              void onOpenDocumentPreview(
                                app.id,
                                docItem.id,
                                docItem.type,
                                docItem.storedFileName,
                                docItem.labelAr,
                                docItem.fileName
                              )
                            }
                            className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px]"
                          >
                            <span>{isOpening ? 'جاري التحميل...' : 'معاينة المستند'}</span>
                          </Button>

                          {canReviewDocuments && (
                            <>
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                leadingIcon={Check}
                                isLoading={isUpdatingDocId === docItem.id}
                                onClick={() => void handleQuickApprove(app, docItem.id)}
                                className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px]"
                              >
                                اعتماد المستند
                              </Button>

                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={isUpdatingDocId === docItem.id}
                                onClick={() => {
                                  setReplacePromptError('');
                                  setReplacePromptReason(docItem.replacementReason || '');
                                  setReplacePromptDocId(isPromptOpen ? null : docItem.id);
                                }}
                                className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px]"
                              >
                                طلب استبدال
                              </Button>
                            </>
                          )}
                        </div>

                        {isPromptOpen && canReviewDocuments && (
                          <form
                            onSubmit={(e) => void handleQuickReplaceSubmit(e, app, docItem.id)}
                            className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2.5"
                          >
                            <label
                              htmlFor={`queue-replace-reason-${docItem.id}`}
                              className="block text-xs font-bold text-[#991B1B]"
                            >
                              سبب طلب الاستبدال
                            </label>
                            <input
                              id={`queue-replace-reason-${docItem.id}`}
                              type="text"
                              value={replacePromptReason}
                              onChange={(e) => setReplacePromptReason(e.target.value)}
                              maxLength={300}
                              placeholder="أوضح السبب المطلوب لتوجيه العميل..."
                              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#FECACA] bg-white text-sm text-[#0B0B0D] focus:outline-none focus:border-[#991B1B]"
                            />
                            {replacePromptError && (
                              <p className="text-xs font-bold text-[#991B1B]">
                                {replacePromptError}
                              </p>
                            )}
                            <div className="flex flex-col sm:flex-row gap-2">
                              <Button
                                type="submit"
                                variant="destructive"
                                size="sm"
                                isLoading={isUpdatingDocId === docItem.id}
                                className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px]"
                              >
                                تأكيد طلب الاستبدال
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setReplacePromptDocId(null)}
                                className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px]"
                              >
                                إلغاء
                              </Button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
