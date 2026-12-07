import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  MessageCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  AdminApplicationRecord,
  ApplicationRecordStatus,
  DocumentVerificationStatus,
} from '../../../types/admin';
import {
  formatApplicantsLabel,
  formatEgpAmount,
  formatFileSize,
  getApplicationStatusLabel,
  getBankStatementStatusLabel,
} from '../../../utils/formatters';
import { buildCustomerWhatsappHref, getSiteOrigin, normalizeWhatsappDigits } from '../../../constants/brand';
import { ApplicationStatusBadge, DocumentStatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { NashkaIcon, NashkaIconBox } from '../../../components/ui/NashkaIcon';
import { ActiveInlinePreview, InlineDocumentViewer } from './InlineDocumentViewer';

export interface ActiveCustomerFilter {
  fullName: string;
  phoneNumber: string;
}

interface ApplicationsTabProps {
  records: AdminApplicationRecord[];
  filteredApplications: AdminApplicationRecord[];
  pendingReviewCount: number;
  isLoading: boolean;
  searchQuery: string;
  statusFilter: 'all' | ApplicationRecordStatus;
  customerFilter: ActiveCustomerFilter | null;
  selectedApplication: AdminApplicationRecord | null;
  canUpdateApplicationStatus: boolean;
  canReviewDocuments: boolean;
  canRetryWhatsappConfirmation: boolean;
  canExportCsv: boolean;
  isSuperAdmin: boolean;
  inlinePreview: ActiveInlinePreview | null;
  isOpeningDocKey: string | null;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (next: 'all' | ApplicationRecordStatus) => void;
  onClearCustomerFilter: () => void;
  onSelectApplication: (appId: string | null) => void;
  onExportCsv: () => void;
  onStatusUpdate: (
    record: AdminApplicationRecord,
    nextStatus: ApplicationRecordStatus,
    note?: string
  ) => Promise<boolean>;
  onRetryWhatsappConfirmation: (record: AdminApplicationRecord) => Promise<boolean>;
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

const STATUS_FILTER_OPTIONS: { value: 'all' | ApplicationRecordStatus; label: string }[] = [
  { value: 'all', label: 'جميع الحالات' },
  { value: ApplicationRecordStatus.NEW_SUBMISSION, label: 'طلب جديد' },
  { value: ApplicationRecordStatus.DOCUMENTS_UNDER_REVIEW, label: 'قيد مراجعة المستندات' },
  { value: ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED, label: 'مطلوب استكمال بيانات' },
  { value: ApplicationRecordStatus.READY_FOR_PROCESSING, label: 'جاهز للتنفيذ' },
  { value: ApplicationRecordStatus.VISA_ISSUED, label: 'صدرت التأشيرة' },
  { value: ApplicationRecordStatus.REJECTED, label: 'مرفوض / مغلق' },
];

function buildAdminStatusWhatsappHref(app: AdminApplicationRecord): string {
  const origin = getSiteOrigin();
  const trackLink = `${origin}/track?ref=${encodeURIComponent(app.referenceId)}&phone=${encodeURIComponent(app.phoneNumber)}`;
  const statusAr = getApplicationStatusLabel(app.status);
  const message = [
    `مرحباً ${app.fullName}، معك فريق شركة نشكا للسياحة`,
    `تحديث حالة طلب التأشيرة السياحية السعودية رقم (${app.referenceId}):`,
    `- الحالة الحالية للطلب: ${statusAr}`,
    `- رابط المتابعة المباشر: ${trackLink}`,
  ].join('\n');
  return buildCustomerWhatsappHref(app.phoneNumber, message);
}

export function ApplicationsTab({
  records,
  filteredApplications,
  pendingReviewCount,
  isLoading,
  searchQuery,
  statusFilter,
  customerFilter,
  selectedApplication,
  canUpdateApplicationStatus,
  canReviewDocuments,
  canRetryWhatsappConfirmation,
  canExportCsv,
  isSuperAdmin,
  inlinePreview,
  isOpeningDocKey,
  onSearchChange,
  onStatusFilterChange,
  onClearCustomerFilter,
  onSelectApplication,
  onExportCsv,
  onStatusUpdate,
  onRetryWhatsappConfirmation,
  onOpenDocumentPreview,
  onCloseDocumentPreview,
  onDocumentReviewUpdate,
}: ApplicationsTabProps) {
  const [draftStatus, setDraftStatus] = useState<ApplicationRecordStatus>(
    selectedApplication?.status || ApplicationRecordStatus.NEW_SUBMISSION
  );
  const [statusNote, setStatusNote] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isRetryingWhatsapp, setIsRetryingWhatsapp] = useState(false);

  // Per-doc replacement prompt inside unified detail view
  const [replacePromptDocId, setReplacePromptDocId] = useState<string | null>(null);
  const [replacePromptReason, setReplacePromptReason] = useState('');
  const [replacePromptError, setReplacePromptError] = useState('');
  const [isUpdatingDocId, setIsUpdatingDocId] = useState<string | null>(null);

  useEffect(() => {
    if (selectedApplication) {
      setDraftStatus(selectedApplication.status);
      setStatusNote('');
      setReplacePromptDocId(null);
      setReplacePromptReason('');
      setReplacePromptError('');
      setIsRetryingWhatsapp(false);
    }
  }, [selectedApplication?.id, selectedApplication?.status]);

  const isClosedForNonSuperAdmin =
    selectedApplication !== null &&
    (selectedApplication.status === ApplicationRecordStatus.VISA_ISSUED ||
      selectedApplication.status === ApplicationRecordStatus.REJECTED) &&
    !isSuperAdmin;

  const canEditSelectedStatus = canUpdateApplicationStatus && !isClosedForNonSuperAdmin;

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplication || !canEditSelectedStatus) return;
    setIsUpdatingStatus(true);
    try {
      const ok = await onStatusUpdate(selectedApplication, draftStatus, statusNote);
      if (ok) {
        setStatusNote('');
      }
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleRetryWhatsapp = async () => {
    if (!selectedApplication || !canRetryWhatsappConfirmation) return;
    setIsRetryingWhatsapp(true);
    try {
      await onRetryWhatsappConfirmation(selectedApplication);
    } finally {
      setIsRetryingWhatsapp(false);
    }
  };

  const handleQuickApproveDoc = async (docId: string) => {
    if (!selectedApplication) return;
    setIsUpdatingDocId(docId);
    try {
      await onDocumentReviewUpdate(
        selectedApplication,
        docId,
        DocumentVerificationStatus.APPROVED
      );
      if (replacePromptDocId === docId) {
        setReplacePromptDocId(null);
        setReplacePromptReason('');
      }
    } finally {
      setIsUpdatingDocId(null);
    }
  };

  const handleQuickReplaceDocSubmit = async (e: React.FormEvent, docId: string) => {
    e.preventDefault();
    if (!selectedApplication) return;
    const cleanReason = replacePromptReason.trim();
    if (cleanReason.length < 4) {
      setReplacePromptError('يرجى كتابة سبب طلب الاستبدال (4 أحرف على الأقل)');
      return;
    }
    setReplacePromptError('');
    setIsUpdatingDocId(docId);
    try {
      const ok = await onDocumentReviewUpdate(
        selectedApplication,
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

  const activePreviewDocument = useMemoDocumentForPreview(selectedApplication, inlinePreview);

  return (
    <div className="space-y-5">
      {/* Top Filter KPIs: Only 2 actionable KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => {
            onClearCustomerFilter();
            onStatusFilterChange('all');
            onSelectApplication(null);
          }}
          aria-pressed={statusFilter === 'all' && !customerFilter}
          className={[
            'text-right rounded-2xl border p-4 sm:p-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161A8D]',
            statusFilter === 'all' && !customerFilter
              ? 'bg-white border-[#161A8D] ring-1 ring-[#161A8D]/25 shadow-sm'
              : 'bg-white border-[#E8EDF4] hover:border-[#161A8D]/45',
          ].join(' ')}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-[#5A657D]">إجمالي الطلبات</p>
            <span className="text-[12px] font-bold text-[#161A8D]">عرض الكل</span>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#161A8D] tabular-nums">
            {records.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            onClearCustomerFilter();
            onStatusFilterChange(ApplicationRecordStatus.NEW_SUBMISSION);
            onSelectApplication(null);
          }}
          aria-pressed={statusFilter === ApplicationRecordStatus.NEW_SUBMISSION && !customerFilter}
          className={[
            'text-right rounded-2xl border p-4 sm:p-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161A8D]',
            statusFilter === ApplicationRecordStatus.NEW_SUBMISSION && !customerFilter
              ? 'bg-white border-[#D6AD55] ring-1 ring-[#D6AD55]/40 shadow-sm'
              : 'bg-white border-[#E8EDF4] hover:border-[#D6AD55]',
          ].join(' ')}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-[#5A657D]">
              الطلبات بانتظار المراجعة
            </p>
            <span className="text-[12px] font-bold text-[#8B6918]">تصفية مباشرة</span>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B0B0D] tabular-nums">
            {pendingReviewCount}
          </p>
        </button>
      </div>

      {/* Unified Application Detail Screen (Single-Screen Workspace) */}
      {selectedApplication ? (
        <div className="bg-white rounded-2xl border border-[#161A8D]/25 shadow-sm overflow-hidden">
          {/* Detail Top Bar */}
          <div className="p-4 sm:p-6 bg-[#F4F8FC] border-b border-[#E8EDF4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="text-xs sm:text-sm font-bold text-[#8B6918] font-nums tabular-nums"
                  dir="ltr"
                >
                  {selectedApplication.referenceId}
                </span>
                <ApplicationStatusBadge status={selectedApplication.status} />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0B0B0D]">
                {selectedApplication.fullName}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {normalizeWhatsappDigits(selectedApplication.phoneNumber) && (
                <Button
                  href={buildAdminStatusWhatsappHref(selectedApplication)}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="whatsapp"
                  size="sm"
                  leadingIcon={MessageCircle}
                  leadingIconClassName="text-[#D6AD55]"
                  className="min-h-[44px] sm:min-h-[40px]"
                >
                  <span>واتساب العميل</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                leadingIcon={ArrowRight}
                onClick={() => {
                  onCloseDocumentPreview();
                  onSelectApplication(null);
                }}
                className="min-h-[44px] sm:min-h-[40px]"
              >
                <span>العودة إلى سجل الطلبات</span>
              </Button>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-6">
            {/* Customer Summary + Adjacent Status Control */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Customer & Travel Details */}
              <div className="lg:col-span-7 bg-[#F8FAFD] rounded-xl border border-[#E8EDF4] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-xs text-[#5A657D] block">رقم الهاتف / واتساب</span>
                  <span
                    className="font-bold text-[#0B0B0D] font-nums tabular-nums inline-block mt-0.5"
                    dir="ltr"
                  >
                    {selectedApplication.phoneNumber}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#5A657D] block">الجنسية والمهنة</span>
                  <span className="font-bold text-[#0B0B0D] block mt-0.5">
                    {selectedApplication.nationality} · {selectedApplication.currentProfession}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#5A657D] block">تاريخ السفر المتوقع</span>
                  <span
                    className="font-bold text-[#0B0B0D] font-nums tabular-nums inline-block mt-0.5"
                    dir="ltr"
                  >
                    {selectedApplication.expectedTravelDate}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#5A657D] block">الأفراد والإجمالي</span>
                  <span className="font-bold text-[#161A8D] tabular-nums block mt-0.5">
                    {formatApplicantsLabel(selectedApplication.applicantsCount)} ·{' '}
                    {formatEgpAmount(selectedApplication.totalAmountEgp)} ج.م
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs text-[#5A657D] block">حالة كشف الحساب البنكي</span>
                  <span className="font-bold text-[#0B0B0D] block mt-0.5">
                    {getBankStatementStatusLabel(selectedApplication.bankStatementStatus)}
                  </span>
                </div>
              </div>

              {/* Status Panel Right Adjacent to Current Status */}
              <div className="lg:col-span-5 bg-[#F4F8FC] rounded-xl border border-[#E8EDF4] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#5A657D]">الحالة الحالية للطلب</span>
                  <ApplicationStatusBadge status={selectedApplication.status} />
                </div>

                {canEditSelectedStatus ? (
                  <form onSubmit={(e) => void handleSaveStatus(e)} className="space-y-2.5 pt-1">
                    <div>
                      <label
                        htmlFor="detail-status-select"
                        className="block text-xs font-bold text-[#0B0B0D] mb-1"
                      >
                        تحديث حالة الطلب
                      </label>
                      <select
                        id="detail-status-select"
                        value={draftStatus}
                        onChange={(e) => setDraftStatus(e.target.value as ApplicationRecordStatus)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E8EDF4] bg-white text-sm font-bold text-[#0B0B0D] focus:border-[#161A8D] focus:outline-none"
                      >
                        {Object.values(ApplicationRecordStatus).map((st) => (
                          <option key={st} value={st}>
                            {getApplicationStatusLabel(st)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="detail-status-note"
                        className="block text-xs font-semibold text-[#5A657D] mb-1"
                      >
                        ملاحظة سجل التغيير (اختياري)
                      </label>
                      <input
                        id="detail-status-note"
                        type="text"
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                        maxLength={300}
                        placeholder="أضف سبباً أو تفصيلاً مختصراً للتحديث..."
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E8EDF4] bg-white text-sm text-[#0B0B0D] focus:border-[#161A8D] focus:outline-none"
                      />
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      fullWidth
                      isLoading={isUpdatingStatus}
                      disabled={draftStatus === selectedApplication.status && !statusNote.trim()}
                      className="min-h-[44px]"
                    >
                      حفظ تحديث الحالة
                    </Button>
                  </form>
                ) : (
                  <p className="text-xs font-semibold text-[#5A657D] pt-2 leading-[1.65]">
                    {isClosedForNonSuperAdmin
                      ? 'تم إغلاق هذا الطلب؛ تقتصر إعادة فتح الطلبات المغلقة على المدير العام فقط'
                      : 'دورك الحالي للعرض فقط — تحديث حالة الطلب مخصص لمدير عمليات التأشيرات أو المدير العام'}
                  </p>
                )}
              </div>
            </div>

            {/* Automatic WhatsApp Order Confirmation Status (Make.com + WhatsApp Cloud API) */}
            <div
              data-testid="order-whatsapp-confirmation-panel"
              className="rounded-xl border border-[#E8EDF4] bg-[#F8FAFD] p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <NashkaIcon icon={MessageCircle} size="md" tone="primary" />
                  <div>
                    <h3 className="text-sm font-bold text-[#0B0B0D]">
                      إشعار تأكيد الطلب التلقائي عبر واتساب
                    </h3>
                    <p className="text-xs text-[#5A657D]">
                      رسالة واتساب آلية للعميل بعد حفظ الطلب عبر Make.com
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {selectedApplication.whatsappConfirmation?.status === 'sent' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#E9F8F0] border border-[#16A36A]/35 text-xs font-bold text-[#15803D] whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>تم الإرسال</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs font-bold text-[#991B1B] whitespace-nowrap">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>تعذّر الإرسال</span>
                    </span>
                  )}

                  {selectedApplication.whatsappConfirmation?.status !== 'sent' &&
                    canRetryWhatsappConfirmation && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        leadingIcon={RefreshCw}
                        isLoading={isRetryingWhatsapp}
                        onClick={() => void handleRetryWhatsapp()}
                        className="min-h-[40px]"
                      >
                        <span>إعادة إرسال تأكيد واتساب</span>
                      </Button>
                    )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs pt-2 border-t border-[#E8EDF4]">
                <div className="md:col-span-5 space-y-1.5">
                  <p className="text-[#5A657D]">
                    الرقم المستهدف:{' '}
                    <span className="font-nums font-bold text-[#0B0B0D] tabular-nums" dir="ltr">
                      {selectedApplication.whatsappConfirmation?.recipientPhone ||
                        normalizeWhatsappDigits(selectedApplication.phoneNumber) ||
                        selectedApplication.phoneNumber}
                    </span>
                  </p>
                  {selectedApplication.whatsappConfirmation?.lastAttemptAtIso && (
                    <p className="text-[#5A657D]">
                      آخر محاولة:{' '}
                      <span className="font-nums tabular-nums text-[#0B0B0D]" dir="ltr">
                        {selectedApplication.whatsappConfirmation.lastAttemptAtIso
                          .slice(0, 19)
                          .replace('T', ' ')}
                      </span>{' '}
                      (عدد المحاولات: {selectedApplication.whatsappConfirmation.attempts})
                    </p>
                  )}
                  {selectedApplication.whatsappConfirmation?.status === 'sent' ? (
                    <p className="text-[#15803D] font-semibold">
                      تم تأكيد الإرسال لمرة واحدة فقط لهذا الطلب، ولن يتكرر الإرسال تلقائيًا
                    </p>
                  ) : (
                    <p className="text-[#991B1B] font-semibold leading-[1.65]">
                      {selectedApplication.whatsappConfirmation?.failureReason ||
                        'لم يكتمل الإرسال التلقائي لهذا الطلب، والطلب محفوظ بالكامل ويمكن إعادة المحاولة'}
                    </p>
                  )}
                </div>

                <div className="md:col-span-7 bg-white rounded-lg border border-[#E8EDF4] p-3">
                  <span className="text-[12px] font-bold text-[#5A657D] block mb-1">
                    نص رسالة التأكيد المعتمدة (من بيانات الطلب المحفوظ):
                  </span>
                  <p className="text-xs text-[#0B0B0D] leading-[1.65] whitespace-pre-line">
                    {selectedApplication.whatsappConfirmation?.messagePreview ||
                      [
                        `أهلًا ${selectedApplication.fullName}، تم تسجيل طلب التأشيرة السياحية السعودية مع نشكا للسياحة`,
                        `رقم الطلب: ${selectedApplication.referenceId}`,
                        `عدد المتقدمين: ${selectedApplication.applicantsCount}`,
                        `إجمالي الطلب: ${formatEgpAmount(selectedApplication.totalAmountEgp)} جنيه مصري`,
                        `سنراجع مستنداتك ونتواصل معك بخصوص الخطوة التالية`,
                      ].join('\n')}
                  </p>
                </div>
              </div>
            </div>

            {/* Attached Documents Section inside Unified Detail Screen */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold text-[#0B0B0D]">
                  المستندات المرفقة
                </h3>
                <span className="text-xs text-[#5A657D]">
                  فحص المستندات مستقل عن حالة الطلب الكلية
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedApplication.documents.map((docItem) => {
                  const isPromptOpen = replacePromptDocId === docItem.id;
                  const isDocOpening =
                    isOpeningDocKey === `${selectedApplication.id}-${docItem.type}`;
                  return (
                    <div
                      key={docItem.id}
                      className="p-4 rounded-xl bg-[#F4F8FC] border border-[#E8EDF4] flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <NashkaIcon icon={FileText} size="md" tone="primary" />
                            <p className="text-sm font-bold text-[#0B0B0D]">
                              {docItem.labelAr}
                            </p>
                          </div>
                          <DocumentStatusBadge status={docItem.verificationStatus} />
                        </div>
                        <p
                          className="text-xs text-[#5A657D] font-nums truncate text-right"
                          dir="ltr"
                        >
                          {docItem.fileName} ({formatFileSize(docItem.fileSizeBytes)})
                        </p>
                        {docItem.verificationStatus ===
                          DocumentVerificationStatus.REPLACEMENT_REQUIRED &&
                          docItem.replacementReason && (
                            <p className="text-xs font-semibold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-2.5 py-1.5">
                              السبب: {docItem.replacementReason}
                            </p>
                          )}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 pt-2 border-t border-[#E8EDF4]">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          leadingIcon={Eye}
                          isLoading={isDocOpening}
                          onClick={() =>
                            void onOpenDocumentPreview(
                              selectedApplication.id,
                              docItem.id,
                              docItem.type,
                              docItem.storedFileName,
                              docItem.labelAr,
                              docItem.fileName
                            )
                          }
                          className="min-h-[44px] sm:min-h-[38px]"
                        >
                          <span>{isDocOpening ? 'جاري التحميل...' : 'معاينة المستند'}</span>
                        </Button>

                        {canReviewDocuments && (
                          <>
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              leadingIcon={Check}
                              isLoading={isUpdatingDocId === docItem.id}
                              onClick={() => void handleQuickApproveDoc(docItem.id)}
                              className="min-h-[44px] sm:min-h-[38px]"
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
                              className="min-h-[44px] sm:min-h-[38px]"
                            >
                              طلب استبدال
                            </Button>
                          </>
                        )}
                      </div>

                      {isPromptOpen && canReviewDocuments && (
                        <form
                          onSubmit={(e) => void handleQuickReplaceDocSubmit(e, docItem.id)}
                          className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] space-y-2"
                        >
                          <label
                            htmlFor={`detail-replace-${docItem.id}`}
                            className="block text-xs font-bold text-[#991B1B]"
                          >
                            سبب طلب استبدال المستند
                          </label>
                          <input
                            id={`detail-replace-${docItem.id}`}
                            type="text"
                            value={replacePromptReason}
                            onChange={(e) => setReplacePromptReason(e.target.value)}
                            maxLength={300}
                            placeholder="اكتب السبب المطلوب إبلاغ العميل به..."
                            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#FECACA] bg-white text-sm text-[#0B0B0D] focus:outline-none focus:border-[#991B1B]"
                          />
                          {replacePromptError && (
                            <p className="text-xs font-bold text-[#991B1B]">{replacePromptError}</p>
                          )}
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="submit"
                              variant="destructive"
                              size="sm"
                              isLoading={isUpdatingDocId === docItem.id}
                              className="min-h-[44px] sm:min-h-[36px]"
                            >
                              تأكيد طلب الاستبدال
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setReplacePromptDocId(null)}
                              className="min-h-[44px] sm:min-h-[36px]"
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

              {/* Inline Document Preview inside Unified Detail View */}
              {(inlinePreview?.applicationId === selectedApplication.id || isOpeningDocKey?.startsWith(`${selectedApplication.id}-`)) && (
                <div className="pt-2">
                  <InlineDocumentViewer
                    preview={
                      inlinePreview?.applicationId === selectedApplication.id ? inlinePreview : null
                    }
                    application={selectedApplication}
                    documentItem={activePreviewDocument}
                    isLoadingPreview={Boolean(
                      isOpeningDocKey?.startsWith(`${selectedApplication.id}-`)
                    )}
                    canReviewDocuments={canReviewDocuments}
                    onClosePreview={onCloseDocumentPreview}
                    onUpdateDocumentStatus={onDocumentReviewUpdate}
                  />
                </div>
              )}
            </div>

            {/* Notes & Change History Log Below */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-[#E8EDF4]">
              <div className="rounded-xl border border-[#E8EDF4] bg-[#F8FAFD] p-4 space-y-1.5">
                <h3 className="text-sm font-bold text-[#0B0B0D]">ملاحظات المتقدم</h3>
                <p className="text-xs sm:text-sm text-[#334155] leading-[1.65]">
                  {selectedApplication.explanatoryNotes || 'لا توجد ملاحظات مرفقة من المتقدم'}
                </p>
              </div>

              <div className="rounded-xl border border-[#E8EDF4] bg-[#F8FAFD] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0B0B0D]">سجل التغييرات</h3>
                {!selectedApplication.statusHistory ||
                selectedApplication.statusHistory.length === 0 ? (
                  <p className="text-xs text-[#5A657D]">
                    لم تُسجل تغييرات إدارية على هذا الطلب بعد (تاريخ التسجيل:{' '}
                    <span className="font-nums tabular-nums" dir="ltr">
                      {selectedApplication.createdAt.slice(0, 16).replace('T', ' ')}
                    </span>
                    ).
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {selectedApplication.statusHistory.map((entry) => (
                      <li
                        key={entry.id}
                        className="rounded-lg bg-white border border-[#E8EDF4] p-2.5 text-xs space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#0B0B0D]">{entry.summaryAr}</span>
                          <span
                            className="inline-flex items-center gap-1 text-[12px] text-[#5A657D] font-nums tabular-nums"
                            dir="ltr"
                          >
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {entry.timestampIso.slice(0, 16).replace('T', ' ')}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#5A657D]">
                          بواسطة: <span className="font-semibold text-[#161A8D]">{entry.actorRoleAr}</span>
                        </p>
                        {entry.note && (
                          <p className="text-[12px] text-[#334155] bg-[#F4F8FC] rounded px-2 py-1">
                            {entry.note}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Orders Table / Mobile List (Default Landing Section of Admin Dashboard) */
        <div className="bg-white rounded-2xl border border-[#E8EDF4] overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-[#E8EDF4] space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-[#0B0B0D]">
                  سجل طلبات التأشيرة السياحية
                </h1>
                <p className="text-xs sm:text-sm text-[#5A657D] mt-0.5">
                  متابعة يومية ومباشرة لكافة الطلبات وحالاتها مع مزامنة فورية لصفحة العميل
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative">
                  <NashkaIcon
                    icon={Search}
                    size="sm"
                    tone="muted"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="ابحث بالمرجع أو الاسم أو الهاتف..."
                    aria-label="البحث في الطلبات"
                    className="w-full sm:w-64 min-h-[44px] pr-10 pl-3.5 py-2 rounded-xl border border-[#E8EDF4] text-base sm:text-sm text-[#0B0B0D] focus:outline-none focus:border-[#161A8D]"
                  />
                </div>

                <select
                  aria-label="تصفية حسب حالة الطلب"
                  value={statusFilter}
                  onChange={(e) =>
                    onStatusFilterChange(e.target.value as 'all' | ApplicationRecordStatus)
                  }
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8EDF4] bg-white text-base sm:text-sm font-semibold text-[#0B0B0D] focus:outline-none focus:border-[#161A8D]"
                >
                  {STATUS_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {canExportCsv && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    leadingIcon={FileSpreadsheet}
                    disabled={filteredApplications.length === 0}
                    onClick={onExportCsv}
                    className="min-h-[44px]"
                  >
                    <span>تصدير CSV</span>
                  </Button>
                )}
              </div>
            </div>

            {customerFilter && (
              <div className="rounded-xl bg-[#EFF4FF] border border-[#C5E5FF] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#161A8D]">
                <span>
                  عرض طلبات العميل: {customerFilter.fullName}{' '}
                  <span className="font-nums tabular-nums mx-1" dir="ltr">
                    ({customerFilter.phoneNumber})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onClearCustomerFilter}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#C5E5FF] text-[#161A8D] hover:bg-[#161A8D] hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>مسح تصفية العميل</span>
                </button>
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="p-10 text-center text-sm text-[#5A657D]">
              جاري تحميل سجل الطلبات...
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="p-10 sm:p-12 text-center max-w-lg mx-auto">
              <NashkaIconBox icon={FolderOpen} size="lg" tone="soft" className="mx-auto mb-4" />
              <h2 className="text-base sm:text-lg font-bold text-[#0B0B0D]">
                لا توجد طلبات مطابقة للعرض حالياً
              </h2>
              <p className="mt-2 text-sm text-[#5A657D] leading-[1.65]">
                بمجرد إرسال طلب جديد من صفحة التقديم أو تعديل معايير البحث والتصفية ستظهر النتائج
                هنا مباشرة
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-[#F4F8FC] border-b border-[#E8EDF4] text-xs font-bold text-[#5A657D]">
                    <tr>
                      <th className="py-3.5 px-4">رقم المرجع</th>
                      <th className="py-3.5 px-4">اسم المتقدم</th>
                      <th className="py-3.5 px-4">رقم الهاتف</th>
                      <th className="py-3.5 px-4">تاريخ السفر</th>
                      <th className="py-3.5 px-4">الأفراد</th>
                      <th className="py-3.5 px-4">الإجمالي</th>
                      <th className="py-3.5 px-4">الحالة</th>
                      <th className="py-3.5 px-4">الإجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EDF4]">
                    {filteredApplications.map((app) => (
                      <tr key={app.id} className="hover:bg-[#F4F8FC]/80 transition-colors">
                        <td
                          className="py-3.5 px-4 text-xs font-bold text-[#161A8D] font-nums tabular-nums whitespace-nowrap text-right"
                          dir="ltr"
                        >
                          {app.referenceId}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#0B0B0D] whitespace-nowrap">
                          {app.fullName}
                        </td>
                        <td
                          className="py-3.5 px-4 font-nums tabular-nums text-[#334155] whitespace-nowrap text-right"
                          dir="ltr"
                        >
                          {app.phoneNumber}
                        </td>
                        <td
                          className="py-3.5 px-4 font-nums tabular-nums text-[#334155] whitespace-nowrap text-right"
                          dir="ltr"
                        >
                          {app.expectedTravelDate}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums font-bold text-[#0B0B0D]">
                          {app.applicantsCount}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums font-bold text-[#161A8D] whitespace-nowrap">
                          {formatEgpAmount(app.totalAmountEgp)} ج.م
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <ApplicationStatusBadge status={app.status} />
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              leadingIcon={Eye}
                              onClick={() => onSelectApplication(app.id)}
                            >
                              <span>التفاصيل</span>
                            </Button>
                            {normalizeWhatsappDigits(app.phoneNumber) && (
                              <Button
                                href={buildAdminStatusWhatsappHref(app)}
                                target="_blank"
                                rel="noopener noreferrer"
                                variant="outline"
                                size="sm"
                                leadingIcon={MessageCircle}
                                aria-label={`مراسلة ${app.fullName} عبر واتساب`}
                                title="واتساب"
                              >
                                <span className="hidden xl:inline">واتساب</span>
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact Cards */}
              <div className="md:hidden divide-y divide-[#E8EDF4]">
                {filteredApplications.map((app) => (
                  <div key={app.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-base font-bold text-[#0B0B0D] truncate">
                          {app.fullName}
                        </p>
                        <p
                          className="text-xs font-bold text-[#161A8D] font-nums tabular-nums mt-0.5 text-right"
                          dir="ltr"
                        >
                          {app.referenceId}
                        </p>
                      </div>
                      <ApplicationStatusBadge status={app.status} />
                    </div>

                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      fullWidth
                      leadingIcon={Eye}
                      onClick={() => onSelectApplication(app.id)}
                      className="min-h-[44px]"
                    >
                      <span>التفاصيل</span>
                    </Button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function useMemoDocumentForPreview(
  app: AdminApplicationRecord | null,
  preview: ActiveInlinePreview | null
) {
  if (!app || !preview || preview.applicationId !== app.id) return null;
  return app.documents.find((d) => d.id === preview.documentId) || null;
}
