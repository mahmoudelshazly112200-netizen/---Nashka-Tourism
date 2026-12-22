import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  FileSpreadsheet,
  MessageCircle,
  ShieldAlert,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  AdminApplicationRecord,
  AdminCustomerSummary,
  ProgressiveLeadRecord,
} from '../../../types/admin';
import {
  formatApplicantsLabel,
  formatEgpAmount,
  getApplicationStatusLabel,
} from '../../../utils/formatters';
import { buildCustomerWhatsappHref, normalizeWhatsappDigits } from '../../../constants/brand';
import { ApplicationStatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import {
  ActionMenu,
  AdminBadge,
  AdminButton,
  ConfirmDialog,
  InlineAlert,
  PageHeader,
  SearchBar,
  useNotificationCenter,
} from '../../../components/admin';
import { AdminDataTable, AdminTableColumn } from './AdminDataTable';
import { AdminSlideOverDrawer } from './AdminSlideOverDrawer';

interface CustomersTabProps {
  customers: AdminCustomerSummary[];
  records: AdminApplicationRecord[];
  progressiveLeads: ProgressiveLeadRecord[];
  isSuperAdmin?: boolean;
  canManageCustomers: boolean;
  canSoftDeleteRecords: boolean;
  canPermanentDeleteCustomers?: boolean;
  onOpenCustomerOrders: (customer: AdminCustomerSummary) => void;
  onOpenApplication: (appId: string) => void;
  onExportCsv: (filteredCustomers: AdminCustomerSummary[]) => void;
  onSoftDeleteCustomerOrLead: (
    customer: AdminCustomerSummary,
    reason: string
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
  onPermanentDeleteCustomerOrLead?: (
    customer: AdminCustomerSummary
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
}

type CustomerSegmentTab = 'all' | 'active_customers' | 'leads_only' | 'needs_review';

export function CustomersTab({
  customers,
  records,
  progressiveLeads,
  isSuperAdmin = false,
  canManageCustomers,
  canSoftDeleteRecords,
  canPermanentDeleteCustomers = false,
  onOpenCustomerOrders,
  onOpenApplication,
  onExportCsv,
  onSoftDeleteCustomerOrLead,
  onPermanentDeleteCustomerOrLead,
}: CustomersTabProps) {
  const { notify } = useNotificationCenter();
  const [segmentTab, setSegmentTab] = useState<CustomerSegmentTab>('all');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomerSummary | null>(null);
  const [comparisonPhone, setComparisonPhone] = useState<string | null>(null);
  const [trashTarget, setTrashTarget] = useState<AdminCustomerSummary | null>(null);
  const [trashError, setTrashError] = useState<string | null>(null);
  const [isTrashing, setIsTrashing] = useState(false);

  const [permanentDeleteTarget, setPermanentDeleteTarget] =
    useState<AdminCustomerSummary | null>(null);
  const [permanentDeleteError, setPermanentDeleteError] = useState<string | null>(null);
  const [isDeletingPermanent, setIsDeletingPermanent] = useState(false);

  const segmentCounts = useMemo(() => {
    const activeCount = customers.filter((c) => !c.isLeadOnly).length;
    const leadsCount = customers.filter((c) => Boolean(c.isLeadOnly)).length;
    const reviewCount = customers.filter((c) => Boolean(c.hasSharedPhoneConflict)).length;
    return {
      all: customers.length,
      active_customers: activeCount,
      leads_only: leadsCount,
      needs_review: reviewCount,
    };
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    const digitsQuery = q.replace(/[^\d]/g, '');

    return customers.filter((cust) => {
      if (segmentTab === 'active_customers' && cust.isLeadOnly) return false;
      if (segmentTab === 'leads_only' && !cust.isLeadOnly) return false;
      if (segmentTab === 'needs_review' && !cust.hasSharedPhoneConflict) return false;

      if (!q) return true;
      if (cust.fullName.toLowerCase().includes(q)) return true;
      if (cust.phoneNumber.toLowerCase().includes(q)) return true;
      if (cust.latestReferenceId?.toLowerCase().includes(q)) return true;
      if (digitsQuery && cust.phoneNumber.replace(/[^\d]/g, '').includes(digitsQuery)) return true;
      return false;
    });
  }, [customers, segmentTab, customerSearch]);

  const linkedRecordsForSelected = useMemo(() => {
    if (!selectedCustomer) return [];
    const targetDigits = selectedCustomer.phoneNumber.replace(/[^\d]/g, '').slice(-9);
    const targetName = selectedCustomer.fullName.trim().replace(/\s+/g, ' ').toLowerCase();
    return records.filter((rec) => {
      const recDigits = rec.phoneNumber.replace(/[^\d]/g, '').slice(-9);
      const recName = rec.fullName.trim().replace(/\s+/g, ' ').toLowerCase();
      return recDigits === targetDigits && recName === targetName;
    });
  }, [records, selectedCustomer]);

  const matchingLeadForSelected = useMemo(() => {
    if (!selectedCustomer?.leadId) return null;
    return progressiveLeads.find((l) => l.id === selectedCustomer.leadId) || null;
  }, [progressiveLeads, selectedCustomer]);

  const sharedPhoneRecordsForComparison = useMemo(() => {
    if (!comparisonPhone) return [];
    const digits = comparisonPhone.replace(/[^\d]/g, '').slice(-9);
    return records.filter((r) => r.phoneNumber.replace(/[^\d]/g, '').slice(-9) === digits);
  }, [records, comparisonPhone]);

  const handleConfirmSoftDelete = async (reason: string) => {
    if (!trashTarget) return;
    setIsTrashing(true);
    setTrashError(null);
    try {
      const outcome = await onSoftDeleteCustomerOrLead(trashTarget, reason);
      if (outcome.ok) {
        notify({
          type: 'success',
          title: trashTarget.isLeadOnly
            ? 'تم نقل العميل المحتمل إلى سلة المحذوفات'
            : 'تم نقل ملف العميل إلى سلة المحذوفات',
          message: `${trashTarget.fullName} — يمكنك استعادته لاحقاً من سلة المحذوفات`,
        });
        if (selectedCustomer?.id === trashTarget.id) {
          setSelectedCustomer(null);
        }
        setTrashTarget(null);
        setTrashError(null);
      } else {
        setTrashError(outcome.errorMessage || 'تعذر نقل ملف العميل إلى سلة المحذوفات');
      }
    } finally {
      setIsTrashing(false);
    }
  };

  const canPermanentlyDeleteCustomer = (cust: AdminCustomerSummary): boolean => {
    if (!canPermanentDeleteCustomers || !onPermanentDeleteCustomerOrLead) return false;
    if (cust.isLeadOnly) return true;
    const targetDigits = cust.phoneNumber.replace(/[^\d]/g, '').slice(-9);
    const targetName = cust.fullName.trim().replace(/\s+/g, ' ').toLowerCase();
    const linked = records.filter((rec) => {
      const recDigits = rec.phoneNumber.replace(/[^\d]/g, '').slice(-9);
      const recName = rec.fullName.trim().replace(/\s+/g, ' ').toLowerCase();
      return recDigits === targetDigits && recName === targetName;
    });
    return !linked.some(
      (rec) => rec.payment?.status === 'confirmed' || rec.status === 'visa_issued'
    );
  };

  const handleConfirmPermanentDelete = async () => {
    if (!permanentDeleteTarget || !onPermanentDeleteCustomerOrLead) return;
    setIsDeletingPermanent(true);
    setPermanentDeleteError(null);
    try {
      const outcome = await onPermanentDeleteCustomerOrLead(permanentDeleteTarget);
      if (outcome.ok) {
        notify({
          type: 'success',
          title: permanentDeleteTarget.isLeadOnly
            ? 'تم حذف العميل المحتمل نهائياً'
            : 'تم حذف ملف العميل وطلباته نهائياً',
          message: `${permanentDeleteTarget.fullName} — تمت الإزالة الدائمة بنجاح.`,
        });
        if (selectedCustomer?.id === permanentDeleteTarget.id) {
          setSelectedCustomer(null);
        }
        setPermanentDeleteTarget(null);
        setPermanentDeleteError(null);
      } else {
        setPermanentDeleteError(outcome.errorMessage || 'تعذر حذف ملف العميل نهائياً');
      }
    } finally {
      setIsDeletingPermanent(false);
    }
  };

  const customerColumns = useMemo<AdminTableColumn<AdminCustomerSummary>[]>(
    () => [
      {
        key: 'fullName',
        header: 'العميل',
        widthClass: 'w-[220px]',
        sortValue: (c) => c.fullName,
        renderCell: (cust) => (
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="font-bold text-[var(--admin-text-primary)] truncate"
                title={cust.fullName}
              >
                {cust.fullName}
              </span>
              {cust.isLeadOnly ? (
                <AdminBadge tone="warning" label="عميل محتمل" />
              ) : cust.hasLeadOrigin ? (
                <AdminBadge tone="info" label="مسجل" />
              ) : null}
            </div>
            {cust.hasSharedPhoneConflict && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setComparisonPhone(cust.phoneNumber);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--admin-radius-btn)] bg-[var(--admin-warning-bg)] border border-[var(--admin-warning-border)] text-[11px] font-semibold text-[var(--admin-warning)] cursor-pointer"
              >
                <AlertTriangle size={12} aria-hidden="true" />
                <span>تطابق رقم ({cust.sharedPhoneDistinctNamesCount} أسماء) — مقارنة</span>
              </button>
            )}
          </div>
        ),
      },
      {
        key: 'phoneNumber',
        header: 'الهاتف / واتساب',
        widthClass: 'w-[140px]',
        renderCell: (cust) => (
          <span
            className="font-nums text-[12px] text-[var(--admin-text-primary)] block truncate text-right"
            dir="ltr"
          >
            {cust.phoneNumber}
          </span>
        ),
      },
      {
        key: 'nationalityProfession',
        header: 'الجنسية والمهنة',
        widthClass: 'w-[175px]',
        optional: true,
        renderCell: (cust) => (
          <div className="min-w-0 text-[12px]">
            <p className="font-semibold text-[var(--admin-text-primary)] truncate">
              {cust.nationality}
            </p>
            <p className="text-[var(--admin-text-secondary)] truncate">
              {cust.currentProfession}
            </p>
          </div>
        ),
      },
      {
        key: 'applicationsCount',
        header: 'الطلبات / القيمة',
        widthClass: 'w-[140px]',
        sortValue: (c) => c.totalSpentEgp,
        renderCell: (cust) =>
          cust.isLeadOnly ? (
            <span className="text-[12px] text-[var(--admin-text-secondary)]">
              لم يكتمل تقديم طلب بعد
            </span>
          ) : (
            <div className="text-[12px]">
              <span className="font-bold text-[var(--admin-primary-dark)] font-nums block">
                {cust.applicationsCount} طلب
              </span>
              <span className="text-[var(--admin-text-secondary)] font-nums">
                {formatEgpAmount(cust.totalSpentEgp)} ج.م
              </span>
            </div>
          ),
      },
      {
        key: 'latestReferenceId',
        header: 'آخر مرجع',
        widthClass: 'w-[135px]',
        optional: true,
        defaultHidden: true,
        renderCell: (cust) => (
          <span
            className="text-[12px] font-nums text-[var(--admin-primary)] block text-right"
            dir="ltr"
          >
            {cust.latestReferenceId || '—'}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'الإجراءات',
        widthClass: 'w-[135px]',
        align: 'left',
        renderCell: (cust) => {
          const hasWhatsapp = Boolean(normalizeWhatsappDigits(cust.phoneNumber));
          return (
            <div
              className="inline-flex items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <AdminButton
                variant="secondary"
                size="sm"
                leadingIcon={Eye}
                onClick={() => setSelectedCustomer(cust)}
              >
                الملف
              </AdminButton>
              <ActionMenu
                items={[
                  {
                    id: 'orders',
                    label: `عرض الطلبات (${cust.applicationsCount})`,
                    icon: ArrowLeft,
                    hidden: cust.isLeadOnly || cust.applicationsCount === 0,
                    onSelect: () => onOpenCustomerOrders(cust),
                  },
                  {
                    id: 'whatsapp',
                    label: 'مراسلة واتساب',
                    icon: MessageCircle,
                    hidden: !hasWhatsapp,
                    onSelect: () => {
                      window.open(
                        buildCustomerWhatsappHref(
                          cust.phoneNumber,
                          `مرحباً ${cust.fullName}، معك فريق شركة نشكا للسياحة`
                        ),
                        '_blank',
                        'noopener,noreferrer'
                      );
                    },
                  },
                  {
                    id: 'soft-delete',
                    label: 'نقل لسلة المحذوفات',
                    icon: Trash2,
                    destructive: true,
                    hidden: !canSoftDeleteRecords,
                    disabled: !isSuperAdmin && Boolean(cust.hasActiveOrConfirmedOrders),
                    onSelect: () => {
                      setTrashError(null);
                      setTrashTarget(cust);
                    },
                  },
                  {
                    id: 'permanent-delete',
                    label: 'حذف نهائي دائم',
                    icon: Trash2,
                    destructive: true,
                    hidden: !canPermanentlyDeleteCustomer(cust),
                    onSelect: () => {
                      setPermanentDeleteError(null);
                      setPermanentDeleteTarget(cust);
                    },
                  },
                ]}
              />
            </div>
          );
        },
      },
    ],
    [
      onOpenCustomerOrders,
      canSoftDeleteRecords,
      isSuperAdmin,
      canPermanentDeleteCustomers,
      onPermanentDeleteCustomerOrLead,
      records,
    ]
  );

  const SEGMENT_TABS: { key: CustomerSegmentTab; label: string; count: number }[] = [
    { key: 'all', label: 'الكل', count: segmentCounts.all },
    { key: 'active_customers', label: 'العملاء', count: segmentCounts.active_customers },
    { key: 'leads_only', label: 'العملاء المحتملون', count: segmentCounts.leads_only },
    { key: 'needs_review', label: 'يحتاج مراجعة', count: segmentCounts.needs_review },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="إدارة العملاء"
        subtitle="دليل موحد للعملاء والعملاء المحتملين مع مقارنة آمنة غير مدمرة لأرقام الهواتف المشتركة."
        actions={
          canManageCustomers && (
            <AdminButton
              variant="secondary"
              size="md"
              leadingIcon={FileSpreadsheet}
              disabled={filteredCustomers.length === 0}
              onClick={() => onExportCsv(filteredCustomers)}
            >
              تصدير CSV
            </AdminButton>
          )
        }
      />

      {/* Unified Segment Tabs + Search (§28) */}
      <div className="admin-card p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="تصنيف العملاء">
          {SEGMENT_TABS.map((tab) => {
            const active = segmentTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSegmentTab(tab.key)}
                className={[
                  'min-h-[36px] px-3 rounded-[var(--admin-radius-btn)] text-[13px] font-semibold border inline-flex items-center gap-2 admin-transition cursor-pointer',
                  active
                    ? 'bg-[var(--admin-primary)] text-white border-[var(--admin-primary)]'
                    : 'bg-[var(--admin-surface-muted)] text-[var(--admin-text-primary)] border-[var(--admin-border)] hover:border-[var(--admin-primary)]/40',
                ].join(' ')}
              >
                <span>{tab.label}</span>
                <span
                  className={[
                    'font-nums text-[12px] px-1.5 py-0.5 rounded',
                    active ? 'bg-white/20 text-white' : 'bg-[var(--admin-surface)] text-[var(--admin-text-secondary)]',
                  ].join(' ')}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <SearchBar
          value={customerSearch}
          onChange={setCustomerSearch}
          placeholder="ابحث بالاسم أو الهاتف أو المرجع..."
          ariaLabel="البحث في سجل العملاء"
          className="lg:max-w-xs"
        />
      </div>

      <AdminDataTable
        data={filteredCustomers}
        columns={customerColumns}
        getRowKey={(c) => c.id}
        emptyTitle="لا توجد سجلات مطابقة"
        emptyDescription="لم يتم العثور على عملاء أو عملاء محتملين يطابقون معايير التصفية الحالية."
        defaultPageSize={25}
        columnsStorageKey="nashka_customers_columns_v2"
        onRowClick={(cust) => setSelectedCustomer(cust)}
        renderMobileCard={(cust) => (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <p className="text-[15px] font-bold text-[var(--admin-text-primary)] truncate">
                  {cust.fullName}
                </p>
                <p
                  className="text-[12px] font-semibold text-[var(--admin-text-secondary)] font-nums text-right"
                  dir="ltr"
                >
                  {cust.phoneNumber}
                </p>
              </div>
              {cust.isLeadOnly ? (
                <AdminBadge tone="warning" label="عميل محتمل" />
              ) : (
                <span className="text-[12px] font-bold font-nums text-[var(--admin-primary)] shrink-0">
                  {cust.applicationsCount} طلب
                </span>
              )}
            </div>

            {cust.hasSharedPhoneConflict && (
              <button
                type="button"
                onClick={() => setComparisonPhone(cust.phoneNumber)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--admin-radius-btn)] bg-[var(--admin-warning-bg)] border border-[var(--admin-warning-border)] text-[12px] font-semibold text-[var(--admin-warning)]"
              >
                <AlertTriangle size={14} aria-hidden="true" />
                <span>تطابق رقم هاتف — مقارنة آمنة</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <AdminButton
                variant="secondary"
                size="sm"
                fullWidth
                leadingIcon={Eye}
                onClick={() => setSelectedCustomer(cust)}
              >
                عرض الملف
              </AdminButton>
              {!cust.isLeadOnly && (
                <AdminButton
                  variant="primary"
                  size="sm"
                  fullWidth
                  leadingIcon={ArrowLeft}
                  onClick={() => onOpenCustomerOrders(cust)}
                >
                  الطلبات ({cust.applicationsCount})
                </AdminButton>
              )}
            </div>
          </div>
        )}
      />

      {/* Unified Customer Profile Slide-Over Drawer (§28) */}
      <AdminSlideOverDrawer
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer ? selectedCustomer.fullName : 'ملف العميل'}
        subtitle={
          selectedCustomer
            ? `${selectedCustomer.nationality} · ${selectedCustomer.currentProfession}`
            : undefined
        }
        footer={
          selectedCustomer ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {normalizeWhatsappDigits(selectedCustomer.phoneNumber) && (
                  <Button
                    href={buildCustomerWhatsappHref(
                      selectedCustomer.phoneNumber,
                      `مرحباً ${selectedCustomer.fullName}، معك فريق شركة نشكا للسياحة`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="whatsapp"
                    size="sm"
                    leadingIcon={MessageCircle}
                  >
                    مراسلة واتساب
                  </Button>
                )}
                {canSoftDeleteRecords && (
                  <AdminButton
                    variant="danger"
                    size="sm"
                    leadingIcon={Trash2}
                    disabled={!isSuperAdmin && Boolean(selectedCustomer.hasActiveOrConfirmedOrders)}
                    title={
                      !isSuperAdmin && selectedCustomer.hasActiveOrConfirmedOrders
                        ? 'لا يمكن حذف ملف عميل يمتلك طلبات نشطة أو مسددة'
                        : 'نقل لسلة المحذوفات'
                    }
                    onClick={() => {
                      setTrashError(null);
                      setTrashTarget(selectedCustomer);
                    }}
                  >
                    نقل لسلة المحذوفات
                  </AdminButton>
                )}
                {canPermanentlyDeleteCustomer(selectedCustomer) && (
                  <AdminButton
                    variant="danger"
                    size="sm"
                    leadingIcon={Trash2}
                    onClick={() => {
                      setPermanentDeleteError(null);
                      setPermanentDeleteTarget(selectedCustomer);
                    }}
                  >
                    حذف نهائي
                  </AdminButton>
                )}
              </div>

              {!selectedCustomer.isLeadOnly && (
                <AdminButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const target = selectedCustomer;
                    setSelectedCustomer(null);
                    onOpenCustomerOrders(target);
                  }}
                >
                  عرض جميع طلبات العميل
                </AdminButton>
              )}
            </div>
          ) : undefined
        }
      >
        {selectedCustomer && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 bg-[var(--admin-surface-muted)] border border-[var(--admin-border)] rounded-[var(--admin-radius-card)] p-4 text-[12px]">
              <div>
                <span className="text-[var(--admin-text-secondary)] block">رقم الهاتف</span>
                <span
                  className="font-bold font-nums text-[var(--admin-text-primary)] inline-block mt-0.5"
                  dir="ltr"
                >
                  {selectedCustomer.phoneNumber}
                </span>
              </div>
              <div>
                <span className="text-[var(--admin-text-secondary)] block">
                  إجمالي قيمة الباقات
                </span>
                <span className="font-bold font-nums text-[var(--admin-primary)] block mt-0.5">
                  {formatEgpAmount(selectedCustomer.totalSpentEgp)} ج.م
                </span>
              </div>
              <div>
                <span className="text-[var(--admin-text-secondary)] block">عدد الطلبات</span>
                <span className="font-bold font-nums text-[var(--admin-text-primary)] block mt-0.5">
                  {selectedCustomer.applicationsCount} طلب
                </span>
              </div>
              <div>
                <span className="text-[var(--admin-text-secondary)] block">آخر نشاط</span>
                <span
                  className="font-bold font-nums text-[var(--admin-text-primary)] inline-block mt-0.5"
                  dir="ltr"
                >
                  {selectedCustomer.lastActivityAt.slice(0, 10)}
                </span>
              </div>
            </div>

            {selectedCustomer.hasActiveOrConfirmedOrders && canSoftDeleteRecords && !isSuperAdmin && (
              <InlineAlert
                type="info"
                title="سجل محمي من الحذف المباشر"
                message="يمتلك هذا العميل طلبات نشطة أو مسددة مالياً؛ لإزالة أي طلب مكرر استخدم سلة المحذوفات من شاشة الطلب."
              />
            )}

            {matchingLeadForSelected && (
              <InlineAlert
                type="warning"
                title="بيانات عميل محتمل (الخطوة الأولى)"
                message={`مسجل بتاريخ ${matchingLeadForSelected.createdAt.slice(0, 10)} ولم يُكمل إرسال طلب نهائي بعد.`}
              />
            )}

            {selectedCustomer.hasSharedPhoneConflict && (
              <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-warning-border)] bg-[var(--admin-warning-bg)] p-3.5 space-y-2">
                <div className="flex items-start gap-2 text-[12px] font-bold text-[var(--admin-warning)]">
                  <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p>
                      تنبيه: رقم الهاتف مرتبط بـ {selectedCustomer.sharedPhoneDistinctNamesCount}{' '}
                      أسماء مختلفة
                    </p>
                    {selectedCustomer.sharedPhoneCounterpartNames &&
                      selectedCustomer.sharedPhoneCounterpartNames.length > 0 && (
                        <p className="font-normal text-[var(--admin-text-primary)] mt-1">
                          الأسماء الأخرى المرتبطة:{' '}
                          {selectedCustomer.sharedPhoneCounterpartNames.join('، ')}
                        </p>
                      )}
                  </div>
                </div>
                <AdminButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setComparisonPhone(selectedCustomer.phoneNumber)}
                >
                  فتح المقارنة جنباً إلى جنب (بدون دمج)
                </AdminButton>
              </div>
            )}

            <div className="space-y-2.5">
              <h4 className="text-[14px] font-bold text-[var(--admin-primary-dark)] flex items-center gap-2">
                <UserCheck size={18} className="text-[var(--admin-primary)]" aria-hidden="true" />
                <span>الطلبات المرتبطة ({linkedRecordsForSelected.length})</span>
              </h4>
              {linkedRecordsForSelected.length === 0 ? (
                <p className="text-[12px] text-[var(--admin-text-secondary)]">
                  لا توجد طلبات مكتملة مرتبطة بهذا العميل حتى الآن.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {linkedRecordsForSelected.map((app) => (
                    <div
                      key={app.id}
                      className="p-3.5 rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="text-[12px] font-bold font-nums text-[var(--admin-primary)]"
                            dir="ltr"
                          >
                            {app.referenceId}
                          </span>
                          <ApplicationStatusBadge status={app.status} />
                        </div>
                        <p className="text-[12px] text-[var(--admin-text-secondary)] font-nums">
                          {formatApplicantsLabel(app.applicantsCount)} · {formatEgpAmount(app.totalAmountEgp)} ج.م ·
                          سفر: <span dir="ltr">{app.expectedTravelDate}</span>
                        </p>
                      </div>
                      <AdminButton
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSelectedCustomer(null);
                          onOpenApplication(app.id);
                        }}
                      >
                        فتح
                      </AdminButton>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </AdminSlideOverDrawer>

      {/* Non-Destructive Side-by-Side Shared-Phone Comparison Drawer (§29) */}
      <AdminSlideOverDrawer
        open={Boolean(comparisonPhone)}
        onClose={() => setComparisonPhone(null)}
        title="مقارنة غير مدمرة للسجلات المشتركة في الهاتف"
        subtitle={
          comparisonPhone
            ? `السجلات المسجلة برقم ${comparisonPhone} — بدون دمج تلقائي أو حذف`
            : undefined
        }
        widthClass="max-w-[680px]"
      >
        <div className="space-y-4">
          <InlineAlert
            type="info"
            title="حماية السجلات من الدمج التلقائي"
            message="سياسة حماية البيانات في نشكا تمنع الدمج التلقائي أو حذف الحسابات عند تطابق رقم الهاتف، لاحتمال تقديم طلبات لعائلة أو مجموعة عبر هاتف واحد."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {sharedPhoneRecordsForComparison.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] space-y-2 text-[12px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold font-nums text-[var(--admin-primary)]" dir="ltr">
                    {rec.referenceId}
                  </span>
                  <span className="font-semibold text-[var(--admin-text-secondary)]">
                    {getApplicationStatusLabel(rec.status)}
                  </span>
                </div>
                <p className="text-[14px] font-bold text-[var(--admin-text-primary)]">
                  {rec.fullName}
                </p>
                <p className="text-[var(--admin-text-secondary)]">
                  {rec.nationality} · {rec.currentProfession}
                </p>
                <p className="font-nums text-[var(--admin-text-secondary)]">
                  {formatApplicantsLabel(rec.applicantsCount)} · {formatEgpAmount(rec.totalAmountEgp)} ج.م
                </p>
                <AdminButton
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={() => {
                    setComparisonPhone(null);
                    setSelectedCustomer(null);
                    onOpenApplication(rec.id);
                  }}
                >
                  فتح هذا الطلب
                </AdminButton>
              </div>
            ))}
          </div>
        </div>
      </AdminSlideOverDrawer>

      <ConfirmDialog
        open={Boolean(trashTarget)}
        title={
          trashTarget?.isLeadOnly
            ? 'نقل العميل المحتمل إلى سلة المحذوفات'
            : 'نقل ملف العميل إلى سلة المحذوفات'
        }
        description={
          trashTarget
            ? trashTarget.isLeadOnly
              ? `سيتم نقل سجل «${trashTarget.fullName}» (${trashTarget.phoneNumber}) إلى سلة المحذوفات مع إمكانية استعادته لاحقاً.`
              : `سيتم نقل ملف العميل «${trashTarget.fullName}» (${trashTarget.phoneNumber}) وكافة طلباته المرتبطة (${trashTarget.applicationsCount} طلب) إلى سلة المحذوفات مع إمكانية استعادتها لاحقاً.`
            : ''
        }
        consequenceNote={
          trashTarget && !trashTarget.isLeadOnly
            ? 'يمكن استعادة العميل وطلباته في أي وقت من الإعدادات ← سلة المحذوفات.'
            : undefined
        }
        confirmLabel="نقل لسلة المحذوفات"
        requireReason
        loading={isTrashing}
        errorMessage={trashError}
        onCancel={() => {
          if (!isTrashing) {
            setTrashTarget(null);
            setTrashError(null);
          }
        }}
        onConfirm={(reason) => handleConfirmSoftDelete(reason)}
      />

      <ConfirmDialog
        open={Boolean(permanentDeleteTarget)}
        title={
          permanentDeleteTarget?.isLeadOnly
            ? 'تحذير: حذف العميل المحتمل نهائياً'
            : 'تحذير: حذف العميل نهائياً'
        }
        description={
          permanentDeleteTarget
            ? permanentDeleteTarget.isLeadOnly
              ? `أنت على وشك حذف سجل العميل المحتمل «${permanentDeleteTarget.fullName}» نهائياً دون إمكانية للاستعادة.`
              : `أنت على وشك حذف ملف العميل «${permanentDeleteTarget.fullName}» وجميع طلباته غير المسددة (${permanentDeleteTarget.applicationsCount} طلب) نهائياً من قاعدة البيانات السحابية.`
            : ''
        }
        consequenceNote="الطلبات المسددة مالياً أو الصادرة تأشيرتها محمية تلقائياً من الحذف النهائي."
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
