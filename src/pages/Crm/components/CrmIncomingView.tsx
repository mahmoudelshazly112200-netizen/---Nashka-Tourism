import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Inbox,
  MessageCircle,
  Search,
  UserPlus,
} from 'lucide-react';
import { AdminApplicationRecord } from '../../../types/admin';
import { CrmCustomer, CrmVisaOrder } from '../../../types/crm';
import {
  buildManualWhatsappUrl,
  CRM_VISA_TYPE_LABELS,
  detectDuplicateCustomer,
  formatDateShortAr,
  formatMoneyEgp,
} from '../../../utils/crmHelpers';
import { createCrmCustomer, createCrmOrder } from '../../../services/crmService';
import { CrmEmptyState, CrmOrderStatusBadge } from './CrmUiPrimitives';

interface CrmIncomingViewProps {
  websiteApplications: AdminApplicationRecord[];
  customers: CrmCustomer[];
  orders: CrmVisaOrder[];
  onOpenOrder: (order: CrmVisaOrder) => void;
  onConverted: (message: string, order: CrmVisaOrder) => void;
  onError: (msg: string) => void;
}

export function CrmIncomingView({
  websiteApplications,
  customers,
  orders,
  onOpenOrder,
  onConverted,
  onError,
}: CrmIncomingViewProps) {
  const [search, setSearch] = useState('');
  const [convertingId, setConvertingId] = useState<string | null>(null);

  const linkedAppIds = useMemo(
    () => new Set(orders.map((o) => o.linkedApplicationId).filter(Boolean)),
    [orders]
  );

  const pendingWebApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return websiteApplications.filter((app) => {
      if (app.softDelete || linkedAppIds.has(app.id)) return false;
      if (!q) return true;
      return (
        app.fullName.toLowerCase().includes(q) ||
        app.phoneNumber.includes(q) ||
        app.referenceId.toLowerCase().includes(q)
      );
    });
  }, [websiteApplications, linkedAppIds, search]);

  const receivedCrmOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (o.status !== 'received') return false;
      if (!q) return true;
      return (
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.orderCode.toLowerCase().includes(q)
      );
    });
  }, [orders, search]);

  const handleAcceptWebsiteApp = async (app: AdminApplicationRecord) => {
    setConvertingId(app.id);
    try {
      const dup = detectDuplicateCustomer(customers, app.fullName, app.phoneNumber);
      let targetCustomer = dup.exactMatch;
      if (!targetCustomer) {
        targetCustomer = await createCrmCustomer({
          fullName: app.fullName,
          phoneNumber: app.phoneNumber,
          nationality: app.nationality || 'مصري',
          profession: app.currentProfession || '',
          notes: app.explanatoryNotes || '',
        });
      }
      const order = await createCrmOrder({
        customer: targetCustomer,
        linkedApplicationId: app.id,
        orderCodeOverride: app.referenceId,
        beneficiaryIds: [],
        beneficiaryNames: [],
        applicantsCount: app.applicantsCount || 1,
        visaType: 'tourist_standard',
        status: 'received',
        priority: 'normal',
        expectedTravelDate: app.expectedTravelDate || '',
        totalAmountEgp: app.totalAmountEgp || (app.applicantsCount || 1) * 7900,
        notes: app.explanatoryNotes || '',
      });
      onConverted(
        dup.exactMatch
          ? `تم ربط الطلب ${order.orderCode} بالعميل الموجود «${targetCustomer.fullName}» دون تكرار.`
          : `تم استلام الطلب ${order.orderCode} وإنشاء ملف العميل «${targetCustomer.fullName}».`,
        order
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر تحويل الطلب الوارد.');
    } finally {
      setConvertingId(null);
    }
  };

  return (
    <div className="crm-stack">
      <div className="crm-page-head">
        <div>
          <h1 className="crm-h1 m-0">الطلبات الواردة</h1>
          <p className="crm-lead m-0">
            مراجعة طلبات الموقع الجديدة واستقبالها في النظام دون تكرار العملاء، مع متابعة الطلبات المستلمة حديثًا.
          </p>
        </div>
        <div className="crm-search-wrap">
          <Search size={17} className="crm-search-icon" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو الهاتف أو رقم الطلب..."
            className="crm-search-input"
          />
        </div>
      </div>

      {/* Section 1: Real incoming submissions from /apply */}
      <section className="crm-card">
        <header className="crm-card-head">
          <div>
            <h2 className="crm-h2 m-0">طلبات جديدة من الموقع ({pendingWebApps.length})</h2>
            <p className="crm-card-sub m-0">
              اضغط «قبول وإضافة للتشغيل» لإنشاء ملف العميل (أو ربطه بملف موجود) وبدء المتابعة.
            </p>
          </div>
        </header>

        {pendingWebApps.length === 0 ? (
          <CrmEmptyState
            icon={Inbox}
            title="لا توجد طلبات جديدة من الموقع"
            description="كل الطلبات الواردة من صفحة التقديم تمت إضافتها إلى سجل طلبات التأشيرات بالفعل."
          />
        ) : (
          <div className="crm-incoming-grid">
            {pendingWebApps.map((app) => {
              const dup = detectDuplicateCustomer(customers, app.fullName, app.phoneNumber);
              const waHref = buildManualWhatsappUrl(
                app.phoneNumber,
                `مرحبًا ${app.fullName}، معك فريق نشكا للسياحة بخصوص طلب التأشيرة رقم ${app.referenceId}.`
              );
              return (
                <article key={app.id} className="crm-incoming-card">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="m-0 text-[16px] font-bold text-[var(--crm-ink)] truncate">
                        {app.fullName}
                      </h3>
                      <p className="m-0 text-[13px] text-[var(--crm-muted)]" dir="ltr">
                        {app.phoneNumber}
                      </p>
                    </div>
                    <span className="crm-badge crm-badge--sky" dir="ltr">
                      {app.referenceId}
                    </span>
                  </div>

                  <div className="crm-meta-row">
                    <span>{app.nationality}</span>
                    <span>•</span>
                    <span>{app.applicantsCount} متقدم</span>
                    <span>•</span>
                    <span dir="ltr">{formatMoneyEgp(app.totalAmountEgp)} ج.م</span>
                  </div>

                  {dup.exactMatch && (
                    <div className="crm-inline-note">
                      <CheckCircle2 size={15} aria-hidden="true" />
                      <span>عميل مسجل مسبقًا — سيتم الربط تلقائيًا دون تكرار.</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <button
                      type="button"
                      disabled={convertingId === app.id}
                      onClick={() => void handleAcceptWebsiteApp(app)}
                      className="crm-btn crm-btn--primary crm-btn--sm flex-1"
                    >
                      <UserPlus size={16} aria-hidden="true" />
                      <span>
                        {convertingId === app.id
                          ? 'جاري الاستلام...'
                          : dup.exactMatch
                          ? 'ربط بالعميل وفتح الطلب'
                          : 'قبول وإضافة للتشغيل'}
                      </span>
                    </button>
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="crm-btn crm-btn--secondary crm-btn--sm"
                      >
                        <MessageCircle size={16} aria-hidden="true" />
                        <span>واتساب</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: CRM Orders at status 'received' */}
      <section className="crm-card">
        <header className="crm-card-head">
          <div>
            <h2 className="crm-h2 m-0">طلبات مستلمة بانتظار بدء المراجعة ({receivedCrmOrders.length})</h2>
            <p className="crm-card-sub m-0">اضغط على أي طلب لبدء المراجعة ورفع المستندات أو تحديث الحالة.</p>
          </div>
        </header>
        {receivedCrmOrders.length === 0 ? (
          <p className="m-0 text-[14px] text-[var(--crm-muted)]">
            لا توجد طلبات متوقفة في مرحلة الاستلام حاليًا.
          </p>
        ) : (
          <div className="crm-list-rows">
            {receivedCrmOrders.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => onOpenOrder(order)}
                className="crm-list-row"
              >
                <div className="min-w-0 text-right space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-[15px] text-[var(--crm-ink)]">{order.customerName}</strong>
                    <CrmOrderStatusBadge status={order.status} />
                  </div>
                  <p className="m-0 text-[13px] text-[var(--crm-muted)]">
                    <bdi dir="ltr">{order.orderCode}</bdi> · {CRM_VISA_TYPE_LABELS[order.visaType]} · تاريخ الإضافة: <bdi dir="ltr">{formatDateShortAr(order.createdAtIso)}</bdi>
                  </p>
                </div>
                <span className="crm-inline-link shrink-0">
                  <span>فتح الطلب</span>
                  <ArrowLeft size={16} aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
