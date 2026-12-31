import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  FolderKanban,
  Inbox,
  Plus,
  UserPlus,
} from 'lucide-react';
import {
  CrmCustomer,
  CrmNavKey,
  CrmOrderStatus,
  CrmVisaOrder,
} from '../../../types/crm';
import {
  CRM_ORDER_STATUS_META,
  CRM_VISA_TYPE_LABELS,
  formatDateShortAr,
  formatMoneyEgp,
} from '../../../utils/crmHelpers';
import { CrmOrderStatusBadge, CrmPaymentBadge } from './CrmUiPrimitives';

interface CrmHomeViewProps {
  customers: CrmCustomer[];
  orders: CrmVisaOrder[];
  incomingAppsCount: number;
  onNavigate: (tab: CrmNavKey, statusPreset?: 'all' | 'new' | 'in_progress' | 'needs_action' | 'issued') => void;
  onOpenOrder: (order: CrmVisaOrder) => void;
  onNewCustomer: () => void;
  onNewOrder: () => void;
}

export function CrmHomeView({
  customers,
  orders,
  incomingAppsCount,
  onNavigate,
  onOpenOrder,
  onNewCustomer,
  onNewOrder,
}: CrmHomeViewProps) {
  const stats = useMemo(() => {
    const newOrders = orders.filter((o) => CRM_ORDER_STATUS_META[o.status].boardGroup === 'new');
    const inProgress = orders.filter(
      (o) => CRM_ORDER_STATUS_META[o.status].boardGroup === 'in_progress'
    );
    const needsAction = orders.filter(
      (o) => CRM_ORDER_STATUS_META[o.status].boardGroup === 'needs_action'
    );
    const issued = orders.filter((o) => CRM_ORDER_STATUS_META[o.status].boardGroup === 'issued');

    const totalQuoted = orders.reduce((sum, o) => sum + (o.totalAmountEgp || 0), 0);
    const totalPaid = orders.reduce((sum, o) => sum + (o.paidAmountEgp || 0), 0);
    const totalRemaining = orders.reduce((sum, o) => sum + (o.remainingAmountEgp || 0), 0);

    const upcomingBiometrics = orders
      .filter((o) => Boolean(o.biometricsDate) && o.status !== 'issued' && o.status !== 'rejected')
      .sort((a, b) => (a.biometricsDate || '').localeCompare(b.biometricsDate || ''))
      .slice(0, 5);

    const actionQueue = [
      ...orders.filter((o) => o.status === 'needs_action' || o.priority === 'urgent'),
      ...orders.filter((o) => o.status === 'received'),
    ]
      .filter((o, idx, arr) => arr.findIndex((x) => x.id === o.id) === idx)
      .slice(0, 6);

    const statusCounts: Record<CrmOrderStatus, number> = {
      received: 0,
      under_review: 0,
      needs_action: 0,
      biometrics: 0,
      ready_submission: 0,
      issued: 0,
      postponed: 0,
      rejected: 0,
    };
    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    }

    return {
      newCount: newOrders.length,
      inProgressCount: inProgress.length,
      needsActionCount: needsAction.length,
      issuedCount: issued.length,
      totalQuoted,
      totalPaid,
      totalRemaining,
      upcomingBiometrics,
      actionQueue,
      statusCounts,
    };
  }, [orders]);

  return (
    <div className="crm-stack">
      {/* Header & Quick Actions */}
      <div className="crm-page-head">
        <div>
          <h1 className="crm-h1 m-0">الرئيسية</h1>
          <p className="crm-lead m-0">
            ملخص فوري لحركة العملاء وطلبات التأشيرات والمدفوعات لدى نشكا.
          </p>
        </div>
        <div className="crm-head-actions">
          <button type="button" onClick={onNewCustomer} className="crm-btn crm-btn--secondary">
            <UserPlus size={18} aria-hidden="true" />
            <span>إضافة عميل</span>
          </button>
          <button type="button" onClick={onNewOrder} className="crm-btn crm-btn--primary">
            <Plus size={18} aria-hidden="true" />
            <span>طلب تأشيرة جديد</span>
          </button>
        </div>
      </div>

      {/* 4 Clear Operational Boards */}
      <div className="crm-kpi-grid">
        <button
          type="button"
          onClick={() => onNavigate('orders', 'new')}
          className="crm-kpi-card crm-kpi-card--sky"
        >
          <div className="crm-kpi-top">
            <span className="crm-kpi-label">الطلبات الجديدة</span>
            <span className="crm-kpi-icon">
              <Inbox size={20} aria-hidden="true" />
            </span>
          </div>
          <strong className="crm-kpi-value" dir="ltr">{stats.newCount}</strong>
          <span className="crm-kpi-hint">
            {incomingAppsCount > 0
              ? `+ ${incomingAppsCount} طلب وارد من الموقع`
              : 'طلبات مستلمة بانتظار المراجعة'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('orders', 'in_progress')}
          className="crm-kpi-card crm-kpi-card--indigo"
        >
          <div className="crm-kpi-top">
            <span className="crm-kpi-label">قيد التنفيذ</span>
            <span className="crm-kpi-icon">
              <Clock size={20} aria-hidden="true" />
            </span>
          </div>
          <strong className="crm-kpi-value" dir="ltr">{stats.inProgressCount}</strong>
          <span className="crm-kpi-hint">مراجعة، بصمة، أو جاهز للتقديم</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('orders', 'needs_action')}
          className="crm-kpi-card crm-kpi-card--amber"
        >
          <div className="crm-kpi-top">
            <span className="crm-kpi-label">تحتاج إجراء</span>
            <span className="crm-kpi-icon">
              <AlertCircle size={20} aria-hidden="true" />
            </span>
          </div>
          <strong className="crm-kpi-value" dir="ltr">{stats.needsActionCount}</strong>
          <span className="crm-kpi-hint">نواقص مستندات أو طلبات مؤجلة</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('orders', 'issued')}
          className="crm-kpi-card crm-kpi-card--green"
        >
          <div className="crm-kpi-top">
            <span className="crm-kpi-label">التأشيرات الصادرة</span>
            <span className="crm-kpi-icon">
              <CheckCircle2 size={20} aria-hidden="true" />
            </span>
          </div>
          <strong className="crm-kpi-value" dir="ltr">{stats.issuedCount}</strong>
          <span className="crm-kpi-hint">مكتملة من إجمالي {orders.length} طلب</span>
        </button>
      </div>

      {/* Financial Strip */}
      <div className="crm-finance-strip">
        <div className="crm-finance-cell">
          <span className="crm-finance-label">إجمالي قيمة الطلبات</span>
          <strong className="crm-finance-val" dir="ltr">
            {formatMoneyEgp(stats.totalQuoted)} ج.م
          </strong>
        </div>
        <div className="crm-finance-cell">
          <span className="crm-finance-label">إجمالي المحصّل</span>
          <strong className="crm-finance-val crm-finance-val--ok" dir="ltr">
            {formatMoneyEgp(stats.totalPaid)} ج.م
          </strong>
        </div>
        <div className="crm-finance-cell">
          <span className="crm-finance-label">إجمالي المتبقي</span>
          <strong className="crm-finance-val crm-finance-val--due" dir="ltr">
            {formatMoneyEgp(stats.totalRemaining)} ج.م
          </strong>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('payments')}
          className="crm-finance-link"
        >
          <CreditCard size={18} aria-hidden="true" />
          <span>فتح سجل المدفوعات</span>
          <ArrowLeft size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Main Split Grid */}
      <div className="crm-home-grid">
        {/* Urgent / Action Queue */}
        <section className="crm-card">
          <header className="crm-card-head">
            <div>
              <h2 className="crm-h2 m-0">طلبات تتطلب متابعة</h2>
              <p className="crm-card-sub m-0">الأولوية للطلبات العاجلة والتي تحتاج إجراء أو استلامًا أوليًا</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders', 'all')}
              className="crm-inline-link"
            >
              عرض الكل
            </button>
          </header>

          {stats.actionQueue.length === 0 ? (
            <div className="crm-mini-empty">
              <CheckCircle2 size={22} className="text-[#065F46]" aria-hidden="true" />
              <span>لا توجد طلبات معلقة حاليًا. جميع الإجراءات تحت السيطرة.</span>
            </div>
          ) : (
            <div className="crm-list-rows">
              {stats.actionQueue.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onOpenOrder(order)}
                  className="crm-list-row"
                >
                  <div className="min-w-0 space-y-1 text-right">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-[15px] text-[var(--crm-ink)] truncate">
                        {order.customerName}
                      </strong>
                      {order.priority === 'urgent' && (
                        <span className="crm-badge crm-badge--red">عاجل</span>
                      )}
                      <CrmOrderStatusBadge status={order.status} />
                    </div>
                    <p className="m-0 text-[13px] text-[var(--crm-muted)]">
                      <bdi dir="ltr">{order.orderCode}</bdi> · {CRM_VISA_TYPE_LABELS[order.visaType]} · {order.applicantsCount} متقدم
                    </p>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    <CrmPaymentBadge status={order.paymentStatus} />
                    <span className="text-[12.5px] font-bold text-[var(--crm-primary)]" dir="ltr">
                      متبقي {formatMoneyEgp(order.remainingAmountEgp)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Side Column: Upcoming Biometrics & Pipeline Snapshot */}
        <div className="crm-stack-sm">
          <section className="crm-card">
            <header className="crm-card-head">
              <h2 className="crm-h2 m-0 flex items-center gap-2">
                <CalendarClock size={20} className="text-[var(--crm-primary)]" aria-hidden="true" />
                <span>مواعيد البصمة القادمة</span>
              </h2>
            </header>
            {stats.upcomingBiometrics.length === 0 ? (
              <p className="m-0 text-[13.5px] text-[var(--crm-muted)]">
                لا توجد مواعيد بصمة مجدولة حاليًا.
              </p>
            ) : (
              <div className="space-y-2.5">
                {stats.upcomingBiometrics.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onOpenOrder(o)}
                    className="crm-bio-row"
                  >
                    <div className="min-w-0 text-right">
                      <strong className="block text-[14px] text-[var(--crm-ink)] truncate">
                        {o.customerName}
                      </strong>
                      <span className="block text-[12.5px] text-[var(--crm-muted)] truncate">
                        {o.biometricsCenter || 'مركز البصمة غير محدد'}
                      </span>
                    </div>
                    <span className="crm-date-pill" dir="ltr">
                      {formatDateShortAr(o.biometricsDate)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="crm-card">
            <header className="crm-card-head">
              <h2 className="crm-h2 m-0 flex items-center gap-2">
                <FolderKanban size={20} className="text-[var(--crm-primary)]" aria-hidden="true" />
                <span>توزيع مراحل الطلبات</span>
              </h2>
              <span className="text-[13px] font-bold text-[var(--crm-muted)]">
                {customers.length} عميل
              </span>
            </header>
            <div className="space-y-2.5">
              {(
                ['received', 'under_review', 'needs_action', 'biometrics', 'ready_submission', 'issued', 'postponed', 'rejected'] as CrmOrderStatus[]
              ).map((st) => {
                const count = stats.statusCounts[st];
                const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
                return (
                  <div key={st} className="space-y-1">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-semibold text-[var(--crm-ink)]">
                        {CRM_ORDER_STATUS_META[st].shortAr}
                      </span>
                      <span className="font-bold text-[var(--crm-primary)]" dir="ltr">
                        {count}
                      </span>
                    </div>
                    <div className="crm-progress-track">
                      <div className="crm-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
