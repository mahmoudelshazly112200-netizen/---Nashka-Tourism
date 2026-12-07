import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  MessageCircle,
  Search,
} from 'lucide-react';
import { AdminCustomerSummary, ProgressiveLeadRecord } from '../../../types/admin';
import { buildCustomerWhatsappHref, normalizeWhatsappDigits } from '../../../constants/brand';
import { Button } from '../../../components/ui/Button';
import { NashkaIcon } from '../../../components/ui/NashkaIcon';

interface CustomersTabProps {
  customers: AdminCustomerSummary[];
  progressiveLeads: ProgressiveLeadRecord[];
  canManageCustomers: boolean;
  onOpenCustomerOrders: (customer: AdminCustomerSummary) => void;
  onExportCsv: (filteredCustomers: AdminCustomerSummary[]) => void;
}

export function CustomersTab({
  customers,
  progressiveLeads,
  canManageCustomers,
  onOpenCustomerOrders,
  onExportCsv,
}: CustomersTabProps) {
  const [customerSearch, setCustomerSearch] = useState('');
  const [expandedCustomerIds, setExpandedCustomerIds] = useState<Record<string, boolean>>({});

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    const digitsQuery = q.replace(/[^\d]/g, '');
    return customers.filter((cust) => {
      if (cust.fullName.toLowerCase().includes(q)) return true;
      if (cust.phoneNumber.toLowerCase().includes(q)) return true;
      if (digitsQuery && cust.phoneNumber.replace(/[^\d]/g, '').includes(digitsQuery)) return true;
      return false;
    });
  }, [customers, customerSearch]);

  const toggleMobileDetails = (custId: string) => {
    setExpandedCustomerIds((prev) => ({
      ...prev,
      [custId]: !prev[custId],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Primary Section: Registered Customers Directory */}
      <div className="bg-white rounded-2xl border border-[#E8EDF4] overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-[#E8EDF4] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#0B0B0D]">
              سجل العملاء المسجلين
            </h1>
            <p className="text-xs sm:text-sm text-[#5A657D] mt-0.5">
              وصول سريع إلى بيانات كل عميل وفتح طلباته مباشرة مع تنبيه أرقام الهواتف المتطابقة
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
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="ابحث بالاسم أو رقم الهاتف..."
                aria-label="البحث في سجل العملاء"
                className="w-full sm:w-64 min-h-[44px] pr-10 pl-3.5 py-2 rounded-xl border border-[#E8EDF4] text-base sm:text-sm text-[#0B0B0D] focus:outline-none focus:border-[#161A8D]"
              />
            </div>

            {canManageCustomers && (
              <Button
                type="button"
                variant="secondary"
                size="md"
                leadingIcon={FileSpreadsheet}
                disabled={filteredCustomers.length === 0}
                onClick={() => onExportCsv(filteredCustomers)}
                className="min-h-[44px]"
              >
                <span>تصدير CSV</span>
              </Button>
            )}
          </div>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5A657D]">
            لا توجد سجلات عملاء مطابقة للعرض حالياً
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[#F4F8FC] border-b border-[#E8EDF4] text-xs font-bold text-[#5A657D]">
                  <tr>
                    <th className="py-3.5 px-4">الاسم الكامل</th>
                    <th className="py-3.5 px-4">الهاتف / واتساب</th>
                    <th className="py-3.5 px-4">الجنسية</th>
                    <th className="py-3.5 px-4">المهنة</th>
                    <th className="py-3.5 px-4">عدد الطلبات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EDF4]">
                  {filteredCustomers.map((cust) => (
                    <tr key={cust.id} className="hover:bg-[#F4F8FC]/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#0B0B0D]">{cust.fullName}</span>
                          {cust.hasSharedPhoneConflict && (
                            <span
                              title="رقم الهاتف مستخدم مع أكثر من اسم مسجل — يحتاج مراجعة"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF5E5] border border-[#E99A28]/45 text-[12px] font-bold text-[#854D0E]"
                            >
                              <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>تطابق رقم هاتف — للمراجعة</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td
                        className="py-3.5 px-4 font-nums tabular-nums text-right text-[#334155]"
                        dir="ltr"
                      >
                        {cust.phoneNumber}
                      </td>
                      <td className="py-3.5 px-4 text-[#334155]">{cust.nationality}</td>
                      <td className="py-3.5 px-4 text-[#334155]">{cust.currentProfession}</td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => onOpenCustomerOrders(cust)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EFF4FF] hover:bg-[#161A8D] text-[#161A8D] hover:text-white border border-[#C5E5FF] text-xs font-bold tabular-nums transition-colors cursor-pointer"
                        >
                          <span>{cust.applicationsCount} طلب</span>
                          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Compact Cards */}
            <div className="md:hidden divide-y divide-[#E8EDF4]">
              {filteredCustomers.map((cust) => {
                const isExpanded = Boolean(expandedCustomerIds[cust.id]);
                return (
                  <div key={cust.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <p className="text-base font-bold text-[#0B0B0D]">{cust.fullName}</p>
                        <p
                          className="text-xs font-semibold text-[#334155] font-nums tabular-nums text-right"
                          dir="ltr"
                        >
                          {cust.phoneNumber}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenCustomerOrders(cust)}
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-[#161A8D] text-white text-xs font-bold tabular-nums inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <span>{cust.applicationsCount} طلب</span>
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {cust.hasSharedPhoneConflict && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFF5E5] border border-[#E99A28]/45 text-[12px] font-bold text-[#854D0E]">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>تطابق رقم هاتف — للمراجعة</span>
                      </div>
                    )}

                    <div>
                      <button
                        type="button"
                        onClick={() => toggleMobileDetails(cust.id)}
                        aria-expanded={isExpanded}
                        className="min-h-[44px] w-full px-3 py-2 rounded-xl border border-[#E8EDF4] bg-[#F4F8FC] text-xs font-bold text-[#161A8D] flex items-center justify-between cursor-pointer"
                      >
                        <span>{isExpanded ? 'إخفاء الجنسية والمهنة' : 'عرض الجنسية والمهنة'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="mt-2 p-3 rounded-xl bg-[#F8FAFD] border border-[#E8EDF4] grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[#5A657D] block">الجنسية</span>
                            <span className="font-bold text-[#0B0B0D]">{cust.nationality}</span>
                          </div>
                          <div>
                            <span className="text-[#5A657D] block">المهنة</span>
                            <span className="font-bold text-[#0B0B0D]">{cust.currentProfession}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Potential Leads Section */}
      {canManageCustomers && (
        <div className="bg-white rounded-2xl border border-[#E8EDF4] overflow-hidden">
          <div className="px-4 py-4 sm:px-6 border-b border-[#E8EDF4] flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-[#0B0B0D]">العملاء المحتملون</h2>
            <span className="text-xs font-bold text-[#5A657D] tabular-nums">
              {progressiveLeads.length} سجل
            </span>
          </div>

          {progressiveLeads.length === 0 ? (
            <div className="py-5 px-4 text-center text-xs text-[#5A657D]">
              لا توجد بيانات عملاء محتملين مسجلة حالياً
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-[#F4F8FC] border-b border-[#E8EDF4] text-xs font-bold text-[#5A657D]">
                    <tr>
                      <th className="py-3 px-4">الاسم الكامل</th>
                      <th className="py-3 px-4">الهاتف / واتساب</th>
                      <th className="py-3 px-4">الجنسية</th>
                      <th className="py-3 px-4">المهنة</th>
                      <th className="py-3 px-4">الحالة</th>
                      <th className="py-3 px-4">المتابعة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EDF4]">
                    {progressiveLeads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-[#F4F8FC]/60">
                        <td className="py-3 px-4 font-bold text-[#0B0B0D]">{lead.fullName}</td>
                        <td
                          className="py-3 px-4 font-nums tabular-nums text-right text-[#334155]"
                          dir="ltr"
                        >
                          {lead.phoneNumber}
                        </td>
                        <td className="py-3 px-4 text-[#334155]">{lead.nationality}</td>
                        <td className="py-3 px-4 text-[#334155]">{lead.currentProfession}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {lead.status === 'converted' ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#E9F8F0] text-[#16A36A] text-xs font-bold">
                              تم التقديم{' '}
                              {lead.convertedReferenceId ? `(${lead.convertedReferenceId})` : ''}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#FFF5E5] text-[#854D0E] text-xs font-bold">
                              بيانات مبدئية
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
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
                              <span>واتساب</span>
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden divide-y divide-[#E8EDF4]">
                {progressiveLeads.map((lead) => (
                  <div key={lead.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-bold text-[#0B0B0D] truncate">{lead.fullName}</p>
                      <p
                        className="text-xs text-[#5A657D] font-nums tabular-nums text-right"
                        dir="ltr"
                      >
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
                        className="min-h-[44px] shrink-0"
                      >
                        <span>واتساب</span>
                      </Button>
                    )}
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
