import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, UserCheck, Users } from 'lucide-react';
import {
  CrmBeneficiary,
  CrmCustomer,
  CrmOrderPriority,
  CrmOrderStatus,
  CrmPaymentMethod,
  CrmVisaOrder,
  CrmVisaType,
} from '../../../types/crm';
import {
  CRM_ALL_STATUSES,
  CRM_BIOMETRICS_CENTERS,
  CRM_DEFAULT_VISA_PRICES,
  CRM_ORDER_STATUS_META,
  CRM_PAYMENT_METHOD_LABELS,
  CRM_VISA_TYPE_LABELS,
  detectDuplicateCustomer,
  formatMoneyEgp,
  isValidCrmPhone,
} from '../../../utils/crmHelpers';
import {
  createCrmCustomer,
  createCrmOrder,
  fetchCustomerBeneficiaries,
  recordCrmPayment,
} from '../../../services/crmService';
import { CrmModal } from './CrmUiPrimitives';

interface CustomerFormModalProps {
  open: boolean;
  onClose: () => void;
  existingCustomers: CrmCustomer[];
  onCreated: (customer: CrmCustomer) => void;
  onOpenExistingCustomer: (customer: CrmCustomer) => void;
  prefill?: { fullName?: string; phoneNumber?: string; nationality?: string; profession?: string };
}

export function CustomerFormModal({
  open,
  onClose,
  existingCustomers,
  onCreated,
  onOpenExistingCustomer,
  prefill,
}: CustomerFormModalProps) {
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [nationality, setNationality] = useState('مصري');
  const [profession, setProfession] = useState('');
  const [passportNumber, setPassportNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [allowSharedPhone, setAllowSharedPhone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setFullName(prefill?.fullName || '');
    setPhoneNumber(prefill?.phoneNumber || '');
    setEmail('');
    setNationality(prefill?.nationality || 'مصري');
    setProfession(prefill?.profession || '');
    setPassportNumber('');
    setNotes('');
    setAllowSharedPhone(false);
    setError('');
  }, [open, prefill]);

  const dupResult = useMemo(
    () => detectDuplicateCustomer(existingCustomers, fullName, phoneNumber),
    [existingCustomers, fullName, phoneNumber]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('يرجى إدخال اسم العميل كاملًا.');
      return;
    }
    if (!isValidCrmPhone(phoneNumber)) {
      setError('يرجى إدخال رقم هاتف صحيح (9 أرقام على الأقل).');
      return;
    }
    if (dupResult.exactMatch) {
      setError('هذا العميل مسجل بالفعل بنفس الاسم ورقم الهاتف. افتح ملفه لإضافة طلب جديد.');
      return;
    }
    if (dupResult.sharedPhoneMatches.length > 0 && !allowSharedPhone) {
      setError('يوجد عميل آخر بنفس رقم الهاتف. فعّل خيار التأكيد إذا كان هذا سجلًا عائليًا أو مختلفًا.');
      return;
    }

    setSaving(true);
    try {
      const created = await createCrmCustomer({
        fullName,
        phoneNumber,
        email,
        nationality,
        profession,
        passportNumber,
        notes,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ العميل.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CrmModal
      open={open}
      onClose={onClose}
      title="إضافة عميل جديد"
      subtitle="يتم فحص التكرار تلقائيًا بالاسم ورقم الهاتف قبل الحفظ"
    >
      <form onSubmit={handleSubmit} className="crm-form">
        <div className="crm-form-grid">
          <label className="crm-field">
            <span>الاسم الكامل *</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثال: أحمد محمد علي"
              className="crm-input"
            />
          </label>
          <label className="crm-field">
            <span>رقم الهاتف / واتساب *</span>
            <input
              type="tel"
              required
              dir="ltr"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="01012345678"
              className="crm-input text-right"
            />
          </label>
        </div>

        {/* Duplicate Prevention Alerts */}
        {dupResult.exactMatch && (
          <div className="crm-alert crm-alert--danger" role="alert">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-2 flex-1 min-w-0">
              <p className="m-0 font-bold">تم منع التكرار: العميل مسجل بالفعل</p>
              <p className="m-0 text-[13px]">
                «{dupResult.exactMatch.fullName}» — <bdi dir="ltr">{dupResult.exactMatch.phoneNumber}</bdi> ({dupResult.exactMatch.ordersCount} طلبات).
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenExistingCustomer(dupResult.exactMatch!);
                }}
                className="crm-btn crm-btn--secondary crm-btn--sm"
              >
                <UserCheck size={16} aria-hidden="true" />
                <span>فتح ملف العميل الموجود</span>
              </button>
            </div>
          </div>
        )}

        {!dupResult.exactMatch && dupResult.sharedPhoneMatches.length > 0 && (
          <div className="crm-alert crm-alert--warning" role="status">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-2 flex-1 min-w-0">
              <p className="m-0 font-bold">تنبيه: رقم الهاتف مرتبط بعميل آخر</p>
              <p className="m-0 text-[13px]">
                الأسماء المسجلة بنفس الرقم: {dupResult.sharedPhoneMatches.map((c) => c.fullName).join('، ')}
              </p>
              <label className="flex items-center gap-2 text-[13px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowSharedPhone}
                  onChange={(e) => setAllowSharedPhone(e.target.checked)}
                />
                <span>تأكيد أنه عميل مختلف (مثل أحد أفراد العائلة)</span>
              </label>
            </div>
          </div>
        )}

        {!dupResult.exactMatch && dupResult.similarNameMatches.length > 0 && (
          <div className="crm-alert crm-alert--info" role="status">
            <Users size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-[13px]">
              <strong>ملاحظة:</strong> يوجد عميل بنفس الاسم برقم مختلف ({dupResult.similarNameMatches.map((c) => c.phoneNumber).join('، ')}).
            </div>
          </div>
        )}

        <div className="crm-form-grid">
          <label className="crm-field">
            <span>الجنسية *</span>
            <input
              type="text"
              required
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              className="crm-input"
            />
          </label>
          <label className="crm-field">
            <span>المهنة</span>
            <input
              type="text"
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              placeholder="مثال: مهندس / طبيب"
              className="crm-input"
            />
          </label>
        </div>

        <div className="crm-form-grid">
          <label className="crm-field">
            <span>رقم جواز السفر (اختياري)</span>
            <input
              type="text"
              dir="ltr"
              value={passportNumber}
              onChange={(e) => setPassportNumber(e.target.value)}
              placeholder="A12345678"
              className="crm-input text-right"
            />
          </label>
          <label className="crm-field">
            <span>البريد الإلكتروني (اختياري)</span>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="client@example.com"
              className="crm-input text-right"
            />
          </label>
        </div>

        <label className="crm-field">
          <span>ملاحظات داخلية</span>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="أي تفاصيل مهمة للتواصل أو تاريخ السفر..."
            className="crm-textarea"
          />
        </label>

        {error && <p className="crm-form-error m-0">{error}</p>}

        <div className="crm-form-actions">
          <button type="button" onClick={onClose} className="crm-btn crm-btn--secondary">
            إلغاء
          </button>
          <button
            type="submit"
            disabled={saving || Boolean(dupResult.exactMatch)}
            className="crm-btn crm-btn--primary"
          >
            <Plus size={18} aria-hidden="true" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ العميل'}</span>
          </button>
        </div>
      </form>
    </CrmModal>
  );
}

interface OrderFormModalProps {
  open: boolean;
  onClose: () => void;
  customers: CrmCustomer[];
  defaultCustomer?: CrmCustomer | null;
  defaultPrices?: Record<CrmVisaType, number>;
  onCreated: (order: CrmVisaOrder) => void;
  onRequestNewCustomer: () => void;
}

export function OrderFormModal({
  open,
  onClose,
  customers,
  defaultCustomer,
  defaultPrices = CRM_DEFAULT_VISA_PRICES,
  onCreated,
  onRequestNewCustomer,
}: OrderFormModalProps) {
  const [customerId, setCustomerId] = useState('');
  const [beneficiaries, setBeneficiaries] = useState<CrmBeneficiary[]>([]);
  const [selectedBeneficiaryIds, setSelectedBeneficiaryIds] = useState<string[]>([]);
  const [visaType, setVisaType] = useState<CrmVisaType>('tourist_standard');
  const [applicantsCount, setApplicantsCount] = useState(1);
  const [status, setStatus] = useState<CrmOrderStatus>('received');
  const [priority, setPriority] = useState<CrmOrderPriority>('normal');
  const [expectedTravelDate, setExpectedTravelDate] = useState('');
  const [biometricsDate, setBiometricsDate] = useState('');
  const [biometricsCenter, setBiometricsCenter] = useState('');
  const [totalAmountEgp, setTotalAmountEgp] = useState(7900);
  const [initialPaidEgp, setInitialPaidEgp] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<CrmPaymentMethod>('instapay');
  const [paymentRef, setPaymentRef] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const initCust = defaultCustomer?.id || customers[0]?.id || '';
    setCustomerId(initCust);
    setSelectedBeneficiaryIds([]);
    setVisaType('tourist_standard');
    setApplicantsCount(1);
    setStatus('received');
    setPriority('normal');
    setExpectedTravelDate('');
    setBiometricsDate('');
    setBiometricsCenter('');
    setTotalAmountEgp(defaultPrices.tourist_standard || 7900);
    setInitialPaidEgp(0);
    setPaymentMethod('instapay');
    setPaymentRef('');
    setNotes('');
    setError('');
  }, [open, defaultCustomer, customers, defaultPrices]);

  useEffect(() => {
    if (!open || !customerId) {
      setBeneficiaries([]);
      return;
    }
    let active = true;
    void fetchCustomerBeneficiaries(customerId)
      .then((rows) => {
        if (active) setBeneficiaries(rows);
      })
      .catch(() => {
        if (active) setBeneficiaries([]);
      });
    return () => {
      active = false;
    };
  }, [open, customerId]);

  const selectedCustomer = customers.find((c) => c.id === customerId) || null;
  const remaining = Math.max(0, totalAmountEgp - Math.min(totalAmountEgp, initialPaidEgp));

  const toggleBeneficiary = (id: string) => {
    setSelectedBeneficiaryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applySuggestedPrice = (nextType: CrmVisaType, nextCount: number) => {
    const unit = defaultPrices[nextType] || 7900;
    setTotalAmountEgp(unit * Math.max(1, nextCount));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedCustomer) {
      setError('يرجى اختيار عميل أولًا أو إضافة عميل جديد.');
      return;
    }
    if (totalAmountEgp < 0) {
      setError('قيمة الطلب غير صحيحة.');
      return;
    }
    setSaving(true);
    try {
      const pickedNames = beneficiaries
        .filter((b) => selectedBeneficiaryIds.includes(b.id))
        .map((b) => b.fullName);
      const created = await createCrmOrder({
        customer: selectedCustomer,
        beneficiaryIds: selectedBeneficiaryIds,
        beneficiaryNames: pickedNames,
        applicantsCount,
        visaType,
        status,
        priority,
        expectedTravelDate,
        biometricsDate,
        biometricsCenter,
        totalAmountEgp,
        initialPaidEgp,
        initialPaymentMethod: paymentMethod,
        initialPaymentRef: paymentRef,
        notes,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء طلب التأشيرة.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CrmModal
      open={open}
      onClose={onClose}
      title="إنشاء طلب تأشيرة جديد"
      subtitle="يمكن إنشاء أكثر من طلب لنفس العميل وربط المستفيدين والمبلغ المدفوع"
    >
      <form onSubmit={handleSubmit} className="crm-form">
        <div className="crm-field">
          <div className="flex items-center justify-between gap-2">
            <span>العميل *</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestNewCustomer();
              }}
              className="crm-inline-link"
            >
              + إضافة عميل جديد
            </button>
          </div>
          <select
            required
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              setSelectedBeneficiaryIds([]);
            }}
            className="crm-input"
          >
            {customers.length === 0 ? (
              <option value="">لا يوجد عملاء مسجلون بعد</option>
            ) : (
              customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} — {c.phoneNumber}
                </option>
              ))
            )}
          </select>
        </div>

        {beneficiaries.length > 0 && (
          <div className="crm-field">
            <span>المستفيدون المسجلون لدى العميل (اختياري)</span>
            <div className="flex flex-wrap gap-2">
              {beneficiaries.map((b) => {
                const active = selectedBeneficiaryIds.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => toggleBeneficiary(b.id)}
                    className={active ? 'crm-chip crm-chip--active' : 'crm-chip'}
                  >
                    {b.fullName} ({b.relationshipAr})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="crm-form-grid">
          <label className="crm-field">
            <span>نوع التأشيرة *</span>
            <select
              value={visaType}
              onChange={(e) => {
                const nextType = e.target.value as CrmVisaType;
                setVisaType(nextType);
                applySuggestedPrice(nextType, applicantsCount);
              }}
              className="crm-input"
            >
              {(Object.keys(CRM_VISA_TYPE_LABELS) as CrmVisaType[]).map((key) => (
                <option key={key} value={key}>
                  {CRM_VISA_TYPE_LABELS[key]}
                </option>
              ))}
            </select>
          </label>
          <label className="crm-field">
            <span>عدد المتقدمين</span>
            <input
              type="number"
              min={1}
              max={20}
              value={applicantsCount}
              onChange={(e) => {
                const val = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                setApplicantsCount(val);
                applySuggestedPrice(visaType, val);
              }}
              className="crm-input"
            />
          </label>
        </div>

        <div className="crm-form-grid">
          <label className="crm-field">
            <span>الحالة الأولية</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CrmOrderStatus)}
              className="crm-input"
            >
              {CRM_ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {CRM_ORDER_STATUS_META[s].labelAr}
                </option>
              ))}
            </select>
          </label>
          <label className="crm-field">
            <span>الأولوية</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as CrmOrderPriority)}
              className="crm-input"
            >
              <option value="normal">عادية</option>
              <option value="urgent">عاجلة</option>
            </select>
          </label>
        </div>

        <div className="crm-form-grid">
          <label className="crm-field">
            <span>تاريخ السفر المتوقع</span>
            <input
              type="date"
              value={expectedTravelDate}
              onChange={(e) => setExpectedTravelDate(e.target.value)}
              className="crm-input"
            />
          </label>
          <label className="crm-field">
            <span>موعد البصمة (إن وُجد)</span>
            <input
              type="date"
              value={biometricsDate}
              onChange={(e) => setBiometricsDate(e.target.value)}
              className="crm-input"
            />
          </label>
        </div>

        {biometricsDate && (
          <label className="crm-field">
            <span>مركز البصمة</span>
            <select
              value={biometricsCenter}
              onChange={(e) => setBiometricsCenter(e.target.value)}
              className="crm-input"
            >
              <option value="">اختر مركز البصمة</option>
              {CRM_BIOMETRICS_CENTERS.map((center) => (
                <option key={center} value={center}>
                  {center}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="crm-money-box">
          <div className="crm-form-grid">
            <label className="crm-field">
              <span>إجمالي قيمة الطلب (ج.م)</span>
              <input
                type="number"
                min={0}
                value={totalAmountEgp}
                onChange={(e) => setTotalAmountEgp(Math.max(0, Number(e.target.value) || 0))}
                className="crm-input"
              />
            </label>
            <label className="crm-field">
              <span>المدفوع مقدمًا (ج.م)</span>
              <input
                type="number"
                min={0}
                max={totalAmountEgp}
                value={initialPaidEgp}
                onChange={(e) => setInitialPaidEgp(Math.max(0, Number(e.target.value) || 0))}
                className="crm-input"
              />
            </label>
          </div>
          {initialPaidEgp > 0 && (
            <div className="crm-form-grid">
              <label className="crm-field">
                <span>طريقة الدفع</span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as CrmPaymentMethod)}
                  className="crm-input"
                >
                  {(Object.keys(CRM_PAYMENT_METHOD_LABELS) as CrmPaymentMethod[]).map((m) => (
                    <option key={m} value={m}>
                      {CRM_PAYMENT_METHOD_LABELS[m]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="crm-field">
                <span>رقم العملية / الإيصال</span>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="اختياري"
                  className="crm-input"
                />
              </label>
            </div>
          )}
          <div className="crm-money-summary">
            <span>المتبقي على العميل:</span>
            <strong dir="ltr">{formatMoneyEgp(remaining)} ج.م</strong>
          </div>
        </div>

        <label className="crm-field">
          <span>ملاحظات الطلب</span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="أي ملاحظات تخص المستندات أو المواعيد..."
            className="crm-textarea"
          />
        </label>

        {error && <p className="crm-form-error m-0">{error}</p>}

        <div className="crm-form-actions">
          <button type="button" onClick={onClose} className="crm-btn crm-btn--secondary">
            إلغاء
          </button>
          <button type="submit" disabled={saving || !selectedCustomer} className="crm-btn crm-btn--primary">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>{saving ? 'جاري الإنشاء...' : 'إنشاء الطلب'}</span>
          </button>
        </div>
      </form>
    </CrmModal>
  );
}

interface RecordPaymentModalProps {
  open: boolean;
  onClose: () => void;
  order: CrmVisaOrder | null;
  onRecorded: () => void;
}

export function RecordPaymentModal({
  open,
  onClose,
  order,
  onRecorded,
}: RecordPaymentModalProps) {
  const [amountEgp, setAmountEgp] = useState(0);
  const [method, setMethod] = useState<CrmPaymentMethod>('instapay');
  const [reference, setReference] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !order) return;
    setAmountEgp(order.remainingAmountEgp > 0 ? order.remainingAmountEgp : 0);
    setMethod('instapay');
    setReference('');
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setError('');
  }, [open, order]);

  if (!order) return null;

  const projectedRemaining = Math.max(0, order.remainingAmountEgp - (Number(amountEgp) || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (amountEgp <= 0) {
      setError('يرجى إدخال مبلغ أكبر من صفر.');
      return;
    }
    setSaving(true);
    try {
      await recordCrmPayment({
        order,
        amountEgp,
        method,
        reference,
        paymentDate,
        notes,
      });
      onRecorded();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدفعة.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CrmModal
      open={open}
      onClose={onClose}
      title="تسجيل دفعة مالية"
      subtitle={`${order.customerName} · ${order.orderCode}`}
    >
      <form onSubmit={handleSubmit} className="crm-form">
        <div className="crm-money-box">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <span className="text-[12px] text-[var(--crm-muted)] block">الإجمالي</span>
              <strong className="text-[15px]" dir="ltr">{formatMoneyEgp(order.totalAmountEgp)}</strong>
            </div>
            <div>
              <span className="text-[12px] text-[var(--crm-muted)] block">المدفوع</span>
              <strong className="text-[15px] text-[#065F46]" dir="ltr">{formatMoneyEgp(order.paidAmountEgp)}</strong>
            </div>
            <div>
              <span className="text-[12px] text-[var(--crm-muted)] block">المتبقي</span>
              <strong className="text-[15px] text-[#991B1B]" dir="ltr">{formatMoneyEgp(order.remainingAmountEgp)}</strong>
            </div>
          </div>
        </div>

        <div className="crm-form-grid">
          <label className="crm-field">
            <span>مبلغ الدفعة (ج.م) *</span>
            <input
              type="number"
              min={1}
              required
              value={amountEgp || ''}
              onChange={(e) => setAmountEgp(Number(e.target.value) || 0)}
              className="crm-input"
            />
          </label>
          <label className="crm-field">
            <span>طريقة الدفع</span>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as CrmPaymentMethod)}
              className="crm-input"
            >
              {(Object.keys(CRM_PAYMENT_METHOD_LABELS) as CrmPaymentMethod[]).map((m) => (
                <option key={m} value={m}>
                  {CRM_PAYMENT_METHOD_LABELS[m]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="crm-form-grid">
          <label className="crm-field">
            <span>تاريخ السداد</span>
            <input
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="crm-input"
            />
          </label>
          <label className="crm-field">
            <span>رقم الإيصال / التحويل</span>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="مثال: TRX-9821"
              className="crm-input"
            />
          </label>
        </div>

        <label className="crm-field">
          <span>ملاحظات</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="دفعة جزئية / تسوية نهائية..."
            className="crm-input"
          />
        </label>

        <div className="crm-money-summary">
          <span>المتبقي بعد تسجيل هذه الدفعة:</span>
          <strong dir="ltr">{formatMoneyEgp(projectedRemaining)} ج.م</strong>
        </div>

        {error && <p className="crm-form-error m-0">{error}</p>}

        <div className="crm-form-actions">
          <button type="button" onClick={onClose} className="crm-btn crm-btn--secondary">
            إلغاء
          </button>
          <button type="submit" disabled={saving} className="crm-btn crm-btn--primary">
            {saving ? 'جاري التسجيل...' : 'تأكيد تسجيل الدفعة'}
          </button>
        </div>
      </form>
    </CrmModal>
  );
}
