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
  deleteApplicationPermanently,
  deleteStaffDirectoryEntry,
  deriveAdminCustomers,
  fetchAdminApplicationsFromApi,
  fetchAdminProgressiveLeads,
  fetchAdminTrashItems,
  fetchProtectedAdminDocumentBlob,
  formatUserFacingErrorAr,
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
import {
  ActiveCustomerFilter,
  ApplicationsTab,
  BulkActionOutcome,
  SingleActionOutcome,
} from './components/ApplicationsTab';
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
    if (
      !(
        isSuperAdmin ||
        permissions.restoreTrash ||
        permissions.softDeleteRecords ||
        permissions.deleteOrders ||
        permissions.deleteCustomers
      )
    )
      return;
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
  }, [
    getIdToken,
    isSuperAdmin,
    permissions.restoreTrash,
    permissions.softDeleteRecords,
    permissions.deleteOrders,
    permissions.deleteCustomers,
  ]);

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

    if (
      isSuperAdmin ||
      permissions.restoreTrash ||
      permissions.softDeleteRecords ||
      permissions.deleteOrders ||
      permissions.deleteCustomers
    ) {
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
    permissions.deleteOrders,
    permissions.deleteCustomers,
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
  const canDeleteOrders =
    isSuperAdmin || permissions.deleteOrders || permissions.softDeleteRecords;
  const canDeleteCustomers =
    isSuperAdmin || permissions.deleteCustomers || permissions.softDeleteRecords;
  const canPermanentDeleteOrders =
    isSuperAdmin && permissions.permanentPurge && permissions.deleteOrders;
  const canPermanentDeleteCustomers =
    isSuperAdmin && permissions.permanentPurge && permissions.deleteCustomers;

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
    (identifier: string) => {
      closeInlinePreview();
      setCustomerFilter(null);
      setStatusFilter('all');
      setSearchQuery('');
      const matchedRecord = records.find(
        (r) =>
          r.id === identifier ||
          r.referenceId === identifier ||
          r.documents.some((d) => d.id === identifier)
      );
      setSelectedApplicationId(matchedRecord ? matchedRecord.id : identifier);
      setActiveTab('applications');
    },
    [closeInlinePreview, records]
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
      setPreviewError(
        formatUserFacingErrorAr(err, 'تعذر فتح معاينة المستند المرفوع')
      );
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
        formatUserFacingErrorAr(
          err,
          'تعذر تحديث حالة الطلب في قاعدة البيانات السحابية'
        )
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
        formatUserFacingErrorAr(err, 'تعذر تحديث البيانات التشغيلية للطلب')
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
        formatUserFacingErrorAr(
          err,
          'تعذر تحديث حالة فحص المستند في قاعدة البيانات السحابية'
        )
      );
      return false;
    }
  };

  const handleSoftDeleteApplication = async (
    record: AdminApplicationRecord,
    reason: string
  ): Promise<SingleActionOutcome> => {
    if (!canDeleteOrders) {
      const msg = 'ليس لديك صلاحية حذف الطلبات أو نقلها إلى سلة المحذوفات';
      setActionError(msg);
      return { ok: false, errorMessage: msg };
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
      return { ok: true };
    } catch (err) {
      const msg = formatUserFacingErrorAr(err, 'تعذر نقل الطلب إلى سلة المحذوفات');
      setActionError(msg);
      return { ok: false, errorMessage: msg };
    }
  };

  const handlePermanentDeleteApplication = async (
    record: AdminApplicationRecord
  ): Promise<SingleActionOutcome> => {
    if (!canPermanentDeleteOrders) {
      const msg = 'الحذف النهائي للطلبات متاح للمدير العام فقط';
      setActionError(msg);
      return { ok: false, errorMessage: msg };
    }
    setActionError('');
    try {
      const token = await getIdToken();
      await deleteApplicationPermanently({
        record,
        idToken: token,
        actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        actorRoleAr: adminRoleLabelAr,
      });
      setRecords((prev) => prev.filter((r) => r.id !== record.id));
      if (selectedApplicationId === record.id) {
        setSelectedApplicationId(null);
      }
      void refreshServerTrash();
      return { ok: true };
    } catch (err) {
      const msg = formatUserFacingErrorAr(err, 'تعذر حذف الطلب نهائياً');
      setActionError(msg);
      return { ok: false, errorMessage: msg };
    }
  };

  const handleBulkStatusUpdate = async (
    selectedRecords: AdminApplicationRecord[],
    nextStatus: ApplicationRecordStatus,
    reason?: string
  ): Promise<BulkActionOutcome> => {
    if (!permissions.updateApplicationStatus) {
      const msg = 'ليس لديك صلاحية التحديث الجماعي لحالة الطلبات';
      setActionError(msg);
      return {
        ok: false,
        updatedIds: [],
        skippedCount: 0,
        failedCount: selectedRecords.length,
        errorMessage: msg,
      };
    }
    setActionError('');
    try {
      const token = await getIdToken();
      const result = await bulkUpdateAdminApplications({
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
      if (result.updatedIds.length > 0) {
        const updatedSet = new Set(result.updatedIds);
        setRecords((prev) =>
          prev.map((item) => (updatedSet.has(item.id) ? { ...item, status: nextStatus } : item))
        );
        await refreshServerRecordsIfNonSuper();
      }
      if (result.failedCount > 0) {
        const msg =
          result.firstErrorMessage ||
          `تعذر تحديث ${result.failedCount} من الطلبات المحددة. يرجى المحاولة مرة أخرى.`;
        setActionError(msg);
        return {
          ok: result.updatedIds.length > 0,
          updatedIds: result.updatedIds,
          skippedCount: result.skippedCount,
          failedCount: result.failedCount,
          errorMessage: msg,
        };
      }
      if (result.updatedIds.length === 0 && result.skippedCount > 0) {
        const msg = 'تم تخطي جميع الطلبات المحددة لأنها مغلقة أو خارج صلاحياتك الحالية.';
        setActionError(msg);
        return {
          ok: false,
          updatedIds: [],
          skippedCount: result.skippedCount,
          failedCount: 0,
          errorMessage: msg,
        };
      }
      return {
        ok: true,
        updatedIds: result.updatedIds,
        skippedCount: result.skippedCount,
        failedCount: 0,
      };
    } catch (err) {
      const msg = formatUserFacingErrorAr(err, 'تعذر تنفيذ التحديث الجماعي للحالات');
      setActionError(msg);
      return {
        ok: false,
        updatedIds: [],
        skippedCount: 0,
        failedCount: selectedRecords.length,
        errorMessage: msg,
      };
    }
  };

  const handleBulkSoftDelete = async (
    selectedRecords: AdminApplicationRecord[],
    reason: string
  ): Promise<BulkActionOutcome> => {
    if (!canDeleteOrders) {
      const msg = 'ليس لديك صلاحية الحذف الجماعي للطلبات';
      setActionError(msg);
      return {
        ok: false,
        updatedIds: [],
        skippedCount: 0,
        failedCount: selectedRecords.length,
        errorMessage: msg,
      };
    }
    setActionError('');
    try {
      const token = await getIdToken();
      const result = await bulkUpdateAdminApplications({
        records: selectedRecords,
        action: 'soft_delete',
        reason,
        actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        actorRole: adminRole || AdminRole.SUPER_ADMIN,
        actorRoleAr: adminRoleLabelAr,
        isSuperAdmin,
        idToken: token,
      });
      if (result.updatedIds.length > 0) {
        const removedSet = new Set(result.updatedIds);
        setRecords((prev) => prev.filter((item) => !removedSet.has(item.id)));
        void refreshServerTrash();
      }
      if (result.failedCount > 0) {
        const msg =
          result.firstErrorMessage ||
          `تعذر نقل ${result.failedCount} من الطلبات المحددة إلى سلة المحذوفات.`;
        setActionError(msg);
        return {
          ok: result.updatedIds.length > 0,
          updatedIds: result.updatedIds,
          skippedCount: result.skippedCount,
          failedCount: result.failedCount,
          errorMessage: msg,
        };
      }
      if (result.updatedIds.length === 0 && result.skippedCount > 0) {
        const msg =
          'تم تخطي جميع الطلبات المحددة لأنها مسددة أو صادرة تأشيرتها (تتطلب صلاحية المدير العام).';
        setActionError(msg);
        return {
          ok: false,
          updatedIds: [],
          skippedCount: result.skippedCount,
          failedCount: 0,
          errorMessage: msg,
        };
      }
      return {
        ok: true,
        updatedIds: result.updatedIds,
        skippedCount: result.skippedCount,
        failedCount: 0,
      };
    } catch (err) {
      const msg = formatUserFacingErrorAr(err, 'تعذر نقل الطلبات المحددة إلى سلة المحذوفات');
      setActionError(msg);
      return {
        ok: false,
        updatedIds: [],
        skippedCount: 0,
        failedCount: selectedRecords.length,
        errorMessage: msg,
      };
    }
  };

  const handleSoftDeleteCustomerOrLead = async (
    customer: AdminCustomerSummary,
    reason: string
  ): Promise<SingleActionOutcome> => {
    if (!canDeleteCustomers) {
      const msg = 'ليس لديك صلاحية حذف العملاء أو نقلهم إلى سلة المحذوفات';
      setActionError(msg);
      return { ok: false, errorMessage: msg };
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
        const targetDigits = normalizePhoneDigits(customer.phoneNumber).slice(-9);
        const targetName = normalizePersonName(customer.fullName);
        const linkedApps = records.filter((rec) => {
          const recDigits = normalizePhoneDigits(rec.phoneNumber).slice(-9);
          const recName = normalizePersonName(rec.fullName);
          return recDigits === targetDigits && recName === targetName;
        });

        const activeOrPaid = linkedApps.filter(
          (app) =>
            app.payment?.status === 'confirmed' ||
            (app.status !== ApplicationRecordStatus.VISA_ISSUED &&
              app.status !== ApplicationRecordStatus.REJECTED)
        );
        if (!isSuperAdmin && activeOrPaid.length > 0) {
          const msg = `لا يمكن حذف ملف العميل لارتباطه بـ ${activeOrPaid.length} طلب نشط أو مدفوع.`;
          setActionError(msg);
          return { ok: false, errorMessage: msg };
        }

        const removedAppIds: string[] = [];
        for (const appRec of linkedApps) {
          await softDeleteAdminRecord({
            recordType: 'application',
            recordId: appRec.id,
            reason,
            applicationRecord: appRec,
            actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
            actorRole: adminRole || AdminRole.SUPER_ADMIN,
            actorRoleAr: adminRoleLabelAr,
            idToken: token,
          });
          removedAppIds.push(appRec.id);
        }

        await softDeleteAdminRecord({
          recordType: 'customer',
          recordId: customer.id,
          reason,
          customerSnapshot: customer,
          forceSuperAdminCascade: isSuperAdmin,
          actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          actorRole: adminRole || AdminRole.SUPER_ADMIN,
          actorRoleAr: adminRoleLabelAr,
          idToken: token,
        });

        if (removedAppIds.length > 0) {
          const removedSet = new Set(removedAppIds);
          setRecords((prev) => prev.filter((item) => !removedSet.has(item.id)));
          if (selectedApplicationId && removedSet.has(selectedApplicationId)) {
            setSelectedApplicationId(null);
          }
        }
      }
      void refreshServerTrash();
      return { ok: true };
    } catch (err) {
      const msg = formatUserFacingErrorAr(err, 'تعذر نقل ملف العميل إلى سلة المحذوفات');
      setActionError(msg);
      return { ok: false, errorMessage: msg };
    }
  };

  const handlePermanentDeleteCustomerOrLead = async (
    customer: AdminCustomerSummary
  ): Promise<SingleActionOutcome> => {
    if (!canPermanentDeleteCustomers) {
      const msg = 'الحذف النهائي للعملاء متاح للمدير العام فقط';
      setActionError(msg);
      return { ok: false, errorMessage: msg };
    }
    setActionError('');
    try {
      const token = await getIdToken();
      if (customer.isLeadOnly && customer.leadId) {
        await softDeleteAdminRecord({
          recordType: 'lead',
          recordId: customer.leadId,
          reason: 'حذف نهائي مباشر من المدير العام',
          actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          actorRole: adminRole || AdminRole.SUPER_ADMIN,
          actorRoleAr: adminRoleLabelAr,
          idToken: token,
        });
        await purgeAdminTrashItem({
          item: {
            id: `lead:${customer.leadId}`,
            recordType: 'lead',
            recordId: customer.leadId,
            displayName: customer.fullName,
            subtitleAr: customer.phoneNumber,
            deletedAtIso: new Date().toISOString(),
            deletedByEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
            deletedByRole: adminRole || AdminRole.SUPER_ADMIN,
            deletedByRoleAr: adminRoleLabelAr,
            deleteReason: 'حذف نهائي مباشر من المدير العام',
            canPurge: true,
            source: 'backend_persisted',
          },
          idToken: token,
          actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
          actorRoleAr: adminRoleLabelAr,
        });
        setProgressiveLeads((prev) => prev.filter((l) => l.id !== customer.leadId));
      } else {
        const targetDigits = normalizePhoneDigits(customer.phoneNumber).slice(-9);
        const targetName = normalizePersonName(customer.fullName);
        const linkedApps = records.filter((rec) => {
          const recDigits = normalizePhoneDigits(rec.phoneNumber).slice(-9);
          const recName = normalizePersonName(rec.fullName);
          return recDigits === targetDigits && recName === targetName;
        });

        const protectedApps = linkedApps.filter(
          (app) =>
            app.payment?.status === 'confirmed' ||
            app.status === ApplicationRecordStatus.VISA_ISSUED
        );
        if (protectedApps.length > 0) {
          const msg = `لا يُسمح بالحذف النهائي لهذا العميل لارتباطه بـ ${protectedApps.length} طلب مسدد أو صدرت تأشيرته (${protectedApps.map((a) => a.referenceId).join('، ')}).`;
          setActionError(msg);
          return { ok: false, errorMessage: msg };
        }

        const deletedIds: string[] = [];
        for (const appRec of linkedApps) {
          await deleteApplicationPermanently({
            record: appRec,
            idToken: token,
            actorEmail: user?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
            actorRoleAr: adminRoleLabelAr,
          });
          deletedIds.push(appRec.id);
        }

        if (deletedIds.length > 0) {
          const deletedSet = new Set(deletedIds);
          setRecords((prev) => prev.filter((item) => !deletedSet.has(item.id)));
          if (selectedApplicationId && deletedSet.has(selectedApplicationId)) {
            setSelectedApplicationId(null);
          }
        }
      }
      void refreshServerTrash();
      return { ok: true };
    } catch (err) {
      const msg = formatUserFacingErrorAr(err, 'تعذر حذف ملف العميل نهائياً');
      setActionError(msg);
      return { ok: false, errorMessage: msg };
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
        formatUserFacingErrorAr(err, 'تعذر نقل المستند إلى سلة المحذوفات')
      );
      return false;
    }
  };

  const handleRestoreTrashItem = async (item: AdminTrashItem): Promise<SingleActionOutcome> => {
    if (!(isSuperAdmin || permissions.restoreTrash)) {
      return { ok: false, errorMessage: 'ليس لديك صلاحية استعادة السجلات من سلة المحذوفات' };
    }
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
      return { ok: true };
    } catch (err) {
      const msg = formatUserFacingErrorAr(err, 'تعذر استعادة السجل من سلة المحذوفات');
      setActionError(msg);
      return { ok: false, errorMessage: msg };
    }
  };

  const handlePurgeTrashItem = async (item: AdminTrashItem): Promise<SingleActionOutcome> => {
    if (!isSuperAdmin || !permissions.permanentPurge) {
      return { ok: false, errorMessage: 'الحذف النهائي الدائم متاح للمدير العام فقط' };
    }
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
      return { ok: true };
    } catch (err) {
      const msg = formatUserFacingErrorAr(err, 'تعذر تنفيذ الحذف النهائي الدائم');
      setActionError(msg);
      return { ok: false, errorMessage: msg };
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
        formatUserFacingErrorAr(
          err,
          'تعذّر إعادة إرسال إشعار تأكيد الطلب عبر واتساب'
        )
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
        formatUserFacingErrorAr(err, 'تعذر تنفيذ تأهيل العميل مبيعياً')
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
        formatUserFacingErrorAr(err, 'تعذر تأكيد السداد على الخادم')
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
            <InlineAlert
              type="error"
              title="تنبيه تشغيلي"
              message={actionError}
              onDismiss={() => setActionError('')}
            />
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
              canSoftDeleteRecords={canDeleteOrders}
              canPermanentDeleteOrders={canPermanentDeleteOrders}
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
              onPermanentDeleteApplication={handlePermanentDeleteApplication}
              onBulkStatusUpdate={handleBulkStatusUpdate}
              onBulkSoftDelete={handleBulkSoftDelete}
              onOpenDocumentPreview={handleOpenDocumentPreview}
              onCloseDocumentPreview={closeInlinePreview}
              onDocumentReviewUpdate={handleDocumentReviewUpdate}
            />
          )}

          {activeTab === 'customers' && permissions.manageCustomers && permissions.managePayments && permissions.reviewDocuments && (
            <ManualCustomerIntake existing={customers} token={getIdToken} review={permissions.reviewDocuments}
              created={item=>setProgressiveLeads(prev=>[item,...prev.filter(x=>x.id!==item.id)])} />
          )}
          {activeTab === 'customers' && permissions.manageCustomers && permissions.managePayments && (
            <NvAccounts records={records} token={getIdToken} open={handleOpenApplicationFromAnywhere} />
          )}
          {activeTab === 'customers' && (
            <CustomersTab
              customers={customers}
              records={records}
              progressiveLeads={progressiveLeads}
              isSuperAdmin={isSuperAdmin}
              canManageCustomers={permissions.manageCustomers}
              canSoftDeleteRecords={canDeleteCustomers}
              canPermanentDeleteCustomers={canPermanentDeleteCustomers}
              onOpenCustomerOrders={handleOpenCustomerOrders}
              onOpenApplication={handleOpenApplicationFromAnywhere}
              onExportCsv={handleExportCustomersCsv}
              onSoftDeleteCustomerOrLead={handleSoftDeleteCustomerOrLead}
              onPermanentDeleteCustomerOrLead={handlePermanentDeleteCustomerOrLead}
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

// Nashka Operations V2
type NvLine={order:string;amount:number};
type NvEvent={id:string;account:string;kind:string;name:string;phone:string;amount:number;service:string;relation:string;method:string;reference:string;lines:NvLine[];when:string;actor:string;note:string};
const nvLabels:Record<string,string>={customer:'عميل جديد',order:'طلب جديد',payment:'سداد',refund:'استرداد',discount:'خصم',commission:'عمولة داخلية',status:'تحديث الحالة'};
const nvMoney=(v:number)=>(v/100).toLocaleString('en-US',{maximumFractionDigits:2})+' ج.م';
const nvMinor=(s:string)=>/^\d+(\.\d{1,2})?$/.test(s)?Math.round(Number(s)*100):0;
function NvAccounts({records,token,open}:{records:AdminApplicationRecord[];token:()=>Promise<string|null|undefined>;open:(id:string)=>void}){
 const [events,setEvents]=useState<NvEvent[]>([]),[chosen,select]=useState(''),[query,search]=useState(''),[mode,setMode]=useState(''),[busy,wait]=useState(false),[msg,say]=useState(''),[ready,enable]=useState(false);
 const [nvName,nvSetName]=useState('');
 const [receipt,show]=useState('');
 const load=async(body?:object)=>{
   if(busy)return;
   wait(true);say('');
   try{
    const auth=await token();if(!auth)throw Error('سجّل الدخول مجددًا');
    const r=await fetch('/api/admin/v2/ledger',{method:body?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    const result=await r.json();
    if(!r.ok||!Array.isArray(result.events))throw Error(result.error||'تعذر قراءة الدفتر');
    setEvents(result.events);enable(true);
    if(body){select(result.events[result.events.length-1].account);setMode('');search('');say('تم التسجيل في الدفتر');show('')}
   }catch(err){say(err instanceof Error?err.message:'تعذر الاتصال. حدّث السجل قبل إعادة المحاولة')}
   finally{wait(false)}
 };
 const people=events.filter(e=>e.kind==='customer').map(e=>({id:e.id,name:e.name,phone:e.phone,web:false}));
 const site=new Map<string,typeof people[number]>();
 const siteKey=(r:AdminApplicationRecord)=>'web:'+(r.customerId||r.id)+'|'+r.phoneNumber+'|'+r.fullName;
 const active=records.filter(r=>!r.softDelete);
 for(const r of active)site.set(siteKey(r),{id:siteKey(r),name:r.fullName,phone:r.phoneNumber,web:true});
 const all=[...people,...site.values()];
 const person=all.find(e=>e.id===chosen);
 const history=events.filter(e=>e.account===chosen);
 const web=active.filter(r=>siteKey(r)===chosen);
 const orders=history.filter(e=>e.kind==='order').map(o=>{
   const sum=(k:string)=>history.filter(e=>e.kind===k).reduce((a,e)=>a+(e.lines.find(l=>l.order===o.id)?.amount||0),0);
   return {id:o.id,title:o.service+' · '+o.name+' ('+o.relation+')',ref:o.id.slice(0,8),due:o.amount-sum('discount'),paid:sum('payment')-sum('refund'),status:[...history].reverse().find(e=>e.kind==='status'&&e.reference===o.id)?.name||'قيد المراجعة'};
 });
 const rows=person?.web?web.map(r=>({id:r.id,title:'طلب الموقع · '+(r.applicants?.map(x=>x.fullName).join('، ')||r.fullName),ref:r.referenceId,due:Math.round(r.totalAmountEgp*100),paid:r.payment?.status==='confirmed'?Math.round(r.payment.paidAmountEgp*100):0,status:getApplicationStatusLabel(r.status)})):orders;
 const due=rows.reduce((s,o)=>s+o.due,0),paid=rows.reduce((s,o)=>s+o.paid,0);
 const change=(id:string)=>{nvSetName('');select(id);setMode('');show('');say('')};
 const submit=(ev:React.FormEvent<HTMLFormElement>)=>{
   ev.preventDefault();const f=new FormData(ev.currentTarget);
   const val=(k:string)=>String(f.get(k)||'').trim();
   const lines=orders.map(o=>({order:o.id,amount:nvMinor(val(o.id))})).filter(l=>l.amount>0);
   const amount=nvMinor(val('amount'));
   if(['payment','refund','commission','discount'].includes(mode)&&lines.reduce((s,l)=>s+l.amount,0)!==amount){say('وزّع المبلغ كاملًا على الطلبات');return}
   if(mode==='customer'&&active.some(r=>r.phoneNumber.replace(/\D/g,'').slice(-10)===val('phone').replace(/\D/g,'').slice(-10))){say('هذا الهاتف مسجل ضمن طلبات الموقع. راجع حسابه أولًا');return}
   void load({id:crypto.randomUUID(),account:chosen,kind:mode,name:val('name'),phone:val('phone'),service:val('service'),relation:val('relation'),note:val('note'),reference:val('reference'),method:val('method'),status:val('status'),order:val('order'),amount,lines});
 };
 const field=(name:string,label:string,type='text',required=true)=><label>{label}<input {...(name==='name'?{value:nvName,onChange:(e:React.ChangeEvent<HTMLInputElement>)=>nvSetName(e.target.value)}:{})} name={name} type={type} required={required} min={type==='number'?'0.01':undefined} step={type==='number'?'0.01':undefined} maxLength={100}/></label>;
 const visible=all.filter(p=>[p.name,p.phone,p.id,...(p.web?active.filter(r=>siteKey(r)===p.id).map(r=>r.referenceId):[])].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return <details className="nv2" dir="rtl" onToggle={e=>{if(e.currentTarget.open&&!ready&&!busy)void load()}}>
 <summary>ملفات العملاء والحسابات <small>نشكا · V2</small></summary>
 <style>{`
 .nv2{margin:0 0 18px;padding:clamp(12px,2vw,24px);background:white;color:#252958;border:1px solid #e5e9f1;border-radius:18px;overflow-wrap:anywhere;line-height:1.7}
 .nv2 summary{cursor:pointer;font-size:19px;font-weight:800}.nv2 small{color:#655634;font-size:13px}
 .nv2 .nv-row,.nv2 form{display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin:14px 0}
 .nv2 label,.nv2 .nv-total{flex:1 1 165px;min-width:0;font-size:14px}
 .nv2 input,.nv2 select,.nv2 button{font:inherit;max-width:100%;min-height:44px;border-radius:10px;padding:8px 12px;background:#f3f6fb;color:#282e67}
 .nv2 input,.nv2 select{display:block;width:100%;border:1px solid #d6dfed;background:white}
 .nv2 button{font-size:14px;font-weight:700;cursor:pointer}.nv2 button:disabled{opacity:.5}.nv2 button.nv-main{color:white;background:#2e2f7f}
 .nv2 .nv-total{background:#f3f6fb;border-radius:14px;padding:14px}.nv2 strong{display:block;font-size:18px}
 .nv2 article{border-top:1px solid #e7eaf0;padding:12px 0}.nv2 .nv-msg{color:#724d0d;background:#fffaef;padding:10px;border-radius:10px}
 @media print{body:has(.nv-print) *{visibility:hidden!important}.nv2 .nv-print,.nv2 .nv-print *{visibility:visible!important}.nv2 .nv-print{position:absolute;inset:0;background:white}.nv2 .nv-print button{display:none}}
 `}</style>
 <div className="nv-row"><label>بحث بالاسم أو الهاتف أو رقم الطلب<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
 <label>ملف العميل ({visible.length})<select value={chosen} onChange={e=>change(e.target.value)}><option value="">اختر العميل</option>{visible.map(c=><option key={c.id} value={c.id}>{c.name} · {c.phone} · {c.web?'الموقع':'يدوي'}</option>)}</select></label>
 <button type="button" disabled={busy} onClick={()=>void load()}>تحديث الدفتر</button>
 {ready&&<button type="button" className="nv-main" disabled={busy} onClick={()=>{change('');setMode('customer')}}>فتح حساب مالي يدوي</button>}</div>
 {busy&&<p role="status">جارٍ التحقق…</p>}{msg&&<p className="nv-msg" role="status">{msg}</p>}
 {!ready&&!busy&&<NvReader token={token} apply={name=>say('الاسم بعد المراجعة: '+name+' · لم يُحفظ')}/>}
 {person&&<>
 <strong>{person.name}</strong><small>{person.phone} · {person.web?web[0]?.customerId:chosen}</small>
 {person.web&&<p>طلبات الموقع للعرض هنا. افتح الطلب لإدارة مستنداته وتأكيد السداد عبر مساره الحالي.</p>}
 <div className="nv-row">{[due,paid,due-paid].map((v,i)=><div className="nv-total" key={i}>{['صافي المستحقات','صافي المدفوع','المتبقي'][i]}<strong>{nvMoney(v)}</strong></div>)}</div>
 {rows.map(o=><article key={o.id}><b>{o.ref} · {o.title}</b><p>{o.status} · {o.paid===o.due?'مسدد':o.paid>o.due?'رصيد دائن':o.paid?'مدفوع جزئيًا':'غير مسدد'}</p>
 <p>القيمة {nvMoney(o.due)} · المدفوع {nvMoney(o.paid)} · الباقي {nvMoney(o.due-o.paid)}</p>{person.web&&<button type="button" onClick={()=>open(o.id)}>فتح الطلب والمستندات</button>}</article>)}
 <div className="nv-row">{!person.web&&ready&&(orders.length?['order','payment','refund','discount','commission','status']:['order']).map(k=><button disabled={busy} type="button" key={k} onClick={()=>{nvSetName('');setMode(k);say('');show('')}}>{nvLabels[k]}</button>)}
 <button type="button" onClick={()=>show('statement')}>كشف الحساب</button></div></>}
 {(mode==='order'||mode==='customer')&&<NvReader key={mode} token={token} apply={nvSetName}/>}
 {mode&&<form key={mode} onSubmit={submit}>
 <strong style={{width:'100%'}}>{nvLabels[mode]}</strong>
 {mode==='customer'?<>{field('name','اسم العميل')}{field('phone','رقم الهاتف','tel')}</>:mode==='status'?<>
 <label>الطلب<select name="order">{orders.map(o=><option key={o.id} value={o.id}>{o.ref} · {o.title}</option>)}</select></label>
 <label>الحالة<select name="status">{['قيد المراجعة','بانتظار المستندات','تم حجز البصمة','صدرت التأشيرة','مكتمل'].map(s=><option key={s}>{s}</option>)}</select></label></>:<>
 {mode==='order'?<>{field('name','اسم المسافر')}{field('relation','صلته بالعميل')}{field('service','الخدمة')}</>:<>
 {field('reference','مرجع فريد للحركة')}
 {['discount','commission'].includes(mode)?<input name="method" type="hidden" value="تسوية"/>:<label>طريقة الدفع<select name="method">{['نقدي','تحويل بنكي','محفظة','بطاقة'].map(s=><option key={s}>{s}</option>)}</select></label>}</>}
 {field('amount','المبلغ الإجمالي بالجنيه','number')}
 {mode!=='order'&&<><p style={{width:'100%'}}>وزّع المبلغ على الطلبات المعنية فقط. العمولة الداخلية لا تخصم من رصيد العميل.</p>{orders.map(o=><React.Fragment key={o.id}>{field(o.id,o.ref+' · '+o.title,'number',false)}</React.Fragment>)}</>}</>}
 {field('note','السبب أو ملاحظة','text',['refund','discount','commission'].includes(mode))}
 <button disabled={busy} className="nv-main" type="submit">حفظ الحركة</button><button disabled={busy} type="button" onClick={()=>setMode('')}>إلغاء</button></form>}
 {person&&!person.web&&<><strong>سجل العمليات</strong>{[...history].reverse().map(e=><article key={e.id}>{nvLabels[e.kind]} · {e.name} {e.amount?nvMoney(e.amount):''} {e.reference} {e.note}<br/><small>{e.actor} · {new Date(e.when).toLocaleString('ar-EG')}</small> {['payment','refund'].includes(e.kind)&&<button type="button" onClick={()=>show(e.id)}>عرض الإيصال</button>}</article>)}</>}
 {person&&receipt&&<article className="nv-print"><strong>نشكا للسياحة · {receipt==='statement'?'كشف حساب':'إيصال'}</strong>{person.name} · {person.phone}
 {receipt==='statement'?<>{rows.map(o=><p key={o.id}>{o.ref} · {o.title} · المستحق {nvMoney(o.due)} · المدفوع {nvMoney(o.paid)}</p>)}<b>المتبقي {nvMoney(due-paid)}</b></>:history.filter(e=>e.id===receipt).map(e=><div key={e.id}>{nvLabels[e.kind]} · {e.reference} · {e.method} · {new Date(e.when).toLocaleDateString('ar-EG')}<strong>{nvMoney(e.amount)}</strong>{e.lines.map(l=><p key={l.order}>{l.order.slice(0,8)} · {nvMoney(l.amount)}</p>)}</div>)}
 <div className="nv-row"><button type="button" onClick={()=>window.print()}>طباعة</button><button type="button" onClick={()=>show('')}>إغلاق</button></div></article>}
 </details>
}

// TD3 passport preview. Never infer an ambiguous century without review.
function nvParsePassport(raw:string, today=new Date()){
 const lines=raw.toUpperCase().replace(/[«‹]/g,'<').split(/\r?\n/).map(s=>s.replace(/\s/g,''));
 const i=lines.findIndex(s=>/^P[A-Z<][A-Z<]{3}[A-Z<]{39}$/.test(s));
 const top=lines[i], bottom=lines[i+1];
 if(i<0||!bottom||!/^[A-Z0-9<]{44}$/.test(bottom))return null;
 const clean=(s:string)=>s.replace(/<+/g,' ').trim();
 const chk=(s:string,digit:string)=>String([...s].reduce((a,c,j)=>a+(c==='<'?0:parseInt(c,36))*[7,3,1][j%3],0)%10)===digit;
 const [family,...given]=top.slice(5).split('<<');
 const number=bottom.slice(0,9),birth=bottom.slice(13,19),expiry=bottom.slice(21,27);
 const date=(s:string,isBirth:boolean)=>{
   if(!/^\d{6}$/.test(s))return '';
   let year=2000+Number(s.slice(0,2));
   if(isBirth&&s>today.toISOString().slice(2,10).replace(/-/g,''))year-=100;
   const value=year+'-'+s.slice(2,4)+'-'+s.slice(4);
   const d=new Date(value+'T00:00:00Z');
   return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value?value:'';
 };
 const data={english:clean(given.join('<')+'<'+family),passport:clean(number),nationality:clean(bottom.slice(10,13)),birth:date(birth,true),sex:clean(bottom[20]),expiry:date(expiry,false),issuer:clean(top.slice(2,5))};
 const bad:string[]=[];
 if(!data.passport||!chk(number,bottom[9]))bad.push('passport');
 if(!data.birth||!chk(birth,bottom[19]))bad.push('birth');
 if(!data.expiry||!chk(expiry,bottom[27]))bad.push('expiry');
 if(!data.english||!given.length)bad.push('english');
 if(!/^[A-Z]{3}$/.test(data.nationality))bad.push('nationality');
 if(!chk(bottom.slice(0,10)+bottom.slice(13,20)+bottom.slice(21,43),bottom[43]))bad.push('combined');
 return {data,bad,expired:Boolean(data.expiry&&data.expiry<today.toISOString().slice(0,10))};
}

function NvReader({token,apply}:{token:()=>Promise<string|null|undefined>;apply:(s:string,passport?:string)=>void}){
 const [text,set]=useState(''),[notice,tell]=useState(''),[pending,hold]=useState(false),[review,accept]=useState(false);
 const parsed=nvParsePassport(text);
 const labels={english:'الاسم بالإنجليزية',passport:'رقم الجواز',nationality:'الجنسية',birth:'الميلاد',sex:'الجنس',expiry:'الانتهاء',issuer:'دولة الإصدار'};
 const upload=async(file?:File)=>{
  if(!file)return;
  accept(false);set('');tell('');
  if(file.size>6291456){tell('الحجم الأقصى 6 ميجابايت');return}
  hold(true);
  try{
   const auth=await token();if(!auth)throw Error('يلزم تسجيل الدخول');
   const data=new FormData();data.append('passport',file,'scan');
   const r=await fetch('/api/admin/v2/passport',{method:'POST',headers:{Authorization:'Bearer '+auth},body:data,cache:'no-store'});
   const result=await r.json();if(!r.ok)throw Error(result.error||'تعذرت القراءة');
   set(result.mrz||'');tell(result.mrz?'راجع القراءة مع الأصل':'لم يظهر سطرا الجواز. أدخلهما يدويًا');
  }catch(err){tell(err instanceof Error?err.message:'تعذرت القراءة')}finally{hold(false)}
 };
 return <details style={{width:'100%'}} onToggle={e=>{if(!e.currentTarget.open){set('');accept(false);tell('')}}}>
 <summary>مراجعة جواز السفر</summary>
 <p>تُقرأ الصفحة الأولى على خادم نشكا عند تفعيل الخدمة. لن يُحفظ الملف أو سطرا القراءة في الدفتر. يُنقل الاسم ورقم الجواز في نموذج العميل بعد المراجعة.</p>
 <input type="file" aria-label="صورة الجواز أو ملف PDF" disabled={pending} accept=".jpg,.jpeg,.png,.webp,.tiff,.tif,.pdf" onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/>
 <p role="status">{pending?'جارٍ فحص الجواز…':notice}</p>
 <label>سطرَا MRZ لجواز TD3
 <textarea style={{width:'100%',display:'block',fontFamily:'monospace',padding:10,border:'1px solid #ced8e8'}} autoComplete="off" spellCheck={false} rows={3} maxLength={200} dir="ltr" value={text} disabled={pending} onChange={e=>{set(e.target.value);accept(false)}}/></label>
 {text&&!parsed&&<p className="nv-msg">راجع السطرين. يلزم 44 رمزًا في كل سطر.</p>}
 {parsed&&<>
 <div className="nv-row">{(Object.keys(labels) as (keyof typeof labels)[]).map(k=><div key={k} className={parsed.bad.includes(k)?'nv-total nv-msg':'nv-total'}>{labels[k]}<b dir="ltr" style={{display:'block'}}>{parsed.data[k]||'—'}</b>{parsed.bad.includes(k)&&'راجع الأصل'}</div>)}</div>
 {parsed.expired&&<p className="nv-msg">تاريخ الانتهاء الظاهر منقضٍ. تحقق من الأصل.</p>}
 {parsed.bad.length>0&&<p className="nv-msg">تعارض في القراءة. صحح السطرين قبل اعتماد الاسم.</p>}
 <label><input style={{display:'inline',width:22,minHeight:18}} type="checkbox" checked={review} onChange={e=>accept(e.target.checked)}/> راجعت الاسم والتواريخ مع أصل الجواز، بما فيها قرن الميلاد المستنتج.</label>
 <button type="button" disabled={!review||!!parsed.bad.length||pending} onClick={()=>{apply(parsed.data.english,parsed.data.passport);set('');accept(false);tell('راجع بيانات النموذج قبل الحفظ.')}}>اعتماد البيانات بعد المراجعة</button></>}
 </details>
}
type C3Profile={passport:string;whatsapp:string;email:string;service:string;travelDate:string;total:number;paid:number;remaining:number;docs:{file:string;name:string;size:number}[]};
const c3Status=(total:number,paid:number)=>total===0?'لا مستحقات':paid===0?'غير مدفوع':paid===total?'مدفوع بالكامل':'مدفوع جزئيًا';
function ManualCustomerIntake({token,existing,created,review}:{token:()=>Promise<string|null|undefined>;existing:AdminCustomerSummary[];created:(item:ProgressiveLeadRecord)=>void;review:boolean}){
 const [editing,edit]=useState(false),[name,rename]=useState(''),[busy,setBusy]=useState(false),[error,fail]=useState(''),[notice,notify]=useState('');
 const [phone,call]=useState(''),[same,copy]=useState(true),[wa,chat]=useState(''),[passport,number]=useState(''),[total,price]=useState(''),[paid,pay]=useState('0');
 const [files,attach]=useState<File[]>([]),[profile,view]=useState<C3Profile|null>(null),[id,choose]=useState('');
 const sum=nvMinor(total),received=nvMinor(paid),remaining=sum-received;
 const reset=()=>{rename('');call('');copy(true);chat('');number('');price('');pay('0');attach([]);fail('');choose('');view(null);notify('')};
 const request=async(url:string,body?:FormData)=>{
   const auth=await token();if(!auth)throw Error('أعد تسجيل الدخول');
   const response=await fetch('/api/admin/customers'+url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth},body,cache:'no-store'});
   if(!response.ok){const result=await response.json().catch(()=>({}));throw Error(result.error||'تعذر الوصول إلى الملف. راجع الصلاحيات والتخزين.')}
   return response;
 };
 const inspect=async(key:string,doc?:C3Profile['docs'][number])=>{
   if(!doc){view(null);choose(key)}
   fail('');if(!key)return;setBusy(true);
   try{
     const r=await request('/'+encodeURIComponent(key)+'/profile'+(doc?'?file='+doc.file:''));
     if(!doc)view(await r.json());
     else{
       const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());
       a.download=/\.(pdf|png|jpe?g|webp|heic|tiff?|txt|docx|xlsx)$/i.test(doc.name)?doc.name:doc.name+'.bin';
       a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
     }
   }catch{fail('تعذر فتح الملف. قد يكون السجل سابقًا لتفعيل الملفات الموسعة.')}finally{setBusy(false)}
 };
 const submit=async(ev:React.FormEvent<HTMLFormElement>)=>{
   ev.preventDefault();if(busy)return;
   const data=new FormData(ev.currentTarget);
   const digits=(s:string)=>s.replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/\D/g,'').replace(/^00/,'').replace(/^01(\d{9})$/,'201$1');
   if(existing.some(c=>digits(c.phoneNumber)===digits(phone))){fail('رقم الهاتف مسجّل بالفعل.');return}
   if(remaining<0){fail('المدفوع أكبر من الإجمالي');return}
   data.set('whatsapp',same?phone:wa);data.set('passport',passport.trim().toUpperCase());
   files.forEach((f,i)=>{data.append('documents',f,'file-'+i);data.set('label'+i,f.name)});
   setBusy(true);fail('');
   try{
    const result=await (await request('',data)).json();
    if(!result.lead?.id)throw Error('تحقق من سجل العملاء قبل إعادة المحاولة');
    created(result.lead);edit(false);reset();notify('تم حفظ ملف العميل.'+(result.audited===false?' تعذّر تحديث سجل التدقيق.':''));
   }catch(err){fail(err instanceof Error?err.message:'تعذر الاتصال بالخادم')}finally{setBusy(false)}
 };
 const manual=existing.filter(c=>c.leadId?.startsWith('CUS-'));
 return <section dir="rtl" className="nv2 c3" aria-label="تسجيل عميل">
 <style>{`
 .nv2.c3{background:white;padding:clamp(14px,2vw,26px);border:1px solid #e5eaf2;border-radius:20px;margin-bottom:16px;color:#242858}
 .c3 .c-head,.c3 .c-end{display:flex;align-items:center;gap:14px;justify-content:space-between;flex-wrap:wrap}
 .c3 .c-head h2{font-weight:800;font-size:21px;margin:0}
 .c3 .c-head p,.c3 .hint{font-size:13px;color:#55627a;margin:3px 0}
 .c3 .c-grid{display:grid;width:100%;grid-template-columns:repeat(auto-fit,minmax(min(215px,100%),1fr));gap:14px;margin:10px 0}
 .c3 .c-grid label{font-size:14px;font-weight:700;min-width:0}
 .c3 .c-grid input,.c3 select{display:block;width:100%;min-width:0;min-height:45px;border:1px solid #dbe2ee;background:#fbfcfe;border-radius:10px;font-weight:500;padding:9px 12px;margin-top:6px}
 .c3 .c-grid input:focus{outline:2px solid #2e2f7f}
 .c3 .c-grid input[readonly]{background:#f1f5fa}
 .c3 fieldset{width:100%;min-width:0;padding:0;margin:10px 0;border:0}
 .c3 legend{font-size:17px;font-weight:800;border-inline-start:3px solid #b49248;padding-inline-start:9px}
 .c3 .c-main{background:#2e2f7f;color:white;min-height:46px;padding:10px 18px;border-radius:12px;font-weight:700}
 .c3 .c-summary{padding:10px 14px;border-radius:12px;background:#f2f6fc;align-self:end;font-size:14px;overflow-wrap:anywhere}
 .c3 .c-upload{display:block;padding:14px;background:#f6f8fc;border-radius:12px;margin:10px 0}
 .c3 .c-files{display:flex;gap:12px;align-items:center;justify-content:space-between;overflow-wrap:anywhere}
 .c3 .c-end{justify-content:flex-start;width:100%}
 .c3 button{cursor:pointer}.c3 button:disabled{opacity:.6}.c3 [role=alert]{color:#982d28;width:100%}
 .c3 .c-copy{display:flex;align-items:center;gap:8px;font-size:14px}.c3 .c-copy input{width:18px;height:18px;min-height:18px;accent-color:#2e2f7f}
 `}</style>
 <div className="c-head"><div><h2>{editing?'إضافة عميل جديد':'تسجيل العملاء'}</h2><p>{editing?'بيانات العميل والخدمة في ملف واحد':'سجّل بيانات العميل قبل إنشاء أول طلب له.'}</p></div>
 {!editing&&<button type="button" className="c-main" disabled={busy} onClick={()=>{reset();edit(true)}}>إضافة عميل جديد</button>}</div>
 {notice&&<p role="status">{notice}</p>}
 {!editing&&manual.length>0&&<><label>عرض ملف مسجّل<select value={id} disabled={busy} onChange={e=>void inspect(e.target.value)}><option value="">اختر العميل</option>{manual.map(c=><option key={c.id} value={c.leadId}>{c.fullName} · {c.phoneNumber}</option>)}</select></label>
 {profile&&<><div className="c-grid">{[['الجواز',profile.passport],['واتساب',profile.whatsapp],['البريد',profile.email||'—'],['الخدمة',profile.service],['تاريخ السفر',profile.travelDate],['المبلغ',nvMoney(profile.total)],['المدفوع',nvMoney(profile.paid)],['المتبقي',nvMoney(profile.remaining)],['حالة السداد',c3Status(profile.total,profile.paid)]].map(([k,v])=><div key={k} className="c-summary">{k}<bdi style={{display:'block'}}>{v}</bdi></div>)}</div>
 {profile.docs.map(d=><button key={d.file} type="button" disabled={busy} onClick={()=>void inspect(id,d)}>تنزيل · {d.name}</button>)}</>}</>}
 {editing&&<>{review&&<NvReader token={token} apply={(s,p)=>{rename(s);if(p)number(p)}}/>}
 <form onSubmit={submit} autoComplete="off">
 <fieldset disabled={busy}><legend>بيانات العميل</legend><div className="c-grid">
 <label>الاسم بالكامل<input required minLength={3} name="fullName" maxLength={150} value={name} onChange={e=>rename(e.target.value)}/></label>
 <label>رقم جواز السفر<input required name="passport" dir="ltr" pattern="[A-Za-z0-9\-]{4,24}" minLength={4} maxLength={24} value={passport} onChange={e=>number(e.target.value.toUpperCase())}/></label>
 <label>الجنسية<input required name="nationality" maxLength={80}/></label>
 <label>المهنة (اختياري)<input name="currentProfession" maxLength={120}/></label>
 <label>رقم الهاتف<input required type="tel" dir="ltr" name="phoneNumber" maxLength={25} value={phone} onChange={e=>call(e.target.value)}/></label>
 <label>رقم واتساب<input required type="tel" dir="ltr" name="whatsapp" maxLength={25} value={same?phone:wa} readOnly={same} onChange={e=>chat(e.target.value)}/></label>
 <label>البريد الإلكتروني (اختياري)<input type="email" name="email" dir="ltr" maxLength={254}/></label>
 </div><label className="c-copy"><input type="checkbox" checked={same} onChange={e=>copy(e.target.checked)}/>استخدام رقم الهاتف نفسه لواتساب</label></fieldset>
 <fieldset disabled={busy}><legend>الخدمة والسفر</legend><div className="c-grid">
 <label>الخدمة المطلوبة<input name="service" list="c3-services" required maxLength={100} placeholder="اختر الخدمة أو اكتب اسمها"/></label>
 <datalist id="c3-services">{['التأشيرة السياحية السعودية','تأشيرة إلكترونية','تأشيرة ورقية','عمرة','حجز طيران','حجز فندق'].map(s=><option key={s} value={s}/>)}</datalist>
 <label>تاريخ السفر<input type="date" name="travelDate" required/></label></div></fieldset>
 <fieldset disabled={busy}><legend>السداد</legend><div className="c-grid">
 <label>المبلغ الإجمالي (ج.م)<input type="number" min="0" max="999999999.99" step="0.01" name="total" inputMode="decimal" required value={total} onChange={e=>price(e.target.value)}/></label>
 <label>المدفوع (ج.م)<input type="number" min="0" max={total||undefined} step="0.01" name="paid" inputMode="decimal" required value={paid} onChange={e=>pay(e.target.value)}/></label>
 <div className="c-summary" aria-live="polite">حالة السداد<strong>{!total||paid===''?'—':remaining<0?'راجع المبلغ':c3Status(sum,received)}</strong></div>
 <div className="c-summary" aria-live="polite">المتبقي<strong>{!total||paid===''||remaining<0?'—':nvMoney(remaining)}</strong></div>
 </div><p className="hint">هذه بيانات عند التسجيل ولا تُرحّل تلقائيًا إلى دفتر المدفوعات.</p></fieldset>
 <fieldset disabled={busy}><legend>المستندات</legend>
 <label className="c-upload">رفع مستندات بأي صيغة<input type="file" multiple onChange={e=>{
 const list=[...files,...Array.from(e.target.files||[])];e.target.value='';
 if(list.length>10||list.some(f=>!f.size||f.size>10485760)||list.reduce((a,f)=>a+f.size,0)>26214400){fail('تجاوزت الملفات الحدود المسموحة أو يوجد ملف فارغ. لم تُضف الدفعة الأخيرة.');return}
 fail('');attach(list)}}/></label>
 <p className="hint">حتى 10 ملفات، 10 ميجابايت للملف و25 ميجابايت إجمالًا. الرفع للأرشفة فقط.</p>
 {files.map((f,i)=><div className="c-files" key={i}><bdi>{f.name}</bdi><button type="button" onClick={()=>attach(files.filter((_,j)=>i!==j))}>إزالة</button></div>)}</fieldset>
 <div className="c-end"><button className="c-main" type="submit" disabled={busy||remaining<0}>{busy?'جارٍ الحفظ…':'حفظ العميل'}</button><button type="button" disabled={busy} onClick={()=>{edit(false);reset()}}>إلغاء</button></div>
 </form></>}
 {error&&<p role="alert">{error}</p>}
 </section>
}
