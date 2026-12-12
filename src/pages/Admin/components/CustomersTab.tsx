import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  FileSpreadsheet,
  MessageCircle,
  Search,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  AdminApplicationRecord,
  AdminCustomerSummary,
  ProgressiveLeadRecord,
} from '../../../types/admin';
import { formatEgpAmount, getApplicationStatusLabel } from '../../../utils/formatters';
import { buildCustomerWhatsappHref, normalizeWhatsappDigits } from '../../../constants/brand';
import { ApplicationStatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { NashkaIcon, NashkaIconBox } from '../../../components/ui/NashkaIcon';
import { AdminDataTable, AdminTableColumn } from './AdminDataTable';
import { AdminSlideOverDrawer } from './AdminSlideOverDrawer';

interface CustomersTabProps {
  customers: AdminCustomerSummary[];
  records: AdminApplicationRecord[];
  progressiveLeads: ProgressiveLeadRecord[];
  canManageCustomers: boolean;
  onOpenCustomerOrders: (customer: AdminCustomerSummary) => void;
  onOpenApplication: (appId: string) => void;
  onExportCsv: (filteredCustomers: AdminCustomerSummary[]) => void;
}

export function CustomersTab({
  customers,
  records,
  progressiveLeads,
  canManageCustomers,
  onOpenCustomerOrders,
  onOpenApplication,
  onExportCsv,
}: CustomersTabProps) {
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomerSummary | null>(null);
  const [comparisonPhone, setComparisonPhone] = useState<string | null>(null);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    const digitsQuery = q.replace(/[^\d]/g, '');
    return customers.filter((cust) => {
      if (cust.fullName.toLowerCase().includes(q)) return true;
      if (cust.phoneNumber.toLowerCase().includes(q)) return true;
      if (cust.latestReferenceId?.toLowerCase().includes(q)) return true;
      if (digitsQuery && cust.phoneNumber.replace(/[^\d]/g, '').includes(digitsQuery)) return true;
      return false;
    });
  }, [customers, customerSearch]);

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

  const sharedPhoneRecordsForComparison = useMemo(() => {
    if (!comparisonPhone) return [];
    const digits = comparisonPhone.replace(/[^\d]/g, '').slice(-9);
    return records.filter((r) => r.phoneNumber.replace(/[^\d]/g, '').slice(-9) === digits);
  }, [records, comparisonPhone]);

  const customerColumns = useMemo<AdminTableColumn<AdminCustomerSummary>[]>(
    () => [
      {
        key: 'fullName',
        header: 'الاسم الكامل',
        widthClass: 'w-[220px]',
        sortValue: (c) => c.fullName,
        renderCell: (cust) => (
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold text-[#161616] truncate" title={cust.fullName}>
                {cust.fullName}
              </span>
              {cust.hasLeadOrigin && (
                <span className="px-1.5 py-0.5 rounded bg-[#EEF1FA] text-[#2E2F7F] text-[10px] font-bold shrink-0">
                  سجل مبدئي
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
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF8EB] border border-[#F3D19B] text-[11px] font-bold text-[#B45309] hover:bg-[#FEF3C7] cursor-pointer"
              >
                <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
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
            className="font-nums tabular-nums text-xs text-[#334155] block truncate text-right"
            dir="ltr"
          >
            {cust.phoneNumber}
          </span>
        ),
      },
      {
        key: 'nationalityProfession',
        header: 'الجنسية والمهنة',
        widthClass: 'w-[180px]',
        optional: true,
        renderCell: (cust) => (
          <div className="min-w-0 text-xs">
            <p className="font-semibold text-[#161616] truncate">{cust.nationality}</p>
            <p className="text-[#4B5565] truncate">{cust.currentProfession}</p>
          </div>
        ),
      },
      {
        key: 'applicationsCount',
        header: 'الطلبات / القيمة',
        widthClass: 'w-[140px]',
        sortValue: (c) => c.totalSpentEgp,
        renderCell: (cust) => (
          <div className="text-xs">
            <span className="font-bold text-[#1B1C54] font-nums block">
              {cust.applicationsCount} طلب
            </span>
            <span className="text-[#4B5565] font-nums">
              {formatEgpAmount(cust.totalSpentEgp)} ج.م
            </span>
          </div>
        ),
      },
      {
        key: 'latestReferenceId',
        header: 'آخر مرجع',
        widthClass: 'w-[140px]',
        optional: true,
        renderCell: (cust) => (
          <span className="text-xs font-nums text-[#2E2F7F] block text-right" dir="ltr">
            {cust.latestReferenceId || '—'}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'الإجراء',
        widthClass: 'w-[170px]',
        align: 'left',
        renderCell: (cust) => (
          <div
            className="inline-flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leadingIcon={Eye}
              onClick={() => setSelectedCustomer(cust)}
            >
              <span>الملف</span>
            </Button>
            <button
              type="button"
              onClick={() => onOpenCustomerOrders(cust)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#EEF1FA] hover:bg-[#2E2F7F] text-[#2E2F7F] hover:text-white border border-[#C6CBEB] text-xs font-bold transition-colors cursor-pointer"
            >
              <span>الطلبات</span>
              <ArrowLeft className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        ),
      },
    ],
    [onOpenCustomerOrders]
  );

  const leadColumns = useMemo<AdminTableColumn<ProgressiveLeadRecord>[]>(
    () => [
      {
        key: 'fullName',
        header: 'الاسم الكامل',
        widthClass: 'w-[200px]',
        renderCell: (lead) => (
          <span className="font-bold text-[#161616] block truncate">{lead.fullName}</span>
        ),
      },
      {
        key: 'phoneNumber',
        header: 'الهاتف / واتساب',
        widthClass: 'w-[140px]',
        renderCell: (lead) => (
          <span className="font-nums text-xs text-[#334155] block text-right" dir="ltr">
            {lead.phoneNumber}
          </span>
        ),
      },
      {
        key: 'nationality',
        header: 'الجنسية والمهنة',
        widthClass: 'w-[180px]',
        renderCell: (lead) => (
          <span className="text-xs text-[#334155] block truncate">
            {lead.nationality} · {lead.currentProfession}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'حالة التحويل',
        widthClass: 'w-[180px]',
        renderCell: (lead) =>
          lead.status === 'converted' ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#ECFDF5] text-[#15803D] border border-[#A7F3D0] text-xs font-bold">
              تم التقديم {lead.convertedReferenceId ? `(${lead.convertedReferenceId})` : ''}
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#FFF8EB] text-[#B45309] border border-[#F3D19B] text-xs font-bold">
              بيانات مبدئية
            </span>
          ),
      },
      {
        key: 'actions',
        header: 'المتابعة',
        widthClass: 'w-[120px]',
        align: 'left',
        renderCell: (lead) =>
          normalizeWhatsappDigits(lead.phoneNumber) ? (
            <Button
              href={buildCustomerWhatsappHref(
                lead.phoneNumber,
                `مرحباً ${lead.fullName}، معك فريق شركة نشكا للسياحة بخصوص طلب التأشيرة السياحية السعودية`
              )}
              target="_blank"
              rel="noopener noreferrer"
              variant="outline"
              size="sm"
              leadingIcon={MessageCircle}
            >
              <span>واتساب</span>
            </Button>
          ) : null,
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <AdminDataTable
        data={filteredCustomers}
        columns={customerColumns}
        getRowKey={(c) => c.id}
        emptyTitle="لا توجد سجلات عملاء مطابقة"
        emptyDescription="لم يتم العثور على عملاء يطابقون معايير البحث الحالية."
        defaultPageSize={25}
        columnsStorageKey="nashka_customers_columns_v1"
        onRowClick={(cust) => setSelectedCustomer(cust)}
        toolbar={
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-[#1B1C54]">
                سجل العملاء الموحّد
              </h1>
              <p className="text-xs text-[#4B5565] mt-0.5">
                عرض ملفات العملاء وإجمالي الباقات مع مقارنة آمنة غير مدمرة لأرقام الهواتف المشتركة
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative">
                <NashkaIcon
                  icon={Search}
                  size="sm"
                  tone="muted"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="search"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="ابحث بالاسم أو الهاتف أو المرجع..."
                  aria-label="البحث في سجل العملاء"
                  className="w-full sm:w-64 min-h-[40px] pr-10 pl-3.5 py-1.5 rounded-xl border border-[#DFE5EC] bg-white text-sm text-[#161616] focus:outline-none focus:border-[#2E2F7F]"
                />
              </div>

              {canManageCustomers && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leadingIcon={FileSpreadsheet}
                  disabled={filteredCustomers.length === 0}
                  onClick={() => onExportCsv(filteredCustomers)}
                  className="min-h-[40px]"
                >
                  <span>تصدير CSV</span>
                </Button>
              )}
            </div>
          </div>
        }
        renderMobileCard={(cust) => (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <p className="text-base font-bold text-[#161616] truncate">{cust.fullName}</p>
                <p className="text-xs font-semibold text-[#334155] font-nums text-right" dir="ltr">
                  {cust.phoneNumber}
                </p>
              </div>
              <span className="text-xs font-bold font-nums text-[#2E2F7F] shrink-0">
                {cust.applicationsCount} طلب
              </span>
            </div>

            {cust.hasSharedPhoneConflict && (
              <button
                type="button"
                onClick={() => setComparisonPhone(cust.phoneNumber)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFF8EB] border border-[#F3D19B] text-xs font-bold text-[#B45309]"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>تطابق رقم هاتف — مقارنة آمنة</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leadingIcon={Eye}
                onClick={() => setSelectedCustomer(cust)}
              >
                الملف الموحد
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                leadingIcon={ArrowLeft}
                onClick={() => onOpenCustomerOrders(cust)}
              >
                طلباته ({cust.applicationsCount})
              </Button>
            </div>
          </div>
        )}
      />

      {canManageCustomers && (
        <AdminDataTable
          data={progressiveLeads}
          columns={leadColumns}
          getRowKey={(lead) => lead.id}
          emptyTitle="لا توجد بيانات عملاء محتملين مسجلة"
          emptyDescription="تُسجّل هنا بيانات الخطوة الأولى تلقائياً قبل استكمال تقديم الطلب الكامل."
          defaultPageSize={15}
          toolbar={
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1B1C54]">العملاء المحتملون (الخطوة الأولى)</h2>
                <p className="text-xs text-[#4B5565]">
                  متابعة العملاء الذين بدؤوا التعبئة وربطهم بالطلبات المكتملة
                </p>
              </div>
            </div>
          }
          renderMobileCard={(lead) => (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-bold text-[#161616] truncate">{lead.fullName}</p>
                <p className="text-xs text-[#4B5565] font-nums text-right" dir="ltr">
                  {lead.phoneNumber}
                </p>
              </div>
              {normalizeWhatsappDigits(lead.phoneNumber) && (
                <Button
                  href={buildCustomerWhatsappHref(
                    lead.phoneNumber,
                    `مرحباً ${lead.fullName}، معك فريق شركة نشكا للسياحة بخصوص طلب التأشيرة السياحية السعودية`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="outline"
                  size="sm"
                  leadingIcon={MessageCircle}
                >
                  واتساب
                </Button>
              )}
            </div>
          )}
        />
      )}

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
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  const target = selectedCustomer;
                  setSelectedCustomer(null);
                  onOpenCustomerOrders(target);
                }}
              >
                عرض جميع طلبات العميل
              </Button>
            </div>
          ) : undefined
        }
      >
        {selectedCustomer && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 bg-[#F7F8FB] border border-[#DFE5EC] rounded-xl p-4 text-xs">
              <div>
                <span className="text-[#4B5565] block">رقم الهاتف</span>
                <span className="font-bold font-nums text-[#161616] inline-block mt-0.5" dir="ltr">
                  {selectedCustomer.phoneNumber}
                </span>
              </div>
              <div>
                <span className="text-[#4B5565] block">إجمالي قيمة الباقات</span>
                <span className="font-bold font-nums text-[#2E2F7F] block mt-0.5">
                  {formatEgpAmount(selectedCustomer.totalSpentEgp)} ج.م
                </span>
              </div>
              <div>
                <span className="text-[#4B5565] block">عدد الطلبات</span>
                <span className="font-bold font-nums text-[#161616] block mt-0.5">
                  {selectedCustomer.applicationsCount} طلب
                </span>
              </div>
              <div>
                <span className="text-[#4B5565] block">آخر نشاط</span>
                <span className="font-bold font-nums text-[#161616] inline-block mt-0.5" dir="ltr">
                  {selectedCustomer.lastActivityAt.slice(0, 10)}
                </span>
              </div>
            </div>

            {selectedCustomer.hasSharedPhoneConflict && (
              <div className="rounded-xl border border-[#F3D19B] bg-[#FFF8EB] p-3.5 space-y-2">
                <div className="flex items-start gap-2 text-xs font-bold text-[#B45309]">
                  <NashkaIcon icon={ShieldAlert} size="sm" tone="gold" className="shrink-0 mt-0.5" />
                  <div>
                    <p>تنبيه: رقم الهاتف مرتبط بـ {selectedCustomer.sharedPhoneDistinctNamesCount} أسماء مختلفة</p>
                    {selectedCustomer.sharedPhoneCounterpartNames &&
                      selectedCustomer.sharedPhoneCounterpartNames.length > 0 && (
                        <p className="font-normal text-[#4B5565] mt-1">
                          الأسماء الأخرى المرتبطة: {selectedCustomer.sharedPhoneCounterpartNames.join('، ')}
                        </p>
                      )}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setComparisonPhone(selectedCustomer.phoneNumber)}
                >
                  فتح المقارنة جنباً إلى جنب (بدون دمج)
                </Button>
              </div>
            )}

            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-[#1B1C54] flex items-center gap-2.5">
                <NashkaIconBox icon={UserCheck} size="sm" tone="goldRing" shape="circle" />
                <span>الطلبات المرتبطة ({linkedRecordsForSelected.length})</span>
              </h4>
              <div className="space-y-2.5">
                {linkedRecordsForSelected.map((app) => (
                  <div
                    key={app.id}
                    className="p-3.5 rounded-xl border border-[#DFE5EC] bg-white hover:border-[#C9A13B] shadow-[var(--shadow-card)] transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold font-nums text-[#2E2F7F]" dir="ltr">
                          {app.referenceId}
                        </span>
                        <ApplicationStatusBadge status={app.status} />
                      </div>
                      <p className="text-xs text-[#4B5565] font-nums">
                        {app.applicantsCount} أفراد · {formatEgpAmount(app.totalAmountEgp)} ج.م · سفر:{' '}
                        <span dir="ltr">{app.expectedTravelDate}</span>
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSelectedCustomer(null);
                        onOpenApplication(app.id);
                      }}
                    >
                      فتح
                    </Button>
                  </div>
                ))}
              </div>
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
          <div className="rounded-xl bg-[#EEF1FA] border border-[#C6CBEB] p-3.5 text-xs text-[#1B1C54] leading-relaxed">
            سياسة حماية البيانات في نشكا تمنع الدمج التلقائي أو حذف الحسابات عند تطابق رقم الهاتف،
            لاحتمال تقديم طلبات لعائلة أو مجموعة عبر هاتف واحد. راجع السجلات أدناه بشكل مستقل.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {sharedPhoneRecordsForComparison.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-xl border border-[#DFE5EC] hover:border-[#C9A13B] bg-[#F7F8FB] space-y-2 text-xs transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold font-nums text-[#2E2F7F]" dir="ltr">
                    {rec.referenceId}
                  </span>
                  <span className="font-semibold text-[#4B5565]">
                    {getApplicationStatusLabel(rec.status)}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#161616]">{rec.fullName}</p>
                <p className="text-[#4B5565]">
                  {rec.nationality} · {rec.currentProfession}
                </p>
                <p className="font-nums text-[#4B5565]">
                  {rec.applicantsCount} أفراد · {formatEgpAmount(rec.totalAmountEgp)} ج.م
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  fullWidth
                  onClick={() => {
                    setComparisonPhone(null);
                    setSelectedCustomer(null);
                    onOpenApplication(rec.id);
                  }}
                >
                  فتح هذا الطلب
                </Button>
              </div>
            ))}
          </div>
        </div>
      </AdminSlideOverDrawer>
    </div>
  );
}
