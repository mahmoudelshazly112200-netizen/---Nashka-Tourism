import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  MessageSquarePlus,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CrmDocument,
  CrmDocumentCategory,
  CrmDocumentVerification,
  CrmOrderStatus,
  CrmPayment,
  CrmTimelineChannel,
  CrmTimelineEntry,
  CrmVisaOrder,
  CrmWorkspaceSettings,
} from '../../../types/crm';
import {
  buildManualWhatsappUrl,
  CRM_ALL_STATUSES,
  CRM_BIOMETRICS_CENTERS,
  CRM_DOC_VERIFY_LABELS,
  CRM_DOCUMENT_CATEGORY_LABELS,
  CRM_ORDER_STATUS_META,
  CRM_PAYMENT_METHOD_LABELS,
  CRM_RESOOL_WORKSPACE_URL,
  CRM_TIMELINE_CATEGORY_LABELS,
  CRM_TIMELINE_CHANNEL_LABELS,
  CRM_VISA_TYPE_LABELS,
  CRM_WORKFLOW_STAGES,
  formatDateShortAr,
  formatDateTimeAr,
  formatMoneyEgp,
  prepareCrmFileUpload,
  renderWhatsappTemplateDraft,
} from '../../../utils/crmHelpers';
import {
  addCrmTimelineEntry,
  deleteCrmDocument,
  deleteCrmOrderById,
  fetchOrderDocuments,
  fetchOrderTimeline,
  updateCrmDocumentStatus,
  updateCrmOrderDetails,
  updateCrmOrderStatus,
  uploadCrmDocument,
} from '../../../services/crmService';
import { CrmDrawer, CrmOrderStatusBadge, CrmPaymentBadge } from './CrmUiPrimitives';

interface CrmOrderDetailDrawerProps {
  order: CrmVisaOrder | null;
  payments: CrmPayment[];
  settings: CrmWorkspaceSettings;
  isSuperAdmin: boolean;
  onClose: () => void;
  onRecordPayment: (order: CrmVisaOrder) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

type DetailTab = 'overview' | 'documents' | 'payments' | 'timeline';

export function CrmOrderDetailDrawer({
  order,
  payments,
  settings,
  isSuperAdmin,
  onClose,
  onRecordPayment,
  onNotify,
  onError,
}: CrmOrderDetailDrawerProps) {
  const [tab, setTab] = useState<DetailTab>('overview');
  const [documents, setDocuments] = useState<CrmDocument[]>([]);
  const [timeline, setTimeline] = useState<CrmTimelineEntry[]>([]);
  const [loadingSub, setLoadingSub] = useState(false);

  // Status update
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Biometrics & travel fields
  const [travelDate, setTravelDate] = useState('');
  const [bioDate, setBioDate] = useState('');
  const [bioCenter, setBioCenter] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);

  // Document upload
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [docCategory, setDocCategory] = useState<CrmDocumentCategory>('passport');
  const [docLabel, setDocLabel] = useState('');
  const [uploading, setUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<CrmDocument | null>(null);

  // Timeline composer
  const [tlFilter, setTlFilter] = useState<'all' | 'conversations' | 'actions'>('all');
  const [tlChannel, setTlChannel] = useState<CrmTimelineChannel>('whatsapp_manual');
  const [tlTitle, setTlTitle] = useState('');
  const [tlBody, setTlBody] = useState('');
  const [savingTl, setSavingTl] = useState(false);

  // WhatsApp draft preview (local draft only — zero external API call)
  const [selectedTemplateKey, setSelectedTemplateKey] = useState(
    settings.whatsappTemplates[0]?.key || ''
  );
  const [copiedDraft, setCopiedDraft] = useState(false);

  // Delete confirmation
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!order) return;
    setTab('overview');
    setStatusNote('');
    setTravelDate(order.expectedTravelDate || '');
    setBioDate(order.biometricsDate || '');
    setBioCenter(order.biometricsCenter || '');
    setOrderNotes(order.notes || '');
    setPreviewDoc(null);
    setConfirmDelete(false);
    setCopiedDraft(false);

    let mounted = true;
    setLoadingSub(true);
    void Promise.all([
      fetchOrderDocuments(order.id).catch(() => []),
      fetchOrderTimeline(order.id).catch(() => []),
    ]).then(([docs, tls]) => {
      if (!mounted) return;
      setDocuments(docs);
      setTimeline(tls);
      setLoadingSub(false);
    });
    return () => {
      mounted = false;
    };
  }, [order?.id]);

  const orderPayments = useMemo(
    () => (order ? payments.filter((p) => p.orderId === order.id) : []),
    [payments, order]
  );

  const filteredTimeline = useMemo(() => {
    return timeline.filter((entry) => {
      if (tlFilter === 'conversations') {
        return entry.category === 'conversation' || entry.category === 'whatsapp_draft';
      }
      if (tlFilter === 'actions') {
        return entry.category !== 'conversation' && entry.category !== 'whatsapp_draft';
      }
      return true;
    });
  }, [timeline, tlFilter]);

  if (!order) return null;

  const activeTemplate =
    settings.whatsappTemplates.find((t) => t.key === selectedTemplateKey) ||
    settings.whatsappTemplates[0];

  const draftMessage = activeTemplate
    ? renderWhatsappTemplateDraft(activeTemplate.bodyAr, {
        name: order.customerName,
        orderCode: order.orderCode,
        biometricsDate: order.biometricsDate || 'قريبًا',
        biometricsCenter: order.biometricsCenter || 'المركز المعتمد',
        amount: formatMoneyEgp(order.paidAmountEgp),
        remaining: formatMoneyEgp(order.remainingAmountEgp),
      })
    : '';

  const waHref = buildManualWhatsappUrl(order.customerPhone, draftMessage);

  const handleStatusChange = async (nextStatus: CrmOrderStatus) => {
    if (nextStatus === order.status) return;
    setUpdatingStatus(true);
    try {
      await updateCrmOrderStatus(order, nextStatus, statusNote);
      setStatusNote('');
      const refreshed = await fetchOrderTimeline(order.id).catch(() => timeline);
      setTimeline(refreshed);
      onNotify(`تم تحديث حالة الطلب إلى «${CRM_ORDER_STATUS_META[nextStatus].labelAr}».`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر تحديث الحالة.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDetails(true);
    try {
      await updateCrmOrderDetails(
        order,
        {
          expectedTravelDate: travelDate,
          biometricsDate: bioDate,
          biometricsCenter: bioCenter,
          notes: orderNotes,
        },
        bioDate
          ? `موعد البصمة: ${bioDate}${bioCenter ? ` (${bioCenter})` : ''}`
          : 'تم تحديث تفاصيل السفر والملاحظات.'
      );
      const refreshed = await fetchOrderTimeline(order.id).catch(() => timeline);
      setTimeline(refreshed);
      onNotify('تم حفظ تفاصيل الطلب وموعد البصمة.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر حفظ التفاصيل.');
    } finally {
      setSavingDetails(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setUploading(true);
    try {
      const prepared = await prepareCrmFileUpload(file);
      const uploaded = await uploadCrmDocument({
        customerId: order.customerId,
        orderId: order.id,
        category: docCategory,
        labelAr: docLabel.trim() || CRM_DOCUMENT_CATEGORY_LABELS[docCategory],
        fileName: file.name,
        mimeType: prepared.mimeType,
        fileSizeBytes: prepared.fileSizeBytes,
        dataUrl: prepared.dataUrl,
      });
      setDocuments((prev) => [uploaded, ...prev]);
      setDocLabel('');
      const refreshedTl = await fetchOrderTimeline(order.id).catch(() => timeline);
      setTimeline(refreshedTl);
      onNotify(`تم رفع المستند «${uploaded.labelAr}» بنجاح.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر رفع المستند.');
    } finally {
      setUploading(false);
    }
  };

  const handleVerifyDoc = async (docItem: CrmDocument, next: CrmDocumentVerification) => {
    try {
      await updateCrmDocumentStatus(docItem, next);
      setDocuments((prev) =>
        prev.map((d) => (d.id === docItem.id ? { ...d, verificationStatus: next } : d))
      );
      onNotify(`تم تحديث حالة المستند إلى «${CRM_DOC_VERIFY_LABELS[next]}».`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر تحديث حالة المستند.');
    }
  };

  const handleDeleteDoc = async (docItem: CrmDocument) => {
    try {
      await deleteCrmDocument(docItem);
      setDocuments((prev) => prev.filter((d) => d.id !== docItem.id));
      if (previewDoc?.id === docItem.id) setPreviewDoc(null);
      onNotify('تم حذف المستند.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر حذف المستند.');
    }
  };

  const handleAddTimeline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tlTitle.trim() && !tlBody.trim()) return;
    setSavingTl(true);
    try {
      const created = await addCrmTimelineEntry({
        customerId: order.customerId,
        orderId: order.id,
        category:
          tlChannel === 'whatsapp_future_hook'
            ? 'whatsapp_draft'
            : tlChannel === 'internal'
            ? 'system_note'
            : 'conversation',
        channel: tlChannel,
        titleAr: tlTitle.trim() || CRM_TIMELINE_CHANNEL_LABELS[tlChannel],
        body: tlBody.trim(),
      });
      setTimeline((prev) => [created, ...prev]);
      setTlTitle('');
      setTlBody('');
      onNotify('تمت إضافة الإجراء إلى السجل الزمني.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر إضافة الإجراء.');
    } finally {
      setSavingTl(false);
    }
  };

  const handleSaveWhatsappDraftToTimeline = async () => {
    if (!draftMessage) return;
    try {
      const entry = await addCrmTimelineEntry({
        customerId: order.customerId,
        orderId: order.id,
        category: 'whatsapp_draft',
        channel: 'whatsapp_future_hook',
        titleAr: `مسودة واتساب: ${activeTemplate?.labelAr || 'رسالة متابعة'}`,
        body: draftMessage,
      });
      setTimeline((prev) => [entry, ...prev]);
      onNotify('تم حفظ مسودة رسالة واتساب في السجل الزمني (دون إرسال آلي).');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر حفظ المسودة.');
    }
  };

  const handleCopyDraft = async () => {
    if (!draftMessage) return;
    try {
      await navigator.clipboard.writeText(draftMessage);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 1800);
    } catch {
      onError('تعذر النسخ التلقائي.');
    }
  };

  const handleDeleteOrder = async () => {
    try {
      await deleteCrmOrderById(order);
      onNotify(`تم حذف الطلب ${order.orderCode}.`);
      onClose();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر حذف الطلب.');
    }
  };

  const currentStageIdx = CRM_ORDER_STATUS_META[order.status].stepIndex;

  return (
    <CrmDrawer
      open={Boolean(order)}
      onClose={onClose}
      title={`${order.customerName} — ${order.orderCode}`}
      subtitle={`${CRM_VISA_TYPE_LABELS[order.visaType]} · ${order.applicantsCount} متقدم · ${order.customerPhone}`}
      wide
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRecordPayment(order)}
              className="crm-btn crm-btn--primary crm-btn--sm"
            >
              <CreditCard size={16} aria-hidden="true" />
              <span>تسجيل دفعة</span>
            </button>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="crm-btn crm-btn--secondary crm-btn--sm"
              >
                <MessageCircle size={16} aria-hidden="true" />
                <span>واتساب يدوي</span>
              </a>
            )}
          </div>
          {isSuperAdmin && !confirmDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="crm-btn crm-btn--danger-ghost crm-btn--sm"
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>حذف الطلب</span>
            </button>
          )}
          {confirmDelete && (
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-bold text-[#991B1B]">تأكيد الحذف؟</span>
              <button
                type="button"
                onClick={() => void handleDeleteOrder()}
                className="crm-btn crm-btn--danger crm-btn--sm"
              >
                نعم، حذف
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="crm-btn crm-btn--secondary crm-btn--sm"
              >
                تراجع
              </button>
            </div>
          )}
        </div>
      }
    >
      <div className="crm-stack-sm">
        {/* Top Status & Payment Strip */}
        <div className="flex flex-wrap items-center gap-2">
          <CrmOrderStatusBadge status={order.status} />
          <CrmPaymentBadge status={order.paymentStatus} />
          {order.priority === 'urgent' && <span className="crm-badge crm-badge--red">عاجل</span>}
          <span className="text-[13px] font-bold text-[var(--crm-primary)] ms-auto" dir="ltr">
            المدفوع {formatMoneyEgp(order.paidAmountEgp)} / {formatMoneyEgp(order.totalAmountEgp)} ج.م
          </span>
        </div>

        {/* Sub Tabs */}
        <div className="crm-subtabs" role="tablist">
          {(
            [
              { key: 'overview', label: 'المتابعة والموعد' },
              { key: 'documents', label: `المستندات (${documents.length})` },
              { key: 'payments', label: `المدفوعات (${orderPayments.length})` },
              { key: 'timeline', label: `السجل الزمني (${timeline.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={tab === t.key ? 'crm-subtab crm-subtab--active' : 'crm-subtab'}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW & WORKFLOW */}
        {tab === 'overview' && (
          <div className="crm-stack-sm">
            {/* Interactive Lifecycle Stepper */}
            <section className="crm-subpanel">
              <h3 className="m-0 mb-3 text-[15px] font-bold text-[var(--crm-ink)]">
                مسار حالة الطلب
              </h3>
              <div className="crm-stepper-grid">
                {CRM_WORKFLOW_STAGES.map((stage, idx) => {
                  const isActive = order.status === stage;
                  const isDone = currentStageIdx >= 0 && idx < currentStageIdx;
                  return (
                    <button
                      key={stage}
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => void handleStatusChange(stage)}
                      className={[
                        'crm-stage-btn',
                        isActive ? 'crm-stage-btn--active' : '',
                        isDone ? 'crm-stage-btn--done' : '',
                      ].join(' ')}
                    >
                      <span className="crm-stage-num">
                        {isDone ? <Check size={14} aria-hidden="true" /> : idx + 1}
                      </span>
                      <span>{CRM_ORDER_STATUS_META[stage].shortAr}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-[var(--crm-border)]">
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="سبب أو ملاحظة تغيير الحالة (اختياري)..."
                  className="crm-input flex-1 min-w-[180px]"
                />
                <button
                  type="button"
                  disabled={updatingStatus || order.status === 'postponed'}
                  onClick={() => void handleStatusChange('postponed')}
                  className="crm-btn crm-btn--secondary crm-btn--sm"
                >
                  تأجيل
                </button>
                <button
                  type="button"
                  disabled={updatingStatus || order.status === 'rejected'}
                  onClick={() => void handleStatusChange('rejected')}
                  className="crm-btn crm-btn--danger-ghost crm-btn--sm"
                >
                  رفض / إغلاق
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CRM_ALL_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => void handleStatusChange(st)}
                    className={order.status === st ? 'crm-chip crm-chip--active' : 'crm-chip'}
                  >
                    {CRM_ORDER_STATUS_META[st].shortAr}
                  </button>
                ))}
              </div>
            </section>

            {/* Beneficiaries */}
            {order.beneficiaryNames.length > 0 && (
              <section className="crm-subpanel">
                <h3 className="m-0 mb-2 text-[15px] font-bold text-[var(--crm-ink)]">
                  المستفيدون / المرافقون ({order.beneficiaryNames.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {order.beneficiaryNames.map((n, i) => (
                    <span key={i} className="crm-chip crm-chip--active">
                      {n}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Travel & Biometrics Form */}
            <form onSubmit={handleSaveDetails} className="crm-subpanel space-y-3">
              <h3 className="m-0 text-[15px] font-bold text-[var(--crm-ink)] flex items-center gap-2">
                <CalendarClock size={18} className="text-[var(--crm-primary)]" aria-hidden="true" />
                <span>السفر وموعد البصمة والملاحظات</span>
              </h3>
              <div className="crm-form-grid">
                <label className="crm-field">
                  <span>تاريخ السفر المتوقع</span>
                  <input
                    type="date"
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="crm-input"
                  />
                </label>
                <label className="crm-field">
                  <span>موعد البصمة</span>
                  <input
                    type="date"
                    value={bioDate}
                    onChange={(e) => setBioDate(e.target.value)}
                    className="crm-input"
                  />
                </label>
              </div>
              <label className="crm-field">
                <span>مركز البصمة</span>
                <select
                  value={bioCenter}
                  onChange={(e) => setBioCenter(e.target.value)}
                  className="crm-input"
                >
                  <option value="">غير محدد</option>
                  {CRM_BIOMETRICS_CENTERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="crm-field">
                <span>ملاحظات تشغيلية</span>
                <textarea
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="crm-textarea"
                />
              </label>
              <button type="submit" disabled={savingDetails} className="crm-btn crm-btn--primary crm-btn--sm">
                {savingDetails ? 'جاري الحفظ...' : 'حفظ التفاصيل'}
              </button>
            </form>

            {/* WhatsApp-Ready Notification Draft Composer (No external integration assumed) */}
            <section className="crm-subpanel crm-wa-draft-box">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="m-0 text-[15px] font-bold text-[var(--crm-ink)] flex items-center gap-2">
                  <MessageCircle size={18} className="text-[var(--crm-primary)]" aria-hidden="true" />
                  <span>مسودة إشعار واتساب (جاهز للربط لاحقًا)</span>
                </h3>
                <span className="crm-badge crm-badge--slate">يدوي · لا يوجد إرسال آلي حاليًا</span>
              </div>
              <select
                value={selectedTemplateKey}
                onChange={(e) => setSelectedTemplateKey(e.target.value)}
                className="crm-input mb-2"
              >
                {settings.whatsappTemplates.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.labelAr}
                  </option>
                ))}
              </select>
              <p className="crm-draft-preview m-0">{draftMessage}</p>
              <div className="flex flex-wrap gap-2 mt-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyDraft()}
                  className="crm-btn crm-btn--secondary crm-btn--sm"
                >
                  <Copy size={15} aria-hidden="true" />
                  <span>{copiedDraft ? 'تم النسخ' : 'نسخ النص'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveWhatsappDraftToTimeline()}
                  className="crm-btn crm-btn--secondary crm-btn--sm"
                >
                  <Send size={15} aria-hidden="true" />
                  <span>تسجيل المسودة في السجل</span>
                </button>
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="crm-btn crm-btn--primary crm-btn--sm"
                  >
                    <MessageCircle size={15} aria-hidden="true" />
                    <span>فتح في واتساب يدويًا</span>
                  </a>
                )}
                <a
                  href={CRM_RESOOL_WORKSPACE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="crm-btn crm-btn--secondary crm-btn--sm"
                >
                  <ExternalLink size={15} aria-hidden="true" />
                  <span>فتح Resool</span>
                </a>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: DOCUMENTS UPLOAD (IMAGES & PDF) */}
        {tab === 'documents' && (
          <div className="crm-stack-sm">
            <section className="crm-subpanel space-y-3">
              <h3 className="m-0 text-[15px] font-bold text-[var(--crm-ink)]">
                رفع مستند أو صورة أو ملف PDF
              </h3>
              <div className="crm-form-grid">
                <select
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value as CrmDocumentCategory)}
                  className="crm-input"
                >
                  {(Object.keys(CRM_DOCUMENT_CATEGORY_LABELS) as CrmDocumentCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {CRM_DOCUMENT_CATEGORY_LABELS[k]}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={docLabel}
                  onChange={(e) => setDocLabel(e.target.value)}
                  placeholder="وصف المستند (اختياري)"
                  className="crm-input"
                />
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => void handleFileUpload(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="crm-upload-zone"
              >
                <Upload size={22} className="text-[var(--crm-primary)]" aria-hidden="true" />
                <strong>{uploading ? 'جاري ضغط ورفع الملف...' : 'اختر صورة (JPG/PNG/WEBP) أو ملف PDF'}</strong>
                <span className="text-[12.5px] text-[var(--crm-muted)]">
                  يتم ضغط الصور تلقائيًا • ملفات PDF حتى 540 كيلوبايت
                </span>
              </button>
            </section>

            {previewDoc && (
              <section className="crm-subpanel space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[14.5px]">{previewDoc.labelAr}</strong>
                  <div className="flex items-center gap-2">
                    <a
                      href={previewDoc.dataUrl}
                      download={previewDoc.fileName}
                      className="crm-btn crm-btn--secondary crm-btn--sm"
                    >
                      <Download size={14} aria-hidden="true" />
                      <span>تنزيل</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(null)}
                      className="crm-btn crm-btn--secondary crm-btn--sm"
                    >
                      إغلاق المعاينة
                    </button>
                  </div>
                </div>
                {previewDoc.mimeType === 'application/pdf' ? (
                  <iframe
                    src={previewDoc.dataUrl}
                    title={previewDoc.labelAr}
                    className="w-full h-[420px] rounded-lg border border-[var(--crm-border)] bg-white"
                  />
                ) : (
                  <img
                    src={previewDoc.dataUrl}
                    alt={previewDoc.labelAr}
                    className="max-h-[420px] w-auto mx-auto rounded-lg border border-[var(--crm-border)]"
                  />
                )}
              </section>
            )}

            {loadingSub ? (
              <p className="m-0 text-[13px] text-[var(--crm-muted)]">جاري تحميل المستندات...</p>
            ) : documents.length === 0 ? (
              <p className="m-0 text-[13.5px] text-[var(--crm-muted)]">
                لم تُرفع مستندات لهذا الطلب بعد.
              </p>
            ) : (
              <div className="space-y-2.5">
                {documents.map((d) => (
                  <article key={d.id} className="crm-doc-row">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="crm-doc-ico" aria-hidden="true">
                        {d.mimeType === 'application/pdf' ? (
                          <FileText size={20} />
                        ) : (
                          <ImageIcon size={20} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <strong className="block text-[14.5px] text-[var(--crm-ink)] truncate">
                          {d.labelAr}
                        </strong>
                        <span className="block text-[12.5px] text-[var(--crm-muted)] truncate">
                          {d.fileName} · {Math.round(d.fileSizeBytes / 1024)} ك.ب · {CRM_DOC_VERIFY_LABELS[d.verificationStatus]}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(d)}
                        className="crm-btn crm-btn--secondary crm-btn--sm"
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>معاينة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleVerifyDoc(d, 'approved')}
                        className={d.verificationStatus === 'approved' ? 'crm-chip crm-chip--active' : 'crm-chip'}
                      >
                        <CheckCircle2 size={13} aria-hidden="true" /> اعتماد
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleVerifyDoc(d, 'needs_replacement')}
                        className="crm-chip"
                      >
                        استبدال
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteDoc(d)}
                        aria-label={`حذف ${d.labelAr}`}
                        className="crm-icon-btn crm-icon-btn--danger"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PAYMENTS */}
        {tab === 'payments' && (
          <div className="crm-stack-sm">
            <div className="crm-detail-stats">
              <div>
                <span>إجمالي الطلب</span>
                <strong dir="ltr">{formatMoneyEgp(order.totalAmountEgp)} ج.م</strong>
              </div>
              <div>
                <span>المدفوع</span>
                <strong className="text-[#065F46]" dir="ltr">
                  {formatMoneyEgp(order.paidAmountEgp)} ج.م
                </strong>
              </div>
              <div>
                <span>المتبقي</span>
                <strong className="text-[#991B1B]" dir="ltr">
                  {formatMoneyEgp(order.remainingAmountEgp)} ج.م
                </strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onRecordPayment(order)}
              className="crm-btn crm-btn--primary crm-btn--sm w-full sm:w-auto"
            >
              <CreditCard size={16} aria-hidden="true" />
              <span>تسجيل دفعة جديدة</span>
            </button>

            {orderPayments.length === 0 ? (
              <p className="m-0 text-[13.5px] text-[var(--crm-muted)]">
                لم تُسجل أي دفعات على هذا الطلب حتى الآن.
              </p>
            ) : (
              <div className="space-y-2">
                {orderPayments.map((pay) => (
                  <div key={pay.id} className="crm-ben-row">
                    <div>
                      <strong className="block text-[15px] text-[#065F46]" dir="ltr">
                        +{formatMoneyEgp(pay.amountEgp)} ج.م
                      </strong>
                      <span className="block text-[12.5px] text-[var(--crm-muted)]">
                        {CRM_PAYMENT_METHOD_LABELS[pay.method]} · {formatDateShortAr(pay.paymentDate)}
                        {pay.reference ? ` · مرجع: ${pay.reference}` : ''}
                      </span>
                      {pay.notes && (
                        <span className="block text-[12.5px] text-[var(--crm-ink)] mt-0.5">
                          {pay.notes}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CHRONOLOGICAL TIMELINE */}
        {tab === 'timeline' && (
          <div className="crm-stack-sm">
            <form onSubmit={handleAddTimeline} className="crm-subpanel space-y-2.5">
              <h3 className="m-0 text-[15px] font-bold text-[var(--crm-ink)] flex items-center gap-2">
                <MessageSquarePlus size={18} className="text-[var(--crm-primary)]" aria-hidden="true" />
                <span>تسجيل محادثة أو إجراء جديد</span>
              </h3>
              <div className="crm-form-grid">
                <select
                  value={tlChannel}
                  onChange={(e) => setTlChannel(e.target.value as CrmTimelineChannel)}
                  className="crm-input"
                >
                  {(Object.keys(CRM_TIMELINE_CHANNEL_LABELS) as CrmTimelineChannel[]).map((ch) => (
                    <option key={ch} value={ch}>
                      {CRM_TIMELINE_CHANNEL_LABELS[ch]}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={tlTitle}
                  onChange={(e) => setTlTitle(e.target.value)}
                  placeholder="عنوان مختصر (مثال: تواصل لتأكيد البصمة)"
                  className="crm-input"
                />
              </div>
              <textarea
                rows={2}
                value={tlBody}
                onChange={(e) => setTlBody(e.target.value)}
                placeholder="ملخص المحادثة أو الإجراء..."
                className="crm-textarea"
              />
              <button type="submit" disabled={savingTl} className="crm-btn crm-btn--primary crm-btn--sm">
                {savingTl ? 'جاري التسجيل...' : 'إضافة للسجل الزمني'}
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: 'all', label: 'الكل' },
                  { key: 'conversations', label: 'المحادثات' },
                  { key: 'actions', label: 'الإجراءات والدفعات' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setTlFilter(f.key)}
                  className={tlFilter === f.key ? 'crm-chip crm-chip--active' : 'crm-chip'}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredTimeline.length === 0 ? (
              <p className="m-0 text-[13.5px] text-[var(--crm-muted)]">لا توجد أحداث مسجلة بعد.</p>
            ) : (
              <div className="crm-timeline">
                {filteredTimeline.map((entry) => (
                  <div key={entry.id} className="crm-timeline-item">
                    <span className="crm-timeline-dot" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-[14px] text-[var(--crm-ink)]">{entry.titleAr}</strong>
                        <span className="crm-badge crm-badge--slate">
                          {CRM_TIMELINE_CATEGORY_LABELS[entry.category]}
                        </span>
                      </div>
                      {entry.body && (
                        <p className="m-0 mt-1 text-[13.5px] text-[var(--crm-muted)] leading-relaxed">
                          {entry.body}
                        </p>
                      )}
                      <span className="block text-[12px] text-[var(--crm-muted)] mt-1">
                        {formatDateTimeAr(entry.createdAtIso)} · {CRM_TIMELINE_CHANNEL_LABELS[entry.channel]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </CrmDrawer>
  );
}
