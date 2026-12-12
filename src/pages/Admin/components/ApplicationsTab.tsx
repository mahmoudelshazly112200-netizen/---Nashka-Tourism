import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  MessageCircle,
  NotebookPen,
  RefreshCw,
  Save,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  AdminApplicationRecord,
  ApplicationApplicantItem,
  ApplicationRecordStatus,
  DocumentVerificationStatus,
  StaffDirectoryEntry,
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
import { BOOTSTRAPPED_SUPER_ADMIN_EMAIL } from '../../../firebase';
import { AdminDataTable, AdminTableColumn } from './AdminDataTable';
import { ActiveInlinePreview, InlineDocumentViewer } from './InlineDocumentViewer';

export interface ActiveCustomerFilter {
  fullName: string;
  phoneNumber: string;
}

type OrderDetailSubTab =
  | 'overview'
  | 'applicants'
  | 'documents'
  | 'biometrics_comms'
  | 'notes_history';

interface ApplicationsTabProps {
  records: AdminApplicationRecord[];
  filteredApplications: AdminApplicationRecord[];
  pendingReviewCount: number;
  isLoading: boolean;
  searchQuery: string;
  statusFilter: 'all' | ApplicationRecordStatus;
  customerFilter: ActiveCustomerFilter | null;
  selectedApplication: AdminApplicationRecord | null;
  staffEntries: StaffDirectoryEntry[];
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
  onExportCsv: (rowsToExport?: AdminApplicationRecord[]) => void;
  onStatusUpdate: (
    record: AdminApplicationRecord,
    nextStatus: ApplicationRecordStatus,
    note?: string
  ) => Promise<boolean>;
  onUpdateApplicationDetails: (
    record: AdminApplicationRecord,
    updates: {
      internalNotes?: string;
      assignedToEmail?: string;
      assignedToNameAr?: string;
      biometricsAppointmentDate?: string;
      biometricsCenter?: string;
      applicants?: ApplicationApplicantItem[];
    }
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

const BIOMETRICS_CENTERS = [
  'القاهرة — مركز تأشير الشيخ زايد',
  'القاهرة — مركز تأشير القاهرة الجديدة',
  'الإسكندرية — مركز تأشير سموحة',
  'المنصورة / طنطا — مركز الدلتا',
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

function getDocReadinessSummary(app: AdminApplicationRecord): {
  labelAr: string;
  toneClass: string;
} {
  const docs = app.documents || [];
  const approvedCount = docs.filter(
    (d) => d.verificationStatus === DocumentVerificationStatus.APPROVED
  ).length;
  const hasReplacement = docs.some(
    (d) => d.verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED
  );
  if (hasReplacement) {
    return {
      labelAr: 'مطلوب استبدال',
      toneClass: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
    };
  }
  if (docs.length > 0 && approvedCount === docs.length) {
    return {
      labelAr: 'مكتمل (2/2)',
      toneClass: 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]',
    };
  }
  return {
    labelAr: `معتمد (${approvedCount}/${docs.length || 2})`,
    toneClass: 'bg-[#FFF8EB] text-[#B45309] border-[#F3D19B]',
  };
}

function buildDefaultApplicantSlots(app: AdminApplicationRecord): ApplicationApplicantItem[] {
  const existing = Array.isArray(app.applicants) ? app.applicants : [];
  const count = Math.max(1, Math.min(20, app.applicantsCount || 1));
  const passportStatus =
    app.documents.find((d) => d.type === 'passport')?.verificationStatus ||
    DocumentVerificationStatus.PENDING;
  const photoStatus =
    app.documents.find((d) => d.type === 'personal_photo')?.verificationStatus ||
    DocumentVerificationStatus.PENDING;

  const result: ApplicationApplicantItem[] = [];
  for (let i = 0; i < count; i += 1) {
    const saved = existing[i];
    if (saved) {
      result.push(saved);
    } else {
      result.push({
        id: `slot-${i + 1}`,
        fullName: i === 0 ? app.fullName : `مرافق رقم ${i + 1}`,
        relationAr: i === 0 ? 'مقدم الطلب الرئيسي' : 'مرافق ضمن المجموعة',
        passportStatus: i === 0 ? passportStatus : DocumentVerificationStatus.PENDING,
        photoStatus: i === 0 ? photoStatus : DocumentVerificationStatus.PENDING,
        biometricStatus: app.biometricsAppointmentDate ? 'scheduled' : 'pending',
        notes: '',
      });
    }
  }
  return result;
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
  staffEntries,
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
  onUpdateApplicationDetails,
  onRetryWhatsappConfirmation,
  onOpenDocumentPreview,
  onCloseDocumentPreview,
  onDocumentReviewUpdate,
}: ApplicationsTabProps) {
  const [secondaryFiltersOpen, setSecondaryFiltersOpen] = useState(false);
  const [assigneeFilter, setAssigneeFilter] = useState<'all' | 'unassigned' | string>('all');
  const [docReadinessFilter, setDocReadinessFilter] = useState<
    'all' | 'pending' | 'approved' | 'replacement_required'
  >('all');

  const [detailSubTab, setDetailSubTab] = useState<OrderDetailSubTab>('overview');
  const [draftStatus, setDraftStatus] = useState<ApplicationRecordStatus>(
    selectedApplication?.status || ApplicationRecordStatus.NEW_SUBMISSION
  );
  const [statusNote, setStatusNote] = useState('');
  const [statusReasonError, setStatusReasonError] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isRetryingWhatsapp, setIsRetryingWhatsapp] = useState(false);

  // Operational fields inside detail view
  const [draftInternalNotes, setDraftInternalNotes] = useState('');
  const [draftAssignedEmail, setDraftAssignedEmail] = useState('');
  const [draftBiometricsDate, setDraftBiometricsDate] = useState('');
  const [draftBiometricsCenter, setDraftBiometricsCenter] = useState('');
  const [draftApplicants, setDraftApplicants] = useState<ApplicationApplicantItem[]>([]);
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [detailFeedback, setDetailFeedback] = useState<string | null>(null);

  // Per-doc replacement prompt inside detail view
  const [replacePromptDocId, setReplacePromptDocId] = useState<string | null>(null);
  const [replacePromptReason, setReplacePromptReason] = useState('');
  const [replacePromptError, setReplacePromptError] = useState('');
  const [isUpdatingDocId, setIsUpdatingDocId] = useState<string | null>(null);

  useEffect(() => {
    if (selectedApplication) {
      setDraftStatus(selectedApplication.status);
      setStatusNote('');
      setStatusReasonError('');
      setReplacePromptDocId(null);
      setReplacePromptReason('');
      setReplacePromptError('');
      setIsRetryingWhatsapp(false);
      setDraftInternalNotes(selectedApplication.internalNotes || '');
      setDraftAssignedEmail(selectedApplication.assignedToEmail || '');
      setDraftBiometricsDate(selectedApplication.biometricsAppointmentDate || '');
      setDraftBiometricsCenter(selectedApplication.biometricsCenter || '');
      setDraftApplicants(buildDefaultApplicantSlots(selectedApplication));
      setDetailFeedback(null);
    } else {
      setDetailSubTab('overview');
    }
  }, [selectedApplication?.id]);

  const assigneeOptions = useMemo(() => {
    const base = [
      {
        email: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        nameAr: 'المدير العام (الإدارة الرئيسية)',
      },
      ...staffEntries.map((s) => ({
        email: s.email,
        nameAr: s.displayName,
      })),
    ];
    return base;
  }, [staffEntries]);

  const tableRows = useMemo(() => {
    return filteredApplications.filter((app) => {
      if (assigneeFilter === 'unassigned') {
        if (app.assignedToEmail) return false;
      } else if (assigneeFilter !== 'all') {
        if ((app.assignedToEmail || '').toLowerCase() !== assigneeFilter.toLowerCase()) {
          return false;
        }
      }

      if (docReadinessFilter !== 'all') {
        const hasMatch = app.documents.some(
          (d) => d.verificationStatus === docReadinessFilter
        );
        if (!hasMatch) return false;
      }
      return true;
    });
  }, [filteredApplications, assigneeFilter, docReadinessFilter]);

  const isClosedForNonSuperAdmin =
    selectedApplication !== null &&
    (selectedApplication.status === ApplicationRecordStatus.VISA_ISSUED ||
      selectedApplication.status === ApplicationRecordStatus.REJECTED) &&
    !isSuperAdmin;

  const canEditSelectedStatus = canUpdateApplicationStatus && !isClosedForNonSuperAdmin;
  const requiresStatusReason =
    draftStatus === ApplicationRecordStatus.REJECTED ||
    draftStatus === ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED;

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplication || !canEditSelectedStatus) return;
    if (requiresStatusReason && statusNote.trim().length < 4) {
      setStatusReasonError('يرجى كتابة سبب واضح (4 أحرف على الأقل) عند طلب الاستكمال أو رفض الطلب');
      return;
    }
    setStatusReasonError('');
    setIsUpdatingStatus(true);
    try {
      const ok = await onStatusUpdate(selectedApplication, draftStatus, statusNote);
      if (ok) {
        setStatusNote('');
        setDetailFeedback('تم حفظ تحديث حالة الطلب بنجاح.');
      }
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleSaveInternalNotesAndAssignee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplication) return;
    setIsSavingDetails(true);
    setDetailFeedback(null);
    const matchedStaff = assigneeOptions.find((s) => s.email === draftAssignedEmail);
    try {
      const ok = await onUpdateApplicationDetails(selectedApplication, {
        internalNotes: draftInternalNotes,
        assignedToEmail: draftAssignedEmail,
        assignedToNameAr: matchedStaff?.nameAr || '',
      });
      if (ok) {
        setDetailFeedback('تم حفظ الملاحظات الداخلية وتعيين المسؤول.');
      }
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleSaveBiometrics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplication) return;
    setIsSavingDetails(true);
    setDetailFeedback(null);
    try {
      const ok = await onUpdateApplicationDetails(selectedApplication, {
        biometricsAppointmentDate: draftBiometricsDate,
        biometricsCenter: draftBiometricsCenter,
      });
      if (ok) {
        setDetailFeedback('تم حفظ بيانات موعد ومركز البصمة الحيوية.');
      }
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleSaveApplicantsSlots = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplication) return;
    setIsSavingDetails(true);
    setDetailFeedback(null);
    try {
      const ok = await onUpdateApplicationDetails(selectedApplication, {
        applicants: draftApplicants,
      });
      if (ok) {
        setDetailFeedback('تم حفظ بيانات المتقدمين ضمن المجموعة.');
      }
    } finally {
      setIsSavingDetails(false);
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

  const activePreviewDocument = useMemo(() => {
    if (!selectedApplication || !inlinePreview || inlinePreview.applicationId !== selectedApplication.id) {
      return null;
    }
    return selectedApplication.documents.find((d) => d.id === inlinePreview.documentId) || null;
  }, [selectedApplication, inlinePreview]);

  const tableColumns = useMemo<AdminTableColumn<AdminApplicationRecord>[]>(
    () => [
      {
        key: 'referenceId',
        header: 'رقم المرجع',
        widthClass: 'w-[140px]',
        sortValue: (row) => row.referenceId,
        renderCell: (row) => (
          <span
            className="text-xs font-bold text-[#2E2F7F] font-nums tabular-nums block truncate text-right"
            dir="ltr"
            title={row.referenceId}
          >
            {row.referenceId}
          </span>
        ),
      },
      {
        key: 'fullName',
        header: 'اسم المتقدم',
        widthClass: 'w-[190px]',
        sortValue: (row) => row.fullName,
        renderCell: (row) => (
          <div className="min-w-0">
            <p className="font-bold text-[#161616] truncate" title={row.fullName}>
              {row.fullName}
            </p>
            <p className="text-[11px] text-[#4B5565] truncate">{row.nationality}</p>
          </div>
        ),
      },
      {
        key: 'phoneNumber',
        header: 'رقم الهاتف',
        widthClass: 'w-[130px]',
        renderCell: (row) => (
          <span
            className="font-nums tabular-nums text-xs text-[#334155] block truncate text-right"
            dir="ltr"
          >
            {row.phoneNumber}
          </span>
        ),
      },
      {
        key: 'expectedTravelDate',
        header: 'تاريخ السفر',
        widthClass: 'w-[110px]',
        sortValue: (row) => row.expectedTravelDate,
        renderCell: (row) => (
          <span className="font-nums tabular-nums text-xs text-[#334155] block text-right" dir="ltr">
            {row.expectedTravelDate}
          </span>
        ),
      },
      {
        key: 'applicantsAndTotal',
        header: 'الأفراد / الإجمالي',
        widthClass: 'w-[135px]',
        sortValue: (row) => row.totalAmountEgp,
        renderCell: (row) => (
          <div className="text-xs">
            <span className="font-bold text-[#1B1C54] font-nums block">
              {formatEgpAmount(row.totalAmountEgp)} ج.م
            </span>
            <span className="text-[11px] text-[#4B5565]">{row.applicantsCount} أفراد</span>
          </div>
        ),
      },
      {
        key: 'docReadiness',
        header: 'المستندات',
        widthClass: 'w-[120px]',
        optional: true,
        renderCell: (row) => {
          const info = getDocReadinessSummary(row);
          return (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${info.toneClass}`}
            >
              {info.labelAr}
            </span>
          );
        },
      },
      {
        key: 'assignedToNameAr',
        header: 'الموظف المسؤول',
        widthClass: 'w-[140px]',
        optional: true,
        defaultHidden: false,
        renderCell: (row) => (
          <span className="text-xs text-[#4B5565] block truncate" title={row.assignedToNameAr || 'غير معين'}>
            {row.assignedToNameAr || 'غير معين'}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'الحالة',
        widthClass: 'w-[155px]',
        sortValue: (row) => row.status,
        renderCell: (row) => <ApplicationStatusBadge status={row.status} />,
      },
      {
        key: 'actions',
        header: 'الإجراء',
        widthClass: 'w-[135px]',
        align: 'left',
        renderCell: (row) => (
          <div
            className="inline-flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leadingIcon={Eye}
              onClick={() => onSelectApplication(row.id)}
            >
              <span>التفاصيل</span>
            </Button>
            {normalizeWhatsappDigits(row.phoneNumber) && (
              <a
                href={buildAdminStatusWhatsappHref(row)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`مراسلة ${row.fullName} عبر واتساب`}
                title="واتساب"
                className="w-9 h-9 rounded-lg border border-[#DFE5EC] hover:border-[#25D366] hover:bg-[#ECFDF5] text-[#2E2F7F] flex items-center justify-center transition-colors"
              >
                <NashkaIcon icon={MessageCircle} size="sm" tone="inherit" />
              </a>
            )}
          </div>
        ),
      },
    ],
    [onSelectApplication]
  );

  // =========================================================================
  // STANDALONE TABBED ORDER DETAIL VIEW (§25)
  // =========================================================================
  if (selectedApplication) {
    const DETAIL_TABS: { key: OrderDetailSubTab; labelAr: string; Icon: typeof FileText }[] = [
      { key: 'overview', labelAr: 'نظرة عامة والحالة', Icon: FileText },
      { key: 'applicants', labelAr: `المتقدمون (${selectedApplication.applicantsCount})`, Icon: Users },
      { key: 'documents', labelAr: `المستندات (${selectedApplication.documents.length})`, Icon: CheckCircle2 },
      { key: 'biometrics_comms', labelAr: 'البصمة وواتساب', Icon: CalendarClock },
      { key: 'notes_history', labelAr: 'الملاحظات والتعيين والسجل', Icon: NotebookPen },
    ];

    return (
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] overflow-hidden">
          {/* Header Bar */}
          <div className="p-4 sm:p-6 bg-[#F7F8FB] border-b border-[#DFE5EC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="text-xs sm:text-sm font-bold text-[#88681C] font-nums tabular-nums"
                  dir="ltr"
                >
                  {selectedApplication.referenceId}
                </span>
                <ApplicationStatusBadge status={selectedApplication.status} />
                {selectedApplication.assignedToNameAr && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#EEF1FA] text-[#2E2F7F] text-[11px] font-bold">
                    <NashkaIcon icon={UserCheck} size="sm" tone="primary" />
                    <span>المسؤول: {selectedApplication.assignedToNameAr}</span>
                  </span>
                )}
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-[#1B1C54]">
                {selectedApplication.fullName}
              </h1>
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
                  leadingIconClassName="text-[#C9A13B]"
                  className="min-h-[42px]"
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
                className="min-h-[42px]"
              >
                <span>العودة إلى سجل الطلبات</span>
              </Button>
            </div>
          </div>

          {/* Sub-Tabs Navigation Bar */}
          <div
            role="tablist"
            aria-label="أقسام تفاصيل الطلب"
            className="px-4 sm:px-6 pt-3 border-b border-[#DFE5EC] bg-white flex flex-wrap gap-1.5"
          >
            {DETAIL_TABS.map(({ key, labelAr, Icon }) => {
              const active = detailSubTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDetailSubTab(key)}
                  className={[
                    'px-3.5 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer',
                    active
                      ? 'border-[#2E2F7F] text-[#2E2F7F] bg-[#F7F8FB]'
                      : 'border-transparent text-[#4B5565] hover:text-[#1B1C54] hover:bg-[#F7F8FB]/60',
                  ].join(' ')}
                >
                  <NashkaIcon icon={Icon} size="sm" tone={active ? 'primary' : 'muted'} />
                  <span>{labelAr}</span>
                </button>
              );
            })}
          </div>

          {detailFeedback && (
            <div className="mx-4 sm:mx-6 mt-4 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-bold text-[#15803D] flex items-center justify-between gap-2">
              <span>{detailFeedback}</span>
              <button
                type="button"
                onClick={() => setDetailFeedback(null)}
                className="text-[#15803D] hover:opacity-75 cursor-pointer"
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW & STATUS */}
          {detailSubTab === 'overview' && (
            <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-[#F7F8FB] rounded-xl border border-[#DFE5EC] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-xs text-[#4B5565] block">رقم الهاتف / واتساب</span>
                  <span
                    className="font-bold text-[#161616] font-nums tabular-nums inline-block mt-0.5"
                    dir="ltr"
                  >
                    {selectedApplication.phoneNumber}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#4B5565] block">الجنسية والمهنة</span>
                  <span className="font-bold text-[#161616] block mt-0.5">
                    {selectedApplication.nationality} · {selectedApplication.currentProfession}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#4B5565] block">تاريخ السفر المتوقع</span>
                  <span
                    className="font-bold text-[#161616] font-nums tabular-nums inline-block mt-0.5"
                    dir="ltr"
                  >
                    {selectedApplication.expectedTravelDate}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#4B5565] block">الأفراد والإجمالي</span>
                  <span className="font-bold text-[#2E2F7F] tabular-nums block mt-0.5">
                    {formatApplicantsLabel(selectedApplication.applicantsCount)} ·{' '}
                    {formatEgpAmount(selectedApplication.totalAmountEgp)} ج.م
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#4B5565] block">حالة كشف الحساب البنكي</span>
                  <span className="font-bold text-[#161616] block mt-0.5">
                    {getBankStatementStatusLabel(selectedApplication.bankStatementStatus)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#4B5565] block">تاريخ تسجيل الطلب</span>
                  <span className="font-bold font-nums text-[#161616] inline-block mt-0.5" dir="ltr">
                    {selectedApplication.createdAt.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
                <div className="sm:col-span-2 pt-2 border-t border-[#DFE5EC]">
                  <span className="text-xs text-[#4B5565] block">ملاحظات المتقدم عند التسجيل</span>
                  <p className="text-xs sm:text-sm text-[#161616] mt-1 leading-relaxed">
                    {selectedApplication.explanatoryNotes || 'لا توجد ملاحظات مرفقة من المتقدم'}
                  </p>
                </div>
              </div>

              {/* Status Transition Control */}
              <div className="lg:col-span-5 bg-[#F7F8FB] rounded-xl border border-[#DFE5EC] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#4B5565]">الحالة الحالية للطلب</span>
                  <ApplicationStatusBadge status={selectedApplication.status} />
                </div>

                {canEditSelectedStatus ? (
                  <form onSubmit={(e) => void handleSaveStatus(e)} className="space-y-3 pt-1">
                    <div>
                      <label
                        htmlFor="detail-status-select"
                        className="block text-xs font-bold text-[#161616] mb-1"
                      >
                        تحديث حالة الطلب
                      </label>
                      <select
                        id="detail-status-select"
                        value={draftStatus}
                        onChange={(e) => {
                          setDraftStatus(e.target.value as ApplicationRecordStatus);
                          setStatusReasonError('');
                        }}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DFE5EC] bg-white text-sm font-bold text-[#161616] focus:border-[#2E2F7F] focus:outline-none"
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
                        className="block text-xs font-semibold text-[#4B5565] mb-1"
                      >
                        {requiresStatusReason
                          ? 'سبب الرفض أو الاستكمال (إلزامي — 4 أحرف فأكثر) *'
                          : 'ملاحظة سجل التغيير (اختياري)'}
                      </label>
                      <input
                        id="detail-status-note"
                        type="text"
                        value={statusNote}
                        onChange={(e) => {
                          setStatusNote(e.target.value);
                          setStatusReasonError('');
                        }}
                        maxLength={300}
                        placeholder={
                          requiresStatusReason
                            ? 'أدخل السبب الواضح لإبلاغ الفريق والعميل...'
                            : 'أضف تفصيلاً مختصراً للتحديث...'
                        }
                        className={[
                          'w-full min-h-[44px] px-3 py-2 rounded-xl border bg-white text-sm text-[#161616] focus:outline-none',
                          statusReasonError
                            ? 'border-[#DC3545] focus:border-[#DC3545]'
                            : 'border-[#DFE5EC] focus:border-[#2E2F7F]',
                        ].join(' ')}
                      />
                      {statusReasonError && (
                        <p className="mt-1 text-xs font-bold text-[#DC3545]">
                          {statusReasonError}
                        </p>
                      )}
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
                  <p className="text-xs font-semibold text-[#4B5565] pt-2 leading-[1.65]">
                    {isClosedForNonSuperAdmin
                      ? 'تم إغلاق هذا الطلب؛ تقتصر إعادة فتح الطلبات المغلقة على المدير العام فقط'
                      : 'دورك الحالي للعرض فقط — تحديث حالة الطلب مخصص لمدير عمليات التأشيرات أو المدير العام'}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: GROUP APPLICANTS (§26) */}
          {detailSubTab === 'applicants' && (
            <form onSubmit={(e) => void handleSaveApplicantsSlots(e)} className="p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#1B1C54]">
                    قائمة المتقدمين المشمولين في الطلب ({draftApplicants.length})
                  </h2>
                  <p className="text-xs text-[#4B5565] mt-0.5">
                    إدارة وتوثيق بيانات وجاهزية كل فرد ضمن الطلبات الفردية والعائلية والمجموعات.
                  </p>
                </div>
                {canUpdateApplicationStatus && (
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    leadingIcon={Save}
                    isLoading={isSavingDetails}
                  >
                    حفظ قائمة المتقدمين
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {draftApplicants.map((slot, idx) => (
                  <div
                    key={slot.id}
                    className="p-4 rounded-xl border border-[#DFE5EC] bg-[#F7F8FB] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#2E2F7F]">
                        متقدم #{idx + 1}
                      </span>
                      <select
                        aria-label={`حالة البصمة للمتقدم ${idx + 1}`}
                        disabled={!canUpdateApplicationStatus}
                        value={slot.biometricStatus}
                        onChange={(e) => {
                          const val = e.target.value as ApplicationApplicantItem['biometricStatus'];
                          setDraftApplicants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, biometricStatus: val } : item
                            )
                          );
                        }}
                        className="h-8 px-2 rounded-lg border border-[#DFE5EC] bg-white text-xs font-bold text-[#1B1C54]"
                      >
                        <option value="pending">البصمة: قيد الانتظار</option>
                        <option value="scheduled">البصمة: محدد موعد</option>
                        <option value="completed">البصمة: مكتملة</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-[#4B5565] mb-1">
                          الاسم
                        </label>
                        <input
                          type="text"
                          disabled={!canUpdateApplicationStatus}
                          value={slot.fullName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftApplicants((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, fullName: val } : item))
                            );
                          }}
                          className="w-full h-9 px-2.5 rounded-lg border border-[#DFE5EC] bg-white text-xs font-semibold text-[#161616]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#4B5565] mb-1">
                          الصفة / القرابة
                        </label>
                        <input
                          type="text"
                          disabled={!canUpdateApplicationStatus}
                          value={slot.relationAr}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftApplicants((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, relationAr: val } : item
                              )
                            );
                          }}
                          className="w-full h-9 px-2.5 rounded-lg border border-[#DFE5EC] bg-white text-xs text-[#161616]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </form>
          )}

          {/* TAB 3: DOCUMENTS & INLINE REVIEW */}
          {detailSubTab === 'documents' && (
            <div className="p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#1B1C54]">المستندات المرفقة</h2>
                <span className="text-xs text-[#4B5565]">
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
                      className="p-4 rounded-xl bg-[#F7F8FB] border border-[#DFE5EC] hover:border-[#C9A13B] flex flex-col justify-between gap-3 transition-colors"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <NashkaIconBox icon={FileText} size="sm" tone="goldRing" shape="circle" />
                            <p className="text-sm font-bold text-[#161616]">{docItem.labelAr}</p>
                          </div>
                          <DocumentStatusBadge status={docItem.verificationStatus} />
                        </div>
                        <p
                          className="text-xs text-[#4B5565] font-nums truncate text-right"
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

                      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 pt-2 border-t border-[#DFE5EC]">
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
                          className="min-h-[40px]"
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
                              className="min-h-[40px]"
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
                              className="min-h-[40px]"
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
                            className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#FECACA] bg-white text-sm text-[#161616] focus:outline-none focus:border-[#991B1B]"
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
                            >
                              تأكيد طلب الاستبدال
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setReplacePromptDocId(null)}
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

              {(inlinePreview?.applicationId === selectedApplication.id ||
                isOpeningDocKey?.startsWith(`${selectedApplication.id}-`)) && (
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
              )}
            </div>
          )}

          {/* TAB 4: BIOMETRICS & WHATSAPP AUTOMATION */}
          {detailSubTab === 'biometrics_comms' && (
            <div className="p-4 sm:p-6 space-y-5">
              {/* Biometrics Appointment */}
              <form
                onSubmit={(e) => void handleSaveBiometrics(e)}
                className="rounded-xl border border-[#DFE5EC] bg-[#F7F8FB] p-4 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#1B1C54]">
                      موعد ومركز البصمة الحيوية (تأشير)
                    </h2>
                    <p className="text-xs text-[#4B5565] mt-0.5">
                      توثيق موعد ومركز البصمة في حال اشتراط حضور المتقدم.
                    </p>
                  </div>
                  {canUpdateApplicationStatus && (
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      leadingIcon={Save}
                      isLoading={isSavingDetails}
                    >
                      حفظ الموعد
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="biometrics-date"
                      className="block text-xs font-bold text-[#161616] mb-1"
                    >
                      تاريخ الموعد
                    </label>
                    <input
                      id="biometrics-date"
                      type="date"
                      disabled={!canUpdateApplicationStatus}
                      value={draftBiometricsDate}
                      onChange={(e) => setDraftBiometricsDate(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE5EC] bg-white text-sm font-nums text-[#161616]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="biometrics-center"
                      className="block text-xs font-bold text-[#161616] mb-1"
                    >
                      مركز تأشير
                    </label>
                    <select
                      id="biometrics-center"
                      disabled={!canUpdateApplicationStatus}
                      value={draftBiometricsCenter}
                      onChange={(e) => setDraftBiometricsCenter(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE5EC] bg-white text-sm text-[#161616]"
                    >
                      <option value="">غير محدد بعد</option>
                      {BIOMETRICS_CENTERS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </form>

              {/* WhatsApp Automation Panel */}
              <div
                data-testid="order-whatsapp-confirmation-panel"
                className="rounded-xl border border-[#DFE5EC] bg-[#F7F8FB] p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <NashkaIconBox icon={MessageCircle} size="sm" tone="goldRing" shape="circle" />
                    <div>
                      <h3 className="text-sm font-bold text-[#1B1C54]">
                        إشعار تأكيد الطلب التلقائي عبر واتساب
                      </h3>
                      <p className="text-xs text-[#4B5565]">
                        رسالة واتساب آلية للعميل بعد حفظ الطلب عبر Make.com
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {selectedApplication.whatsappConfirmation?.status === 'sent' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-bold text-[#15803D] whitespace-nowrap">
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
                        >
                          <span>إعادة إرسال تأكيد واتساب</span>
                        </Button>
                      )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs pt-2 border-t border-[#DFE5EC]">
                  <div className="md:col-span-5 space-y-1.5">
                    <p className="text-[#4B5565]">
                      الرقم المستهدف:{' '}
                      <span className="font-nums font-bold text-[#161616] tabular-nums" dir="ltr">
                        {selectedApplication.whatsappConfirmation?.recipientPhone ||
                          normalizeWhatsappDigits(selectedApplication.phoneNumber) ||
                          selectedApplication.phoneNumber}
                      </span>
                    </p>
                    {selectedApplication.whatsappConfirmation?.lastAttemptAtIso && (
                      <p className="text-[#4B5565]">
                        آخر محاولة:{' '}
                        <span className="font-nums tabular-nums text-[#161616]" dir="ltr">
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

                  <div className="md:col-span-7 md:border-r md:border-[#DFE5EC] md:pr-4">
                    <span className="text-[12px] font-bold text-[#4B5565] block mb-1">
                      نص رسالة التأكيد المعتمدة:
                    </span>
                    <p className="text-xs text-[#161616] leading-[1.65] whitespace-pre-line">
                      {selectedApplication.whatsappConfirmation?.messagePreview ||
                        [
                          `أهلًا ${selectedApplication.fullName}، تم تسجيل طلب التأشيرة السياحية السعودية مع نشكا للسياحة`,
                          `رقم الطلب: ${selectedApplication.referenceId}`,
                          `عدد المتقدمين: ${selectedApplication.applicantsCount}`,
                          `إجمالي الطلب: ${formatEgpAmount(selectedApplication.totalAmountEgp)} جنيه مصري`,
                        ].join('\n')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: INTERNAL NOTES, ASSIGNEE & HISTORY LOG */}
          {detailSubTab === 'notes_history' && (
            <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form
                onSubmit={(e) => void handleSaveInternalNotesAndAssignee(e)}
                className="lg:col-span-6 rounded-xl border border-[#DFE5EC] bg-[#F7F8FB] p-4 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#1B1C54]">
                    الملاحظات الداخلية وتعيين المسؤول
                  </h2>
                  {(canUpdateApplicationStatus || canRetryWhatsappConfirmation) && (
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      leadingIcon={Save}
                      isLoading={isSavingDetails}
                    >
                      حفظ التحديثات
                    </Button>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="assigned-staff-select"
                    className="block text-xs font-bold text-[#161616] mb-1"
                  >
                    الموظف المسؤول عن المتابعة
                  </label>
                  <select
                    id="assigned-staff-select"
                    disabled={!canUpdateApplicationStatus}
                    value={draftAssignedEmail}
                    onChange={(e) => setDraftAssignedEmail(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE5EC] bg-white text-sm font-semibold text-[#161616]"
                  >
                    <option value="">غير معين لموظف محدد</option>
                    {assigneeOptions.map((opt) => (
                      <option key={opt.email} value={opt.email}>
                        {opt.nameAr} ({opt.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="internal-notes-textarea"
                    className="block text-xs font-bold text-[#161616] mb-1"
                  >
                    ملاحظات فريق العمل الداخلية (لا تظهر للعميل نهائياً)
                  </label>
                  <textarea
                    id="internal-notes-textarea"
                    rows={5}
                    maxLength={2000}
                    disabled={!canUpdateApplicationStatus}
                    value={draftInternalNotes}
                    onChange={(e) => setDraftInternalNotes(e.target.value)}
                    placeholder="سجّل تفاصيل التواصل الهاتفي، نواقص الملف، أو مواعيد المراجعة الداخلية..."
                    className="w-full p-3 rounded-xl border border-[#DFE5EC] bg-white text-sm text-[#161616] leading-relaxed"
                  />
                </div>
              </form>

              <div className="lg:col-span-6 rounded-xl border border-[#DFE5EC] bg-[#F7F8FB] p-4 space-y-3">
                <h2 className="text-sm font-bold text-[#1B1C54]">
                  سجل التغييرات والنشاط على الطلب
                </h2>
                {!selectedApplication.statusHistory ||
                selectedApplication.statusHistory.length === 0 ? (
                  <p className="text-xs text-[#4B5565]">
                    لم تُسجل تغييرات إدارية على هذا الطلب بعد (تاريخ التسجيل:{' '}
                    <span className="font-nums tabular-nums" dir="ltr">
                      {selectedApplication.createdAt.slice(0, 16).replace('T', ' ')}
                    </span>
                    ).
                  </p>
                ) : (
                  <ul className="divide-y divide-[#DFE5EC] max-h-[380px] overflow-y-auto">
                    {selectedApplication.statusHistory.map((entry) => (
                      <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0 text-xs space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#161616]">{entry.summaryAr}</span>
                          <span
                            className="inline-flex items-center gap-1 text-[12px] text-[#4B5565] font-nums tabular-nums"
                            dir="ltr"
                          >
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {entry.timestampIso.slice(0, 16).replace('T', ' ')}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#4B5565]">
                          بواسطة: <span className="font-semibold text-[#2E2F7F]">{entry.actorRoleAr}</span>
                        </p>
                        {entry.note && (
                          <p className="text-[12px] text-[#334155]">ملاحظة: {entry.note}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // ORDERS TABLE WORKSPACE (DEFAULT VIEW OF ORDERS TAB)
  // =========================================================================
  return (
    <div className="space-y-5">
      {/* Compact Top Summary Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => {
            onClearCustomerFilter();
            onStatusFilterChange('all');
          }}
          aria-pressed={statusFilter === 'all' && !customerFilter}
          className={[
            'text-right rounded-2xl border p-4 shadow-[var(--shadow-card)] transition-colors cursor-pointer',
            statusFilter === 'all' && !customerFilter
              ? 'bg-white border-[#C9A13B] ring-1 ring-[#C9A13B]/35'
              : 'bg-white border-[#DFE5EC] hover:border-[#C9A13B]',
          ].join(' ')}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-[#4B5565]">إجمالي الطلبات المسجلة</p>
            <span className="text-[12px] font-bold text-[#2E2F7F]">عرض الكل</span>
          </div>
          <p className="mt-1.5 text-2xl font-bold text-[#1B1C54] font-nums">{records.length}</p>
        </button>

        <button
          type="button"
          onClick={() => {
            onClearCustomerFilter();
            onStatusFilterChange(ApplicationRecordStatus.NEW_SUBMISSION);
          }}
          aria-pressed={statusFilter === ApplicationRecordStatus.NEW_SUBMISSION && !customerFilter}
          className={[
            'text-right rounded-2xl border p-4 shadow-[var(--shadow-card)] transition-colors cursor-pointer',
            statusFilter === ApplicationRecordStatus.NEW_SUBMISSION && !customerFilter
              ? 'bg-white border-[#C9A13B] ring-1 ring-[#C9A13B]/35'
              : 'bg-white border-[#DFE5EC] hover:border-[#C9A13B]',
          ].join(' ')}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-[#4B5565]">
              طلبات جديدة بانتظار المراجعة
            </p>
            <span className="text-[12px] font-bold text-[#88681C]">تصفية مباشرة</span>
          </div>
          <p className="mt-1.5 text-2xl font-bold text-[#161616] font-nums">
            {pendingReviewCount}
          </p>
        </button>
      </div>

      <AdminDataTable
        data={tableRows}
        columns={tableColumns}
        getRowKey={(row) => row.id}
        isLoading={isLoading}
        loadingText="جاري تحميل سجل طلبات التأشيرة..."
        emptyTitle="لا توجد طلبات مطابقة للعرض حالياً"
        emptyDescription="بمجرد إرسال طلب جديد من صفحة التقديم أو تعديل معايير البحث ستظهر النتائج هنا."
        defaultPageSize={25}
        columnsStorageKey="nashka_orders_columns_v1"
        onRowClick={(row) => onSelectApplication(row.id)}
        toolbar={
          <div className="space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-bold text-[#1B1C54]">
                  سجل طلبات التأشيرة السياحية
                </h1>
                <p className="text-xs text-[#4B5565]">
                  انقر على أي صف لفتح ملف الطلب الكامل مع التبويبات الخمسة
                </p>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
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
                    className="w-full sm:w-64 min-h-[40px] pr-10 pl-3.5 py-1.5 rounded-xl border border-[#DFE5EC] bg-white text-sm text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
                  />
                </div>

                <select
                  aria-label="تصفية حسب حالة الطلب"
                  value={statusFilter}
                  onChange={(e) =>
                    onStatusFilterChange(e.target.value as 'all' | ApplicationRecordStatus)
                  }
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#DFE5EC] bg-white text-sm font-semibold text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
                >
                  {STATUS_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leadingIcon={Filter}
                  onClick={() => setSecondaryFiltersOpen((prev) => !prev)}
                  className="min-h-[40px]"
                >
                  <span>فلاتر إضافية</span>
                </Button>

                {canExportCsv && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leadingIcon={FileSpreadsheet}
                    disabled={tableRows.length === 0}
                    onClick={() => onExportCsv(tableRows)}
                    className="min-h-[40px]"
                  >
                    <span>تصدير CSV</span>
                  </Button>
                )}
              </div>
            </div>

            {secondaryFiltersOpen && (
              <div className="p-3 rounded-xl bg-white border border-[#DFE5EC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#4B5565] mb-1">
                    تصفية حسب الموظف المتابع
                  </label>
                  <select
                    value={assigneeFilter}
                    onChange={(e) => setAssigneeFilter(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#DFE5EC] bg-[#F7F8FB] text-xs font-semibold text-[#161616]"
                  >
                    <option value="all">الجميع</option>
                    <option value="unassigned">غير معين بعد</option>
                    {assigneeOptions.map((opt) => (
                      <option key={opt.email} value={opt.email}>
                        {opt.nameAr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4B5565] mb-1">
                    تصفية حسب جاهزية المستندات
                  </label>
                  <select
                    value={docReadinessFilter}
                    onChange={(e) =>
                      setDocReadinessFilter(
                        e.target.value as 'all' | 'pending' | 'approved' | 'replacement_required'
                      )
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#DFE5EC] bg-[#F7F8FB] text-xs font-semibold text-[#161616]"
                  >
                    <option value="all">جميع حالات المستندات</option>
                    <option value="pending">توجد مستندات بانتظار الفحص</option>
                    <option value="replacement_required">مطلوب استبدال مستند</option>
                    <option value="approved">توجد مستندات معتمدة</option>
                  </select>
                </div>
              </div>
            )}

            {customerFilter && (
              <div className="rounded-xl bg-[#EEF1FA] border border-[#C6CBEB] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#2E2F7F]">
                <span>
                  عرض طلبات العميل: {customerFilter.fullName}{' '}
                  <span className="font-nums tabular-nums mx-1" dir="ltr">
                    ({customerFilter.phoneNumber})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onClearCustomerFilter}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#C6CBEB] text-[#2E2F7F] hover:bg-[#2E2F7F] hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>مسح تصفية العميل</span>
                </button>
              </div>
            )}
          </div>
        }
        renderMobileCard={(app) => (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-base font-bold text-[#161616] truncate">{app.fullName}</p>
                <p
                  className="text-xs font-bold text-[#2E2F7F] font-nums tabular-nums mt-0.5 text-right"
                  dir="ltr"
                >
                  {app.referenceId}
                </p>
              </div>
              <ApplicationStatusBadge status={app.status} />
            </div>

            <div className="flex items-center justify-between text-xs text-[#4B5565]">
              <span className="font-nums" dir="ltr">
                {app.phoneNumber}
              </span>
              <span className="font-bold font-nums text-[#1B1C54]">
                {formatEgpAmount(app.totalAmountEgp)} ج.م ({app.applicantsCount})
              </span>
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
        )}
      />
    </div>
  );
}
