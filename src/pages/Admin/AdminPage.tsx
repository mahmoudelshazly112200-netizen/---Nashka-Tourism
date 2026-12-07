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
import { AdminLayout, AdminTabKey } from '../../components/layout/AdminLayout';
import { FirestoreErrorBoundary } from '../../components/common/FirestoreErrorBoundary';
import {
  FirebaseAdminAuthProvider,
  useAdminAuth,
} from '../../context/AdminAuthContext';
import { BOOTSTRAPPED_SUPER_ADMIN_EMAIL } from '../../firebase';
import {
  deleteStaffDirectoryEntry,
  deriveAdminCustomers,
  fetchAdminApplicationsFromApi,
  fetchAdminProgressiveLeads,
  fetchProtectedAdminDocumentBlob,
  retryAdminWhatsappConfirmation,
  saveStaffDirectoryEntry,
  subscribeToAdminApplications,
  subscribeToStaffDirectory,
  updateCloudApplicationStatus,
  updateCloudDocumentStatus,
} from '../../services/applicationService';
import {
  AdminApplicationRecord,
  AdminCustomerSummary,
  AdminRole,
  ApplicationRecordStatus,
  AssignableStaffRole,
  DocumentVerificationStatus,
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
import { usePageMeta } from '../../hooks/usePageMeta';
import { ActiveInlinePreview } from './components/InlineDocumentViewer';
import { ActiveCustomerFilter, ApplicationsTab } from './components/ApplicationsTab';
import { CustomersTab } from './components/CustomersTab';
import { DocumentsReviewTab } from './components/DocumentsReviewTab';
import { RolesTab } from './components/RolesTab';
import { IntegrationsTab } from './components/IntegrationsTab';
import { TestimonialsTab } from './components/TestimonialsTab';
import {
  createTestimonial,
  deleteTestimonial,
  reorderTestimonials,
  seedStarterTestimonials,
  subscribeToAdminTestimonials,
  subscribeToPublicTestimonials,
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
    adminRoleLabelAr,
    permissions,
    authError,
    signInWithGoogle,
    signOutAdmin,
    getIdToken,
  } = useAdminAuth();

  const [activeTab, setActiveTab] = useState<AdminTabKey>('applications');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationRecordStatus>('all');
  const [customerFilter, setCustomerFilter] = useState<ActiveCustomerFilter | null>(null);
  const [records, setRecords] = useState<AdminApplicationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);

  const [inlinePreview, setInlinePreview] = useState<ActiveInlinePreview | null>(null);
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
  const [isLoadingTestimonials, setIsLoadingTestimonials] = useState(true);
  const [testimonialFeedback, setTestimonialFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!authReady || !user || !isAuthorizedAdmin) {
      setRecords([]);
      setStaffEntries([]);
      setProgressiveLeads([]);
      setTestimonials([]);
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

    return () => {
      cancelled = true;
      if (unsubscribeApps) unsubscribeApps();
      unsubscribeStaff();
      unsubscribeTestimonials();
    };
  }, [authReady, user, isAuthorizedAdmin, isSuperAdmin, permissions.manageCustomers, getIdToken]);

  useEffect(() => {
    return () => {
      if (inlinePreview?.blobUrl) {
        URL.revokeObjectURL(inlinePreview.blobUrl);
      }
    };
  }, [inlinePreview]);

  const customers = useMemo(() => deriveAdminCustomers(records), [records]);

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

  const canExportApplicationsCsv =
    isSuperAdmin || permissions.manageCustomers || permissions.updateApplicationStatus;

  const closeInlinePreview = useCallback(() => {
    setInlinePreview((prev) => {
      if (prev?.blobUrl) {
        URL.revokeObjectURL(prev.blobUrl);
      }
      return null;
    });
  }, []);

  const handleOpenDocumentPreview = async (
    appId: string,
    documentId: string,
    docType: 'passport' | 'personal_photo',
    storedFileName: string | undefined,
    labelAr: string,
    fileName: string
  ) => {
    setActionError('');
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
      setActionError(
        err instanceof Error ? err.message : 'تعذر فتح معاينة المستند المرفوع'
      );
    } finally {
      setIsOpeningDocKey(null);
    }
  };

  const handleExportApplicationsCsv = () => {
    if (!canExportApplicationsCsv) return;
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
      'تاريخ التسجيل',
      'الملاحظات',
    ];
    const rows = filteredApplications.map((app) => [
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
      app.createdAt.slice(0, 10),
      app.explanatoryNotes,
    ]);
    triggerCsvDownload(`nashka-visa-applications-${todayStamp}.csv`, headers, rows);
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
      cust.hasSharedPhoneConflict ? 'نعم - للمراجعة' : 'لا',
      cust.lastActivityAt.slice(0, 10),
    ]);
    triggerCsvDownload(`nashka-customers-${todayStamp}.csv`, headers, rows);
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

  const handleSaveStaffMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !permissions.manageUsersAndRoles) return;
    const cleanEmail = staffEmailInput.trim().toLowerCase();
    const cleanName = staffNameInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setStaffFeedback({ type: 'err', text: 'يرجى إدخال بريد Google إلكتروني صحيح' });
      return;
    }
    if (cleanEmail === BOOTSTRAPPED_SUPER_ADMIN_EMAIL) {
      setStaffFeedback({
        type: 'err',
        text: 'الحساب الرئيسي يمتلك صلاحية المدير العام تلقائياً ولا يحتاج لإضافته',
      });
      return;
    }
    if (cleanName.length < 2) {
      setStaffFeedback({ type: 'err', text: 'يرجى إدخال الاسم الكامل للعضو (حرفان على الأقل)' });
      return;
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
    } catch {
      setStaffFeedback({ type: 'err', text: 'تعذر حفظ بيانات العضو في قاعدة البيانات السحابية' });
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
    } catch {
      setStaffFeedback({ type: 'err', text: 'تعذر تحديث الدور الوظيفي' });
    }
  };

  const handleRemoveStaffMember = async (entry: StaffDirectoryEntry) => {
    if (!permissions.manageUsersAndRoles) return;
    setStaffFeedback(null);
    try {
      await deleteStaffDirectoryEntry(entry.staffKey);
      setStaffFeedback({ type: 'ok', text: `تمت إزالة ${entry.email} من فريق العمل` });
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
      } else {
        await createTestimonial(input, user.uid);
        setTestimonialFeedback({ type: 'ok', text: 'تمت إضافة تقييم العميل بنجاح.' });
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

  const handleDeleteTestimonial = async (id: string): Promise<void> => {
    if (!isSuperAdmin) return;
    setTestimonialFeedback(null);
    try {
      await deleteTestimonial(id);
      setTestimonialFeedback({ type: 'ok', text: 'تم حذف التقييم بنجاح.' });
    } catch {
      setTestimonialFeedback({ type: 'err', text: 'تعذر حذف التقييم من قاعدة البيانات.' });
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

      // Update local state cleanly without mutating application.status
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

  // 1. Auth Loading State
  if (!authReady) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#0D105A] text-white flex items-center justify-center p-6"
      >
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <NashkaLogo variant="dark" size="lg" />
          </div>
          <p className="text-sm font-semibold text-[#C5E5FF]">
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
        className="min-h-screen bg-[#1B1C54] flex flex-col items-center justify-center px-4 py-12 font-cairo"
      >
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#DFE5EC] p-4 sm:p-8 shadow-2xl space-y-5 sm:space-y-6 text-right">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <NashkaLogo variant="light" size="sm" />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-btn)] bg-[#F7F8FB] border border-[#DFE5EC] text-[#2E2F7F] text-[12px] font-bold whitespace-nowrap shrink-0">
              <NashkaIcon icon={Lock} size="sm" tone="primary" />
              <span>بوابة داخلية محمية</span>
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#161616] leading-[1.35]">
              تسجيل دخول إدارة نشكا للسياحة
            </h1>
            <p className="text-sm text-[#4B5565] leading-relaxed">
              هذه البوابة مخصصة حصرياً لإدارة طلبات التأشيرة السياحية ومراجعة المستندات عبر الحساب
              الإداري المعتمد لدى الشركة
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-[#DC3545]/35 bg-[#FDECEE] p-3.5 flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-[#DC3545]"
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
            className="px-3 sm:px-4 text-[13px] sm:text-sm"
            isLoading={isSigningIn}
            onClick={() => void signInWithGoogle()}
          >
            <span>
              {isSigningIn ? 'جاري فتح نافذة المصادقة...' : 'الدخول بحساب Google المعتمد'}
            </span>
          </Button>

          <div className="pt-4 border-t border-[#DFE5EC] flex items-center justify-between gap-3 text-xs text-[#4B5565]">
            <span>الوصول بالرابط المباشر فقط</span>
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-bold text-[#2E2F7F] hover:text-[#947221] transition-colors min-h-[44px]"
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
        className="min-h-screen bg-[#1B1C54] flex flex-col items-center justify-center px-4 py-12 font-cairo"
      >
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#DC3545]/35 p-6 sm:p-8 shadow-2xl space-y-6 text-right">
          <div className="flex items-center justify-between gap-3">
            <NashkaLogo variant="light" size="sm" />
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-[var(--radius-btn)] bg-[#FDECEE] text-[#DC3545] text-xs font-bold">
              <NashkaIcon icon={ShieldAlert} size="sm" tone="destructive" />
              <span>وصول مرفوض (403)</span>
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-[#161616] leading-[1.35]">
              غير مصرح لهذا الحساب بالوصول
            </h1>
            <p className="text-sm text-[#4B5565] leading-relaxed">
              الحساب المسجل حالياً{' '}
              <span className="font-en font-bold text-[#161616]" dir="ltr">
                ({user.email})
              </span>{' '}
              لا يمتلك صلاحية الدخول إلى لوحة إدارة طلبات نشكا للسياحة. يقتصر الوصول على البريد
              الإداري المعتمد{' '}
              <span className="font-en font-bold text-[#2E2F7F]" dir="ltr">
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

  // 4. Verified Authorized Admin Workspace
  return (
    <AdminLayout
      activeTab={activeTab}
      onSelectTab={(tab) => {
        closeInlinePreview();
        setActiveTab(tab);
      }}
      sessionCount={records.length}
      adminEmail={user.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL}
      adminRoleLabelAr={adminRoleLabelAr}
      onSignOut={() => void signOutAdmin()}
    >
      <div className="space-y-5">
        {actionError && (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 flex items-center gap-3 text-sm font-semibold text-[#991B1B]"
          >
            <NashkaIcon icon={AlertCircle} size="md" tone="destructive" />
            <span>{actionError}</span>
          </div>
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
            canUpdateApplicationStatus={permissions.updateApplicationStatus}
            canReviewDocuments={permissions.reviewDocuments}
            canRetryWhatsappConfirmation={canRetryWhatsappConfirmation}
            canExportCsv={canExportApplicationsCsv}
            isSuperAdmin={isSuperAdmin}
            inlinePreview={inlinePreview}
            isOpeningDocKey={isOpeningDocKey}
            onSearchChange={setSearchQuery}
            onStatusFilterChange={setStatusFilter}
            onClearCustomerFilter={() => setCustomerFilter(null)}
            onSelectApplication={setSelectedApplicationId}
            onExportCsv={handleExportApplicationsCsv}
            onStatusUpdate={handleStatusUpdate}
            onRetryWhatsappConfirmation={handleRetryWhatsappConfirmation}
            onOpenDocumentPreview={handleOpenDocumentPreview}
            onCloseDocumentPreview={closeInlinePreview}
            onDocumentReviewUpdate={handleDocumentReviewUpdate}
          />
        )}

        {activeTab === 'customers' && (
          <CustomersTab
            customers={customers}
            progressiveLeads={progressiveLeads}
            canManageCustomers={permissions.manageCustomers}
            onOpenCustomerOrders={handleOpenCustomerOrders}
            onExportCsv={handleExportCustomersCsv}
          />
        )}

        {activeTab === 'documents' && (
          <DocumentsReviewTab
            records={records}
            canReviewDocuments={permissions.reviewDocuments}
            inlinePreview={inlinePreview}
            isOpeningDocKey={isOpeningDocKey}
            onOpenDocumentPreview={handleOpenDocumentPreview}
            onCloseDocumentPreview={closeInlinePreview}
            onDocumentReviewUpdate={handleDocumentReviewUpdate}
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
            onDeleteTestimonial={handleDeleteTestimonial}
            onSeedStarterTestimonials={handleSeedStarterTestimonials}
          />
        )}

        {activeTab === 'roles' && (
          <RolesTab
            canManageUsers={permissions.manageUsersAndRoles}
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
          />
        )}

        {activeTab === 'integrations' && <IntegrationsTab />}
      </div>
    </AdminLayout>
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
