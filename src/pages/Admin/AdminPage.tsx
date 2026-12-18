import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Lock,
  LogIn,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import {
  AdminLayout,
  AdminSettingsSubTab,
  AdminTabKey,
} from '../../components/layout/AdminLayout';
import { FirestoreErrorBoundary } from '../../components/common/FirestoreErrorBoundary';
import {
  FirebaseAdminAuthProvider,
  useAdminAuth,
} from '../../context/AdminAuthContext';
import { BOOTSTRAPPED_SUPER_ADMIN_EMAIL } from '../../firebase';
import {
  bulkUpdateAdminApplications,
  confirmAdminApplicationPayment,
  deleteStaffDirectoryEntry,
  deriveAdminCustomers,
  fetchAdminApplicationsFromApi,
  fetchAdminProgressiveLeads,
  fetchAdminTrashItems,
  fetchProtectedAdminDocumentBlob,
  purgeAdminTrashItem,
  qualifyAdminApplication,
  recordAdminAuditEvent,
  recordStaffRevocationAudit,
  restoreAdminTrashItem,
  retryAdminWhatsappConfirmation,
  saveStaffDirectoryEntry,
  softDeleteAdminRecord,
  subscribeToAdminApplications,
  subscribeToStaffDirectory,
  subscribeToTrashedCloudApplications,
  updateCloudApplicationDetails,
  updateCloudApplicationStatus,
  updateCloudDocumentStatus,
} from '../../services/applicationService';
import {
  AdminApplicationRecord,
  AdminCustomerSummary,
  AdminDocumentItem,
  AdminRole,
  AdminTrashItem,
  ApplicationApplicantItem,
  ApplicationRecordStatus,
  AssignableStaffRole,
  DocumentVerificationStatus,
  PaymentConfirmationSource,
  ProgressiveLeadRecord,
  StaffDirectoryEntry,
} from '../../types/admin';
import { triggerCsvDownload } from '../../utils/csvExport';
import {
  getApplicationStatusLabel,
  getBankStatementStatusLabel,
} from '../../utils/formatters';
import { Button } from '../../components/ui/Button';
import { NashkaIcon } from '../../components/ui/NashkaIcon';
import { NashkaLogo } from '../../components/ui/NashkaLogo';
import { NotificationProvider, InlineAlert } from '../../components/admin';
import { usePageMeta } from '../../hooks/usePageMeta';
import { ActiveInlinePreview } from './components/InlineDocumentViewer';
import { OperationsOverviewTab } from './components/OperationsOverviewTab';
import { ActiveCustomerFilter, ApplicationsTab } from './components/ApplicationsTab';
import { CustomersTab } from './components/CustomersTab';
import { DocumentsReviewTab } from './components/DocumentsReviewTab';
import { TestimonialsTab } from './components/TestimonialsTab';
import {
  SETTINGS_SUBTAB_META,
  SettingsWorkspaceTab,
} from './components/SettingsWorkspaceTab';
import {
  createTestimonial,
  deleteTestimonial,
  reorderTestimonials,
  restoreTestimonial,
  seedStarterTestimonials,
  softDeleteTestimonial,
  subscribeToAdminTestimonials,
  subscribeToPublicTestimonials,
  subscribeToTrashedTestimonials,
  toggleTestimonialVisibility,
  updateTestimonial,
} from '../../services/testimonialService';
import { CustomerTestimonial, TestimonialFormInput } from '../../types/testimonial';

function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

function normalizePersonName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function AdminWorkspaceContent() {
  const {
    user,
    authReady,
    isSigningIn,
    isAuthorizedAdmin,
    isSuperAdmin,
    adminRole,
    adminRoleLabelAr,
    permissions,
    authError,
    signInWithGoogle,
    signOutAdmin,
    getIdToken,
  } = useAdminAuth();

  const [activeTab, setActiveTab] = useState<AdminTabKey>('overview');
  const [settingsSubTab, setSettingsSubTab] = useState<AdminSettingsSubTab>('team');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationRecordStatus>('all');
  const [customerFilter, setCustomerFilter] = useState<ActiveCustomerFilter | null>(null);
  const [records, setRecords] = useState<AdminApplicationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);

  const [inlinePreview, setInlinePreview] = useState<ActiveInlinePreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isOpeningDocKey, setIsOpeningDocKey] = useState<string | null>(null);

  const [staffEntries, setStaffEntries] = useState<StaffDirectoryEntry[]>([]);
  const [progressiveLeads, setProgressiveLeads] = useState<ProgressiveLeadRecord[]>([]);
  const [staffEmailInput, setStaffEmailInput] = useState('');
  const [staffNameInput, setStaffNameInput] = useState('');
  const [staffRoleInput, setStaffRoleInput] = useState<AssignableStaffRole>(
    AdminRole.DOCUMENT_REVIEWER
  );
  const [isSavingStaff, setIsSavingStaff] = useState(false);
  const [staffFeedback, setStaffFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [testimonials, setTestimonials] = useState<CustomerTestimonial[]>([]);
  const [trashedTestimonials, setTrashedTestimonials] = useState<CustomerTestimonial[]>([]);
  const [isLoadingTestimonials, setIsLoadingTestimonials] = useState(true);
  const [testimonialFeedback, setTestimonialFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [serverTrashItems, setServerTrashItems] = useState<AdminTrashItem[]>([]);
  const [cloudTrashedAppItems, setCloudTrashedAppItems] = useState<AdminTrashItem[]>([]);
  const [isLoadingTrash, setIsLoadingTrash] = useState(false);
  const [trashError, setTrashError] = useState<string | null>(null);

  const refreshServerRecordsIfNonSuper = useCallback(async () => {
    if (isSuperAdmin) return;
    try {
      const token = await getIdToken();
      const apiRecords = await fetchAdminApplicationsFromApi(token);
      setRecords(apiRecords.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } catch {
      // Retain existing optimistic state if refresh fails temporarily
    }
  }, [isSuperAdmin, getIdToken]);

  const refreshServerTrash = useCallback(async () => {
    if (!(isSuperAdmin || permissions.restoreTrash || permissions.softDeleteRecords)) return;
    setIsLoadingTrash(true);
    setTrashError(null);
    try {
      const token = await getIdToken();
      const items = await fetchAdminTrashItems(token);
      setServerTrashItems(items);
    } catch (err) {
      setTrashError(
        err instanceof Error ? err.message : 'تعذر تحميل سلة المحذوفات من الخادم'
      );
    } finally {
      setIsLoadingTrash(false);
    }
  }, [getIdToken, isSuperAdmin, permissions.restoreTrash, permissions.softDeleteRecords]);

  useEffect(() => {
    if (!authReady || !user || !isAuthorizedAdmin) {
      setRecords([]);
      setStaffEntries([]);
      setProgressiveLeads([]);
      setTestimonials([]);
      setTrashedTestimonials([]);
      setServerTrashItems([]);
      setCloudTrashedAppItems([]);
      setIsLoading(false);
      setIsLoadingTestimonials(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setActionError('');

    let unsubscribeApps: (() => void) | null = null;
    if (isSuperAdmin) {
      unsubscribeApps = subscribeToAdminApplications(
        (nextRecords) => {
          if (!cancelled) {
            setRecords(nextRecords);
            setIsLoading(false);
          }
        },
        (errMessage) => {
          if (!cancelled) {
            setActionError(errMessage);
            setIsLoading(false);
          }
        }
      );
    } else {
      void getIdToken()
        .then((token) => fetchAdminApplicationsFromApi(token))
        .then((apiRecords) => {
          if (!cancelled) {
            setRecords(apiRecords.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
            setIsLoading(false);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setActionError(
              err instanceof Error ? err.message : 'تعذر تحميل سجل الطلبات من الخادم'
            );
            setIsLoading(false);
          }
        });
    }

    if (permissions.manageCustomers) {
      void getIdToken().then((token) =>
        fetchAdminProgressiveLeads(token).then((leads) => {
          if (!cancelled) {
            setProgressiveLeads(leads);
          }
        })
      );
    } else {
      setProgressiveLeads([]);
    }

    const unsubscribeStaff = isSuperAdmin
      ? subscribeToStaffDirectory(
          (entries) => {
            if (!cancelled) {
              setStaffEntries(entries);
            }
          },
          (errMessage) => {
            if (!cancelled) {
              setStaffFeedback({ type: 'err', text: errMessage });
            }
          }
        )
      : () => {};

    setIsLoadingTestimonials(true);
    const unsubscribeTestimonials = isSuperAdmin
      ? subscribeToAdminTestimonials(
          (items) => {
            if (!cancelled) {
              setTestimonials(items);
              setIsLoadingTestimonials(false);
            }
          },
          (errMessage) => {
            if (!cancelled) {
              setTestimonialFeedback({ type: 'err', text: errMessage });
              setIsLoadingTestimonials(false);
            }
          }
        )
      : subscribeToPublicTestimonials(
          (items) => {
            if (!cancelled) {
              setTestimonials(items);
              setIsLoadingTestimonials(false);
            }
          },
          () => {
            if (!cancelled) {
              setIsLoadingTestimonials(false);
            }
          }
        );

    const unsubscribeTrashedApps = isSuperAdmin
      ? subscribeToTrashedCloudApplications((items) => {
          if (!cancelled) {
            setCloudTrashedAppItems(items);
          }
        })
      : () => {};

    const unsubscribeTrashedTestimonials = isSuperAdmin
      ? subscribeToTrashedTestimonials((items) => {
          if (!cancelled) {
            setTrashedTestimonials(items);
          }
        })
      : () => {};

    if (isSuperAdmin || permissions.restoreTrash || permissions.softDeleteRecords) {
      void refreshServerTrash();
    }

    return () => {
      cancelled = true;
      if (unsubscribeApps) unsubscribeApps();
      unsubscribeStaff();
      unsubscribeTestimonials();
      unsubscribeTrashedApps();
      unsubscribeTrashedTestimonials();
    };
  }, [
    authReady,
    user,
    isAuthorizedAdmin,
    isSuperAdmin,
    permissions.manageCustomers,
    permissions.restoreTrash,
    permissions.softDeleteRecords,
    getIdToken,
    refreshServerTrash,
  ]);

  useEffect(() => {
    return () => {
      if (inlinePreview?.blobUrl) {
        URL.revokeObjectURL(inlinePreview.blobUrl);
      }
    };
  }, [inlinePreview]);

  const customers = useMemo(
    () => deriveAdminCustomers(records, progressiveLeads),
    [records, progressiveLeads]
  );

  const trashItems = useMemo<AdminTrashItem[]>(() => {
    const merged = new Map<string, AdminTrashItem>();

    // 1. Server backend trash items
    for (const item of serverTrashItems) {
      merged.set(`${item.recordType}:${item.recordId}`, item);
    }

    // 2. Cloud Firestore trashed apps/documents override duplicate mirror keys
    for (const item of cloudTrashedAppItems) {
      merged.set(`${item.recordType}:${item.recordId}`, item);
    }

    // 3. Cloud Firestore trashed testimonials
    for (const tst of trashedTestimonials) {
      if (!tst.softDelete) continue;
      merged.set(`testimonial:${tst.id}`, {
        id: `cloud_tst:${tst.id}`,
        recordType: 'testimonial',
        recordId: tst.id,
        displayName: tst.customerName,
        subtitleAr: `تقييم عميل (${tst.rating} نجوم)`,
        deletedAtIso: tst.softDelete.deletedAtIso,
        deletedByEmail: tst.softDelete.deletedByEmail,
        deletedByRole: tst.softDelete.deletedByRole,
        deletedByRoleAr: tst.softDelete.deletedByRole,
        deleteReason: tst.softDelete.deleteReason,
        canPurge: true,
        source: 'cloud_firestore',
      });
    }

    return Array.from(merged.values()).sort((a, b) =>
      b.deletedAtIso.localeCompare(a.deletedAtIso)
    );
  }, [serverTrashItems, cloudTrashedAppItems, trashedTestimonials]);

  const filteredApplications = useMemo(() => {
    return records.filter((rec) => {
      if (customerFilter) {
        const matchesCustomerPhone =
          normalizePhoneDigits(rec.phoneNumber) ===
          normalizePhoneDigits(customerFilter.phoneNumber);
        const matchesCustomerName =
          normalizePersonName(rec.fullName) === normalizePersonName(customerFilter.fullName);
        if (!matchesCustomerPhone || !matchesCustomerName) return false;
      }

      const matchesStatus = statusFilter === 'all' || rec.status === statusFilter;
      if (!matchesStatus) return false;

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        rec.referenceId.toLowerCase().includes(q) ||
        rec.fullName.toLowerCase().includes(q) ||
        rec.phoneNumber.toLowerCase().includes(q) ||
        rec.nationality.toLowerCase().includes(q)
      );
    });
  }, [records, customerFilter, searchQuery, statusFilter]);

  const selectedApplication = useMemo(
    () => records.find((item) => item.id === selectedApplicationId) || null,
    [records, selectedApplicationId]
  );

  const pendingReviewCount = useMemo(
    () => records.filter((r) => r.status === ApplicationRecordStatus.NEW_SUBMISSION).length,
    [records]
  );

  const pendingDocsCount = useMemo(() => {
    let count = 0;
    for (const r of records) {
      for (const docItem of r.documents) {
        if (docItem.verificationStatus === DocumentVerificationStatus.PENDING) {
          count += 1;
        }
      }
    }
    return count;
  }, [records]);

  const canExportApplicationsCsv =
    isSuperAdmin ||
    permissions.exportData ||
    permissions.manageCustomers ||
    permissions.updateApplicationStatus;

  const canSoftDeleteRecords = isSuperAdmin || permissions.softDeleteRecords;

  const closeInlinePreview = useCallback(() => {
    setPreviewError(null);
    setInlinePreview((prev) => {
      if (prev?.blobUrl) {
        URL.revokeObjectURL(prev.blobUrl);
      }
      return null;
    });
  }, []);

  const emitAuditEvent = useCallback(
    async (
      event: Omit<
        Parameters<typeof recordAdminAuditEvent>[1],
        'actorEmail' | 'actorRole' | 'actorRoleAr'
      >
    ) => {
      try {
        const token = await getIdToken();
        await recordAdminAuditEvent(token, {
          ...event,
          actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          actorRole: adminRole || AdminRole.SUPER_ADMIN,
          actorRoleAr: adminRoleLabelAr || 'المدير العام',
        });
      } catch {
        // Non-blocking audit trail write
      }
    },
    [getIdToken, user?.email, adminRole, adminRoleLabelAr]
  );

  const handleOpenApplicationFromAnywhere = useCallback(
    (appId: string) => {
      closeInlinePreview();
      setCustomerFilter(null);
      setStatusFilter('all');
      setSearchQuery('');
      setSelectedApplicationId(appId);
      setActiveTab('applications');
    },
    [closeInlinePreview]
  );

  const handleFilterNewSubmissions = useCallback(() => {
    closeInlinePreview();
    setCustomerFilter(null);
    setSelectedApplicationId(null);
    setStatusFilter(ApplicationRecordStatus.NEW_SUBMISSION);
    setActiveTab('applications');
  }, [closeInlinePreview]);

  const handleOpenDocumentPreview = async (
    appId: string,
    documentId: string,
    docType: 'passport' | 'personal_photo',
    storedFileName: string | undefined,
    labelAr: string,
    fileName: string
  ) => {
    setActionError('');
    setPreviewError(null);
    const docKey = `${appId}-${docType}`;
    setIsOpeningDocKey(docKey);
    try {
      const token = await getIdToken();
      const { blobUrl, mimeType } = await fetchProtectedAdminDocumentBlob(
        appId,
        docType,
        storedFileName,
        token
      );
      setInlinePreview((prev) => {
        if (prev?.blobUrl) {
          URL.revokeObjectURL(prev.blobUrl);
        }
        return {
          applicationId: appId,
          documentId,
          docType,
          labelAr,
          fileName,
          blobUrl,
          mimeType,
        };
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'تعذر فتح معاينة المستند المرفوع';
      setPreviewError(msg);
    } finally {
      setIsOpeningDocKey(null);
    }
  };

  const handleExportApplicationsCsv = (rowsToExport?: AdminApplicationRecord[]) => {
    if (!canExportApplicationsCsv) return;
    const sourceRows = rowsToExport ?? filteredApplications;
    const todayStamp = new Date().toISOString().slice(0, 10);
    const headers = [
      'رقم المرجع',
      'الاسم الكامل',
      'رقم الهاتف / واتساب',
      'الجنسية',
      'المهنة الحالية',
      'تاريخ السفر المتوقع',
      'عدد الأفراد',
      'الإجمالي (ج.م)',
      'حالة كشف الحساب',
      'حالة الطلب',
      'الموظف المسؤول',
      'تاريخ التسجيل',
      'الملاحظات',
    ];
    const rows = sourceRows.map((app) => [
      app.referenceId,
      app.fullName,
      app.phoneNumber,
      app.nationality,
      app.currentProfession,
      app.expectedTravelDate,
      app.applicantsCount,
      app.totalAmountEgp,
      getBankStatementStatusLabel(app.bankStatementStatus),
      getApplicationStatusLabel(app.status),
      app.assignedToNameAr || app.assignedToEmail || '',
      app.createdAt.slice(0, 10),
      app.explanatoryNotes,
    ]);
    triggerCsvDownload(`nashka-visa-applications-${todayStamp}.csv`, headers, rows);
    void emitAuditEvent({
      actionType: 'csv_exported',
      targetType: 'system',
      targetId: 'applications_csv',
      summaryAr: `تصدير ملف CSV للطلبات (${sourceRows.length} سجل)`,
    });
  };

  const handleExportCustomersCsv = (customersToExport: AdminCustomerSummary[]) => {
    if (!permissions.manageCustomers) return;
    const todayStamp = new Date().toISOString().slice(0, 10);
    const headers = [
      'معرف العميل',
      'الاسم الكامل',
      'رقم الهاتف / واتساب',
      'الجنسية',
      'المهنة',
      'عدد الطلبات',
      'إجمالي الباقات (ج.م)',
      'تنبيه تشابه الهاتف',
      'آخر نشاط',
    ];
    const rows = customersToExport.map((cust) => [
      cust.id,
      cust.fullName,
      cust.phoneNumber,
      cust.nationality,
      cust.currentProfession,
      cust.applicationsCount,
      cust.totalSpentEgp,
      cust.hasSharedPhoneConflict ? 'نعم - للمراجعة' : 'لا',
      cust.lastActivityAt.slice(0, 10),
    ]);
    triggerCsvDownload(`nashka-customers-${todayStamp}.csv`, headers, rows);
    void emitAuditEvent({
      actionType: 'csv_exported',
      targetType: 'customer',
      targetId: 'customers_csv',
      summaryAr: `تصدير ملف CSV للعملاء (${customersToExport.length} سجل)`,
    });
  };

  const handleOpenCustomerOrders = (customer: AdminCustomerSummary) => {
    closeInlinePreview();
    setSelectedApplicationId(null);
    setStatusFilter('all');
    setSearchQuery('');
    setCustomerFilter({
      fullName: customer.fullName,
      phoneNumber: customer.phoneNumber,
    });
    setActiveTab('applications');
  };

  const handleSaveStaffMember = async (e: React.FormEvent): Promise<boolean> => {
    e.preventDefault();
    if (!user || !permissions.manageUsersAndRoles) return false;
    const cleanEmail = staffEmailInput.trim().toLowerCase();
    const cleanName = staffNameInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStaffFeedback({ type: 'err', text: 'يرجى إدخال بريد Google إلكتروني صحيح' });
      return false;
    }
    if (cleanEmail === BOOTSTRAPPED_SUPER_ADMIN_EMAIL) {
      setStaffFeedback({
        type: 'err',
        text: 'الحساب الرئيسي يمتلك صلاحية المدير العام تلقائياً ولا يحتاج لإضافته',
      });
      return false;
    }
    if (cleanName.length < 2) {
      setStaffFeedback({ type: 'err', text: 'يرجى إدخال الاسم الكامل للعضو (حرفان على الأقل)' });
      return false;
    }

    setIsSavingStaff(true);
    setStaffFeedback(null);
    try {
      await saveStaffDirectoryEntry({
        email: cleanEmail,
        displayName: cleanName,
        role: staffRoleInput,
        addedByUid: user.uid,
      });
      setStaffEmailInput('');
      setStaffNameInput('');
      setStaffFeedback({ type: 'ok', text: `تم حفظ صلاحيات ${cleanEmail} في دليل الفريق بنجاح` });
      void emitAuditEvent({
        actionType: 'staff_role_change',
        targetType: 'staff',
        targetId: cleanEmail,
        summaryAr: `إضافة أو تحديث عضو الفريق ${cleanName} (${cleanEmail})`,
      });
      return true;
    } catch {
      setStaffFeedback({ type: 'err', text: 'تعذر حفظ بيانات العضو في قاعدة البيانات السحابية' });
      return false;
    } finally {
      setIsSavingStaff(false);
    }
  };

  const handleUpdateStaffRole = async (entry: StaffDirectoryEntry, nextRole: AssignableStaffRole) => {
    if (!user || !permissions.manageUsersAndRoles) return;
    setStaffFeedback(null);
    try {
      await saveStaffDirectoryEntry({
        email: entry.email,
        displayName: entry.displayName,
        role: nextRole,
        addedByUid: user.uid,
      });
      setStaffFeedback({ type: 'ok', text: `تم تحديث دور ${entry.displayName}.` });
      void emitAuditEvent({
        actionType: 'staff_role_change',
        targetType: 'staff',
        targetId: entry.email,
        summaryAr: `تغيير الدور الوظيفي للعضو ${entry.displayName}`,
      });
    } catch {
      setStaffFeedback({ type: 'err', text: 'تعذر تحديث الدور الوظيفي' });
    }
  };

  const handleRemoveStaffMember = async (entry: StaffDirectoryEntry) => {
    if (!permissions.manageUsersAndRoles) return;
    setStaffFeedback(null);
    try {
      await deleteStaffDirectoryEntry(entry.staffKey);
      setStaffFeedback({ type: 'ok', text: `تم سحب صلاحية ${entry.email} مع بقاء سجل النشاط محفوظاً` });
      const token = await getIdToken();
      await recordStaffRevocationAudit(token, entry.email, entry.role);
      void emitAuditEvent({
        actionType: 'staff_revoked',
        targetType: 'staff',
        targetId: entry.email,
        summaryAr: `سحب صلاحية عضو الفريق ${entry.displayName} (${entry.email})`,
      });
    } catch {
      setStaffFeedback({ type: 'err', text: 'تعذر إزالة عضو الفريق من قاعدة البيانات' });
    }
  };

  const handleSaveTestimonial = async (
    input: TestimonialFormInput,
    editingId?: string
  ): Promise<boolean> => {
    if (!user || !isSuperAdmin) return false;
    setTestimonialFeedback(null);
    try {
      if (editingId) {
        await updateTestimonial(editingId, input, user.uid);
        setTestimonialFeedback({ type: 'ok', text: 'تم حفظ تعديلات تقييم العميل بنجاح.' });
        void emitAuditEvent({
          actionType: 'testimonial_change',
          targetType: 'testimonial',
          targetId: editingId,
          summaryAr: `تعديل تقييم العميل ${input.customerName}`,
        });
      } else {
        await createTestimonial(input, user.uid);
        setTestimonialFeedback({ type: 'ok', text: 'تمت إضافة تقييم العميل بنجاح.' });
        void emitAuditEvent({
          actionType: 'testimonial_change',
          targetType: 'testimonial',
          targetId: input.customerName,
          summaryAr: `إضافة تقييم جديد للعميل ${input.customerName}`,
        });
      }
      return true;
    } catch (err) {
      setTestimonialFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر حفظ تقييم العميل في قاعدة البيانات.',
      });
      return false;
    }
  };

  const handleToggleTestimonialVisibility = async (
    item: CustomerTestimonial,
    nextVisible: boolean
  ): Promise<void> => {
    if (!user || !isSuperAdmin) return;
    setTestimonialFeedback(null);
    try {
      await toggleTestimonialVisibility(item, nextVisible, user.uid);
      setTestimonialFeedback({
        type: 'ok',
        text: nextVisible
          ? `تم إظهار تقييم ${item.customerName} على الموقع.`
          : `تم إخفاء تقييم ${item.customerName} عن الزوار.`,
      });
      void emitAuditEvent({
        actionType: 'testimonial_change',
        targetType: 'testimonial',
        targetId: item.id,
        summaryAr: nextVisible
          ? `نشر تقييم ${item.customerName} على الموقع`
          : `إخفاء تقييم ${item.customerName} عن الموقع`,
      });
    } catch (err) {
      setTestimonialFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تحديث حالة عرض التقييم.',
      });
    }
  };

  const handleReorderTestimonials = async (
    first: CustomerTestimonial,
    second: CustomerTestimonial
  ): Promise<void> => {
    if (!user || !isSuperAdmin) return;
    setTestimonialFeedback(null);
    try {
      await reorderTestimonials(first, second, user.uid);
      setTestimonialFeedback({ type: 'ok', text: 'تم تحديث ترتيب عرض التقييمات.' });
    } catch {
      setTestimonialFeedback({ type: 'err', text: 'تعذر إعادة ترتيب التقييمات.' });
    }
  };

  const handleSoftDeleteTestimonial = async (
    item: CustomerTestimonial,
    reason: string
  ): Promise<boolean> => {
    if (!user || !isSuperAdmin) return false;
    setTestimonialFeedback(null);
    try {
      await softDeleteTestimonial({
        item,
        reason,
        actorUid: user.uid,
        actorEmail: user.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        actorRole: adminRole || AdminRole.SUPER_ADMIN,
      });
      setTestimonialFeedback({
        type: 'ok',
        text: `تم نقل تقييم «${item.customerName}» إلى سلة المحذوفات.`,
      });
      void emitAuditEvent({
        actionType: 'soft_delete',
        targetType: 'testimonial',
        targetId: item.id,
        summaryAr: `نقل تقييم العميل «${item.customerName}» إلى سلة المحذوفات`,
        note: reason,
      });
      return true;
    } catch (err) {
      setTestimonialFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر نقل التقييم إلى سلة المحذوفات.',
      });
      return false;
    }
  };

  const handleSeedStarterTestimonials = async (): Promise<void> => {
    if (!user || !isSuperAdmin || testimonials.length > 0) return;
    setTestimonialFeedback(null);
    try {
      const count = await seedStarterTestimonials(user.uid);
      setTestimonialFeedback({
        type: 'ok',
        text: `تم استيراد ${count} تقييمات تأسيسية إلى لوحة الإدارة بنجاح.`,
      });
      void emitAuditEvent({
        actionType: 'testimonial_change',
        targetType: 'testimonial',
        targetId: 'starter_seed',
        summaryAr: `استيراد ${count} تقييمات تأسيسية للتعديل`,
      });
    } catch {
      setTestimonialFeedback({
        type: 'err',
        text: 'تعذر استيراد التقييمات التأسيسية إلى قاعدة البيانات السحابية.',
      });
    }
  };

  const handleStatusUpdate = async (
    record: AdminApplicationRecord,
    nextStatus: ApplicationRecordStatus,
    note?: string
  ): Promise<boolean> => {
    if (!permissions.updateApplicationStatus) {
      setActionError('ليس لديك صلاحية تحديث حالة الطلبات');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      const nextHistory = await updateCloudApplicationStatus(record, nextStatus, token, {
        note,
        actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        actorRoleAr: adminRoleLabelAr,
      });
      setRecords((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? { ...item, status: nextStatus, statusHistory: nextHistory }
            : item
        )
      );
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'تعذر تحديث حالة الطلب في قاعدة البيانات السحابية'
      );
      return false;
    }
  };

  const handleUpdateApplicationDetails = async (
    record: AdminApplicationRecord,
    updates: {
      internalNotes?: string;
      assignedToEmail?: string;
      assignedToNameAr?: string;
      biometricsAppointmentDate?: string;
      biometricsCenter?: string;
      applicants?: ApplicationApplicantItem[];
    }
  ): Promise<boolean> => {
    if (!permissions.updateApplicationStatus && !permissions.manageCustomers && !isSuperAdmin) {
      setActionError('ليس لديك صلاحية تعديل البيانات التشغيلية للطلب');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      const nextHistory = await updateCloudApplicationDetails(record, updates, token, {
        actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        actorRoleAr: adminRoleLabelAr,
      });
      setRecords((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? {
                ...item,
                ...(typeof updates.internalNotes === 'string'
                  ? { internalNotes: updates.internalNotes }
                  : {}),
                ...(typeof updates.assignedToEmail === 'string'
                  ? {
                      assignedToEmail: updates.assignedToEmail,
                      assignedToNameAr: updates.assignedToNameAr || '',
                    }
                  : {}),
                ...(typeof updates.biometricsAppointmentDate === 'string'
                  ? { biometricsAppointmentDate: updates.biometricsAppointmentDate }
                  : {}),
                ...(typeof updates.biometricsCenter === 'string'
                  ? { biometricsCenter: updates.biometricsCenter }
                  : {}),
                ...(Array.isArray(updates.applicants)
                  ? { applicants: updates.applicants }
                  : {}),
                statusHistory: nextHistory,
              }
            : item
        )
      );
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'تعذر تحديث البيانات التشغيلية للطلب'
      );
      return false;
    }
  };

  const handleDocumentReviewUpdate = async (
    record: AdminApplicationRecord,
    docId: string,
    verificationStatus: DocumentVerificationStatus,
    replacementReason?: string
  ): Promise<boolean> => {
    if (!permissions.reviewDocuments) {
      setActionError('ليس لديك صلاحية فحص واعتماد المستندات');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      const nextHistory = await updateCloudDocumentStatus(
        record,
        docId,
        verificationStatus,
        token,
        {
          replacementReason,
          actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          actorRoleAr: adminRoleLabelAr,
        }
      );

      setRecords((prev) =>
        prev.map((item) => {
          if (item.id !== record.id) return item;
          return {
            ...item,
            statusHistory: nextHistory,
            documents: item.documents.map((docItem) => {
              if (docItem.id !== docId) return docItem;
              return {
                ...docItem,
                verificationStatus,
                replacementReason:
                  verificationStatus === DocumentVerificationStatus.REPLACEMENT_REQUIRED
                    ? replacementReason
                    : undefined,
              };
            }),
          };
        })
      );
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'تعذر تحديث حالة فحص المستند في قاعدة البيانات السحابية'
      );
      return false;
    }
  };

  const handleSoftDeleteApplication = async (
    record: AdminApplicationRecord,
    reason: string
  ): Promise<boolean> => {
    if (!canSoftDeleteRecords) {
      setActionError('ليس لديك صلاحية نقل السجلات إلى سلة المحذوفات');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      await softDeleteAdminRecord({
        recordType: 'application',
        recordId: record.id,
        reason,
        applicationRecord: record,
        actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        actorRole: adminRole || AdminRole.SUPER_ADMIN,
        actorRoleAr: adminRoleLabelAr,
        idToken: token,
      });
      setRecords((prev) => prev.filter((r) => r.id !== record.id));
      if (selectedApplicationId === record.id) {
        setSelectedApplicationId(null);
      }
      void refreshServerTrash();
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر نقل الطلب إلى سلة المحذوفات'
      );
      return false;
    }
  };

  const handleBulkStatusUpdate = async (
    selectedRecords: AdminApplicationRecord[],
    nextStatus: ApplicationRecordStatus,
    reason?: string
  ): Promise<boolean> => {
    if (!permissions.updateApplicationStatus) {
      setActionError('ليس لديك صلاحية التحديث الجماعي لحالة الطلبات');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      await bulkUpdateAdminApplications({
        records: selectedRecords,
        action: 'status_update',
        status: nextStatus,
        reason,
        actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        actorRole: adminRole || AdminRole.SUPER_ADMIN,
        actorRoleAr: adminRoleLabelAr,
        isSuperAdmin,
        idToken: token,
      });
      const updatedIds = new Set(selectedRecords.map((r) => r.id));
      setRecords((prev) =>
        prev.map((item) =>
          updatedIds.has(item.id)
            ? isSuperAdmin ||
              (item.status !== ApplicationRecordStatus.VISA_ISSUED &&
                item.status !== ApplicationRecordStatus.REJECTED)
              ? { ...item, status: nextStatus }
              : item
            : item
        )
      );
      await refreshServerRecordsIfNonSuper();
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر تنفيذ التحديث الجماعي للحالات'
      );
      return false;
    }
  };

  const handleBulkSoftDelete = async (
    selectedRecords: AdminApplicationRecord[],
    reason: string
  ): Promise<boolean> => {
    if (!canSoftDeleteRecords) {
      setActionError('ليس لديك صلاحية النقل الجماعي إلى سلة المحذوفات');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      await bulkUpdateAdminApplications({
        records: selectedRecords,
        action: 'soft_delete',
        reason,
        actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        actorRole: adminRole || AdminRole.SUPER_ADMIN,
        actorRoleAr: adminRoleLabelAr,
        isSuperAdmin,
        idToken: token,
      });
      const removedIds = new Set(
        selectedRecords
          .filter(
            (r) =>
              isSuperAdmin ||
              (r.status !== ApplicationRecordStatus.VISA_ISSUED &&
                r.payment?.status !== 'confirmed')
          )
          .map((r) => r.id)
      );
      setRecords((prev) => prev.filter((item) => !removedIds.has(item.id)));
      void refreshServerTrash();
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر نقل الطلبات المحددة إلى سلة المحذوفات'
      );
      return false;
    }
  };

  const handleSoftDeleteCustomerOrLead = async (
    customer: AdminCustomerSummary,
    reason: string
  ): Promise<boolean> => {
    if (!canSoftDeleteRecords) {
      setActionError('ليس لديك صلاحية نقل العملاء إلى سلة المحذوفات');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      if (customer.isLeadOnly && customer.leadId) {
        await softDeleteAdminRecord({
          recordType: 'lead',
          recordId: customer.leadId,
          reason,
          actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          actorRole: adminRole || AdminRole.SUPER_ADMIN,
          actorRoleAr: adminRoleLabelAr,
          idToken: token,
        });
        setProgressiveLeads((prev) => prev.filter((l) => l.id !== customer.leadId));
      } else {
        await softDeleteAdminRecord({
          recordType: 'customer',
          recordId: customer.id,
          reason,
          customerSnapshot: customer,
          actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          actorRole: adminRole || AdminRole.SUPER_ADMIN,
          actorRoleAr: adminRoleLabelAr,
          idToken: token,
        });
      }
      void refreshServerTrash();
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر نقل ملف العميل إلى سلة المحذوفات'
      );
      return false;
    }
  };

  const handleSoftDeleteDocument = async (
    record: AdminApplicationRecord,
    docItem: AdminDocumentItem,
    reason: string
  ): Promise<boolean> => {
    if (!canSoftDeleteRecords) {
      setActionError('ليس لديك صلاحية نقل المستندات إلى سلة المحذوفات');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      await softDeleteAdminRecord({
        recordType: 'document',
        recordId: docItem.id,
        parentApplicationId: record.id,
        reason,
        applicationRecord: record,
        actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        actorRole: adminRole || AdminRole.SUPER_ADMIN,
        actorRoleAr: adminRoleLabelAr,
        idToken: token,
      });
      setRecords((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? { ...item, documents: item.documents.filter((d) => d.id !== docItem.id) }
            : item
        )
      );
      if (inlinePreview?.documentId === docItem.id) {
        closeInlinePreview();
      }
      void refreshServerTrash();
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر نقل المستند إلى سلة المحذوفات'
      );
      return false;
    }
  };

  const handleRestoreTrashItem = async (item: AdminTrashItem): Promise<boolean> => {
    if (!(isSuperAdmin || permissions.restoreTrash)) return false;
    setActionError('');
    try {
      const token = await getIdToken();
      if (item.recordType === 'testimonial') {
        await restoreTestimonial(
          item.recordId,
          user?.uid || BOOTSTRAPPED_SUPER_ADMIN_EMAIL
        );
        void emitAuditEvent({
          actionType: 'restore_record',
          targetType: 'testimonial',
          targetId: item.recordId,
          summaryAr: `استعادة تقييم «${item.displayName}» من سلة المحذوفات`,
        });
      } else {
        await restoreAdminTrashItem({
          item,
          idToken: token,
          actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          actorRoleAr: adminRoleLabelAr,
        });
      }
      await Promise.all([refreshServerTrash(), refreshServerRecordsIfNonSuper()]);
      if (item.recordType === 'lead' && permissions.manageCustomers) {
        const leads = await fetchAdminProgressiveLeads(token);
        setProgressiveLeads(leads);
      }
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر استعادة السجل من سلة المحذوفات'
      );
      return false;
    }
  };

  const handlePurgeTrashItem = async (item: AdminTrashItem): Promise<boolean> => {
    if (!isSuperAdmin || !permissions.permanentPurge) return false;
    setActionError('');
    try {
      const token = await getIdToken();
      if (item.recordType === 'testimonial') {
        await deleteTestimonial(item.recordId);
        void emitAuditEvent({
          actionType: 'permanent_purge',
          targetType: 'testimonial',
          targetId: item.recordId,
          summaryAr: `حذف نهائي دائم لتقييم العميل «${item.displayName}»`,
        });
      } else {
        await purgeAdminTrashItem({
          item,
          idToken: token,
          actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          actorRoleAr: adminRoleLabelAr,
        });
      }
      await refreshServerTrash();
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر تنفيذ الحذف النهائي الدائم'
      );
      return false;
    }
  };

  const canRetryWhatsappConfirmation =
    isSuperAdmin || permissions.updateApplicationStatus || permissions.manageCustomers;

  const handleRetryWhatsappConfirmation = async (
    record: AdminApplicationRecord
  ): Promise<boolean> => {
    if (!canRetryWhatsappConfirmation) {
      setActionError('ليس لديك صلاحية إعادة إرسال إشعار واتساب للطلب');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      const result = await retryAdminWhatsappConfirmation(record, token);
      setRecords((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? {
                ...item,
                whatsappConfirmation: result.whatsappConfirmation,
                statusHistory: result.statusHistory,
              }
            : item
        )
      );
      return result.whatsappConfirmation.status === 'sent';
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'تعذّر إعادة إرسال إشعار تأكيد الطلب عبر واتساب'
      );
      return false;
    }
  };

  const canQualifyApplication =
    isSuperAdmin || permissions.updateApplicationStatus || permissions.manageCustomers;

  const handleQualifyApplication = async (
    record: AdminApplicationRecord,
    options?: { note?: string; retryCapiOnly?: boolean }
  ): Promise<boolean> => {
    if (!canQualifyApplication) {
      setActionError('ليس لديك صلاحية تأهيل العملاء مبيعياً');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      const result = await qualifyAdminApplication(record, token, options);
      setRecords((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? {
                ...item,
                qualification: result.qualification,
                statusHistory: result.statusHistory,
              }
            : item
        )
      );
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر تنفيذ تأهيل العميل مبيعياً'
      );
      return false;
    }
  };

  const handleConfirmApplicationPayment = async (
    record: AdminApplicationRecord,
    payload: {
      paidAmountEgp: number;
      paymentSource: PaymentConfirmationSource;
      paymentReference: string;
      retryCapiOnly?: boolean;
    }
  ): Promise<boolean> => {
    if (!permissions.managePayments) {
      setActionError('ليس لديك صلاحية تأكيد السداد المالي للطلبات');
      return false;
    }
    setActionError('');
    try {
      const token = await getIdToken();
      const result = await confirmAdminApplicationPayment(record, token, payload);
      setRecords((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? {
                ...item,
                payment: result.payment,
                statusHistory: result.statusHistory,
              }
            : item
        )
      );
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر تأكيد السداد على الخادم'
      );
      return false;
    }
  };

  // 1. Auth Loading State
  if (!authReady) {
    return (
      <div
        dir="rtl"
        className="nashka-admin-root min-h-screen bg-[var(--admin-primary-dark)] text-white flex items-center justify-center p-6"
      >
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <NashkaLogo variant="dark" size="lg" />
          </div>
          <p className="text-[14px] font-semibold text-white/80">
            جاري التحقق من جلسة الإدارة المعتمدة...
          </p>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Staff Gate
  if (!user) {
    return (
      <div
        dir="rtl"
        className="nashka-admin-root min-h-screen bg-[var(--admin-primary-dark)] flex flex-col items-center justify-center px-4 py-12"
      >
        <div className="w-full max-w-md bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] p-5 sm:p-8 space-y-6 text-right">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <NashkaLogo variant="light" size="sm" />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--admin-radius-btn)] bg-[var(--admin-surface-muted)] border border-[var(--admin-border)] text-[var(--admin-primary)] text-[12px] font-bold whitespace-nowrap shrink-0">
              <NashkaIcon icon={Lock} size="sm" tone="primary" />
              <span>بوابة داخلية محمية</span>
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-[22px] font-bold text-[var(--admin-text-primary)] leading-[1.35]">
              تسجيل دخول إدارة نشكا للسياحة
            </h1>
            <p className="text-[14px] text-[var(--admin-text-secondary)] leading-relaxed">
              هذه البوابة مخصصة حصرياً لإدارة طلبات التأشيرة السياحية ومراجعة المستندات عبر الحساب
              الإداري المعتمد لدى الشركة
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-[var(--admin-radius-btn)] border border-[var(--admin-danger-border)] bg-[var(--admin-danger-bg)] p-3.5 flex items-start gap-2.5 text-[13px] font-semibold text-[var(--admin-danger)]"
            >
              <NashkaIcon icon={AlertCircle} size="sm" tone="destructive" className="mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            size="md"
            fullWidth
            leadingIcon={LogIn}
            className="px-4 text-[14px]"
            isLoading={isSigningIn}
            onClick={() => void signInWithGoogle()}
          >
            <span>
              {isSigningIn ? 'جاري فتح نافذة المصادقة...' : 'الدخول بحساب Google المعتمد'}
            </span>
          </Button>

          <div className="pt-4 border-t border-[var(--admin-border)] flex items-center justify-between gap-3 text-[12px] text-[var(--admin-text-secondary)]">
            <span>الوصول بالرابط المباشر فقط</span>
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-bold text-[var(--admin-primary)] hover:text-[var(--admin-gold-text)] transition-colors min-h-[44px]"
            >
              <NashkaIcon icon={ArrowRight} size="sm" tone="primary" />
              <span>العودة للصفحة الرئيسية</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Unauthorized Google Account Gate (Strict Email/RBAC Enforcement)
  if (!isAuthorizedAdmin) {
    return (
      <div
        dir="rtl"
        className="nashka-admin-root min-h-screen bg-[var(--admin-primary-dark)] flex flex-col items-center justify-center px-4 py-12"
      >
        <div className="w-full max-w-md bg-[var(--admin-surface)] rounded-[var(--admin-radius-card)] border border-[var(--admin-danger-border)] p-6 sm:p-8 space-y-6 text-right">
          <div className="flex items-center justify-between gap-3">
            <NashkaLogo variant="light" size="sm" />
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-[var(--admin-radius-btn)] bg-[var(--admin-danger-bg)] text-[var(--admin-danger)] text-[12px] font-bold">
              <NashkaIcon icon={ShieldAlert} size="sm" tone="destructive" />
              <span>وصول مرفوض (403)</span>
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-[20px] font-bold text-[var(--admin-text-primary)] leading-[1.35]">
              غير مصرح لهذا الحساب بالوصول
            </h1>
            <p className="text-[14px] text-[var(--admin-text-secondary)] leading-relaxed">
              الحساب المسجل حالياً{' '}
              <span className="font-en font-bold text-[var(--admin-text-primary)]" dir="ltr">
                ({user.email})
              </span>{' '}
              لا يمتلك صلاحية الدخول إلى لوحة إدارة طلبات نشكا للسياحة. يقتصر الوصول على البريد
              الإداري المعتمد{' '}
              <span className="font-en font-bold text-[var(--admin-primary)]" dir="ltr">
                {BOOTSTRAPPED_SUPER_ADMIN_EMAIL}
              </span>{' '}
              أو حسابات الموظفين المصرح بها في دليل الفريق
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              type="button"
              variant="primary"
              size="md"
              fullWidth
              leadingIcon={LogOut}
              onClick={() => void signOutAdmin()}
            >
              <span>تسجيل الخروج والتبديل للحساب المعتمد</span>
            </Button>

            <Button
              to="/"
              variant="outline"
              size="md"
              fullWidth
              leadingIcon={ArrowRight}
            >
              <span>العودة لواجهة العملاء</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const activeSettingsLabelAr =
    activeTab === 'settings'
      ? SETTINGS_SUBTAB_META.find((s) => s.key === settingsSubTab)?.labelAr
      : undefined;

  // 4. Verified Authorized Admin Workspace
  return (
    <NotificationProvider>
      <AdminLayout
        activeTab={activeTab}
        onSelectTab={(tab) => {
          closeInlinePreview();
          setActiveTab(tab);
        }}
        newSubmissionsCount={pendingReviewCount}
        pendingDocsCount={pendingDocsCount}
        adminEmail={user.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL}
        adminRoleLabelAr={adminRoleLabelAr}
        settingsSectionLabelAr={activeSettingsLabelAr}
        onSignOut={() => void signOutAdmin()}
      >
        <div className="space-y-5">
          {actionError && (
            <InlineAlert type="error" title="تنبيه تشغيلي" message={actionError} />
          )}

          {activeTab === 'overview' && (
            <OperationsOverviewTab
              records={records}
              customers={customers}
              isLoading={isLoading}
              onSelectTab={(tab) => {
                closeInlinePreview();
                setActiveTab(tab);
              }}
              onOpenApplication={handleOpenApplicationFromAnywhere}
              onFilterNewSubmissions={handleFilterNewSubmissions}
            />
          )}

          {activeTab === 'applications' && (
            <ApplicationsTab
              records={records}
              filteredApplications={filteredApplications}
              pendingReviewCount={pendingReviewCount}
              isLoading={isLoading}
              searchQuery={searchQuery}
              statusFilter={statusFilter}
              customerFilter={customerFilter}
              selectedApplication={selectedApplication}
              staffEntries={staffEntries}
              canUpdateApplicationStatus={permissions.updateApplicationStatus}
              canReviewDocuments={permissions.reviewDocuments}
              canRetryWhatsappConfirmation={canRetryWhatsappConfirmation}
              canQualifyApplication={canQualifyApplication}
              canManagePayments={permissions.managePayments}
              canSoftDeleteRecords={canSoftDeleteRecords}
              canExportCsv={canExportApplicationsCsv}
              isSuperAdmin={isSuperAdmin}
              inlinePreview={inlinePreview}
              previewError={previewError}
              isOpeningDocKey={isOpeningDocKey}
              onSearchChange={setSearchQuery}
              onStatusFilterChange={setStatusFilter}
              onClearCustomerFilter={() => setCustomerFilter(null)}
              onSelectApplication={setSelectedApplicationId}
              onExportCsv={handleExportApplicationsCsv}
              onStatusUpdate={handleStatusUpdate}
              onUpdateApplicationDetails={handleUpdateApplicationDetails}
              onRetryWhatsappConfirmation={handleRetryWhatsappConfirmation}
              onQualifyApplication={handleQualifyApplication}
              onConfirmApplicationPayment={handleConfirmApplicationPayment}
              onSoftDeleteApplication={handleSoftDeleteApplication}
              onBulkStatusUpdate={handleBulkStatusUpdate}
              onBulkSoftDelete={handleBulkSoftDelete}
              onOpenDocumentPreview={handleOpenDocumentPreview}
              onCloseDocumentPreview={closeInlinePreview}
              onDocumentReviewUpdate={handleDocumentReviewUpdate}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersTab
              customers={customers}
              records={records}
              progressiveLeads={progressiveLeads}
              canManageCustomers={permissions.manageCustomers}
              canSoftDeleteRecords={canSoftDeleteRecords}
              onOpenCustomerOrders={handleOpenCustomerOrders}
              onOpenApplication={handleOpenApplicationFromAnywhere}
              onExportCsv={handleExportCustomersCsv}
              onSoftDeleteCustomerOrLead={handleSoftDeleteCustomerOrLead}
            />
          )}

          {activeTab === 'documents' && (
            <DocumentsReviewTab
              records={records}
              canReviewDocuments={permissions.reviewDocuments}
              canSoftDeleteRecords={canSoftDeleteRecords}
              inlinePreview={inlinePreview}
              previewError={previewError}
              isOpeningDocKey={isOpeningDocKey}
              onOpenDocumentPreview={handleOpenDocumentPreview}
              onCloseDocumentPreview={closeInlinePreview}
              onDocumentReviewUpdate={handleDocumentReviewUpdate}
              onSoftDeleteDocument={handleSoftDeleteDocument}
            />
          )}

          {activeTab === 'testimonials' && (
            <TestimonialsTab
              testimonials={testimonials}
              canManageTestimonials={isSuperAdmin}
              isLoading={isLoadingTestimonials}
              feedback={testimonialFeedback}
              onSaveTestimonial={handleSaveTestimonial}
              onToggleVisibility={handleToggleTestimonialVisibility}
              onReorderTestimonials={handleReorderTestimonials}
              onSoftDeleteTestimonial={handleSoftDeleteTestimonial}
              onSeedStarterTestimonials={handleSeedStarterTestimonials}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsWorkspaceTab
              activeSubTab={settingsSubTab}
              onSelectSubTab={setSettingsSubTab}
              permissions={permissions}
              isSuperAdmin={isSuperAdmin}
              getIdToken={getIdToken}
              onOpenApplication={handleOpenApplicationFromAnywhere}
              staffEntries={staffEntries}
              staffEmailInput={staffEmailInput}
              staffNameInput={staffNameInput}
              staffRoleInput={staffRoleInput}
              isSavingStaff={isSavingStaff}
              staffFeedback={staffFeedback}
              onStaffEmailChange={setStaffEmailInput}
              onStaffNameChange={setStaffNameInput}
              onStaffRoleChange={setStaffRoleInput}
              onSaveStaffMember={handleSaveStaffMember}
              onUpdateStaffRole={handleUpdateStaffRole}
              onRemoveStaffMember={handleRemoveStaffMember}
              trashItems={trashItems}
              isLoadingTrash={isLoadingTrash}
              trashError={trashError}
              onRefreshTrash={() => void refreshServerTrash()}
              onRestoreTrashItem={handleRestoreTrashItem}
              onPurgeTrashItem={handlePurgeTrashItem}
            />
          )}
        </div>
      </AdminLayout>
    </NotificationProvider>
  );
}

export function AdminPage() {
  usePageMeta({
    title: 'لوحة إدارة الطلبات | نشكا للسياحة',
    robots: 'noindex, nofollow, noarchive',
  });

  return (
    <FirestoreErrorBoundary>
      <FirebaseAdminAuthProvider>
        <AdminWorkspaceContent />
      </FirebaseAdminAuthProvider>
    </FirestoreErrorBoundary>
  );
}
