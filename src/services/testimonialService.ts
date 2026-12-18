import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { SoftDeleteMetadata } from '../types/admin';
import { CustomerTestimonial, TestimonialFormInput } from '../types/testimonial';
import portraitMan40s from '../assets/images/testimonial_egyptian_man_40s_1797362385948.jpg';
import portraitWoman30s from '../assets/images/testimonial_egyptian_woman_30s_1797362384326.jpg';
import portraitMan50s from '../assets/images/testimonial_egyptian_man_50s_1797362384240.jpg';
import portraitWoman40s from '../assets/images/testimonial_egyptian_woman_40s_1797362387932.jpg';
import portraitMan30s from '../assets/images/testimonial_egyptian_man_30s_1797362385773.jpg';
import portraitWoman50s from '../assets/images/testimonial_egyptian_woman_50s_1797362387199.jpg';

const TESTIMONIALS_COLLECTION = 'testimonials';

/**
 * Curated illustrative customer testimonial samples displayed in exact order
 * until verified customer testimonials and photos are published in Cloud Firestore.
 */
export const DEV_PREVIEW_TESTIMONIALS: readonly CustomerTestimonial[] = [
  {
    id: 'preview-review-01',
    customerName: 'محمد أحمد',
    quote: 'تعامل راقي ومتابعة واضحة من أول يوم.',
    rating: 5,
    avatarUrl: portraitMan40s,
    displayOrder: 0,
    isVisible: true,
    consentConfirmed: true,
    isPreviewSample: true,
  },
  {
    id: 'preview-review-02',
    customerName: 'منال رضا',
    quote: 'بصراحة التزام تام بالمواعيد وبكل كلمة.',
    rating: 5,
    avatarUrl: portraitWoman30s,
    displayOrder: 1,
    isVisible: true,
    consentConfirmed: true,
    isPreviewSample: true,
  },
  {
    id: 'preview-review-03',
    customerName: 'طارق محمود',
    quote: 'جهزوا الملف واستلمت التأشيرة في المعاد.',
    rating: 5,
    avatarUrl: portraitMan50s,
    displayOrder: 2,
    isVisible: true,
    consentConfirmed: true,
    isPreviewSample: true,
  },
  {
    id: 'preview-review-04',
    customerName: 'سحر إبراهيم',
    quote: 'الخطوات سهلة وواضحة والمتابعة مريحة.',
    rating: 5,
    avatarUrl: portraitWoman40s,
    displayOrder: 3,
    isVisible: true,
    consentConfirmed: true,
    isPreviewSample: true,
  },
  {
    id: 'preview-review-05',
    customerName: 'كريم مصطفى',
    quote: 'قدمت معاهم وسافرت من غير أي تعقيد.',
    rating: 5,
    avatarUrl: portraitMan30s,
    displayOrder: 4,
    isVisible: true,
    consentConfirmed: true,
    isPreviewSample: true,
  },
  {
    id: 'preview-review-06',
    customerName: 'نادية حسن',
    quote: 'خلصت التأشيرة بسرعة ومن غير أي تعب.',
    rating: 5,
    avatarUrl: portraitWoman50s,
    displayOrder: 5,
    isVisible: true,
    consentConfirmed: true,
    isPreviewSample: true,
  },
] as const;

export const FEATURED_CUSTOMER_TESTIMONIALS = DEV_PREVIEW_TESTIMONIALS;

function mapDocToTestimonial(id: string, raw: Record<string, unknown>): CustomerTestimonial {
  const softDelete =
    raw.softDelete && typeof raw.softDelete === 'object'
      ? (raw.softDelete as SoftDeleteMetadata)
      : undefined;
  return {
    id,
    customerName: typeof raw.customerName === 'string' ? raw.customerName : '',
    quote: typeof raw.quote === 'string' ? raw.quote : '',
    rating:
      typeof raw.rating === 'number' && Number.isInteger(raw.rating)
        ? Math.max(1, Math.min(5, raw.rating))
        : 5,
    avatarUrl: typeof raw.avatarUrl === 'string' ? raw.avatarUrl : '',
    displayOrder:
      typeof raw.displayOrder === 'number' && Number.isInteger(raw.displayOrder)
        ? Math.max(0, Math.min(1000, raw.displayOrder))
        : 0,
    isVisible: raw.isVisible === true,
    consentConfirmed: raw.consentConfirmed === true,
    ...(softDelete ? { softDelete } : {}),
  };
}

function sortTestimonials(items: CustomerTestimonial[]): CustomerTestimonial[] {
  return [...items].sort((a, b) => {
    if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
    return a.id.localeCompare(b.id);
  });
}

export function validateTestimonialInput(input: TestimonialFormInput): string | null {
  const name = input.customerName.trim();
  const quote = input.quote.trim();
  const avatarUrl = input.avatarUrl.trim();

  if (name.length < 2 || name.length > 80) {
    return 'يرجى إدخال الاسم الأول والأخير للعميل (من حرفين إلى 80 حرفًا).';
  }
  if (quote.length < 10 || quote.length > 400) {
    return 'يرجى إدخال نص التقييم (من 10 إلى 400 حرف).';
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return 'يجب أن يكون التقييم بين 1 و5 نجوم.';
  }
  if (!Number.isInteger(input.displayOrder) || input.displayOrder < 0 || input.displayOrder > 1000) {
    return 'ترتيب العرض يجب أن يكون رقمًا صحيحًا بين 0 و1000.';
  }
  if (input.isVisible && !input.consentConfirmed) {
    return 'يجب تأكيد موافقة العميل قبل إظهار التقييم للعامة.';
  }
  if (avatarUrl.length > 180000) {
    return 'حجم الصورة الشخصية كبير جدًا؛ يرجى اختيار صورة أصغر.';
  }
  if (
    avatarUrl &&
    !/^https:\/\/[^\s]{4,1000}$/.test(avatarUrl) &&
    !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(avatarUrl)
  ) {
    return 'صيغة رابط أو ملف الصورة غير مدعومة (يُسمح بصور JPG/PNG/WebP أو رابط HTTPS).';
  }
  return null;
}

export function subscribeToPublicTestimonials(
  onData: (items: CustomerTestimonial[]) => void,
  onFallback?: () => void
): () => void {
  let cancelled = false;
  const q = query(
    collection(db, TESTIMONIALS_COLLECTION),
    where('isVisible', '==', true),
    where('consentConfirmed', '==', true),
    limit(50)
  );

  void getDocs(q)
    .then((snapshot) => {
      if (cancelled) return;
      const items = snapshot.docs
        .map((snap) => mapDocToTestimonial(snap.id, snap.data() as Record<string, unknown>))
        .filter((item) => !item.softDelete && item.isVisible && item.consentConfirmed);
      onData(sortTestimonials(items));
    })
    .catch((error) => {
      if (cancelled) return;
      console.warn('Public testimonials fetch unavailable:', error instanceof Error ? error.message : error);
      onFallback?.();
    });

  return () => {
    cancelled = true;
  };
}

export function subscribeToAdminTestimonials(
  onData: (items: CustomerTestimonial[]) => void,
  onError: (message: string) => void
): () => void {
  const q = query(
    collection(db, TESTIMONIALS_COLLECTION),
    where('ownerAdminEmail', '==', BOOTSTRAPPED_SUPER_ADMIN_EMAIL),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((snap) => mapDocToTestimonial(snap.id, snap.data() as Record<string, unknown>))
        .filter((item) => !item.softDelete);
      onData(sortTestimonials(items));
    },
    (error) => {
      onError('تعذر تحميل قائمة آراء العملاء من قاعدة البيانات السحابية.');
      try {
        handleFirestoreError(error, OperationType.LIST, TESTIMONIALS_COLLECTION);
      } catch {
        // Error surfaced cleanly via onError callback
      }
    }
  );
}

export function subscribeToTrashedTestimonials(
  onData: (items: CustomerTestimonial[]) => void
): () => void {
  const q = query(
    collection(db, TESTIMONIALS_COLLECTION),
    where('ownerAdminEmail', '==', BOOTSTRAPPED_SUPER_ADMIN_EMAIL),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((snap) => mapDocToTestimonial(snap.id, snap.data() as Record<string, unknown>))
        .filter((item) => Boolean(item.softDelete));
      onData(sortTestimonials(items));
    },
    () => {
      // Non-fatal fallback
    }
  );
}

function generateTestimonialId(): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `tst_${Date.now()}_${randomPart}`;
}

export async function createTestimonial(
  input: TestimonialFormInput,
  actorUid: string
): Promise<string> {
  const validationError = validateTestimonialInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const id = generateTestimonialId();
  const docPath = `${TESTIMONIALS_COLLECTION}/${id}`;

  try {
    await setDoc(doc(db, TESTIMONIALS_COLLECTION, id), {
      id,
      customerName: input.customerName.trim().slice(0, 80),
      quote: input.quote.trim().slice(0, 400),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      avatarUrl: input.avatarUrl.trim().slice(0, 180000),
      displayOrder: Math.max(0, Math.min(1000, Math.round(input.displayOrder))),
      isVisible: input.isVisible && input.consentConfirmed,
      consentConfirmed: input.consentConfirmed,
      ownerAdminEmail: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
      updatedByUid: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateTestimonial(
  id: string,
  input: TestimonialFormInput,
  actorUid: string
): Promise<void> {
  const validationError = validateTestimonialInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const docPath = `${TESTIMONIALS_COLLECTION}/${id}`;

  try {
    await updateDoc(doc(db, TESTIMONIALS_COLLECTION, id), {
      customerName: input.customerName.trim().slice(0, 80),
      quote: input.quote.trim().slice(0, 400),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      avatarUrl: input.avatarUrl.trim().slice(0, 180000),
      displayOrder: Math.max(0, Math.min(1000, Math.round(input.displayOrder))),
      isVisible: input.isVisible && input.consentConfirmed,
      consentConfirmed: input.consentConfirmed,
      updatedByUid: actorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function toggleTestimonialVisibility(
  item: CustomerTestimonial,
  nextVisible: boolean,
  actorUid: string
): Promise<void> {
  if (nextVisible && !item.consentConfirmed) {
    throw new Error('لا يمكن إظهار تقييم للعامة قبل تأكيد موافقة العميل.');
  }
  const docPath = `${TESTIMONIALS_COLLECTION}/${item.id}`;
  try {
    await updateDoc(doc(db, TESTIMONIALS_COLLECTION, item.id), {
      isVisible: nextVisible,
      updatedByUid: actorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function reorderTestimonials(
  first: CustomerTestimonial,
  second: CustomerTestimonial,
  actorUid: string
): Promise<void> {
  const batch = writeBatch(db);
  const firstOrder = second.displayOrder === first.displayOrder ? first.displayOrder + 1 : second.displayOrder;
  const secondOrder = first.displayOrder;

  batch.update(doc(db, TESTIMONIALS_COLLECTION, first.id), {
    displayOrder: Math.max(0, Math.min(1000, firstOrder)),
    updatedByUid: actorUid,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, TESTIMONIALS_COLLECTION, second.id), {
    displayOrder: Math.max(0, Math.min(1000, secondOrder)),
    updatedByUid: actorUid,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, TESTIMONIALS_COLLECTION);
  }
}

export async function softDeleteTestimonial(params: {
  item: CustomerTestimonial;
  reason: string;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
}): Promise<void> {
  const cleanReason = params.reason.trim().slice(0, 300);
  if (cleanReason.length < 4) {
    throw new Error('يرجى كتابة سبب واضح لا يقل عن 4 أحرف لنقل التقييم لسلة المحذوفات.');
  }
  const docPath = `${TESTIMONIALS_COLLECTION}/${params.item.id}`;
  const sdMeta: SoftDeleteMetadata = {
    deletedAtIso: new Date().toISOString().slice(0, 35),
    deletedByEmail: params.actorEmail.slice(0, 160),
    deletedByRole: params.actorRole.slice(0, 40),
    deleteReason: cleanReason,
    originalStatus: params.item.isVisible ? 'visible' : 'hidden',
  };
  try {
    await updateDoc(doc(db, TESTIMONIALS_COLLECTION, params.item.id), {
      softDelete: sdMeta,
      isVisible: false,
      updatedByUid: params.actorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function restoreTestimonial(id: string, actorUid: string): Promise<void> {
  const docPath = `${TESTIMONIALS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, TESTIMONIALS_COLLECTION, id), {
      softDelete: deleteField(),
      updatedByUid: actorUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteTestimonial(id: string): Promise<void> {
  const docPath = `${TESTIMONIALS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, TESTIMONIALS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/**
 * Center-crops and compresses a customer portrait into a clean 224x224 JPEG Data URL
 * guaranteed to stay well within the Firestore blueprint size budget (<= 180KB).
 */
export async function compressPortraitImageToDataUrl(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('حجم الصورة يتجاوز 8 ميجابايت.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذر قراءة ملف الصورة المختار.'));
      el.src = objectUrl;
    });

    const targetSize = 224;
    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذر تجهيز الصورة في المتصفح.');
    }

    const side = Math.min(img.width, img.height);
    const sx = (img.width - side) / 2;
    const sy = Math.max(0, (img.height - side) * 0.25);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (dataUrl.length > 175000) {
      return canvas.toDataURL('image/jpeg', 0.65);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function toSafeStarterAvatarDataUrl(assetUrl: string): Promise<string> {
  if (!assetUrl) return '';
  if (
    /^https:\/\/[^\s]{4,1000}$/.test(assetUrl) ||
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(assetUrl)
  ) {
    return assetUrl.slice(0, 180000);
  }
  try {
    const response = await fetch(assetUrl);
    if (!response.ok) return '';
    const blob = await response.blob();
    const fileType = ['image/jpeg', 'image/png', 'image/webp'].includes(blob.type)
      ? blob.type
      : 'image/jpeg';
    const file = new File([blob], 'portrait.jpg', { type: fileType });
    return await compressPortraitImageToDataUrl(file);
  } catch {
    return '';
  }
}

export async function seedStarterTestimonials(actorUid: string): Promise<number> {
  const prepared = await Promise.all(
    DEV_PREVIEW_TESTIMONIALS.map(async (item, index) => ({
      customerName: item.customerName.trim() || `نموذج تقييم ${index + 1}`,
      quote: item.quote,
      rating: item.rating,
      avatarUrl: await toSafeStarterAvatarDataUrl(item.avatarUrl),
      displayOrder: index,
      isVisible: true,
      consentConfirmed: true,
    }))
  );

  const batch = writeBatch(db);
  for (let i = 0; i < prepared.length; i += 1) {
    const item = prepared[i];
    const id = `tst_starter_${Date.now()}_${i}`;
    batch.set(doc(db, TESTIMONIALS_COLLECTION, id), {
      id,
      customerName: item.customerName,
      quote: item.quote,
      rating: item.rating,
      avatarUrl: item.avatarUrl,
      displayOrder: item.displayOrder,
      isVisible: true,
      consentConfirmed: true,
      ownerAdminEmail: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
      updatedByUid: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return prepared.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, TESTIMONIALS_COLLECTION);
  }
}
