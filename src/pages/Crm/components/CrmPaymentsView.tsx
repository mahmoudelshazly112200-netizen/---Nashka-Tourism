import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  ReceiptText,
  Search,
  Wallet,
} from 'lucide-react';
import {
  CrmPayment,
  CrmPaymentStatus,
  CrmVisaOrder,
} from '../../../types/crm';
import {
  CRM_PAYMENT_METHOD_LABELS,
  CRM_PAYMENT_STATUS_LABELS,
  CRM_VISA_TYPE_LABELS,
  formatDateShortAr,
  formatDateTimeAr,
  formatMoneyEgp,
} from '../../../utils/crmHelpers';
import {
  CrmEmptyState,
  CrmOrderStatusBadge,
  CrmPaymentBadge,
} from './CrmUiPrimitives';

interface CrmPaymentsViewProps {
  orders: CrmVisaOrder[];
  payments: CrmPayment[];
  onRecordPayment: (order: CrmVisaOrder) => void;
  onOpenOrder: (order: CrmVisaOrder) => void;
}

type PaymentTab = 'balances' | 'ledger';

export function CrmPaymentsView({
  orders,
  payments,
  onRecordPayment,
  onOpenOrder,
}: CrmPaymentsViewProps) {
  const [activeTab, setActiveTab] = useState<PaymentTab>('balances');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CrmPaymentStatus>('all');
  const [sortBy, setSortBy] = useState<'remaining' | 'recent' | 'paid'>('remaining');

  const summary = useMemo(() => {
    const totalQuoted = orders.reduce((s, o) => s + (o.totalAmountEgp || 0), 0);
    const totalPaid = orders.reduce((s, o) => s + (o.paidAmountEgp || 0), 0);
    const totalRemaining = orders.reduce((s, o) => s + (o.remainingAmountEgp || 0), 0);
    const paidCount = orders.filter((o) => o.paymentStatus === 'paid').length;
    const partialCount = orders.filter((o) => o.paymentStatus === 'partial').length;
    const unpaidCount = orders.filter((o) => o.paymentStatus === 'unpaid').length;
    return { totalQuoted, totalPaid, totalRemaining, paidCount, partialCount, unpaidCount };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (statusFilter !== 'all' && o.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.orderCode.toLowerCase().includes(q)
      );
    });
    if (sortBy === 'remaining') {
      return [...list].sort((a, b) => b.remainingAmountEgp - a.remainingAmountEgp);
    }
    if (sortBy === 'paid') {
      return [...list].sort((a, b) => b.paidAmountEgp - a.paidAmountEgp);
    }
    return [...list].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }, [orders, search, statusFilter, sortBy]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (!q) return true;
      return (
        p.customerName.toLowerCase().includes(q) ||
        p.orderCode.toLowerCase().includes(q) ||
        (p.reference || '').toLowerCase().includes(q) ||
        CRM_PAYMENT_METHOD_LABELS[p.method].toLowerCase().includes(q)
      );
    });
  }, [payments, search]);

  const orderMap = useMemo(() => {
    const map = new Map<string, CrmVisaOrder>();
    orders.forEach((o) => map.set(o.id, o));
    return map;
  }, [orders]);

  return (
    <div className="crm-stack">
      <div className="crm-page-head">
        <div>
          <h1 className="crm-h1">المدفوعات</h1>
          <p className="crm-lead">
            متابعة المبالغ المطلوبة والمدفوع والمتبقي لكل طلب، مع سجل كامل لكل دفعة مسجلة.
          </p>
        </div>
      </div>

      {/* Financial Summary KPI Cards */}
      <div className="crm-kpi-grid">
        <div className="crm-kpi-card crm-kpi-card--indigo">
          <div className="crm-kpi-top">
            <span className="crm-kpi-label">إجمالي قيمة الطلبات</span>
            <span className="crm-kpi-icon" aria-hidden="true">
              <Wallet size={19} />
            </span>
          </div>
          <div className="crm-kpi-value">{formatMoneyEgp(summary.totalQuoted)} ج.م</div>
          <div className="crm-kpi-hint">إجمالي {orders.length} طلب مسجل</div>
        </div>

        <div className="crm-kpi-card crm-kpi-card--green">
          <div className="crm-kpi-top">
            <span className="crm-kpi-label">إجمالي المحصّل</span>
            <span className="crm-kpi-icon" aria-hidden="true">
              <CheckCircle2 size={19} />
            </span>
          </div>
          <div className="crm-kpi-value">{formatMoneyEgp(summary.totalPaid)} ج.م</div>
          <div className="crm-kpi-hint">
            مسدد بالكامل: {summary.paidCount} طلب
          </div>
        </div>

        <div className="crm-kpi-card crm-kpi-card--amber">
          <div className="crm-kpi-top">
            <span className="crm-kpi-label">المتبقي قيد التحصيل</span>
            <span className="crm-kpi-icon" aria-hidden="true">
              <Clock size={19} />
            </span>
          </div>
          <div className="crm-kpi-value">{formatMoneyEgp(summary.totalRemaining)} ج.م</div>
          <div className="crm-kpi-hint">
            جزئي: {summary.partialCount} • غير مدفوع: {summary.unpaidCount}
          </div>
        </div>

        <div className="crm-kpi-card crm-kpi-card--sky">
          <div className="crm-kpi-top">
            <span className="crm-kpi-label">إجمالي حركات السداد</span>
            <span className="crm-kpi-icon" aria-hidden="true">
              <ReceiptText size={19} />
            </span>
          </div>
          <div className="crm-kpi-value">{payments.length}</div>
          <div className="crm-kpi-hint">عملية دفع موثقة بالمرجع والتاريخ</div>
        </div>
      </div>

      {/* View Subtabs & Toolbar */}
      <div className="crm-subtabs" role="tablist" aria-label="عرض المدفوعات">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'balances'}
          className={`crm-subtab ${activeTab === 'balances' ? 'crm-subtab--active' : ''}`}
          onClick={() => setActiveTab('balances')}
        >
          أرصدة الطلبات ({orders.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ledger'}
          className={`crm-subtab ${activeTab === 'ledger' ? 'crm-subtab--active' : ''}`}
          onClick={() => setActiveTab('ledger')}
        >
          سجل الدفعات ({payments.length})
        </button>
      </div>

      <div className="crm-toolbar">
        <div className="crm-search-wrap">
          <Search size={17} className="crm-search-icon" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم العميل أو رقم الطلب أو مرجع التحويل..."
            className="crm-search-input"
          />
        </div>

        {activeTab === 'balances' && (
          <>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | CrmPaymentStatus)}
              className="crm-select"
              aria-label="تصفية بحالة السداد"
            >
              <option value="all">كل حالات السداد</option>
              {(Object.keys(CRM_PAYMENT_STATUS_LABELS) as CrmPaymentStatus[]).map((st) => (
                <option key={st} value={st}>
                  {CRM_PAYMENT_STATUS_LABELS[st]}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'remaining' | 'recent' | 'paid')}
              className="crm-select"
              aria-label="فرز الأرصدة"
            >
              <option value="remaining">الأعلى متبقي أولًا</option>
              <option value="recent">الأحدث أولًا</option>
              <option value="paid">الأعلى مدفوع أولًا</option>
            </select>
          </>
        )}
      </div>

      {activeTab === 'balances' ? (
        filteredOrders.length === 0 ? (
          <div className="crm-card">
            <CrmEmptyState
              icon={CreditCard}
              title="لا توجد أرصدة مطابقة"
              description="عدّل معايير البحث أو أضف طلب تأشيرة جديدًا للبدء في متابعة المدفوعات."
            />
          </div>
        ) : (
          <div className="crm-card crm-card--flush">
            <div className="crm-table-wrap">
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>العميل والطلب</th>
                    <th>حالة الطلب</th>
                    <th>الإجمالي</th>
                    <th>المدفوع</th>
                    <th>المتبقي</th>
                    <th>حالة السداد</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <button
                          type="button"
                          onClick={() => onOpenOrder(order)}
                          className="crm-inline-link"
                        >
                          {order.customerName}
                        </button>
                        <div className="text-[12px] crm-muted font-en mt-0.5" dir="ltr">
                          {order.orderCode}
                        </div>
                        <div className="text-[12px] crm-muted">
                          {CRM_VISA_TYPE_LABELS[order.visaType]} • {order.applicantsCount} مسافر
                        </div>
                      </td>
                      <td>
                        <CrmOrderStatusBadge status={order.status} />
                      </td>
                      <td className="font-bold whitespace-nowrap">
                        {formatMoneyEgp(order.totalAmountEgp)} ج.م
                      </td>
                      <td className="font-bold whitespace-nowrap crm-pay-ok">
                        {formatMoneyEgp(order.paidAmountEgp)} ج.م
                      </td>
                      <td className="font-bold whitespace-nowrap crm-pay-due">
                        {formatMoneyEgp(order.remainingAmountEgp)} ج.م
                      </td>
                      <td>
                        <CrmPaymentBadge status={order.paymentStatus} />
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onRecordPayment(order)}
                            className="crm-btn crm-btn--primary crm-btn--sm"
                          >
                            <CreditCard size={15} aria-hidden="true" />
                            <span>تسجيل دفعة</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenOrder(order)}
                            className="crm-btn crm-btn--secondary crm-btn--sm"
                            aria-label={`فتح تفاصيل طلب ${order.customerName}`}
                          >
                            <ArrowLeft size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredPayments.length === 0 ? (
        <div className="crm-card">
          <CrmEmptyState
            icon={ReceiptText}
            title="لا توجد دفعات مسجلة بعد"
            description="عند تسجيل أي دفعة على طلب، ستظهر هنا بالتاريخ وطريقة الدفع ورقم المرجع."
          />
        </div>
      ) : (
        <div className="crm-card crm-card--flush">
          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>تاريخ السداد</th>
                  <th>العميل والطلب</th>
                  <th>المبلغ</th>
                  <th>طريقة الدفع</th>
                  <th>المرجع / ملاحظات</th>
                  <th>سُجّل بواسطة</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((pay) => {
                  const linked = orderMap.get(pay.orderId);
                  return (
                    <tr key={pay.id}>
                      <td className="whitespace-nowrap">
                        <div className="font-bold">{formatDateShortAr(pay.paymentDate)}</div>
                        <div className="text-[12px] crm-muted">{formatDateTimeAr(pay.createdAtIso)}</div>
                      </td>
                      <td>
                        {linked ? (
                          <button
                            type="button"
                            onClick={() => onOpenOrder(linked)}
                            className="crm-inline-link"
                          >
                            {pay.customerName}
                          </button>
                        ) : (
                          <span className="font-bold crm-ink">{pay.customerName}</span>
                        )}
                        <div className="text-[12px] crm-muted font-en" dir="ltr">
                          {pay.orderCode}
                        </div>
                      </td>
                      <td className="font-bold whitespace-nowrap crm-pay-ok">
                        +{formatMoneyEgp(pay.amountEgp)} ج.م
                      </td>
                      <td className="whitespace-nowrap">
                        {CRM_PAYMENT_METHOD_LABELS[pay.method]}
                      </td>
                      <td>
                        <div className="text-[13px] crm-ink">
                          {pay.reference || '—'}
                        </div>
                        {pay.notes && (
                          <div className="text-[12px] crm-muted mt-0.5">{pay.notes}</div>
                        )}
                      </td>
                      <td className="text-[12px] crm-muted font-en" dir="ltr">
                        {pay.recordedByEmail}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
