import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  CrmBeneficiary,
  CrmCustomer,
  CrmDocument,
  CrmDocumentCategory,
  CrmDocumentVerification,
  CrmOrderPriority,
  CrmOrderStatus,
  CrmPayment,
  CrmPaymentMethod,
  CrmTimelineCategory,
  CrmTimelineChannel,
  CrmTimelineEntry,
  CrmVisaOrder,
  CrmVisaType,
  CrmWorkspaceSettings,
} from '../types/crm';
import {
  computePaymentStatus,
  CRM_DEFAULT_VISA_PRICES,
  CRM_DEFAULT_WHATSAPP_TEMPLATES,
  CRM_ORDER_STATUS_META,
  CRM_RESOOL_PROVIDER_LABEL,
  CRM_VISA_TYPE_LABELS,
  extractPhoneLast9,
  generateCrmId,
  generateOrderCode,
  normalizeArabicName,
} from '../utils/crmHelpers';

const OWNER_EMAIL = BOOTSTRAPPED_SUPER_ADMIN_EMAIL;

function requireUid(): { uid: string; email: string } {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('انتهت جلسة تسجيل الدخول. يرجى تسجيل الدخول بحساب Google المعتمد.');
  }
  return { uid: user.uid, email: user.email.toLowerCase() };
}

function nowIso(): string {
  return new Date().toISOString();
}

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function sortByCreatedDesc<T extends { createdAtIso: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
}

/* =========================================================================
   Real-Time Subscriptions (Quota-Safe & Auth-Gated)
   ========================================================================= */

export function subscribeCrmCustomers(
  onData: (rows: CrmCustomer[]) => void,
  onError: (msg: string) => void
): Unsubscribe {
  const path = 'crmCustomers';
  const q = query(
    collection(db, path),
    where('ownerAdminEmail', '==', OWNER_EMAIL),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as CrmCustomer);
      onData(sortByCreatedDesc(rows));
    },
    (err) => {
      onError('تعذر تحميل قائمة العملاء من قاعدة البيانات.');
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeCrmOrders(
  onData: (rows: CrmVisaOrder[]) => void,
  onError: (msg: string) => void
): Unsubscribe {
  const path = 'crmOrders';
  const q = query(
    collection(db, path),
    where('ownerAdminEmail', '==', OWNER_EMAIL),
    limit(250)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as CrmVisaOrder);
      onData(sortByCreatedDesc(rows));
    },
    (err) => {
      onError('تعذر تحميل طلبات التأشيرات من قاعدة البيانات.');
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeCrmPayments(
  onData: (rows: CrmPayment[]) => void,
  onError: (msg: string) => void
): Unsubscribe {
  const path = 'crmPayments';
  const q = query(
    collection(db, path),
    where('ownerAdminEmail', '==', OWNER_EMAIL),
    limit(300)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as CrmPayment);
      onData(sortByCreatedDesc(rows));
    },
    (err) => {
      onError('تعذر تحميل سجل المدفوعات من قاعدة البيانات.');
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

/* =========================================================================
   Customers & Beneficiaries
   ========================================================================= */

export interface CreateCustomerInput {
  fullName: string;
  phoneNumber: string;
  email?: string;
  nationality: string;
  profession?: string;
  passportNumber?: string;
  notes?: string;
}

export async function createCrmCustomer(input: CreateCustomerInput): Promise<CrmCustomer> {
  const { uid, email } = requireUid();
  const id = generateCrmId('cust');
  const createdAtIso = nowIso();
  const fullName = input.fullName.trim().slice(0, 150);
  const phoneNumber = input.phoneNumber.trim().slice(0, 20);
  const payload: CrmCustomer = {
    id,
    fullName,
    normalizedName: normalizeArabicName(fullName).slice(0, 150),
    phoneNumber,
    phoneLast9: extractPhoneLast9(phoneNumber),
    email: (input.email || '').trim().slice(0, 160),
    nationality: (input.nationality || 'مصري').trim().slice(0, 80),
    profession: (input.profession || '').trim().slice(0, 120),
    passportNumber: (input.passportNumber || '').trim().slice(0, 40),
    notes: (input.notes || '').trim().slice(0, 2000),
    beneficiariesCount: 0,
    ordersCount: 0,
    totalQuotedEgp: 0,
    totalPaidEgp: 0,
    ownerAdminEmail: OWNER_EMAIL,
    createdByUid: uid,
    createdAtIso,
  };

  const timelineId = generateCrmId('tl');
  const timelineEntry: CrmTimelineEntry = {
    id: timelineId,
    orderId: '',
    customerId: id,
    category: 'system_note',
    channel: 'internal',
    titleAr: 'إنشاء ملف عميل جديد',
    body: `تم تسجيل العميل ${fullName} برقم ${phoneNumber}.`,
    actorEmail: email,
    actorUid: uid,
    ownerAdminEmail: OWNER_EMAIL,
    createdAtIso,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'crmCustomers', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'crmTimeline', timelineId), {
      ...timelineEntry,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `crmCustomers/${id}`);
  }
}

export async function updateCrmCustomer(
  customerId: string,
  updates: Partial<
    Pick<
      CrmCustomer,
      'fullName' | 'phoneNumber' | 'email' | 'nationality' | 'profession' | 'passportNumber' | 'notes'
    >
  >
): Promise<void> {
  const path = `crmCustomers/${customerId}`;
  try {
    const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.fullName !== undefined) {
      const clean = updates.fullName.trim().slice(0, 150);
      patch.fullName = clean;
      patch.normalizedName = normalizeArabicName(clean).slice(0, 150);
    }
    if (updates.phoneNumber !== undefined) {
      const cleanPhone = updates.phoneNumber.trim().slice(0, 20);
      patch.phoneNumber = cleanPhone;
      patch.phoneLast9 = extractPhoneLast9(cleanPhone);
    }
    if (updates.email !== undefined) patch.email = updates.email.trim().slice(0, 160);
    if (updates.nationality !== undefined) patch.nationality = updates.nationality.trim().slice(0, 80);
    if (updates.profession !== undefined) patch.profession = updates.profession.trim().slice(0, 120);
    if (updates.passportNumber !== undefined)
      patch.passportNumber = updates.passportNumber.trim().slice(0, 40);
    if (updates.notes !== undefined) patch.notes = updates.notes.trim().slice(0, 2000);
    await updateDoc(doc(db, 'crmCustomers', customerId), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchCustomerBeneficiaries(customerId: string): Promise<CrmBeneficiary[]> {
  const path = `crmCustomers/${customerId}/beneficiaries`;
  try {
    const q = query(
      collection(db, path),
      where('ownerAdminEmail', '==', OWNER_EMAIL),
      limit(50)
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => d.data() as CrmBeneficiary));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export interface CreateBeneficiaryInput {
  customerId: string;
  fullName: string;
  relationshipAr: string;
  nationality: string;
  passportNumber?: string;
  passportExpiryDate?: string;
  phoneNumber?: string;
  notes?: string;
}

export async function createCrmBeneficiary(
  input: CreateBeneficiaryInput
): Promise<CrmBeneficiary> {
  const { uid, email } = requireUid();
  const id = generateCrmId('ben');
  const createdAtIso = nowIso();
  const payload: CrmBeneficiary = {
    id,
    customerId: input.customerId,
    fullName: input.fullName.trim().slice(0, 150),
    relationshipAr: input.relationshipAr.trim().slice(0, 60),
    nationality: (input.nationality || 'مصري').trim().slice(0, 80),
    passportNumber: (input.passportNumber || '').trim().slice(0, 40),
    passportExpiryDate: (input.passportExpiryDate || '').trim().slice(0, 10),
    phoneNumber: (input.phoneNumber || '').trim().slice(0, 20),
    notes: (input.notes || '').trim().slice(0, 1000),
    ownerAdminEmail: OWNER_EMAIL,
    createdByUid: uid,
    createdAtIso,
  };

  const timelineId = generateCrmId('tl');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'crmCustomers', input.customerId, 'beneficiaries', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'crmCustomers', input.customerId), {
      beneficiariesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'crmTimeline', timelineId), {
      id: timelineId,
      orderId: '',
      customerId: input.customerId,
      category: 'system_note',
      channel: 'internal',
      titleAr: 'إضافة مستفيد جديد',
      body: `${payload.fullName} (${payload.relationshipAr})`,
      actorEmail: email,
      actorUid: uid,
      ownerAdminEmail: OWNER_EMAIL,
      createdAtIso,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return payload;
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `crmCustomers/${input.customerId}/beneficiaries/${id}`
    );
  }
}

export async function deleteCrmBeneficiary(
  customerId: string,
  beneficiaryId: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'crmCustomers', customerId, 'beneficiaries', beneficiaryId));
    batch.update(doc(db, 'crmCustomers', customerId), {
      beneficiariesCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `crmCustomers/${customerId}/beneficiaries/${beneficiaryId}`
    );
  }
}

/* =========================================================================
   Visa Orders (Multiple Orders per Customer + Lifecycle + Payments)
   ========================================================================= */

export interface CreateOrderInput {
  customer: CrmCustomer;
  linkedApplicationId?: string;
  orderCodeOverride?: string;
  beneficiaryIds: string[];
  beneficiaryNames: string[];
  applicantsCount: number;
  visaType: CrmVisaType;
  status?: CrmOrderStatus;
  priority?: CrmOrderPriority;
  expectedTravelDate?: string;
  biometricsDate?: string;
  biometricsCenter?: string;
  totalAmountEgp: number;
  initialPaidEgp?: number;
  initialPaymentMethod?: CrmPaymentMethod;
  initialPaymentRef?: string;
  notes?: string;
}

export async function createCrmOrder(input: CreateOrderInput): Promise<CrmVisaOrder> {
  const { uid, email } = requireUid();
  const id = generateCrmId('ord');
  const createdAtIso = nowIso();
  const orderCode = (input.orderCodeOverride || generateOrderCode()).toUpperCase().slice(0, 32);
  const totalAmountEgp = Math.max(0, Number(input.totalAmountEgp) || 0);
  const paidAmountEgp = Math.min(totalAmountEgp, Math.max(0, Number(input.initialPaidEgp) || 0));
  const remainingAmountEgp = Math.max(0, totalAmountEgp - paidAmountEgp);
  const paymentStatus = computePaymentStatus(totalAmountEgp, paidAmountEgp);
  const status: CrmOrderStatus = input.status || 'received';

  const payload: CrmVisaOrder = {
    id,
    orderCode,
    customerId: input.customer.id,
    customerName: input.customer.fullName.slice(0, 150),
    customerPhone: input.customer.phoneNumber.slice(0, 20),
    linkedApplicationId: (input.linkedApplicationId || '').slice(0, 128),
    beneficiaryIds: input.beneficiaryIds.slice(0, 20),
    beneficiaryNames: input.beneficiaryNames.slice(0, 20),
    applicantsCount: Math.max(1, Math.min(20, Math.round(input.applicantsCount || 1))),
    visaType: input.visaType,
    status,
    priority: input.priority || 'normal',
    expectedTravelDate: (input.expectedTravelDate || '').slice(0, 10),
    biometricsDate: (input.biometricsDate || '').slice(0, 10),
    biometricsCenter: (input.biometricsCenter || '').slice(0, 120),
    totalAmountEgp,
    paidAmountEgp,
    remainingAmountEgp,
    paymentStatus,
    documentsCount: 0,
    notes: (input.notes || '').trim().slice(0, 2000),
    ownerAdminEmail: OWNER_EMAIL,
    createdByUid: uid,
    createdAtIso,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'crmOrders', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'crmCustomers', input.customer.id), {
      ordersCount: increment(1),
      totalQuotedEgp: increment(totalAmountEgp),
      totalPaidEgp: increment(paidAmountEgp),
      updatedAt: serverTimestamp(),
    });

    const tlOrderId = generateCrmId('tl');
    batch.set(doc(db, 'crmTimeline', tlOrderId), {
      id: tlOrderId,
      orderId: id,
      customerId: input.customer.id,
      category: 'status_action',
      channel: 'internal',
      titleAr: `إنشاء طلب تأشيرة (${CRM_VISA_TYPE_LABELS[input.visaType]})`,
      body: `رقم الطلب: ${orderCode} • عدد المسافرين: ${payload.applicantsCount} • الحالة: ${CRM_ORDER_STATUS_META[status].labelAr}`,
      actorEmail: email,
      actorUid: uid,
      ownerAdminEmail: OWNER_EMAIL,
      createdAtIso,
      createdAt: serverTimestamp(),
    });

    if (paidAmountEgp > 0) {
      const payId = generateCrmId('pay');
      batch.set(doc(db, 'crmPayments', payId), {
        id: payId,
        orderId: id,
        orderCode,
        customerId: input.customer.id,
        customerName: input.customer.fullName.slice(0, 150),
        amountEgp: paidAmountEgp,
        method: input.initialPaymentMethod || 'bank_transfer',
        reference: (input.initialPaymentRef || '').trim().slice(0, 100),
        paymentDate: todayDateStr(),
        notes: 'دفعة أولى عند إنشاء الطلب',
        recordedByEmail: email,
        recordedByUid: uid,
        ownerAdminEmail: OWNER_EMAIL,
        createdAtIso,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `crmOrders/${id}`);
  }
}

export async function updateCrmOrderStatus(
  order: CrmVisaOrder,
  nextStatus: CrmOrderStatus,
  note?: string
): Promise<void> {
  const { uid, email } = requireUid();
  const prevLabel = CRM_ORDER_STATUS_META[order.status].labelAr;
  const nextLabel = CRM_ORDER_STATUS_META[nextStatus].labelAr;
  const tlId = generateCrmId('tl');
  const createdAtIso = nowIso();

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'crmOrders', order.id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'crmTimeline', tlId), {
      id: tlId,
      orderId: order.id,
      customerId: order.customerId,
      category: 'status_action',
      channel: 'internal',
      titleAr: `تغيير الحالة: ${nextLabel}`,
      body: note ? `من «${prevLabel}» إلى «${nextLabel}» — ${note.trim()}` : `تم النقل من «${prevLabel}» إلى «${nextLabel}».`,
      actorEmail: email,
      actorUid: uid,
      ownerAdminEmail: OWNER_EMAIL,
      createdAtIso,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `crmOrders/${order.id}`);
  }
}

export async function updateCrmOrderDetails(
  order: CrmVisaOrder,
  updates: Partial<
    Pick<
      CrmVisaOrder,
      | 'priority'
      | 'expectedTravelDate'
      | 'biometricsDate'
      | 'biometricsCenter'
      | 'visaType'
      | 'notes'
      | 'totalAmountEgp'
    >
  >,
  timelineNoteAr?: string
): Promise<void> {
  const { uid, email } = requireUid();
  try {
    const batch = writeBatch(db);
    const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };

    if (updates.priority !== undefined) patch.priority = updates.priority;
    if (updates.visaType !== undefined) patch.visaType = updates.visaType;
    if (updates.expectedTravelDate !== undefined)
      patch.expectedTravelDate = updates.expectedTravelDate.slice(0, 10);
    if (updates.biometricsDate !== undefined)
      patch.biometricsDate = updates.biometricsDate.slice(0, 10);
    if (updates.biometricsCenter !== undefined)
      patch.biometricsCenter = updates.biometricsCenter.slice(0, 120);
    if (updates.notes !== undefined) patch.notes = updates.notes.slice(0, 2000);

    if (updates.totalAmountEgp !== undefined) {
      const nextTotal = Math.max(0, Number(updates.totalAmountEgp) || 0);
      const delta = nextTotal - order.totalAmountEgp;
      const nextRemaining = Math.max(0, nextTotal - order.paidAmountEgp);
      patch.totalAmountEgp = nextTotal;
      patch.remainingAmountEgp = nextRemaining;
      patch.paymentStatus = computePaymentStatus(nextTotal, order.paidAmountEgp);
      if (delta !== 0) {
        batch.update(doc(db, 'crmCustomers', order.customerId), {
          totalQuotedEgp: increment(delta),
          updatedAt: serverTimestamp(),
        });
      }
    }

    batch.update(doc(db, 'crmOrders', order.id), patch);

    if (timelineNoteAr) {
      const tlId = generateCrmId('tl');
      const isBio =
        updates.biometricsDate !== undefined || updates.biometricsCenter !== undefined;
      batch.set(doc(db, 'crmTimeline', tlId), {
        id: tlId,
        orderId: order.id,
        customerId: order.customerId,
        category: isBio ? 'biometrics_action' : 'system_note',
        channel: 'internal',
        titleAr: isBio ? 'تحديث موعد البصمة' : 'تحديث بيانات الطلب',
        body: timelineNoteAr.slice(0, 2000),
        actorEmail: email,
        actorUid: uid,
        ownerAdminEmail: OWNER_EMAIL,
        createdAtIso: nowIso(),
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `crmOrders/${order.id}`);
  }
}

/* =========================================================================
   Payments (Atomic Paid + Remaining Calculation)
   ========================================================================= */

export interface RecordPaymentInput {
  order: CrmVisaOrder;
  amountEgp: number;
  method: CrmPaymentMethod;
  reference?: string;
  paymentDate: string;
  notes?: string;
}

export async function recordCrmPayment(input: RecordPaymentInput): Promise<CrmPayment> {
  const { uid, email } = requireUid();
  const amountEgp = Math.max(1, Number(input.amountEgp) || 0);
  const nextPaid = input.order.paidAmountEgp + amountEgp;
  const nextRemaining = Math.max(0, input.order.totalAmountEgp - nextPaid);
  const nextPaymentStatus = computePaymentStatus(input.order.totalAmountEgp, nextPaid);

  const payId = generateCrmId('pay');
  const createdAtIso = nowIso();
  const paymentPayload: CrmPayment = {
    id: payId,
    orderId: input.order.id,
    orderCode: input.order.orderCode,
    customerId: input.order.customerId,
    customerName: input.order.customerName,
    amountEgp,
    method: input.method,
    reference: (input.reference || '').trim().slice(0, 100),
    paymentDate: input.paymentDate.slice(0, 10),
    notes: (input.notes || '').trim().slice(0, 1000),
    recordedByEmail: email,
    recordedByUid: uid,
    ownerAdminEmail: OWNER_EMAIL,
    createdAtIso,
  };

  const tlId = generateCrmId('tl');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'crmPayments', payId), {
      ...paymentPayload,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'crmOrders', input.order.id), {
      paidAmountEgp: nextPaid,
      remainingAmountEgp: nextRemaining,
      paymentStatus: nextPaymentStatus,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'crmCustomers', input.order.customerId), {
      totalPaidEgp: increment(amountEgp),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'crmTimeline', tlId), {
      id: tlId,
      orderId: input.order.id,
      customerId: input.order.customerId,
      category: 'payment_action',
      channel: 'internal',
      titleAr: `تسجيل دفعة مالية (${amountEgp} ج.م)`,
      body: `المتبقي بعد السداد: ${nextRemaining} ج.م${paymentPayload.reference ? ` • مرجع: ${paymentPayload.reference}` : ''}`,
      actorEmail: email,
      actorUid: uid,
      ownerAdminEmail: OWNER_EMAIL,
      createdAtIso,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return paymentPayload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `crmPayments/${payId}`);
  }
}

/* =========================================================================
   Documents (Images & PDFs, Scoped Reads)
   ========================================================================= */

export async function fetchOrderDocuments(orderId: string): Promise<CrmDocument[]> {
  const path = 'crmDocuments';
  try {
    const q = query(
      collection(db, path),
      where('ownerAdminEmail', '==', OWNER_EMAIL),
      where('orderId', '==', orderId),
      limit(40)
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => d.data() as CrmDocument));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchCustomerDocuments(customerId: string): Promise<CrmDocument[]> {
  const path = 'crmDocuments';
  try {
    const q = query(
      collection(db, path),
      where('ownerAdminEmail', '==', OWNER_EMAIL),
      where('customerId', '==', customerId),
      limit(40)
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => d.data() as CrmDocument));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export interface UploadCrmDocumentInput {
  customerId: string;
  orderId?: string;
  beneficiaryName?: string;
  category: CrmDocumentCategory;
  labelAr: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
  fileSizeBytes: number;
  dataUrl: string;
  notes?: string;
}

export async function uploadCrmDocument(input: UploadCrmDocumentInput): Promise<CrmDocument> {
  const { uid, email } = requireUid();
  const id = generateCrmId('doc');
  const createdAtIso = nowIso();
  const payload: CrmDocument = {
    id,
    orderId: (input.orderId || '').slice(0, 128),
    customerId: input.customerId,
    beneficiaryName: (input.beneficiaryName || '').trim().slice(0, 150),
    category: input.category,
    labelAr: input.labelAr.trim().slice(0, 120),
    fileName: input.fileName.trim().slice(0, 160),
    mimeType: input.mimeType,
    fileSizeBytes: Math.min(780000, Math.max(1, Math.round(input.fileSizeBytes))),
    verificationStatus: 'pending',
    dataUrl: input.dataUrl,
    notes: (input.notes || '').trim().slice(0, 500),
    uploadedByEmail: email,
    uploadedByUid: uid,
    ownerAdminEmail: OWNER_EMAIL,
    createdAtIso,
  };

  const tlId = generateCrmId('tl');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'crmDocuments', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (input.orderId) {
      batch.update(doc(db, 'crmOrders', input.orderId), {
        documentsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'crmTimeline', tlId), {
      id: tlId,
      orderId: payload.orderId || '',
      customerId: input.customerId,
      category: 'document_action',
      channel: 'internal',
      titleAr: `رفع مستند: ${payload.labelAr}`,
      body: `اسم الملف: ${payload.fileName}`,
      actorEmail: email,
      actorUid: uid,
      ownerAdminEmail: OWNER_EMAIL,
      createdAtIso,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `crmDocuments/${id}`);
  }
}

export async function updateCrmDocumentStatus(
  docItem: CrmDocument,
  verificationStatus: CrmDocumentVerification
): Promise<void> {
  try {
    await updateDoc(doc(db, 'crmDocuments', docItem.id), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `crmDocuments/${docItem.id}`);
  }
}

export async function deleteCrmDocument(docItem: CrmDocument): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'crmDocuments', docItem.id));
    if (docItem.orderId) {
      batch.update(doc(db, 'crmOrders', docItem.orderId), {
        documentsCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `crmDocuments/${docItem.id}`);
  }
}

/* =========================================================================
   Timeline (Conversations, Notes, Actions & Future WhatsApp Drafts)
   ========================================================================= */

export async function fetchOrderTimeline(orderId: string): Promise<CrmTimelineEntry[]> {
  const path = 'crmTimeline';
  try {
    const q = query(
      collection(db, path),
      where('ownerAdminEmail', '==', OWNER_EMAIL),
      where('orderId', '==', orderId),
      limit(100)
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => d.data() as CrmTimelineEntry));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchCustomerTimeline(customerId: string): Promise<CrmTimelineEntry[]> {
  const path = 'crmTimeline';
  try {
    const q = query(
      collection(db, path),
      where('ownerAdminEmail', '==', OWNER_EMAIL),
      where('customerId', '==', customerId),
      limit(100)
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => d.data() as CrmTimelineEntry));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addCrmTimelineEntry(input: {
  customerId: string;
  orderId?: string;
  category: CrmTimelineCategory;
  channel: CrmTimelineChannel;
  titleAr: string;
  body?: string;
}): Promise<CrmTimelineEntry> {
  const { uid, email } = requireUid();
  const id = generateCrmId('tl');
  const createdAtIso = nowIso();
  const payload: CrmTimelineEntry = {
    id,
    orderId: (input.orderId || '').slice(0, 128),
    customerId: input.customerId,
    category: input.category,
    channel: input.channel,
    titleAr: input.titleAr.trim().slice(0, 160),
    body: (input.body || '').trim().slice(0, 2000),
    actorEmail: email,
    actorUid: uid,
    ownerAdminEmail: OWNER_EMAIL,
    createdAtIso,
  };
  try {
    await setDoc(doc(db, 'crmTimeline', id), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `crmTimeline/${id}`);
  }
}

/* =========================================================================
   Workspace Settings (Pricing Defaults & WhatsApp-Ready Draft Templates)
   ========================================================================= */

export function buildDefaultCrmSettings(): CrmWorkspaceSettings {
  return {
    id: 'workspace',
    defaultVisaPricesEgp: { ...CRM_DEFAULT_VISA_PRICES },
    whatsappHookEnabled: false,
    whatsappProviderPlaceholder: CRM_RESOOL_PROVIDER_LABEL,
    whatsappTemplates: CRM_DEFAULT_WHATSAPP_TEMPLATES.map((t) => ({ ...t })),
    autoLogStatusChanges: true,
    ownerAdminEmail: OWNER_EMAIL,
    updatedByUid: 'system',
    updatedAtIso: nowIso(),
  };
}

export async function fetchCrmSettings(): Promise<CrmWorkspaceSettings> {
  const path = 'crmSettings/workspace';
  try {
    const snap = await getDoc(doc(db, 'crmSettings', 'workspace'));
    if (snap.exists()) {
      return snap.data() as CrmWorkspaceSettings;
    }
    return buildDefaultCrmSettings();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCrmSettings(
  next: Omit<CrmWorkspaceSettings, 'updatedByUid' | 'updatedAtIso' | 'ownerAdminEmail'>
): Promise<CrmWorkspaceSettings> {
  const { uid } = requireUid();
  const payload: CrmWorkspaceSettings = {
    ...next,
    id: 'workspace',
    ownerAdminEmail: OWNER_EMAIL,
    updatedByUid: uid,
    updatedAtIso: nowIso(),
  };
  try {
    await setDoc(doc(db, 'crmSettings', 'workspace'), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'crmSettings/workspace');
  }
}

/* =========================================================================
   Delete Helpers (Protected via Firestore Rules)
   ========================================================================= */

export async function deleteCrmOrderById(order: CrmVisaOrder): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'crmOrders', order.id));
    batch.update(doc(db, 'crmCustomers', order.customerId), {
      ordersCount: increment(-1),
      totalQuotedEgp: increment(-order.totalAmountEgp),
      totalPaidEgp: increment(-order.paidAmountEgp),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `crmOrders/${order.id}`);
  }
}

export async function deleteCrmCustomerById(customerId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'crmCustomers', customerId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `crmCustomers/${customerId}`);
  }
}
