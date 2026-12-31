import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CrmBeneficiary,
  CrmCustomer,
  CrmTimelineEntry,
  CrmVisaOrder,
} from '../../../types/crm';
import {
  buildManualWhatsappUrl,
  CRM_RELATIONSHIP_OPTIONS,
  CRM_VISA_TYPE_LABELS,
  formatDateShortAr,
  formatDateTimeAr,
  formatMoneyEgp,
} from '../../../utils/crmHelpers';
import {
  createCrmBeneficiary,
  deleteCrmBeneficiary,
  fetchCustomerBeneficiaries,
  fetchCustomerTimeline,
} from '../../../services/crmService';
import {
  CrmDrawer,
  CrmEmptyState,
  CrmOrderStatusBadge,
  CrmPaymentBadge,
} from './CrmUiPrimitives';

interface CrmCustomersViewProps {
  customers: CrmCustomer[];
  orders: CrmVisaOrder[];
  activeCustomer: CrmCustomer | null;
  onSelectCustomer: (customer: CrmCustomer | null) => void;
  onAddCustomer: () => void;
  onCreateOrderForCustomer: (customer: CrmCustomer) => void;
  onOpenOrder: (order: CrmVisaOrder) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

export function CrmCustomersView({
  customers,
  orders,
  activeCustomer,
  onSelectCustomer,
  onAddCustomer,
  onCreateOrderForCustomer,
  onOpenOrder,
  onNotify,
  onError,
}: CrmCustomersViewProps) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'name' | 'orders' | 'remaining'>('recent');
  const [beneficiaries, setBeneficiaries] = useState<CrmBeneficiary[]>([]);
  const [timeline, setTimeline] = useState<CrmTimelineEntry[]>([]);
  const [loadingSub, setLoadingSub] = useState(false);

  // Add Beneficiary Form
  const [showAddBen, setShowAddBen] = useState(false);
  const [benName, setBenName] = useState('');
  const [benRel, setBenRel] = useState<string>(CRM_RELATIONSHIP_OPTIONS[0]);
  const [benNat, setBenNat] = useState('مصري');
  const [benPassport, setBenPassport] = useState('');
  const [benExpiry, setBenExpiry] = useState('');
  const [benPhone, setBenPhone] = useState('');
  const [savingBen, setSavingBen] = useState(false);

  const sharedPhoneCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of customers) {
      map.set(c.phoneLast9, (map.get(c.phoneLast9) || 0) + 1);
    }
    return map;
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.phoneNumber.includes(q) ||
        c.normalizedName.includes(q) ||
        (c.passportNumber || '').toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.fullName.localeCompare(b.fullName, 'ar');
      if (sortBy === 'orders') return b.ordersCount - a.ordersCount;
      if (sortBy === 'remaining') {
        return b.totalQuotedEgp - b.totalPaidEgp - (a.totalQuotedEgp - a.totalPaidEgp);
      }
      return b.createdAtIso.localeCompare(a.createdAtIso);
    });
  }, [customers, search, sortBy]);

  useEffect(() => {
    if (!activeCustomer) {
      setBeneficiaries([]);
      setTimeline([]);
      setShowAddBen(false);
      return;
    }
    let mounted = true;
    setLoadingSub(true);
    void Promise.all([
      fetchCustomerBeneficiaries(activeCustomer.id).catch(() => []),
      fetchCustomerTimeline(activeCustomer.id).catch(() => []),
    ]).then(([bens, tls]) => {
      if (!mounted) return;
      setBeneficiaries(bens);
      setTimeline(tls);
      setLoadingSub(false);
    });
    return () => {
      mounted = false;
    };
  }, [activeCustomer]);

  const customerOrders = useMemo(() => {
    if (!activeCustomer) return [];
    return orders.filter((o) => o.customerId === activeCustomer.id);
  }, [orders, activeCustomer]);

  const handleSaveBeneficiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCustomer || benName.trim().length < 2) return;
    setSavingBen(true);
    try {
      const created = await createCrmBeneficiary({
        customerId: activeCustomer.id,
        fullName: benName,
        relationshipAr: benRel,
        nationality: benNat,
        passportNumber: benPassport,
        passportExpiryDate: benExpiry,
        phoneNumber: benPhone,
      });
      setBeneficiaries((prev) => [created, ...prev]);
      setBenName('');
      setBenPassport('');
      setBenExpiry('');
      setBenPhone('');
      setShowAddBen(false);
      onNotify(`تمت إضافة المستفيد «${created.fullName}».`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر إضافة المستفيد.');
    } finally {
      setSavingBen(false);
    }
  };

  const handleDeleteBeneficiary = async (ben: CrmBeneficiary) => {
    if (!activeCustomer) return;
    try {
      await deleteCrmBeneficiary(activeCustomer.id, ben.id);
      setBeneficiaries((prev) => prev.filter((item) => item.id !== ben.id));
      onNotify(`تم حذف المستفيد «${ben.fullName}».`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر حذف المستفيد.');
    }
  };

  return (
    <div className="crm-stack">
      <div className="crm-page-head">
        <div>
          <h1 className="crm-h1 m-0">العملاء</h1>
          <p className="crm-lead m-0">
            دليل العملاء والمستفيدين مع حماية ذكية من التكرار وإمكانية فتح أكثر من طلب لكل عميل.
          </p>
        </div>
        <button type="button" onClick={onAddCustomer} className="crm-btn crm-btn--primary">
          <UserPlus size={18} aria-hidden="true" />
          <span>إضافة عميل جديد</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="crm-toolbar">
        <div className="crm-search-wrap flex-1">
          <Search size={17} className="crm-search-icon" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو الهاتف أو رقم الجواز..."
            className="crm-search-input"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          aria-label="فرز العملاء"
          className="crm-select"
        >
          <option value="recent">الأحدث إضافة</option>
          <option value="name">الاسم (أ-ي)</option>
          <option value="orders">الأكثر طلبات</option>
          <option value="remaining">الأعلى متبقي</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <section className="crm-card">
          <CrmEmptyState
            icon={Users}
            title="لا يوجد عملاء مطابقون"
            description="أضف أول عميل أو عدّل كلمة البحث للوصول إلى السجل المطلوب."
            action={
              <button type="button" onClick={onAddCustomer} className="crm-btn crm-btn--primary">
                <UserPlus size={18} aria-hidden="true" />
                <span>إضافة عميل</span>
              </button>
            }
          />
        </section>
      ) : (
        <div className="crm-customers-grid">
          {filtered.map((cust) => {
            const custRemaining = Math.max(0, cust.totalQuotedEgp - cust.totalPaidEgp);
            const hasSharedPhone = (sharedPhoneCounts.get(cust.phoneLast9) || 0) > 1;
            return (
              <article
                key={cust.id}
                onClick={() => onSelectCustomer(cust)}
                className="crm-customer-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="m-0 text-[16px] font-bold text-[var(--crm-ink)] truncate">
                      {cust.fullName}
                    </h3>
                    <p className="m-0 text-[13.5px] text-[var(--crm-muted)]" dir="ltr">
                      {cust.phoneNumber}
                    </p>
                  </div>
                  <span className="crm-badge crm-badge--indigo">{cust.ordersCount} طلب</span>
                </div>

                <div className="crm-meta-row">
                  <span>{cust.nationality}</span>
                  {cust.profession && (
                    <>
                      <span>•</span>
                      <span className="truncate">{cust.profession}</span>
                    </>
                  )}
                  <span>•</span>
                  <span>{cust.beneficiariesCount} مستفيد</span>
                </div>

                {hasSharedPhone && (
                  <div className="crm-inline-warn">
                    <AlertTriangle size={14} aria-hidden="true" />
                    <span>رقم هاتف مشترك مع سجل آخر</span>
                  </div>
                )}

                <div className="crm-customer-foot">
                  <div>
                    <span className="block text-[12px] text-[var(--crm-muted)]">المدفوع / المتبقي</span>
                    <span className="text-[13.5px] font-bold" dir="ltr">
                      <span className="text-[#065F46]">{formatMoneyEgp(cust.totalPaidEgp)}</span>
                      {' / '}
                      <span className={custRemaining > 0 ? 'text-[#991B1B]' : 'text-[var(--crm-muted)]'}>
                        {formatMoneyEgp(custRemaining)} ج.م
                      </span>
                    </span>
                  </div>
                  <span className="crm-inline-link">
                    <span>الملف</span>
                    <ArrowLeft size={15} aria-hidden="true" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Customer Profile Drawer */}
      <CrmDrawer
        open={Boolean(activeCustomer)}
        onClose={() => onSelectCustomer(null)}
        title={activeCustomer?.fullName || ''}
        subtitle={
          activeCustomer
            ? `${activeCustomer.phoneNumber} · ${activeCustomer.nationality}${activeCustomer.profession ? ` · ${activeCustomer.profession}` : ''}`
            : undefined
        }
        wide
        footer={
          activeCustomer ? (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <a
                href={buildManualWhatsappUrl(
                  activeCustomer.phoneNumber,
                  `مرحبًا ${activeCustomer.fullName}، معك فريق شركة نشكا للسياحة.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="crm-btn crm-btn--secondary crm-btn--sm"
              >
                <MessageCircle size={16} aria-hidden="true" />
                <span>مراسلة واتساب</span>
              </a>
              <button
                type="button"
                onClick={() => onCreateOrderForCustomer(activeCustomer)}
                className="crm-btn crm-btn--primary crm-btn--sm"
              >
                <Plus size={16} aria-hidden="true" />
                <span>إنشاء طلب جديد لهذا العميل</span>
              </button>
            </div>
          ) : undefined
        }
      >
        {activeCustomer && (
          <div className="crm-stack-sm">
            {/* Summary numbers */}
            <div className="crm-detail-stats">
              <div>
                <span>إجمالي الطلبات</span>
                <strong dir="ltr">{customerOrders.length}</strong>
              </div>
              <div>
                <span>إجمالي القيمة</span>
                <strong dir="ltr">{formatMoneyEgp(activeCustomer.totalQuotedEgp)} ج.م</strong>
              </div>
              <div>
                <span>المدفوع</span>
                <strong className="text-[#065F46]" dir="ltr">
                  {formatMoneyEgp(activeCustomer.totalPaidEgp)} ج.م
                </strong>
              </div>
              <div>
                <span>المتبقي</span>
                <strong className="text-[#991B1B]" dir="ltr">
                  {formatMoneyEgp(Math.max(0, activeCustomer.totalQuotedEgp - activeCustomer.totalPaidEgp))} ج.م
                </strong>
              </div>
            </div>

            {activeCustomer.notes && (
              <div className="crm-note-box">
                <strong>ملاحظات العميل:</strong> {activeCustomer.notes}
              </div>
            )}

            {/* Beneficiaries Section */}
            <section className="crm-subpanel">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="m-0 text-[15.5px] font-bold text-[var(--crm-ink)] flex items-center gap-2">
                  <UserCheck size={18} className="text-[var(--crm-primary)]" aria-hidden="true" />
                  <span>المستفيدون / المرافقون ({beneficiaries.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddBen((v) => !v)}
                  className="crm-btn crm-btn--secondary crm-btn--sm"
                >
                  <Plus size={15} aria-hidden="true" />
                  <span>{showAddBen ? 'إلغاء' : 'إضافة مستفيد'}</span>
                </button>
              </div>

              {showAddBen && (
                <form onSubmit={handleSaveBeneficiary} className="crm-inline-form mb-4">
                  <div className="crm-form-grid">
                    <input
                      type="text"
                      required
                      value={benName}
                      onChange={(e) => setBenName(e.target.value)}
                      placeholder="اسم المستفيد الكامل *"
                      className="crm-input"
                    />
                    <select
                      value={benRel}
                      onChange={(e) => setBenRel(e.target.value)}
                      className="crm-input"
                    >
                      {CRM_RELATIONSHIP_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="crm-form-grid">
                    <input
                      type="text"
                      value={benNat}
                      onChange={(e) => setBenNat(e.target.value)}
                      placeholder="الجنسية"
                      className="crm-input"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={benPassport}
                      onChange={(e) => setBenPassport(e.target.value)}
                      placeholder="رقم الجواز (اختياري)"
                      className="crm-input text-right"
                    />
                  </div>
                  <div className="crm-form-grid">
                    <input
                      type="date"
                      value={benExpiry}
                      onChange={(e) => setBenExpiry(e.target.value)}
                      title="تاريخ انتهاء الجواز"
                      className="crm-input"
                    />
                    <input
                      type="tel"
                      dir="ltr"
                      value={benPhone}
                      onChange={(e) => setBenPhone(e.target.value)}
                      placeholder="هاتف (اختياري)"
                      className="crm-input text-right"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingBen}
                    className="crm-btn crm-btn--primary crm-btn--sm"
                  >
                    {savingBen ? 'جاري الإضافة...' : 'حفظ المستفيد'}
                  </button>
                </form>
              )}

              {loadingSub ? (
                <p className="m-0 text-[13px] text-[var(--crm-muted)]">جاري تحميل البيانات...</p>
              ) : beneficiaries.length === 0 ? (
                <p className="m-0 text-[13.5px] text-[var(--crm-muted)]">
                  لم يُضف مستفيدون أو مرافقون لهذا العميل بعد.
                </p>
              ) : (
                <div className="space-y-2">
                  {beneficiaries.map((ben) => (
                    <div key={ben.id} className="crm-ben-row">
                      <div className="min-w-0">
                        <strong className="block text-[14px] text-[var(--crm-ink)]">
                          {ben.fullName}{' '}
                          <span className="font-normal text-[var(--crm-muted)]">
                            ({ben.relationshipAr})
                          </span>
                        </strong>
                        <span className="block text-[12.5px] text-[var(--crm-muted)]">
                          {ben.nationality}
                          {ben.passportNumber ? ` · جواز: ${ben.passportNumber}` : ''}
                          {ben.passportExpiryDate ? ` · ينتهي: ${ben.passportExpiryDate}` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteBeneficiary(ben)}
                        aria-label={`حذف المستفيد ${ben.fullName}`}
                        className="crm-icon-btn crm-icon-btn--danger"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Customer Orders */}
            <section className="crm-subpanel">
              <h3 className="m-0 mb-3 text-[15.5px] font-bold text-[var(--crm-ink)]">
                طلبات التأشيرات المرتبطة ({customerOrders.length})
              </h3>
              {customerOrders.length === 0 ? (
                <p className="m-0 text-[13.5px] text-[var(--crm-muted)]">
                  لا توجد طلبات لهذا العميل حتى الآن. اضغط «إنشاء طلب جديد لهذا العميل» بالأسفل.
                </p>
              ) : (
                <div className="space-y-2">
                  {customerOrders.map((ord) => (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => {
                        onSelectCustomer(null);
                        onOpenOrder(ord);
                      }}
                      className="crm-list-row"
                    >
                      <div className="min-w-0 text-right space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-[14px]" dir="ltr">{ord.orderCode}</strong>
                          <CrmOrderStatusBadge status={ord.status} />
                          <CrmPaymentBadge status={ord.paymentStatus} />
                        </div>
                        <p className="m-0 text-[12.5px] text-[var(--crm-muted)]">
                          {CRM_VISA_TYPE_LABELS[ord.visaType]} · {ord.applicantsCount} متقدم · {formatDateShortAr(ord.createdAtIso)}
                        </p>
                      </div>
                      <span className="text-[13px] font-bold text-[var(--crm-primary)] shrink-0" dir="ltr">
                        {formatMoneyEgp(ord.totalAmountEgp)} ج.م
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Customer Timeline */}
            {timeline.length > 0 && (
              <section className="crm-subpanel">
                <h3 className="m-0 mb-3 text-[15.5px] font-bold text-[var(--crm-ink)]">
                  آخر الإجراءات والمحادثات
                </h3>
                <div className="crm-timeline">
                  {timeline.slice(0, 8).map((entry) => (
                    <div key={entry.id} className="crm-timeline-item">
                      <span className="crm-timeline-dot" aria-hidden="true" />
                      <div className="min-w-0">
                        <strong className="block text-[13.5px] text-[var(--crm-ink)]">
                          {entry.titleAr}
                        </strong>
                        {entry.body && (
                          <p className="m-0 text-[13px] text-[var(--crm-muted)]">{entry.body}</p>
                        )}
                        <span className="block text-[12px] text-[var(--crm-muted)] mt-0.5">
                          {formatDateTimeAr(entry.createdAtIso)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </CrmDrawer>
    </div>
  );
}
