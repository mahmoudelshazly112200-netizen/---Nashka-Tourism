import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  FileSpreadsheet,
  FileText,
  MessageCircle,
  Trash2,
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
  getBankStatementStatusLabel,
} from '../../../utils/formatters';
import { buildCustomerWhatsappHref, normalizeWhatsappDigits } from '../../../constants/brand';
import { Button } from '../../../components/ui/Button';
import {
  ActionMenu,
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
    return records
      .filter((rec) => {
        const recDigits = rec.phoneNumber.replace(/[^\d]/g, '').slice(-9);
        const recName = rec.fullName.trim().replace(/\s+/g, ' ').toLowerCase();
        return recDigits === targetDigits && recName === targetName;
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [records, selectedCustomer]);

  const matchingLeadForSelected = useMemo(() => {
    if (!selectedCustomer?.leadId) return null;
    return progressiveLeads.find((l) => l.id === selectedCustomer.leadId) || null;
  }, [progressiveLeads, selectedCustomer]);

  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const activeRecordForSelected = useMemo(() => {
    if (linkedRecordsForSelected.length === 0) return null;
    if (activeOrderId) {
      return (
        linkedRecordsForSelected.find((r) => r.id === activeOrderId) ||
        linkedRecordsForSelected[0]
      );
    }
    return linkedRecordsForSelected[0];
  }, [linkedRecordsForSelected, activeOrderId]);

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
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="font-bold text-[var(--admin-text-primary)] truncate"
                title={cust.fullName}
              >
                {cust.fullName}
              </span>
              {cust.isLeadOnly && (
                <span className="text-[11px] font-medium text-[var(--admin-warning)] shrink-0">
                  · غير مكتمل
                </span>
              )}
            </div>
            {cust.hasSharedPhoneConflict && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setComparisonPhone(cust.phoneNumber);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--admin-warning)] hover:underline cursor-pointer"
              >
                <AlertTriangle size={12} aria-hidden="true" />
                <span>رقم مشترك ({cust.sharedPhoneDistinctNamesCount}) — مقارنة</span>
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
                onClick={() => {
                  setActiveOrderId(null);
                  setSelectedCustomer(cust);
                }}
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
        title="العملاء"
        subtitle="بيانات العملاء المقدّمة أثناء تعبئة نموذج الطلب."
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
        onRowClick={(cust) => {
          setActiveOrderId(null);
          setSelectedCustomer(cust);
        }}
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
                <span className="text-[12px] font-medium text-[var(--admin-warning)] shrink-0">
                  غير مكتمل
                </span>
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
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--admin-warning)] hover:underline cursor-pointer"
              >
                <AlertTriangle size={14} aria-hidden="true" />
                <span>رقم هاتف مشترك — مقارنة</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <AdminButton
                variant="secondary"
                size="sm"
                fullWidth
                leadingIcon={Eye}
                onClick={() => {
                  setActiveOrderId(null);
                  setSelectedCustomer(cust);
                }}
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

      {/* Clean Customer Profile Drawer — Submitted Application Data Only */}
      <AdminSlideOverDrawer
        open={Boolean(selectedCustomer)}
        onClose={() => {
          setSelectedCustomer(null);
          setActiveOrderId(null);
        }}
        title={selectedCustomer ? selectedCustomer.fullName : 'ملف العميل'}
        subtitle={
          selectedCustomer
            ? activeRecordForSelected
              ? `رقم الطلب ${activeRecordForSelected.referenceId} · ${activeRecordForSelected.createdAt.slice(0, 10)}`
              : matchingLeadForSelected
                ? `تسجيل مبدئي · ${matchingLeadForSelected.createdAt.slice(0, 10)}`
                : undefined
            : undefined
        }
        footer={
          selectedCustomer ? (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              {normalizeWhatsappDigits(selectedCustomer.phoneNumber) ? (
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
                  واتساب
                </Button>
              ) : (
                <span />
              )}

              {activeRecordForSelected ? (
                <div className="flex items-center gap-2">
                  {linkedRecordsForSelected.length > 1 && (
                    <AdminButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        const target = selectedCustomer;
                        setSelectedCustomer(null);
                        setActiveOrderId(null);
                        onOpenCustomerOrders(target);
                      }}
                    >
                      كل الطلبات ({linkedRecordsForSelected.length})
                    </AdminButton>
                  )}
                  <AdminButton
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const targetId = activeRecordForSelected.id;
                      setSelectedCustomer(null);
                      setActiveOrderId(null);
                      onOpenApplication(targetId);
                    }}
                  >
                    فتح الطلب
                  </AdminButton>
                </div>
              ) : undefined}
            </div>
          ) : undefined
        }
      >
        {selectedCustomer && (
          <div className="space-y-6">
            {/* Switcher only if the customer submitted more than one application */}
            {linkedRecordsForSelected.length > 1 && (
              <div
                className="flex flex-wrap items-center gap-1.5 pb-1"
                role="tablist"
                aria-label="طلبات العميل"
              >
                {linkedRecordsForSelected.map((app) => {
                  const isActive = activeRecordForSelected?.id === app.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveOrderId(app.id)}
                      className={[
                        'px-3 py-1.5 rounded-[var(--admin-radius-btn)] text-[12px] font-semibold font-nums transition-colors cursor-pointer',
                        isActive
                          ? 'bg-[var(--admin-primary)] text-white'
                          : 'bg-[var(--admin-surface-muted)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)]',
                      ].join(' ')}
                      dir="ltr"
                    >
                      {app.referenceId}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Section 1: Basic Applicant Info entered on /apply */}
            <section className="space-y-3">
              <h4 className="text-[13px] font-bold text-[var(--admin-text-secondary)]">
                بيانات العميل
              </h4>
              <dl className="divide-y divide-[var(--admin-border)] border-t border-b border-[var(--admin-border)] text-[14px]">
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[13px] text-[var(--admin-text-secondary)] shrink-0">
                    الاسم بالكامل
                  </dt>
                  <dd className="font-semibold text-[var(--admin-text-primary)] text-left break-words">
                    {activeRecordForSelected?.fullName || selectedCustomer.fullName}
                  </dd>
                </div>
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[13px] text-[var(--admin-text-secondary)] shrink-0">
                    رقم الهاتف / واتساب
                  </dt>
                  <dd
                    className="font-semibold font-nums text-[var(--admin-text-primary)] text-left"
                    dir="ltr"
                  >
                    {activeRecordForSelected?.phoneNumber || selectedCustomer.phoneNumber}
                  </dd>
                </div>
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[13px] text-[var(--admin-text-secondary)] shrink-0">
                    الجنسية
                  </dt>
                  <dd className="font-semibold text-[var(--admin-text-primary)] text-left">
                    {activeRecordForSelected?.nationality || selectedCustomer.nationality || '—'}
                  </dd>
                </div>
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[13px] text-[var(--admin-text-secondary)] shrink-0">
                    المهنة الحالية
                  </dt>
                  <dd className="font-semibold text-[var(--admin-text-primary)] text-left">
                    {activeRecordForSelected?.currentProfession ||
                      selectedCustomer.currentProfession ||
                      '—'}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Section 2: Application Submission Details (only if a full application exists) */}
            {activeRecordForSelected ? (
              <>
                <section className="space-y-3">
                  <h4 className="text-[13px] font-bold text-[var(--admin-text-secondary)]">
                    تفاصيل التقديم
                  </h4>
                  <dl className="divide-y divide-[var(--admin-border)] border-t border-b border-[var(--admin-border)] text-[14px]">
                    <div className="py-3 flex items-baseline justify-between gap-4">
                      <dt className="text-[13px] text-[var(--admin-text-secondary)] shrink-0">
                        تاريخ السفر المتوقع
                      </dt>
                      <dd
                        className="font-semibold font-nums text-[var(--admin-text-primary)] text-left"
                        dir="ltr"
                      >
                        {activeRecordForSelected.expectedTravelDate || '—'}
                      </dd>
                    </div>
                    <div className="py-3 flex items-baseline justify-between gap-4">
                      <dt className="text-[13px] text-[var(--admin-text-secondary)] shrink-0">
                        عدد المتقدمين
                      </dt>
                      <dd className="font-semibold font-nums text-[var(--admin-text-primary)] text-left">
                        {formatApplicantsLabel(activeRecordForSelected.applicantsCount)}
                      </dd>
                    </div>
                    <div className="py-3 flex items-baseline justify-between gap-4">
                      <dt className="text-[13px] text-[var(--admin-text-secondary)] shrink-0">
                        كشف الحساب البنكي
                      </dt>
                      <dd className="font-semibold text-[var(--admin-text-primary)] text-left">
                        {getBankStatementStatusLabel(activeRecordForSelected.bankStatementStatus)}
                      </dd>
                    </div>
                    <div className="py-3 flex items-baseline justify-between gap-4">
                      <dt className="text-[13px] text-[var(--admin-text-secondary)] shrink-0">
                        حالة الطلب
                      </dt>
                      <dd className="font-semibold text-[var(--admin-text-primary)] text-left">
                        {getApplicationStatusLabel(activeRecordForSelected.status)}
                      </dd>
                    </div>
                  </dl>
                </section>

                {/* Section 3: Applicant Notes */}
                <section className="space-y-2">
                  <h4 className="text-[13px] font-bold text-[var(--admin-text-secondary)]">
                    ملاحظات العميل
                  </h4>
                  <p className="text-[14px] leading-relaxed text-[var(--admin-text-primary)] whitespace-pre-line">
                    {activeRecordForSelected.explanatoryNotes?.trim() || 'لا توجد ملاحظات.'}
                  </p>
                </section>

                {/* Section 4: Files uploaded during submission */}
                {(() => {
                  const submittedDocs = (activeRecordForSelected.documents || []).filter(
                    (d) => !d.softDelete
                  );
                  if (submittedDocs.length === 0) return null;
                  return (
                    <section className="space-y-3">
                      <h4 className="text-[13px] font-bold text-[var(--admin-text-secondary)]">
                        المرفقات المقدّمة
                      </h4>
                      <ul className="divide-y divide-[var(--admin-border)] border-t border-b border-[var(--admin-border)]">
                        {submittedDocs.map((doc) => (
                          <li
                            key={doc.id}
                            className="py-3 flex items-center justify-between gap-3 text-[13.5px]"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText
                                size={16}
                                className="text-[var(--admin-text-secondary)] shrink-0"
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <span className="font-semibold text-[var(--admin-text-primary)] block truncate">
                                  {doc.labelAr}
                                </span>
                                <span
                                  className="text-[12px] text-[var(--admin-text-secondary)] block truncate"
                                  dir="ltr"
                                >
                                  {doc.fileName}
                                </span>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })()}
              </>
            ) : (
              <p className="text-[13.5px] text-[var(--admin-text-secondary)] leading-relaxed">
                أكمل العميل البيانات الأساسية فقط ولم يرسل بقية تفاصيل الطلب بعد.
              </p>
            )}

            {/* Quiet shared-phone comparison link only when strictly needed */}
            {selectedCustomer.hasSharedPhoneConflict && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setComparisonPhone(selectedCustomer.phoneNumber)}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--admin-warning)] hover:underline cursor-pointer"
                >
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>
                    رقم الهاتف مشترك مع {selectedCustomer.sharedPhoneDistinctNamesCount} أسماء — مقارنة السجلات
                  </span>
                </button>
              </div>
            )}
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
