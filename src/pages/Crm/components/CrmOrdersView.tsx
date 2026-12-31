import React, { useMemo, useState } from 'react';
import {
  FolderKanban,
  LayoutGrid,
  List,
  Plus,
  Search,
} from 'lucide-react';
import {
  CrmOrderStatus,
  CrmPaymentStatus,
  CrmVisaOrder,
  CrmVisaType,
} from '../../../types/crm';
import {
  CRM_ORDER_STATUS_META,
  CRM_PAYMENT_STATUS_LABELS,
  CRM_VISA_TYPE_LABELS,
  formatDateShortAr,
  formatMoneyEgp,
} from '../../../utils/crmHelpers';
import {
  CrmEmptyState,
  CrmOrderStatusBadge,
  CrmPaymentBadge,
} from './CrmUiPrimitives';

interface CrmOrdersViewProps {
  orders: CrmVisaOrder[];
  boardPreset: 'all' | 'new' | 'in_progress' | 'needs_action' | 'issued';
  onBoardPresetChange: (p: 'all' | 'new' | 'in_progress' | 'needs_action' | 'issued') => void;
  onOpenOrder: (order: CrmVisaOrder) => void;
  onNewOrder: () => void;
}

const BOARD_COLUMNS: {
  key: 'new' | 'in_progress' | 'needs_action' | 'issued';
  titleAr: string;
  toneClass: string;
}[] = [
  { key: 'new', titleAr: 'الطلبات الجديدة', toneClass: 'crm-col--sky' },
  { key: 'in_progress', titleAr: 'قيد التنفيذ والبصمة', toneClass: 'crm-col--indigo' },
  { key: 'needs_action', titleAr: 'تحتاج إجراء / مؤجل', toneClass: 'crm-col--amber' },
  { key: 'issued', titleAr: 'التأشيرات الصادرة', toneClass: 'crm-col--green' },
];

export function CrmOrdersView({
  orders,
  boardPreset,
  onBoardPresetChange,
  onOpenOrder,
  onNewOrder,
}: CrmOrdersViewProps) {
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [search, setSearch] = useState('');
  const [visaFilter, setVisaFilter] = useState<'all' | CrmVisaType>('all');
  const [payFilter, setPayFilter] = useState<'all' | CrmPaymentStatus>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CrmOrderStatus>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'travel' | 'remaining' | 'urgent'>('recent');

  const counts = useMemo(() => {
    return {
      all: orders.length,
      new: orders.filter((o) => CRM_ORDER_STATUS_META[o.status].boardGroup === 'new').length,
      in_progress: orders.filter((o) => CRM_ORDER_STATUS_META[o.status].boardGroup === 'in_progress').length,
      needs_action: orders.filter((o) => CRM_ORDER_STATUS_META[o.status].boardGroup === 'needs_action').length,
      issued: orders.filter((o) => CRM_ORDER_STATUS_META[o.status].boardGroup === 'issued').length,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (boardPreset !== 'all' && CRM_ORDER_STATUS_META[o.status].boardGroup !== boardPreset) {
        return false;
      }
      if (visaFilter !== 'all' && o.visaType !== visaFilter) return false;
      if (payFilter !== 'all' && o.paymentStatus !== payFilter) return false;
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.orderCode.toLowerCase().includes(q) ||
        o.beneficiaryNames.some((n) => n.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'remaining') return b.remainingAmountEgp - a.remainingAmountEgp;
      if (sortBy === 'urgent') {
        if (a.priority !== b.priority) return a.priority === 'urgent' ? -1 : 1;
        return b.createdAtIso.localeCompare(a.createdAtIso);
      }
      if (sortBy === 'travel') {
        if (!a.expectedTravelDate) return 1;
        if (!b.expectedTravelDate) return -1;
        return a.expectedTravelDate.localeCompare(b.expectedTravelDate);
      }
      return b.createdAtIso.localeCompare(a.createdAtIso);
    });
  }, [orders, boardPreset, visaFilter, payFilter, statusFilter, search, sortBy]);

  return (
    <div className="crm-stack">
      <div className="crm-page-head">
        <div>
          <h1 className="crm-h1 m-0">طلبات التأشيرات</h1>
          <p className="crm-lead m-0">
            متابعة شاملة من الاستلام والمراجعة والبصمة حتى الإصدار أو التأجيل أو الرفض.
          </p>
        </div>
        <div className="crm-head-actions">
          <div className="crm-view-toggle" role="group" aria-label="طريقة العرض">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={viewMode === 'board' ? 'crm-vt-btn crm-vt-btn--active' : 'crm-vt-btn'}
            >
              <LayoutGrid size={16} aria-hidden="true" />
              <span>لوحة</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={viewMode === 'table' ? 'crm-vt-btn crm-vt-btn--active' : 'crm-vt-btn'}
            >
              <List size={16} aria-hidden="true" />
              <span>جدول</span>
            </button>
          </div>
          <button type="button" onClick={onNewOrder} className="crm-btn crm-btn--primary">
            <Plus size={18} aria-hidden="true" />
            <span>طلب جديد</span>
          </button>
        </div>
      </div>

      {/* Quick Board Filter Tabs */}
      <div className="crm-filter-tabs" role="tablist" aria-label="لوحات حالات الطلبات">
        {(
          [
            { key: 'all', label: 'الكل', count: counts.all },
            { key: 'new', label: 'الطلبات الجديدة', count: counts.new },
            { key: 'in_progress', label: 'قيد التنفيذ', count: counts.in_progress },
            { key: 'needs_action', label: 'تحتاج إجراء', count: counts.needs_action },
            { key: 'issued', label: 'التأشيرات الصادرة', count: counts.issued },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={boardPreset === t.key}
            onClick={() => onBoardPresetChange(t.key)}
            className={boardPreset === t.key ? 'crm-ftab crm-ftab--active' : 'crm-ftab'}
          >
            <span>{t.label}</span>
            <span className="crm-ftab-num" dir="ltr">{t.count}</span>
          </button>
        ))}
      </div>

      {/* Search, Filters & Sort */}
      <div className="crm-toolbar">
        <div className="crm-search-wrap flex-1 min-w-[200px]">
          <Search size={17} className="crm-search-icon" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالعميل أو رقم الطلب أو المستفيد..."
            className="crm-search-input"
          />
        </div>
        <select
          value={visaFilter}
          onChange={(e) => setVisaFilter(e.target.value as typeof visaFilter)}
          className="crm-select"
          aria-label="تصفية حسب نوع التأشيرة"
        >
          <option value="all">كل الأنواع</option>
          {(Object.keys(CRM_VISA_TYPE_LABELS) as CrmVisaType[]).map((k) => (
            <option key={k} value={k}>
              {CRM_VISA_TYPE_LABELS[k]}
            </option>
          ))}
        </select>
        <select
          value={payFilter}
          onChange={(e) => setPayFilter(e.target.value as typeof payFilter)}
          className="crm-select"
          aria-label="تصفية حسب السداد"
        >
          <option value="all">كل حالات الدفع</option>
          {(Object.keys(CRM_PAYMENT_STATUS_LABELS) as CrmPaymentStatus[]).map((k) => (
            <option key={k} value={k}>
              {CRM_PAYMENT_STATUS_LABELS[k]}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="crm-select"
          aria-label="تصفية حسب المرحلة"
        >
          <option value="all">كل المراحل</option>
          {(Object.keys(CRM_ORDER_STATUS_META) as CrmOrderStatus[]).map((k) => (
            <option key={k} value={k}>
              {CRM_ORDER_STATUS_META[k].labelAr}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="crm-select"
          aria-label="فرز الطلبات"
        >
          <option value="recent">الأحدث</option>
          <option value="urgent">الأولوية العاجلة</option>
          <option value="remaining">الأعلى متبقي</option>
          <option value="travel">أقرب سفر</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <section className="crm-card">
          <CrmEmptyState
            icon={FolderKanban}
            title="لا توجد طلبات مطابقة"
            description="جرّب تغيير عوامل التصفية أو أنشئ طلب تأشيرة جديدًا."
            action={
              <button type="button" onClick={onNewOrder} className="crm-btn crm-btn--primary">
                <Plus size={18} aria-hidden="true" />
                <span>إنشاء طلب تأشيرة</span>
              </button>
            }
          />
        </section>
      ) : viewMode === 'board' ? (
        <div className="crm-kanban-grid">
          {BOARD_COLUMNS.map((col) => {
            const colOrders = filtered.filter(
              (o) => CRM_ORDER_STATUS_META[o.status].boardGroup === col.key
            );
            return (
              <section key={col.key} className={`crm-kanban-col ${col.toneClass}`}>
                <header className="crm-kanban-head">
                  <strong className="text-[14.5px]">{col.titleAr}</strong>
                  <span className="crm-ftab-num" dir="ltr">{colOrders.length}</span>
                </header>
                <div className="crm-kanban-cards">
                  {colOrders.length === 0 ? (
                    <p className="m-0 text-[12.5px] text-[var(--crm-muted)] text-center py-5">
                      لا توجد طلبات
                    </p>
                  ) : (
                    colOrders.map((ord) => (
                      <article
                        key={ord.id}
                        onClick={() => onOpenOrder(ord)}
                        className="crm-kanban-card"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[12px] font-bold text-[var(--crm-primary)]" dir="ltr">
                            {ord.orderCode}
                          </span>
                          {ord.priority === 'urgent' && (
                            <span className="crm-badge crm-badge--red">عاجل</span>
                          )}
                        </div>
                        <h3 className="m-0 text-[15px] font-bold text-[var(--crm-ink)]">
                          {ord.customerName}
                        </h3>
                        <p className="m-0 text-[12.5px] text-[var(--crm-muted)]">
                          {CRM_VISA_TYPE_LABELS[ord.visaType]} · {ord.applicantsCount} متقدم
                        </p>
                        {ord.beneficiaryNames.length > 0 && (
                          <p className="m-0 text-[12px] text-[var(--crm-muted)] truncate">
                            مرافقون: {ord.beneficiaryNames.join('، ')}
                          </p>
                        )}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--crm-border)]">
                          <CrmPaymentBadge status={ord.paymentStatus} />
                          <span className="text-[12.5px] font-bold" dir="ltr">
                            {ord.remainingAmountEgp > 0
                              ? `متبقي ${formatMoneyEgp(ord.remainingAmountEgp)}`
                              : 'خالص'}
                          </span>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="crm-table-wrap">
          <table className="crm-table">
            <thead>
              <tr>
                <th>رقم الطلب</th>
                <th>العميل</th>
                <th>النوع</th>
                <th>الحالة</th>
                <th>السفر / البصمة</th>
                <th>المدفوع / المتبقي</th>
                <th>الدفع</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ord) => (
                <tr key={ord.id} onClick={() => onOpenOrder(ord)}>
                  <td>
                    <strong className="text-[var(--crm-primary)]" dir="ltr">
                      {ord.orderCode}
                    </strong>
                  </td>
                  <td>
                    <div className="font-bold text-[var(--crm-ink)]">{ord.customerName}</div>
                    <div className="text-[12px] text-[var(--crm-muted)]" dir="ltr">
                      {ord.customerPhone}
                    </div>
                  </td>
                  <td>
                    <div>{CRM_VISA_TYPE_LABELS[ord.visaType]}</div>
                    <div className="text-[12px] text-[var(--crm-muted)]">
                      {ord.applicantsCount} متقدم
                    </div>
                  </td>
                  <td>
                    <CrmOrderStatusBadge status={ord.status} />
                  </td>
                  <td className="text-[13px]" dir="ltr">
                    <div>{formatDateShortAr(ord.expectedTravelDate)}</div>
                    {ord.biometricsDate && (
                      <div className="text-[12px] text-[var(--crm-primary)]">
                        بصمة: {ord.biometricsDate}
                      </div>
                    )}
                  </td>
                  <td className="text-[13px]" dir="ltr">
                    <span className="font-bold text-[#065F46]">
                      {formatMoneyEgp(ord.paidAmountEgp)}
                    </span>
                    {' / '}
                    <span className={ord.remainingAmountEgp > 0 ? 'font-bold text-[#991B1B]' : 'text-[var(--crm-muted)]'}>
                      {formatMoneyEgp(ord.remainingAmountEgp)}
                    </span>
                  </td>
                  <td>
                    <CrmPaymentBadge status={ord.paymentStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
