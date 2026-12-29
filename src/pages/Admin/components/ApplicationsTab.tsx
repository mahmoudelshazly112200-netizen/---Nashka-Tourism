import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Check,
  CheckCircle2,
  CreditCard,
  Eye,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  NotebookPen,
  RefreshCw,
  Save,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  AdminApplicationRecord,
  ApplicationApplicantItem,
  ApplicationRecordStatus,
  DocumentVerificationStatus,
  PaymentConfirmationSource,
  StaffDirectoryEntry,
} from '../../../types/admin';
import {
  formatApplicantsLabel,
  formatEgpAmount,
  formatFileSize,
  formatOrdersCountLabel,
  getApplicationStatusLabel,
  getBankStatementStatusLabel,
} from '../../../utils/formatters';
import {
  buildCustomerWhatsappHref,
  getSiteOrigin,
  normalizeWhatsappDigits,
} from '../../../constants/brand';
import { ApplicationStatusBadge, DocumentStatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { BOOTSTRAPPED_SUPER_ADMIN_EMAIL } from '../../../firebase';
import {
  ActionMenu,
  AdminBadge,
  AdminButton,
  ConfirmDialog,
  FilterPanel,
  InlineAlert,
  PageHeader,
  SearchBar,
  useNotificationCenter,
} from '../../../components/admin';
import { AdminDataTable, AdminTableColumn } from './AdminDataTable';
import { ActiveInlinePreview, InlineDocumentViewer } from './InlineDocumentViewer';

export interface ActiveCustomerFilter {
  fullName: string;
  phoneNumber: string;
}

export interface BulkActionOutcome {
  ok: boolean;
  updatedIds: string[];
  skippedCount: number;
  failedCount: number;
  errorMessage?: string;
}

export interface SingleActionOutcome {
  ok: boolean;
  errorMessage?: string;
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
  canQualifyApplication: boolean;
  canManagePayments: boolean;
  canSoftDeleteRecords: boolean;
  canPermanentDeleteOrders?: boolean;
  canExportCsv: boolean;
  isSuperAdmin: boolean;
  inlinePreview: ActiveInlinePreview | null;
  previewError?: string | null;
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
  onQualifyApplication: (
    record: AdminApplicationRecord,
    options?: { note?: string; retryCapiOnly?: boolean }
  ) => Promise<boolean>;
  onConfirmApplicationPayment: (
    record: AdminApplicationRecord,
    payload: {
      paidAmountEgp: number;
      paymentSource: PaymentConfirmationSource;
      paymentReference: string;
      retryCapiOnly?: boolean;
    }
  ) => Promise<boolean>;
  onSoftDeleteApplication: (
    record: AdminApplicationRecord,
    reason: string
  ) => Promise<SingleActionOutcome>;
  onPermanentDeleteApplication?: (
    record: AdminApplicationRecord
  ) => Promise<SingleActionOutcome>;
  onBulkStatusUpdate: (
    selectedRecords: AdminApplicationRecord[],
    nextStatus: ApplicationRecordStatus,
    reason?: string
  ) => Promise<BulkActionOutcome>;
  onBulkSoftDelete: (
    selectedRecords: AdminApplicationRecord[],
    reason: string
  ) => Promise<BulkActionOutcome>;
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
  { value: ApplicationRecordStatus.CUSTOMER_NO_ANSWER, label: 'العميل لا يرد على الهاتف' },
  { value: ApplicationRecordStatus.CUSTOMER_POSTPONED, label: 'العميل طلب التأجيل' },
  { value: ApplicationRecordStatus.CONTACT_REQUESTED, label: 'مطلوب التواصل معنا' },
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

const PAYMENT_SOURCE_OPTIONS: { value: PaymentConfirmationSource; labelAr: string }[] = [
  { value: 'bank_transfer', labelAr: 'تحويل بنكي' },
  { value: 'instapay', labelAr: 'إنستاباي (InstaPay)' },
  { value: 'cash_office', labelAr: 'تحصيل نقدي بالمقر' },
  { value: 'pos_card', labelAr: 'بطاقة بنكية (POS)' },
  { value: 'online_gateway', labelAr: 'بوابة دفع إلكتروني' },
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
  tone: 'success' | 'warning' | 'danger';
} {
  const docs = (app.documents || []).filter((d) => !d.softDelete);
  const approvedCount = docs.filter(
    (d) => d.verificationStatus === DocumentVerificationStatus.APPROVED
  ).length;
  const hasReplacement = docs.some(
    (d) => d.verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED
  );
  if (hasReplacement) {
    return { labelAr: 'مطلوب استبدال', tone: 'danger' };
  }
  if (docs.length > 0 && approvedCount === docs.length) {
    return { labelAr: `مكتمل (${approvedCount}/${docs.length})`, tone: 'success' };
  }
  return { labelAr: `معتمد (${approvedCount}/${docs.length || 2})`, tone: 'warning' };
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
  canQualifyApplication,
  canManagePayments,
  canSoftDeleteRecords,
  canPermanentDeleteOrders = false,
  canExportCsv,
  isSuperAdmin,
  inlinePreview,
  previewError = null,
  isOpeningDocKey,
  onSearchChange,
  onStatusFilterChange,
  onClearCustomerFilter,
  onSelectApplication,
  onExportCsv,
  onStatusUpdate,
  onUpdateApplicationDetails,
  onRetryWhatsappConfirmation,
  onQualifyApplication,
  onConfirmApplicationPayment,
  onSoftDeleteApplication,
  onPermanentDeleteApplication,
  onBulkStatusUpdate,
  onBulkSoftDelete,
  onOpenDocumentPreview,
  onCloseDocumentPreview,
  onDocumentReviewUpdate,
}: ApplicationsTabProps) {
  const { notify } = useNotificationCenter();
  const [assigneeFilter, setAssigneeFilter] = useState<'all' | 'unassigned' | string>('all');
  const [docReadinessFilter, setDocReadinessFilter] = useState<
    'all' | 'pending' | 'approved' | 'replacement_required'
  >('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'confirmed' | 'unpaid'>('all');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatusTarget, setBulkStatusTarget] = useState<ApplicationRecordStatus>(
    ApplicationRecordStatus.DOCUMENTS_UNDER_REVIEW
  );
  const [bulkConfirmState, setBulkConfirmState] = useState<{
    mode: 'status' | 'soft_delete';
    records: AdminApplicationRecord[];
  } | null>(null);
  const [bulkConfirmError, setBulkConfirmError] = useState<string | null>(null);
  const [isBulkBusy, setIsBulkBusy] = useState(false);

  const [trashTargetRecord, setTrashTargetRecord] = useState<AdminApplicationRecord | null>(null);
  const [singleTrashError, setSingleTrashError] = useState<string | null>(null);
  const [isTrashingSingle, setIsTrashingSingle] = useState(false);

  const [permanentDeleteTarget, setPermanentDeleteTarget] =
    useState<AdminApplicationRecord | null>(null);
  const [permanentDeleteError, setPermanentDeleteError] = useState<string | null>(null);
  const [isDeletingPermanent, setIsDeletingPermanent] = useState(false);

  const [detailSubTab, setDetailSubTab] = useState<OrderDetailSubTab>('overview');
  const [draftStatus, setDraftStatus] = useState<ApplicationRecordStatus>(
    selectedApplication?.status || ApplicationRecordStatus.NEW_SUBMISSION
  );
  const [statusNote, setStatusNote] = useState('');
  const [statusReasonError, setStatusReasonError] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isRetryingWhatsapp, setIsRetryingWhatsapp] = useState(false);

  // Qualification (QualifiedLead) & Payment Confirmation (Purchase)
  const [qualifyNote, setQualifyNote] = useState('');
  const [isQualifying, setIsQualifying] = useState(false);
  const [qualifyError, setQualifyError] = useState('');
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [paymentSourceInput, setPaymentSourceInput] =
    useState<PaymentConfirmationSource>('bank_transfer');
  const [paymentRefInput, setPaymentRefInput] = useState('');
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');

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
      setQualifyNote(selectedApplication.qualification?.note || '');
      setIsQualifying(false);
      setQualifyError('');
      setPaidAmountInput(
        String(selectedApplication.payment?.paidAmountEgp || selectedApplication.totalAmountEgp || '')
      );
      setPaymentSourceInput(selectedApplication.payment?.paymentSource || 'bank_transfer');
      setPaymentRefInput(selectedApplication.payment?.paymentReference || '');
      setIsConfirmingPayment(false);
      setPaymentError('');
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

  // Clear stale selection entries when records change
  useEffect(() => {
    const validIds = new Set(records.map((r) => r.id));
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set<string>();
      prev.forEach((id) => {
        if (validIds.has(id)) next.add(id);
      });
      return next.size === prev.size ? prev : next;
    });
  }, [records]);

  const assigneeOptions = useMemo(() => {
    return [
      {
        email: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        nameAr: 'المدير العام (الإدارة الرئيسية)',
      },
      ...staffEntries.map((s) => ({
        email: s.email,
        nameAr: s.displayName,
      })),
    ];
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
          (d) => !d.softDelete && d.verificationStatus === docReadinessFilter
        );
        if (!hasMatch) return false;
      }

      if (paymentFilter === 'confirmed' && app.payment?.status !== 'confirmed') return false;
      if (paymentFilter === 'unpaid' && app.payment?.status === 'confirmed') return false;
      return true;
    });
  }, [filteredApplications, assigneeFilter, docReadinessFilter, paymentFilter]);

  const selectedRecords = useMemo(
    () => tableRows.filter((row) => selectedIds.has(row.id)),
    [tableRows, selectedIds]
  );

  const activeSecondaryFiltersCount =
    (assigneeFilter !== 'all' ? 1 : 0) +
    (docReadinessFilter !== 'all' ? 1 : 0) +
    (paymentFilter !== 'all' ? 1 : 0);

  const hasAnyFilters =
    Boolean(searchQuery.trim()) ||
    statusFilter !== 'all' ||
    Boolean(customerFilter) ||
    activeSecondaryFiltersCount > 0;

  const toggleSelectKey = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectPage = (pageKeys: string[], selectAll: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const k of pageKeys) {
        if (selectAll) next.add(k);
        else next.delete(k);
      }
      return next;
    });
  };

  const openSingleTrashDialog = (record: AdminApplicationRecord) => {
    setSingleTrashError(null);
    setTrashTargetRecord(record);
  };

  const openBulkConfirmDialog = (mode: 'status' | 'soft_delete') => {
    if (selectedRecords.length === 0) return;
    setBulkConfirmError(null);
    setBulkConfirmState({ mode, records: [...selectedRecords] });
  };

  const handleConfirmSingleSoftDelete = async (reason: string) => {
    if (!trashTargetRecord) return;
    setIsTrashingSingle(true);
    setSingleTrashError(null);
    try {
      const outcome = await onSoftDeleteApplication(trashTargetRecord, reason);
      if (outcome.ok) {
        notify({
          type: 'success',
          title: 'تم نقل الطلب إلى سلة المحذوفات',
          message: `${trashTargetRecord.referenceId} — يمكنك استعادته لاحقاً من الإعدادات ← سلة المحذوفات`,
        });
        setTrashTargetRecord(null);
        setSingleTrashError(null);
      } else {
        setSingleTrashError(outcome.errorMessage || 'تعذر نقل الطلب إلى سلة المحذوفات');
      }
    } finally {
      setIsTrashingSingle(false);
    }
  };

  const openPermanentDeleteDialog = (record: AdminApplicationRecord) => {
    setPermanentDeleteError(null);
    setPermanentDeleteTarget(record);
  };

  const handleConfirmPermanentDelete = async () => {
    if (!permanentDeleteTarget || !onPermanentDeleteApplication) return;
    setIsDeletingPermanent(true);
    setPermanentDeleteError(null);
    try {
      const outcome = await onPermanentDeleteApplication(permanentDeleteTarget);
      if (outcome.ok) {
        notify({
          type: 'success',
          title: 'تم حذف الطلب نهائياً',
          message: `${permanentDeleteTarget.referenceId} — تمت إزالة السجل بشكل دائم.`,
        });
        setPermanentDeleteTarget(null);
        setPermanentDeleteError(null);
      } else {
        setPermanentDeleteError(outcome.errorMessage || 'تعذر حذف الطلب نهائياً');
      }
    } finally {
      setIsDeletingPermanent(false);
    }
  };

  const handleBulkConfirmSubmit = async (reason: string) => {
    if (!bulkConfirmState || bulkConfirmState.records.length === 0) {
      setBulkConfirmState(null);
      return;
    }
    setIsBulkBusy(true);
    setBulkConfirmError(null);
    try {
      const { mode, records: targetRecords } = bulkConfirmState;
      const outcome =
        mode === 'status'
          ? await onBulkStatusUpdate(targetRecords, bulkStatusTarget, reason || undefined)
          : await onBulkSoftDelete(targetRecords, reason);

      if (outcome.updatedIds.length > 0) {
        const doneSet = new Set(outcome.updatedIds);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          doneSet.forEach((id) => next.delete(id));
          return next;
        });
        setBulkConfirmState((prev) => {
          if (!prev) return null;
          const remaining = prev.records.filter((r) => !doneSet.has(r.id));
          return remaining.length > 0 && outcome.failedCount > 0
            ? { ...prev, records: remaining }
            : null;
        });
      }

      if (outcome.failedCount === 0 && outcome.ok) {
        const parts = [
          mode === 'soft_delete'
            ? `تم نقل ${formatOrdersCountLabel(outcome.updatedIds.length)} إلى سلة المحذوفات`
            : `تم تحديث حالة ${formatOrdersCountLabel(outcome.updatedIds.length)}`,
        ];
        if (outcome.skippedCount > 0) {
          parts.push(`وتم تخطي ${formatOrdersCountLabel(outcome.skippedCount)}`);
        }
        notify({
          type: outcome.skippedCount > 0 ? 'warning' : 'success',
          title: mode === 'soft_delete' ? 'اكتمل النقل الجماعي' : 'اكتمل التحديث الجماعي',
          message: parts.join(' '),
        });
        setBulkConfirmError(null);
        setBulkConfirmState(null);
      } else {
        const msg =
          outcome.errorMessage ||
          (mode === 'soft_delete'
            ? 'تعذر نقل الطلبات المحددة إلى سلة المحذوفات'
            : 'تعذر تحديث حالة الطلبات المحددة');
        setBulkConfirmError(msg);
        if (outcome.updatedIds.length > 0) {
          notify({
            type: 'warning',
            title: 'تم تنفيذ جزء من العملية فقط',
            message: `نجح: ${outcome.updatedIds.length} · فشل: ${outcome.failedCount}`,
          });
        }
      }
    } finally {
      setIsBulkBusy(false);
    }
  };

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
        notify({ type: 'success', title: 'تم تحديث حالة الطلب' });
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
        notify({ type: 'success', title: 'تم حفظ بيانات المتابعة' });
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
        notify({ type: 'success', title: 'تم حفظ موعد البصمة الحيوية' });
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
        notify({ type: 'success', title: 'تم حفظ قائمة المتقدمين' });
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

  const handleQualifySubmit = async (e: React.FormEvent, retryCapiOnly = false) => {
    e.preventDefault();
    if (!selectedApplication || !canQualifyApplication) return;
    setQualifyError('');
    setDetailFeedback(null);
    setIsQualifying(true);
    try {
      const ok = await onQualifyApplication(selectedApplication, {
        note: qualifyNote.trim() || undefined,
        retryCapiOnly,
      });
      if (ok) {
        setDetailFeedback(
          retryCapiOnly
            ? 'تمت إعادة إرسال حدث QualifiedLead إلى الخادم.'
            : 'تم تسجيل تأهيل العميل مبيعياً بنجاح.'
        );
      }
    } catch (err) {
      setQualifyError(err instanceof Error ? err.message : 'تعذر تأهيل العميل');
    } finally {
      setIsQualifying(false);
    }
  };

  const handleConfirmPaymentSubmit = async (e: React.FormEvent, retryCapiOnly = false) => {
    e.preventDefault();
    if (!selectedApplication || !canManagePayments) return;
    setPaymentError('');
    setDetailFeedback(null);

    const parsedAmount = retryCapiOnly
      ? selectedApplication.payment?.paidAmountEgp || 0
      : Number(paidAmountInput);
    const effectiveSource = retryCapiOnly
      ? selectedApplication.payment?.paymentSource || paymentSourceInput
      : paymentSourceInput;
    const effectiveRef = retryCapiOnly
      ? selectedApplication.payment?.paymentReference || ''
      : paymentRefInput.trim();

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 500000) {
      setPaymentError('يرجى إدخال قيمة سداد صحيحة بالجنيه المصري (أكبر من 0 وحتى 500,000 ج.م).');
      return;
    }
    if (effectiveRef.length < 4) {
      setPaymentError('يرجى إدخال رقم مرجع السداد الفعلي (4 أحرف على الأقل).');
      return;
    }

    setIsConfirmingPayment(true);
    try {
      const ok = await onConfirmApplicationPayment(selectedApplication, {
        paidAmountEgp: parsedAmount,
        paymentSource: effectiveSource,
        paymentReference: effectiveRef,
        retryCapiOnly,
      });
      if (ok) {
        setDetailFeedback(
          retryCapiOnly
            ? 'تمت إعادة محاولة إرسال حدث Purchase (EGP).'
            : 'تم تأكيد السداد الفعلي وتسجيل حدث Purchase (EGP) بنجاح.'
        );
      }
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : 'تعذر تأكيد السداد');
    } finally {
      setIsConfirmingPayment(false);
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

  // §24: 8 Essential Default Columns + 2 Optional (hidden by default) + 1 Primary Action + ActionMenu
  const tableColumns = useMemo<AdminTableColumn<AdminApplicationRecord>[]>(
    () => [
      {
        key: 'referenceId',
        header: 'رقم المرجع',
        widthClass: 'w-[140px]',
        sortValue: (row) => row.referenceId,
        renderCell: (row) => (
          <span
            className="text-[12px] font-bold text-[var(--admin-primary)] font-nums block truncate text-right"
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
        widthClass: 'w-[180px]',
        sortValue: (row) => row.fullName,
        renderCell: (row) => (
          <div className="min-w-0">
            <p className="font-bold text-[var(--admin-text-primary)] truncate" title={row.fullName}>
              {row.fullName}
            </p>
            <p className="text-[12px] text-[var(--admin-text-secondary)] truncate">
              {row.nationality}
            </p>
          </div>
        ),
      },
      {
        key: 'phoneNumber',
        header: 'الهاتف',
        widthClass: 'w-[125px]',
        renderCell: (row) => (
          <span
            className="font-nums text-[12px] text-[var(--admin-text-primary)] block truncate text-right"
            dir="ltr"
          >
            {row.phoneNumber}
          </span>
        ),
      },
      {
        key: 'expectedTravelDate',
        header: 'تاريخ السفر',
        widthClass: 'w-[105px]',
        sortValue: (row) => row.expectedTravelDate,
        renderCell: (row) => (
          <span className="font-nums text-[12px] text-[var(--admin-text-primary)] block text-right" dir="ltr">
            {row.expectedTravelDate}
          </span>
        ),
      },
      {
        key: 'applicantsAndTotal',
        header: 'الأفراد / الإجمالي',
        widthClass: 'w-[130px]',
        sortValue: (row) => row.totalAmountEgp,
        renderCell: (row) => (
          <div className="text-[12px]">
            <span className="font-bold text-[var(--admin-primary-dark)] font-nums block">
              {formatEgpAmount(row.totalAmountEgp)} ج.م
            </span>
            <span className="text-[var(--admin-text-secondary)]">
              {formatApplicantsLabel(row.applicantsCount)}
            </span>
          </div>
        ),
      },
      {
        key: 'paymentStatus',
        header: 'السداد',
        widthClass: 'w-[115px]',
        sortValue: (row) => (row.payment?.status === 'confirmed' ? 1 : 0),
        renderCell: (row) =>
          row.payment?.status === 'confirmed' ? (
            <AdminBadge tone="success" label="مسدد" icon={CheckCircle2} />
          ) : (
            <AdminBadge tone="warning" label="معلق" />
          ),
      },
      {
        key: 'docReadiness',
        header: 'المستندات',
        widthClass: 'w-[125px]',
        optional: true,
        defaultHidden: true,
        renderCell: (row) => {
          const info = getDocReadinessSummary(row);
          return <AdminBadge tone={info.tone} label={info.labelAr} />;
        },
      },
      {
        key: 'assignedToNameAr',
        header: 'المسؤول',
        widthClass: 'w-[135px]',
        optional: true,
        defaultHidden: true,
        renderCell: (row) => (
          <span
            className="text-[12px] text-[var(--admin-text-secondary)] block truncate"
            title={row.assignedToNameAr || 'غير معين'}
          >
            {row.assignedToNameAr || 'غير معين'}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'الحالة',
        widthClass: 'w-[145px]',
        sortValue: (row) => row.status,
        renderCell: (row) => <ApplicationStatusBadge status={row.status} />,
      },
      {
        key: 'actions',
        header: 'الإجراءات',
        widthClass: 'w-[130px]',
        align: 'left',
        renderCell: (row) => {
          const hasWhatsapp = Boolean(normalizeWhatsappDigits(row.phoneNumber));
          return (
            <div
              className="inline-flex items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <AdminButton
                variant="secondary"
                size="sm"
                leadingIcon={Eye}
                onClick={() => onSelectApplication(row.id)}
              >
                فتح
              </AdminButton>
              <ActionMenu
                label={`خيارات الطلب ${row.referenceId}`}
                items={[
                  {
                    id: 'whatsapp',
                    label: 'مراسلة واتساب',
                    icon: MessageCircle,
                    hidden: !hasWhatsapp,
                    onSelect: () => {
                      window.open(
                        buildAdminStatusWhatsappHref(row),
                        '_blank',
                        'noopener,noreferrer'
                      );
                    },
                  },
                  {
                    id: 'trash',
                    label: 'نقل لسلة المحذوفات',
                    icon: Trash2,
                    destructive: true,
                    hidden:
                      !canSoftDeleteRecords ||
                      ((row.status === ApplicationRecordStatus.VISA_ISSUED ||
                        row.payment?.status === 'confirmed') &&
                        !isSuperAdmin),
                    onSelect: () => openSingleTrashDialog(row),
                  },
                  {
                    id: 'permanent-delete',
                    label: 'حذف نهائي دائم',
                    icon: Trash2,
                    destructive: true,
                    hidden:
                      !canPermanentDeleteOrders ||
                      !onPermanentDeleteApplication ||
                      row.status === ApplicationRecordStatus.VISA_ISSUED ||
                      row.payment?.status === 'confirmed',
                    onSelect: () => openPermanentDeleteDialog(row),
                  },
                ]}
              />
            </div>
          );
        },
      },
    ],
    [
      onSelectApplication,
      canSoftDeleteRecords,
      canPermanentDeleteOrders,
      onPermanentDeleteApplication,
      isSuperAdmin,
    ]
  );

  // =========================================================================
  // STANDALONE TABBED ORDER DETAIL VIEW (§25)
  // =========================================================================
  if (selectedApplication) {
    const DETAIL_TABS: { key: OrderDetailSubTab; labelAr: string; Icon: typeof FileText }[] = [
      { key: 'overview', labelAr: 'نظرة عامة والحالة', Icon: FileText },
      { key: 'applicants', labelAr: `المتقدمون (${selectedApplication.applicantsCount})`, Icon: Users },
      {
        key: 'documents',
        labelAr: `المستندات (${selectedApplication.documents.filter((d) => !d.softDelete).length})`,
        Icon: CheckCircle2,
      },
      { key: 'biometrics_comms', labelAr: 'البصمة وواتساب', Icon: CalendarClock },
      { key: 'notes_history', labelAr: 'الملاحظات والتعيين والسجل', Icon: NotebookPen },
    ];

    return (
      <div className="space-y-5">
        <div className="admin-card overflow-hidden">
          {/* Header Bar */}
          <div className="p-5 bg-[var(--admin-surface-muted)] border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="text-[13px] font-bold text-[var(--admin-gold-text)] font-nums"
                  dir="ltr"
                >
                  {selectedApplication.referenceId}
                </span>
                <ApplicationStatusBadge status={selectedApplication.status} />
                {selectedApplication.assignedToNameAr && (
                  <AdminBadge
                    tone="primary"
                    icon={UserCheck}
                    label={`المسؤول: ${selectedApplication.assignedToNameAr}`}
                  />
                )}
              </div>
              <h1 className="text-[20px] font-bold text-[var(--admin-primary-dark)]">
                {selectedApplication.fullName}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {normalizeWhatsappDigits(selectedApplication.phoneNumber) && (
                <Button
                  href={buildAdminStatusWhatsappHref(selectedApplication)}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="whatsapp"
                  size="sm"
                  leadingIcon={MessageCircle}
                >
                  <span>واتساب العميل</span>
                </Button>
              )}
              <AdminButton
                variant="secondary"
                size="md"
                leadingIcon={ArrowRight}
                onClick={() => {
                  onCloseDocumentPreview();
                  onSelectApplication(null);
                }}
              >
                العودة إلى سجل الطلبات
              </AdminButton>
              {(canSoftDeleteRecords || canPermanentDeleteOrders) && (
                <ActionMenu
                  items={[
                    {
                      id: 'trash-selected',
                      label: 'نقل لسلة المحذوفات',
                      icon: Trash2,
                      destructive: true,
                      hidden: !canSoftDeleteRecords,
                      disabled:
                        (selectedApplication.status === ApplicationRecordStatus.VISA_ISSUED ||
                          selectedApplication.payment?.status === 'confirmed') &&
                        !isSuperAdmin,
                      onSelect: () => openSingleTrashDialog(selectedApplication),
                    },
                    {
                      id: 'permanent-delete-selected',
                      label: 'حذف نهائي دائم',
                      icon: Trash2,
                      destructive: true,
                      hidden:
                        !canPermanentDeleteOrders ||
                        !onPermanentDeleteApplication ||
                        selectedApplication.status === ApplicationRecordStatus.VISA_ISSUED ||
                        selectedApplication.payment?.status === 'confirmed',
                      onSelect: () => openPermanentDeleteDialog(selectedApplication),
                    },
                  ]}
                />
              )}
            </div>
          </div>

          {/* Sub-Tabs Navigation Bar */}
          <div
            role="tablist"
            aria-label="أقسام تفاصيل الطلب"
            className="px-5 pt-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] flex flex-wrap gap-1.5"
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
                    'px-3.5 py-2.5 rounded-t-[var(--admin-radius-btn)] text-[13px] font-bold inline-flex items-center gap-2 border-b-2 admin-transition cursor-pointer',
                    active
                      ? 'border-[var(--admin-primary)] text-[var(--admin-primary)] bg-[var(--admin-surface-muted)]'
                      : 'border-transparent text-[var(--admin-text-secondary)] hover:text-[var(--admin-primary-dark)]',
                  ].join(' ')}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{labelAr}</span>
                </button>
              );
            })}
          </div>

          {detailFeedback && (
            <div className="mx-5 mt-4">
              <InlineAlert
                type="success"
                title={detailFeedback}
                action={
                  <button
                    type="button"
                    onClick={() => setDetailFeedback(null)}
                    className="text-[var(--admin-success)] cursor-pointer"
                    aria-label="إغلاق التنبيه"
                  >
                    <X size={16} />
                  </button>
                }
              />
            </div>
          )}

          {/* TAB 1: OVERVIEW & STATUS + QUALIFICATION & PAYMENT */}
          {detailSubTab === 'overview' && (
            <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-[var(--admin-surface-muted)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
                <div>
                  <span className="text-[12px] text-[var(--admin-text-secondary)] block">
                    رقم الهاتف / واتساب
                  </span>
                  <span
                    className="font-bold text-[var(--admin-text-primary)] font-nums inline-block mt-0.5"
                    dir="ltr"
                  >
                    {selectedApplication.phoneNumber}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[var(--admin-text-secondary)] block">
                    الجنسية والمهنة
                  </span>
                  <span className="font-bold text-[var(--admin-text-primary)] block mt-0.5">
                    {selectedApplication.nationality} · {selectedApplication.currentProfession}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[var(--admin-text-secondary)] block">
                    تاريخ السفر المتوقع
                  </span>
                  <span
                    className="font-bold text-[var(--admin-text-primary)] font-nums inline-block mt-0.5"
                    dir="ltr"
                  >
                    {selectedApplication.expectedTravelDate}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[var(--admin-text-secondary)] block">
                    الأفراد والإجمالي
                  </span>
                  <span className="font-bold text-[var(--admin-primary)] font-nums block mt-0.5">
                    {formatApplicantsLabel(selectedApplication.applicantsCount)} ·{' '}
                    {formatEgpAmount(selectedApplication.totalAmountEgp)} ج.م
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[var(--admin-text-secondary)] block">
                    حالة كشف الحساب البنكي
                  </span>
                  <span className="font-bold text-[var(--admin-text-primary)] block mt-0.5">
                    {getBankStatementStatusLabel(selectedApplication.bankStatementStatus)}
                  </span>
                </div>
                <div>
                  <span className="text-[12px] text-[var(--admin-text-secondary)] block">
                    تاريخ تسجيل الطلب
                  </span>
                  <span className="font-bold font-nums text-[var(--admin-text-primary)] inline-block mt-0.5" dir="ltr">
                    {selectedApplication.createdAt.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
                <div className="sm:col-span-2 pt-2 border-t border-[var(--admin-border)]">
                  <span className="text-[12px] text-[var(--admin-text-secondary)] block">
                    ملاحظات المتقدم عند التسجيل
                  </span>
                  <p className="text-[13px] text-[var(--admin-text-primary)] mt-1 leading-relaxed">
                    {selectedApplication.explanatoryNotes || 'لا توجد ملاحظات مرفقة من المتقدم'}
                  </p>
                </div>
              </div>

              {/* Status Transition Control */}
              <div className="lg:col-span-5 bg-[var(--admin-surface-muted)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-[var(--admin-text-secondary)]">
                    الحالة الحالية للطلب
                  </span>
                  <ApplicationStatusBadge status={selectedApplication.status} />
                </div>

                {canEditSelectedStatus ? (
                  <form onSubmit={(e) => void handleSaveStatus(e)} className="space-y-3 pt-1">
                    <div>
                      <label
                        htmlFor="detail-status-select"
                        className="block text-[12px] font-bold text-[var(--admin-text-primary)] mb-1"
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
                        className="admin-field w-full h-11 px-3 font-semibold"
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
                        className="block text-[12px] font-semibold text-[var(--admin-text-secondary)] mb-1"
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
                        className="admin-field w-full h-11 px-3"
                      />
                      {statusReasonError && (
                        <p className="mt-1 text-[12px] font-bold text-[var(--admin-danger)]">
                          {statusReasonError}
                        </p>
                      )}
                    </div>

                    <AdminButton
                      type="submit"
                      variant="primary"
                      size="md"
                      fullWidth
                      loading={isUpdatingStatus}
                      disabled={draftStatus === selectedApplication.status && !statusNote.trim()}
                    >
                      حفظ تحديث الحالة
                    </AdminButton>
                  </form>
                ) : (
                  <p className="text-[12px] font-semibold text-[var(--admin-text-secondary)] pt-2 leading-relaxed">
                    {isClosedForNonSuperAdmin
                      ? 'تم إغلاق هذا الطلب؛ تقتصر إعادة فتح الطلبات المغلقة على المدير العام فقط'
                      : 'دورك الحالي للعرض فقط — تحديث حالة الطلب مخصص لمدير عمليات التأشيرات أو المدير العام'}
                  </p>
                )}
              </div>

              {/* Qualification (QualifiedLead) & Confirmed Payment (Purchase EGP) Panels */}
              <div className="lg:col-span-12 grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
                {/* Panel 1: Sales Qualification -> QualifiedLead */}
                <div
                  data-testid="order-qualification-panel"
                  className="bg-[var(--admin-surface-muted)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BadgeCheck size={20} className="text-[var(--admin-gold-text)] shrink-0" />
                      <div>
                        <h2 className="text-[14px] font-bold text-[var(--admin-primary-dark)]">
                          تأهيل العميل مبيعياً (QualifiedLead)
                        </h2>
                        <p className="text-[12px] text-[var(--admin-text-secondary)]">
                          لا يُرسل حدث QualifiedLead إلا بعد اعتماد التأهيل الفعلي من الإدارة
                        </p>
                      </div>
                    </div>
                    {selectedApplication.qualification ? (
                      <AdminBadge tone="success" label="مؤهل مبيعياً" icon={CheckCircle2} />
                    ) : (
                      <AdminBadge tone="neutral" label="غير مؤهل بعد" />
                    )}
                  </div>

                  {selectedApplication.qualification ? (
                    <div className="space-y-2 text-[12px] pt-2 border-t border-[var(--admin-border)]">
                      <p className="text-[var(--admin-text-secondary)]">
                        تاريخ التأهيل:{' '}
                        <span className="font-nums font-bold text-[var(--admin-text-primary)]" dir="ltr">
                          {selectedApplication.qualification.qualifiedAtIso
                            .slice(0, 19)
                            .replace('T', ' ')}
                        </span>{' '}
                        · بواسطة{' '}
                        <span className="font-semibold text-[var(--admin-primary)] font-en" dir="ltr">
                          {selectedApplication.qualification.qualifiedByEmail}
                        </span>
                      </p>
                      {selectedApplication.qualification.note && (
                        <p className="text-[var(--admin-text-primary)] bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-[var(--admin-radius-btn)] px-2.5 py-1.5">
                          ملاحظة التأهيل: {selectedApplication.qualification.note}
                        </p>
                      )}
                      <div className="rounded-[var(--admin-radius-btn)] bg-[var(--admin-surface)] border border-[var(--admin-border)] p-2.5 space-y-1">
                        <p className="font-bold text-[var(--admin-primary-dark)]">
                          حالة Meta CAPI:{' '}
                          <span
                            className={
                              selectedApplication.qualification.capiSent
                                ? 'text-[var(--admin-success)]'
                                : 'text-[var(--admin-danger)]'
                            }
                          >
                            {selectedApplication.qualification.capiSent
                              ? 'تم الإرسال والاستلام من Meta'
                              : `لم يُستلم (${selectedApplication.qualification.capiSkippedReason || 'pending'})`}
                          </span>
                        </p>
                        <p className="font-nums text-[var(--admin-text-secondary)]" dir="ltr">
                          event_id={selectedApplication.qualification.capiEventId} · mode=
                          {selectedApplication.qualification.capiMode}
                          {selectedApplication.qualification.metaErrorCode
                            ? ` · meta_code=${selectedApplication.qualification.metaErrorCode}`
                            : ''}
                          {selectedApplication.qualification.metaErrorSubcode
                            ? ` · subcode=${selectedApplication.qualification.metaErrorSubcode}`
                            : ''}
                          {selectedApplication.qualification.fbtraceId
                            ? ` · fbtrace_id=${selectedApplication.qualification.fbtraceId}`
                            : ''}
                        </p>
                      </div>

                      {!selectedApplication.qualification.capiSent && canQualifyApplication && (
                        <AdminButton
                          variant="secondary"
                          size="sm"
                          leadingIcon={RefreshCw}
                          loading={isQualifying}
                          onClick={(e) => void handleQualifySubmit(e, true)}
                        >
                          إعادة إرسال QualifiedLead عبر CAPI
                        </AdminButton>
                      )}
                    </div>
                  ) : canQualifyApplication ? (
                    <form
                      onSubmit={(e) => void handleQualifySubmit(e, false)}
                      className="space-y-3 pt-2 border-t border-[var(--admin-border)]"
                    >
                      <div>
                        <label
                          htmlFor="qualify-note-input"
                          className="block text-[12px] font-bold text-[var(--admin-text-primary)] mb-1"
                        >
                          ملاحظة التأهيل البيعي (اختياري)
                        </label>
                        <input
                          id="qualify-note-input"
                          type="text"
                          value={qualifyNote}
                          onChange={(e) => setQualifyNote(e.target.value)}
                          maxLength={500}
                          placeholder="مثال: تم التحقق من الجدية وموعد السفر وكشف الحساب..."
                          className="admin-field w-full h-10 px-3"
                        />
                      </div>
                      {qualifyError && (
                        <p className="text-[12px] font-bold text-[var(--admin-danger)]">
                          {qualifyError}
                        </p>
                      )}
                      <AdminButton
                        type="submit"
                        variant="primary"
                        size="md"
                        fullWidth
                        leadingIcon={BadgeCheck}
                        loading={isQualifying}
                      >
                        تأكيد تأهيل العميل وإرسال QualifiedLead
                      </AdminButton>
                    </form>
                  ) : (
                    <p className="text-[12px] text-[var(--admin-text-secondary)] pt-2 border-t border-[var(--admin-border)]">
                      تأهيل العملاء مخصص لفريق المبيعات وإدارة العمليات والمدير العام فقط.
                    </p>
                  )}
                </div>

                {/* Panel 2: Verified Payment -> Purchase (EGP) */}
                <div
                  data-testid="order-payment-panel"
                  className="bg-[var(--admin-surface-muted)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CreditCard size={20} className="text-[var(--admin-primary)] shrink-0" />
                      <div>
                        <h2 className="text-[14px] font-bold text-[var(--admin-primary-dark)]">
                          تأكيد السداد الفعلي (Purchase — EGP)
                        </h2>
                        <p className="text-[12px] text-[var(--admin-text-secondary)]">
                          يُرسل حدث Purchase بالجنيه المصري فقط بعد التوثيق المالي الفعلي
                        </p>
                      </div>
                    </div>
                    {selectedApplication.payment?.status === 'confirmed' ? (
                      <AdminBadge tone="success" label="سداد مؤكد" icon={CheckCircle2} />
                    ) : (
                      <AdminBadge tone="warning" label="بانتظار السداد" />
                    )}
                  </div>

                  {selectedApplication.payment?.status === 'confirmed' ? (
                    <div className="space-y-2 text-[12px] pt-2 border-t border-[var(--admin-border)]">
                      <div className="grid grid-cols-2 gap-2.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-[var(--admin-radius-btn)] p-3">
                        <div>
                          <span className="text-[var(--admin-text-secondary)] block">
                            المبلغ المدفوع فعلياً
                          </span>
                          <span className="font-bold font-nums text-[var(--admin-success)]">
                            {formatEgpAmount(selectedApplication.payment.paidAmountEgp)} ج.م (EGP)
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--admin-text-secondary)] block">
                            مرجع السداد المالي
                          </span>
                          <span className="font-bold font-nums text-[var(--admin-text-primary)]" dir="ltr">
                            {selectedApplication.payment.paymentReference}
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--admin-text-secondary)] block">
                            وسيلة الدفع
                          </span>
                          <span className="font-bold text-[var(--admin-text-primary)]">
                            {PAYMENT_SOURCE_OPTIONS.find(
                              (opt) => opt.value === selectedApplication.payment?.paymentSource
                            )?.labelAr || selectedApplication.payment.paymentSource}
                          </span>
                        </div>
                        <div>
                          <span className="text-[var(--admin-text-secondary)] block">
                            تاريخ التأكيد
                          </span>
                          <span className="font-bold font-nums text-[var(--admin-text-primary)]" dir="ltr">
                            {selectedApplication.payment.confirmedAtIso
                              .slice(0, 19)
                              .replace('T', ' ')}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-[var(--admin-radius-btn)] bg-[var(--admin-surface)] border border-[var(--admin-border)] p-2.5 space-y-1">
                        <p className="font-bold text-[var(--admin-primary-dark)]">
                          حالة Meta Purchase CAPI:{' '}
                          <span
                            className={
                              selectedApplication.payment.capiSent
                                ? 'text-[var(--admin-success)]'
                                : 'text-[var(--admin-danger)]'
                            }
                          >
                            {selectedApplication.payment.capiSent
                              ? 'تم الإرسال والاستلام من Meta'
                              : `لم يُستلم (${selectedApplication.payment.capiSkippedReason || 'pending'})`}
                          </span>
                        </p>
                        <p className="font-nums text-[var(--admin-text-secondary)]" dir="ltr">
                          event_id={selectedApplication.payment.capiEventId} · mode=
                          {selectedApplication.payment.capiMode}
                          {selectedApplication.payment.metaErrorCode
                            ? ` · meta_code=${selectedApplication.payment.metaErrorCode}`
                            : ''}
                          {selectedApplication.payment.metaErrorSubcode
                            ? ` · subcode=${selectedApplication.payment.metaErrorSubcode}`
                            : ''}
                          {selectedApplication.payment.fbtraceId
                            ? ` · fbtrace_id=${selectedApplication.payment.fbtraceId}`
                            : ''}
                        </p>
                      </div>

                      {!selectedApplication.payment.capiSent && canManagePayments && (
                        <AdminButton
                          variant="secondary"
                          size="sm"
                          leadingIcon={RefreshCw}
                          loading={isConfirmingPayment}
                          onClick={(e) => void handleConfirmPaymentSubmit(e, true)}
                        >
                          إعادة إرسال حدث Purchase عبر CAPI
                        </AdminButton>
                      )}
                    </div>
                  ) : canManagePayments ? (
                    <form
                      onSubmit={(e) => void handleConfirmPaymentSubmit(e, false)}
                      className="space-y-3 pt-2 border-t border-[var(--admin-border)]"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="payment-amount-egp"
                            className="block text-[12px] font-bold text-[var(--admin-text-primary)] mb-1"
                          >
                            المبلغ الفعلي المدفوع (EGP) *
                          </label>
                          <input
                            id="payment-amount-egp"
                            type="number"
                            min={1}
                            max={500000}
                            step="1"
                            required
                            value={paidAmountInput}
                            onChange={(e) => setPaidAmountInput(e.target.value)}
                            className="admin-field w-full h-10 px-3 font-nums font-bold"
                            dir="ltr"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="payment-source-select"
                            className="block text-[12px] font-bold text-[var(--admin-text-primary)] mb-1"
                          >
                            وسيلة / مصدر السداد *
                          </label>
                          <select
                            id="payment-source-select"
                            value={paymentSourceInput}
                            onChange={(e) =>
                              setPaymentSourceInput(e.target.value as PaymentConfirmationSource)
                            }
                            className="admin-field w-full h-10 px-3 font-semibold"
                          >
                            {PAYMENT_SOURCE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.labelAr}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="payment-reference-input"
                          className="block text-[12px] font-bold text-[var(--admin-text-primary)] mb-1"
                        >
                          رقم مرجع السداد / الإيصال البنكي (4 أحرف فأكثر) *
                        </label>
                        <input
                          id="payment-reference-input"
                          type="text"
                          required
                          minLength={4}
                          maxLength={80}
                          value={paymentRefInput}
                          onChange={(e) => setPaymentRefInput(e.target.value)}
                          placeholder="مثال: INSTA-2026-99412 أو رقم التحويل البنكي..."
                          className="admin-field w-full h-10 px-3 font-nums"
                        />
                      </div>

                      {paymentError && (
                        <p className="text-[12px] font-bold text-[var(--admin-danger)]">
                          {paymentError}
                        </p>
                      )}

                      <AdminButton
                        type="submit"
                        variant="primary"
                        size="md"
                        fullWidth
                        leadingIcon={CreditCard}
                        loading={isConfirmingPayment}
                      >
                        تأكيد السداد النهائي وإرسال Purchase (EGP)
                      </AdminButton>
                    </form>
                  ) : (
                    <p className="text-[12px] text-[var(--admin-text-secondary)] pt-2 border-t border-[var(--admin-border)]">
                      تأكيد السداد المالي مقصور على مدير عمليات التأشيرات أو المدير العام فقط.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: GROUP APPLICANTS */}
          {detailSubTab === 'applicants' && (
            <form onSubmit={(e) => void handleSaveApplicantsSlots(e)} className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-[16px] font-bold text-[var(--admin-primary-dark)]">
                    قائمة المتقدمين المشمولين في الطلب ({draftApplicants.length})
                  </h2>
                  <p className="text-[12px] text-[var(--admin-text-secondary)] mt-0.5">
                    إدارة وتوثيق بيانات وجاهزية كل فرد ضمن الطلبات الفردية والعائلية والمجموعات.
                  </p>
                </div>
                {canUpdateApplicationStatus && (
                  <AdminButton
                    type="submit"
                    variant="primary"
                    size="sm"
                    leadingIcon={Save}
                    loading={isSavingDetails}
                  >
                    حفظ قائمة المتقدمين
                  </AdminButton>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {draftApplicants.map((slot, idx) => (
                  <div
                    key={slot.id}
                    className="p-4 rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-[var(--admin-primary)]">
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
                        className="admin-field h-8 px-2 text-[12px] font-semibold"
                      >
                        <option value="pending">البصمة: قيد الانتظار</option>
                        <option value="scheduled">البصمة: محدد موعد</option>
                        <option value="completed">البصمة: مكتملة</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[12px] font-bold text-[var(--admin-text-secondary)] mb-1">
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
                          className="admin-field w-full h-9 px-2.5 text-[13px] font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-bold text-[var(--admin-text-secondary)] mb-1">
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
                          className="admin-field w-full h-9 px-2.5 text-[13px]"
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
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-bold text-[var(--admin-primary-dark)]">
                  المستندات المرفقة
                </h2>
                <span className="text-[12px] text-[var(--admin-text-secondary)]">
                  فحص المستندات مستقل عن حالة الطلب الكلية
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedApplication.documents
                  .filter((d) => !d.softDelete)
                  .map((docItem) => {
                    const isPromptOpen = replacePromptDocId === docItem.id;
                    const isDocOpening =
                      isOpeningDocKey === `${selectedApplication.id}-${docItem.type}`;
                    return (
                      <div
                        key={docItem.id}
                        className="p-4 rounded-[var(--admin-radius-card)] bg-[var(--admin-surface-muted)] border border-[var(--admin-border)] flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText size={16} className="text-[var(--admin-primary)] shrink-0" />
                              <p className="text-[14px] font-bold text-[var(--admin-text-primary)]">
                                {docItem.labelAr}
                              </p>
                            </div>
                            <DocumentStatusBadge status={docItem.verificationStatus} />
                          </div>
                          <p
                            className="text-[12px] text-[var(--admin-text-secondary)] font-nums truncate text-right"
                            dir="ltr"
                          >
                            {docItem.fileName} ({formatFileSize(docItem.fileSizeBytes)})
                          </p>
                          {docItem.verificationStatus ===
                            DocumentVerificationStatus.REPLACEMENT_REQUIRED &&
                            docItem.replacementReason && (
                              <InlineAlert
                                type="error"
                                title="مطلوب استبدال"
                                message={docItem.replacementReason}
                              />
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--admin-border)]">
                          <AdminButton
                            variant="secondary"
                            size="sm"
                            leadingIcon={Eye}
                            loading={isDocOpening}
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
                          >
                            {isDocOpening ? 'جاري التحميل...' : 'معاينة المستند'}
                          </AdminButton>

                          {canReviewDocuments && (
                            <>
                              <AdminButton
                                variant="primary"
                                size="sm"
                                leadingIcon={Check}
                                loading={isUpdatingDocId === docItem.id}
                                onClick={() => void handleQuickApproveDoc(docItem.id)}
                              >
                                اعتماد المستند
                              </AdminButton>
                              <AdminButton
                                variant="danger"
                                size="sm"
                                disabled={isUpdatingDocId === docItem.id}
                                onClick={() => {
                                  setReplacePromptError('');
                                  setReplacePromptReason(docItem.replacementReason || '');
                                  setReplacePromptDocId(isPromptOpen ? null : docItem.id);
                                }}
                              >
                                طلب استبدال
                              </AdminButton>
                            </>
                          )}
                        </div>

                        {isPromptOpen && canReviewDocuments && (
                          <form
                            onSubmit={(e) => void handleQuickReplaceDocSubmit(e, docItem.id)}
                            className="p-3 rounded-[var(--admin-radius-btn)] bg-[var(--admin-danger-bg)] border border-[var(--admin-danger-border)] space-y-2"
                          >
                            <label
                              htmlFor={`detail-replace-${docItem.id}`}
                              className="block text-[12px] font-bold text-[var(--admin-danger)]"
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
                              className="admin-field w-full h-10 px-3"
                            />
                            {replacePromptError && (
                              <p className="text-[12px] font-bold text-[var(--admin-danger)]">
                                {replacePromptError}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-2">
                              <AdminButton
                                type="submit"
                                variant="danger"
                                size="sm"
                                loading={isUpdatingDocId === docItem.id}
                              >
                                تأكيد طلب الاستبدال
                              </AdminButton>
                              <AdminButton
                                variant="secondary"
                                size="sm"
                                onClick={() => setReplacePromptDocId(null)}
                              >
                                إلغاء
                              </AdminButton>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
              </div>

              {(inlinePreview?.applicationId === selectedApplication.id ||
                previewError ||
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
                  previewError={previewError}
                  canReviewDocuments={canReviewDocuments}
                  onClosePreview={onCloseDocumentPreview}
                  onUpdateDocumentStatus={onDocumentReviewUpdate}
                />
              )}
            </div>
          )}

          {/* TAB 4: BIOMETRICS & WHATSAPP AUTOMATION */}
          {detailSubTab === 'biometrics_comms' && (
            <div className="p-5 space-y-5">
              <form
                onSubmit={(e) => void handleSaveBiometrics(e)}
                className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14px] font-bold text-[var(--admin-primary-dark)]">
                      موعد ومركز البصمة الحيوية (تأشير)
                    </h2>
                    <p className="text-[12px] text-[var(--admin-text-secondary)] mt-0.5">
                      توثيق موعد ومركز البصمة في حال اشتراط حضور المتقدم.
                    </p>
                  </div>
                  {canUpdateApplicationStatus && (
                    <AdminButton
                      type="submit"
                      variant="primary"
                      size="sm"
                      leadingIcon={Save}
                      loading={isSavingDetails}
                    >
                      حفظ الموعد
                    </AdminButton>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="biometrics-date"
                      className="block text-[12px] font-bold text-[var(--admin-text-primary)] mb-1"
                    >
                      تاريخ الموعد
                    </label>
                    <input
                      id="biometrics-date"
                      type="date"
                      disabled={!canUpdateApplicationStatus}
                      value={draftBiometricsDate}
                      onChange={(e) => setDraftBiometricsDate(e.target.value)}
                      className="admin-field w-full h-10 px-3 font-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="biometrics-center"
                      className="block text-[12px] font-bold text-[var(--admin-text-primary)] mb-1"
                    >
                      مركز تأشير
                    </label>
                    <select
                      id="biometrics-center"
                      disabled={!canUpdateApplicationStatus}
                      value={draftBiometricsCenter}
                      onChange={(e) => setDraftBiometricsCenter(e.target.value)}
                      className="admin-field w-full h-10 px-3"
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

              <div
                data-testid="order-whatsapp-confirmation-panel"
                className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <MessageCircle size={20} className="text-[var(--admin-primary)] shrink-0" />
                    <div>
                      <h3 className="text-[14px] font-bold text-[var(--admin-primary-dark)]">
                        إشعار تأكيد الطلب التلقائي عبر واتساب
                      </h3>
                      <p className="text-[12px] text-[var(--admin-text-secondary)]">
                        رسالة واتساب آلية للعميل بعد حفظ الطلب عبر Make.com
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {selectedApplication.whatsappConfirmation?.status === 'sent' ? (
                      <AdminBadge tone="success" label="تم الإرسال" icon={CheckCircle2} />
                    ) : (
                      <AdminBadge tone="danger" label="تعذّر الإرسال" icon={AlertCircle} />
                    )}

                    {selectedApplication.whatsappConfirmation?.status !== 'sent' &&
                      canRetryWhatsappConfirmation && (
                        <AdminButton
                          variant="primary"
                          size="sm"
                          leadingIcon={RefreshCw}
                          loading={isRetryingWhatsapp}
                          onClick={() => void handleRetryWhatsapp()}
                        >
                          إعادة إرسال تأكيد واتساب
                        </AdminButton>
                      )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-[12px] pt-2 border-t border-[var(--admin-border)]">
                  <div className="md:col-span-5 space-y-1.5">
                    <p className="text-[var(--admin-text-secondary)]">
                      الرقم المستهدف:{' '}
                      <span className="font-nums font-bold text-[var(--admin-text-primary)]" dir="ltr">
                        {selectedApplication.whatsappConfirmation?.recipientPhone ||
                          normalizeWhatsappDigits(selectedApplication.phoneNumber) ||
                          selectedApplication.phoneNumber}
                      </span>
                    </p>
                    {selectedApplication.whatsappConfirmation?.lastAttemptAtIso && (
                      <p className="text-[var(--admin-text-secondary)]">
                        آخر محاولة:{' '}
                        <span className="font-nums text-[var(--admin-text-primary)]" dir="ltr">
                          {selectedApplication.whatsappConfirmation.lastAttemptAtIso
                            .slice(0, 19)
                            .replace('T', ' ')}
                        </span>{' '}
                        (عدد المحاولات: {selectedApplication.whatsappConfirmation.attempts})
                      </p>
                    )}
                    {selectedApplication.whatsappConfirmation?.status === 'sent' ? (
                      <p className="text-[var(--admin-success)] font-semibold">
                        تم تأكيد الإرسال لمرة واحدة فقط لهذا الطلب، ولن يتكرر الإرسال تلقائيًا
                      </p>
                    ) : (
                      <p className="text-[var(--admin-danger)] font-semibold leading-relaxed">
                        {selectedApplication.whatsappConfirmation?.failureReason ||
                          'لم يكتمل الإرسال التلقائي لهذا الطلب، والطلب محفوظ بالكامل ويمكن إعادة المحاولة'}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-7 md:border-r md:border-[var(--admin-border)] md:pr-4">
                    <span className="text-[12px] font-bold text-[var(--admin-text-secondary)] block mb-1">
                      نص رسالة التأكيد المعتمدة:
                    </span>
                    <p className="text-[12px] text-[var(--admin-text-primary)] leading-relaxed whitespace-pre-line">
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
            <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form
                onSubmit={(e) => void handleSaveInternalNotesAndAssignee(e)}
                className="lg:col-span-6 rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[14px] font-bold text-[var(--admin-primary-dark)]">
                    الملاحظات الداخلية وتعيين المسؤول
                  </h2>
                  {(canUpdateApplicationStatus || canRetryWhatsappConfirmation) && (
                    <AdminButton
                      type="submit"
                      variant="primary"
                      size="sm"
                      leadingIcon={Save}
                      loading={isSavingDetails}
                    >
                      حفظ التحديثات
                    </AdminButton>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="assigned-staff-select"
                    className="block text-[12px] font-bold text-[var(--admin-text-primary)] mb-1"
                  >
                    الموظف المسؤول عن المتابعة
                  </label>
                  <select
                    id="assigned-staff-select"
                    disabled={!(canUpdateApplicationStatus || canRetryWhatsappConfirmation)}
                    value={draftAssignedEmail}
                    onChange={(e) => setDraftAssignedEmail(e.target.value)}
                    className="admin-field w-full h-10 px-3 font-semibold"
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
                    className="block text-[12px] font-bold text-[var(--admin-text-primary)] mb-1"
                  >
                    ملاحظات فريق العمل الداخلية (لا تظهر للعميل نهائياً)
                  </label>
                  <textarea
                    id="internal-notes-textarea"
                    rows={5}
                    maxLength={2000}
                    disabled={!(canUpdateApplicationStatus || canRetryWhatsappConfirmation)}
                    value={draftInternalNotes}
                    onChange={(e) => setDraftInternalNotes(e.target.value)}
                    placeholder="سجّل تفاصيل التواصل الهاتفي، نواقص الملف، أو مواعيد المراجعة الداخلية..."
                    className="admin-field w-full p-3 leading-relaxed"
                  />
                </div>
              </form>

              <div className="lg:col-span-6 rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 space-y-3">
                <h2 className="text-[14px] font-bold text-[var(--admin-primary-dark)]">
                  سجل التغييرات والنشاط على الطلب
                </h2>
                {!selectedApplication.statusHistory ||
                selectedApplication.statusHistory.length === 0 ? (
                  <p className="text-[12px] text-[var(--admin-text-secondary)]">
                    لم تُسجل تغييرات إدارية على هذا الطلب بعد (تاريخ التسجيل:{' '}
                    <span className="font-nums" dir="ltr">
                      {selectedApplication.createdAt.slice(0, 16).replace('T', ' ')}
                    </span>
                    ).
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--admin-border)] max-h-[380px] overflow-y-auto">
                    {selectedApplication.statusHistory.map((entry) => (
                      <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0 text-[12px] space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[var(--admin-text-primary)]">
                            {entry.summaryAr}
                          </span>
                          <span
                            className="inline-flex items-center gap-1 text-[var(--admin-text-secondary)] font-nums"
                            dir="ltr"
                          >
                            {entry.timestampIso.slice(0, 16).replace('T', ' ')}
                          </span>
                        </div>
                        <p className="text-[var(--admin-text-secondary)]">
                          بواسطة:{' '}
                          <span className="font-semibold text-[var(--admin-primary)]">
                            {entry.actorRoleAr}
                          </span>
                        </p>
                        {entry.note && (
                          <p className="text-[var(--admin-text-primary)]">ملاحظة: {entry.note}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        <ConfirmDialog
          open={Boolean(trashTargetRecord)}
          title="نقل الطلب إلى سلة المحذوفات"
          description={
            trashTargetRecord
              ? `سيتم إخفاء الطلب (${trashTargetRecord.referenceId}) باسم ${trashTargetRecord.fullName} من قائمة الطلبات النشطة ومن تتبع العملاء مع حفظه في سلة المحذوفات.`
              : ''
          }
          consequenceNote="الإجراء قابل للاستعادة من الإعدادات ← سلة المحذوفات، ولن يحذف أي بيانات مالية بشكل نهائي."
          confirmLabel="نقل لسلة المحذوفات"
          requireReason
          loading={isTrashingSingle}
          errorMessage={singleTrashError}
          onCancel={() => {
            if (isTrashingSingle) return;
            setTrashTargetRecord(null);
            setSingleTrashError(null);
          }}
          onConfirm={(reason) => handleConfirmSingleSoftDelete(reason)}
        />
      </div>
    );
  }

  // =========================================================================
  // ORDERS TABLE WORKSPACE (DEFAULT VIEW OF ORDERS TAB)
  // =========================================================================
  return (
    <div className="space-y-4">
      <PageHeader
        title="إدارة الطلبات"
        subtitle={`إجمالي النشط: ${formatOrdersCountLabel(records.length)} · بانتظار المراجعة: ${pendingReviewCount}`}
        actions={
          canExportCsv && (
            <AdminButton
              variant="secondary"
              size="md"
              leadingIcon={FileSpreadsheet}
              disabled={tableRows.length === 0}
              onClick={() => onExportCsv(tableRows)}
            >
              تصدير CSV
            </AdminButton>
          )
        }
      />

      <FilterPanel
        activeSecondaryCount={activeSecondaryFiltersCount}
        hasActiveFilters={hasAnyFilters}
        onResetFilters={() => {
          onSearchChange('');
          onStatusFilterChange('all');
          onClearCustomerFilter();
          setAssigneeFilter('all');
          setDocReadinessFilter('all');
          setPaymentFilter('all');
        }}
        primaryControls={
          <>
            <SearchBar
              value={searchQuery}
              onChange={onSearchChange}
              placeholder="ابحث بالمرجع أو الاسم أو الهاتف..."
              ariaLabel="البحث في الطلبات"
            />
            <select
              aria-label="تصفية حسب حالة الطلب"
              value={statusFilter}
              onChange={(e) =>
                onStatusFilterChange(e.target.value as 'all' | ApplicationRecordStatus)
              }
              className="admin-field h-10 px-3 font-semibold"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </>
        }
        secondaryControls={
          <>
            <select
              aria-label="تصفية حسب الموظف المتابع"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="admin-field h-9 px-2.5 text-[13px] font-semibold"
            >
              <option value="all">كل الموظفين</option>
              <option value="unassigned">غير معين بعد</option>
              {assigneeOptions.map((opt) => (
                <option key={opt.email} value={opt.email}>
                  {opt.nameAr}
                </option>
              ))}
            </select>

            <select
              aria-label="تصفية حسب جاهزية المستندات"
              value={docReadinessFilter}
              onChange={(e) =>
                setDocReadinessFilter(
                  e.target.value as 'all' | 'pending' | 'approved' | 'replacement_required'
                )
              }
              className="admin-field h-9 px-2.5 text-[13px] font-semibold"
            >
              <option value="all">كل حالات المستندات</option>
              <option value="pending">مستندات بانتظار الفحص</option>
              <option value="replacement_required">مطلوب استبدال مستند</option>
              <option value="approved">مستندات معتمدة</option>
            </select>

            <select
              aria-label="تصفية حسب السداد"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as 'all' | 'confirmed' | 'unpaid')}
              className="admin-field h-9 px-2.5 text-[13px] font-semibold"
            >
              <option value="all">كل حالات السداد</option>
              <option value="confirmed">سداد مؤكد</option>
              <option value="unpaid">بانتظار السداد</option>
            </select>
          </>
        }
      />

      {customerFilter && (
        <InlineAlert
          type="info"
          title={`عرض طلبات العميل: ${customerFilter.fullName} (${customerFilter.phoneNumber})`}
          action={
            <AdminButton variant="secondary" size="sm" onClick={onClearCustomerFilter}>
              إزالة تصفية العميل
            </AdminButton>
          }
        />
      )}

      <AdminDataTable
        data={tableRows}
        columns={tableColumns}
        getRowKey={(row) => row.id}
        isLoading={isLoading}
        loadingText="جاري تحميل سجل طلبات التأشيرة..."
        emptyTitle="لا توجد طلبات مطابقة للعرض حالياً"
        emptyDescription="بمجرد إرسال طلب جديد من صفحة التقديم أو تعديل معايير البحث ستظهر النتائج هنا."
        defaultPageSize={25}
        columnsStorageKey="nashka_orders_columns_v2"
        enableSelection
        selectedKeys={selectedIds}
        onToggleSelectKey={toggleSelectKey}
        onToggleSelectPage={toggleSelectPage}
        onRowClick={(row) => onSelectApplication(row.id)}
        bulkToolbar={
          selectedRecords.length > 0 ? (
            <div className="p-3 rounded-[var(--admin-radius-btn)] bg-[var(--admin-primary-tint)] border border-[var(--admin-primary-border)] flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13px] font-bold text-[var(--admin-primary-dark)] font-nums">
                تم تحديد {formatOrdersCountLabel(selectedRecords.length)}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {canUpdateApplicationStatus && (
                  <div className="inline-flex items-center gap-1.5">
                    <select
                      aria-label="الحالة الجماعية المستهدفة"
                      value={bulkStatusTarget}
                      onChange={(e) =>
                        setBulkStatusTarget(e.target.value as ApplicationRecordStatus)
                      }
                      className="admin-field h-9 px-2.5 text-[12px] font-semibold"
                    >
                      {Object.values(ApplicationRecordStatus).map((st) => (
                        <option key={st} value={st}>
                          {getApplicationStatusLabel(st)}
                        </option>
                      ))}
                    </select>
                    <AdminButton
                      variant="primary"
                      size="sm"
                      onClick={() => openBulkConfirmDialog('status')}
                    >
                      تطبيق الحالة
                    </AdminButton>
                  </div>
                )}

                {canExportCsv && (
                  <AdminButton
                    variant="secondary"
                    size="sm"
                    leadingIcon={FileSpreadsheet}
                    onClick={() => onExportCsv(selectedRecords)}
                  >
                    تصدير المحدد
                  </AdminButton>
                )}

                {canSoftDeleteRecords && (
                  <AdminButton
                    variant="danger"
                    size="sm"
                    leadingIcon={Trash2}
                    onClick={() => openBulkConfirmDialog('soft_delete')}
                  >
                    نقل المحدد لسلة المحذوفات
                  </AdminButton>
                )}

                <AdminButton
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedIds(new Set())}
                >
                  إلغاء التحديد
                </AdminButton>
              </div>
            </div>
          ) : undefined
        }
        renderMobileCard={(app) => (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[15px] font-bold text-[var(--admin-text-primary)] truncate">
                  {app.fullName}
                </p>
                <p
                  className="text-[12px] font-bold text-[var(--admin-primary)] font-nums mt-0.5 text-right"
                  dir="ltr"
                >
                  {app.referenceId}
                </p>
              </div>
              <ApplicationStatusBadge status={app.status} />
            </div>

            <div className="flex items-center justify-between text-[12px] text-[var(--admin-text-secondary)]">
              <span className="font-nums" dir="ltr">
                {app.phoneNumber}
              </span>
              <span className="font-bold font-nums text-[var(--admin-primary-dark)]">
                {formatEgpAmount(app.totalAmountEgp)} ج.م ({app.applicantsCount})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <AdminButton
                variant="primary"
                size="md"
                fullWidth
                leadingIcon={Eye}
                onClick={() => onSelectApplication(app.id)}
              >
                فتح الطلب
              </AdminButton>
              {(canSoftDeleteRecords || canPermanentDeleteOrders) &&
                (isSuperAdmin ||
                  (app.status !== ApplicationRecordStatus.VISA_ISSUED &&
                    app.payment?.status !== 'confirmed')) && (
                  <ActionMenu
                    items={[
                      {
                        id: 'trash-mobile',
                        label: 'نقل لسلة المحذوفات',
                        icon: Trash2,
                        destructive: true,
                        hidden: !canSoftDeleteRecords,
                        onSelect: () => openSingleTrashDialog(app),
                      },
                      {
                        id: 'permanent-delete-mobile',
                        label: 'حذف نهائي دائم',
                        icon: Trash2,
                        destructive: true,
                        hidden:
                          !canPermanentDeleteOrders ||
                          !onPermanentDeleteApplication ||
                          app.status === ApplicationRecordStatus.VISA_ISSUED ||
                          app.payment?.status === 'confirmed',
                        onSelect: () => openPermanentDeleteDialog(app),
                      },
                    ]}
                  />
                )}
            </div>
          </div>
        )}
      />

      {/* Single Row Soft-Delete ConfirmDialog */}
      <ConfirmDialog
        open={Boolean(trashTargetRecord)}
        title="نقل الطلب إلى سلة المحذوفات"
        description={
          trashTargetRecord
            ? `سيتم إخفاء الطلب (${trashTargetRecord.referenceId}) باسم ${trashTargetRecord.fullName} من الطلبات النشطة ونقله لسلة المحذوفات.`
            : ''
        }
        consequenceNote="يمكن استعادة السجل لاحقاً من الإعدادات ← سلة المحذوفات."
        confirmLabel="نقل لسلة المحذوفات"
        requireReason
        loading={isTrashingSingle}
        errorMessage={singleTrashError}
        onCancel={() => {
          if (isTrashingSingle) return;
          setTrashTargetRecord(null);
          setSingleTrashError(null);
        }}
        onConfirm={(reason) => handleConfirmSingleSoftDelete(reason)}
      />

      {/* Bulk Operations ConfirmDialog */}
      <ConfirmDialog
        open={Boolean(bulkConfirmState && bulkConfirmState.records.length > 0)}
        title={
          bulkConfirmState?.mode === 'soft_delete'
            ? `نقل ${formatOrdersCountLabel(bulkConfirmState.records.length)} إلى سلة المحذوفات`
            : `تحديث حالة ${formatOrdersCountLabel(bulkConfirmState?.records.length || 0)} جماعياً`
        }
        description={
          bulkConfirmState?.mode === 'soft_delete'
            ? 'سيتم نقل الطلبات المؤهلة فقط إلى سلة المحذوفات، بينما تُستثنى تلقائياً الطلبات المسددة أو الصادرة تأشيرتها ما لم يكن المنفذ مديراً عاماً.'
            : `سيتم تغيير حالة الطلبات النشطة المحددة إلى «${getApplicationStatusLabel(bulkStatusTarget)}».`
        }
        confirmLabel={
          bulkConfirmState?.mode === 'soft_delete' ? 'تأكيد النقل الجماعي' : 'تطبيق التحديث الجماعي'
        }
        tone={bulkConfirmState?.mode === 'soft_delete' ? 'danger' : 'primary'}
        requireReason={
          bulkConfirmState?.mode === 'soft_delete' ||
          bulkStatusTarget === ApplicationRecordStatus.REJECTED ||
          bulkStatusTarget === ApplicationRecordStatus.ADDITIONAL_INFO_NEEDED
        }
        loading={isBulkBusy}
        errorMessage={bulkConfirmError}
        onCancel={() => {
          if (isBulkBusy) return;
          setBulkConfirmState(null);
          setBulkConfirmError(null);
        }}
        onConfirm={(reason) => handleBulkConfirmSubmit(reason)}
      />

      {/* Direct Permanent Delete ConfirmDialog (Super Admin Only + Phrase Guard) */}
      <ConfirmDialog
        open={Boolean(permanentDeleteTarget)}
        title="تحذير: حذف الطلب نهائياً"
        description={
          permanentDeleteTarget
            ? `أنت على وشك حذف الطلب (${permanentDeleteTarget.referenceId}) باسم ${permanentDeleteTarget.fullName} نهائياً من قاعدة البيانات السحابية دون إمكانية للاستعادة.`
            : ''
        }
        consequenceNote="تُحذف البيانات والمرفقات المرتبطة نهائياً ويبقى سجل النشاط التاريخي فقط. الطلبات المسددة أو الصادرة تأشيرتها محمية من الحذف النهائي."
        confirmLabel="تأكيد الحذف النهائي"
        tone="danger"
        confirmPhrase="حذف نهائي"
        confirmPhraseLabel="اكتب عبارة «حذف نهائي» للتأكيد الدائم:"
        loading={isDeletingPermanent}
        errorMessage={permanentDeleteError}
        onCancel={() => {
          if (!isDeletingPermanent) {
            setPermanentDeleteTarget(null);
            setPermanentDeleteError(null);
          }
        }}
        onConfirm={() => void handleConfirmPermanentDelete()}
      />
    </div>
  );
}
