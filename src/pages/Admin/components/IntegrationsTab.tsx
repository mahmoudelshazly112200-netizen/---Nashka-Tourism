import React, { useCallback, useEffect, useState } from 'react';
import { doc, getDocFromServer } from 'firebase/firestore';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { auth, db } from '../../../firebase';
import {
  AdminTrackingDiagnosticsReport,
  fetchAdminTrackingDiagnostics,
  fetchBackendIntegrationHealth,
} from '../../../services/applicationService';
import { IntegrationServiceStatus } from '../../../types/admin';
import {
  AdminBadge,
  AdminButton,
  InlineAlert,
  SectionCard,
} from '../../../components/admin';

interface CoreServiceCard {
  key: 'database' | 'auth' | 'uploads';
  titleAr: string;
  technicalName: string;
  status: IntegrationServiceStatus;
  detail: string;
}

const INITIAL_SERVICES: CoreServiceCard[] = [
  {
    key: 'database',
    titleAr: 'قاعدة البيانات',
    technicalName: 'Cloud Firestore',
    status: 'unverified',
    detail: 'جاري التحقق المباشر من اتصال قاعدة البيانات...',
  },
  {
    key: 'auth',
    titleAr: 'تسجيل دخول الموظفين',
    technicalName: 'Firebase Auth & Google RBAC',
    status: 'unverified',
    detail: 'جاري التحقق من مفاتيح جلسات الموظفين...',
  },
  {
    key: 'uploads',
    titleAr: 'رفع وحفظ المستندات',
    technicalName: 'Express Storage & Magic Bytes',
    status: 'unverified',
    detail: 'جاري التحقق من جاهزية حفظ المستندات...',
  },
];

function ServiceStatusBadge({ status }: { status: IntegrationServiceStatus }) {
  if (status === 'active') {
    return <AdminBadge tone="success" label="نشط" icon={CheckCircle2} />;
  }
  if (status === 'unverified') {
    return <AdminBadge tone="warning" label="لم يتم التحقق" icon={Clock} />;
  }
  if (status === 'attention_needed') {
    return <AdminBadge tone="danger" label="تحتاج إلى متابعة" icon={AlertTriangle} />;
  }
  return <AdminBadge tone="neutral" label="غير مفعّل" />;
}

interface IntegrationsTabProps {
  getIdToken?: () => Promise<string | null>;
}

export function IntegrationsTab({ getIdToken }: IntegrationsTabProps) {
  const [services, setServices] = useState<CoreServiceCard[]>(INITIAL_SERVICES);
  const [emailStatus, setEmailStatus] = useState<IntegrationServiceStatus>('disabled');
  const [whatsappStatus, setWhatsappStatus] = useState<IntegrationServiceStatus>('disabled');
  const [trackingDiagnostics, setTrackingDiagnostics] =
    useState<AdminTrackingDiagnosticsReport | null>(null);
  const [lastCheckedIso, setLastCheckedIso] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  const runLiveDiagnostics = useCallback(async () => {
    setIsChecking(true);
    try {
      const tokenPromise = getIdToken ? getIdToken().catch(() => null) : Promise.resolve(null);
      const [backendRes, firestoreCheckResult, idToken] = await Promise.allSettled([
        fetchBackendIntegrationHealth(true),
        getDocFromServer(doc(db, 'applicationTracking', `trk_${'0'.repeat(64)}`)),
        tokenPromise,
      ]);

      const resolvedToken = idToken.status === 'fulfilled' ? idToken.value : null;
      if (resolvedToken) {
        const metaDiag = await fetchAdminTrackingDiagnostics(resolvedToken);
        setTrackingDiagnostics(metaDiag);
      }

      const clientFirestoreOk = firestoreCheckResult.status === 'fulfilled';
      const clientAuthOk = Boolean(auth.currentUser);

      if (backendRes.status === 'fulfilled') {
        const { checkedAtIso, services: srv } = backendRes.value;
        setLastCheckedIso(checkedAtIso);

        const resolvedDbStatus: IntegrationServiceStatus =
          srv.database.status === 'active' || clientFirestoreOk
            ? srv.database.status === 'attention_needed' && !clientFirestoreOk
              ? 'attention_needed'
              : 'active'
            : srv.database.status;

        const resolvedAuthStatus: IntegrationServiceStatus =
          srv.auth.status === 'active' && clientAuthOk
            ? 'active'
            : srv.auth.status === 'attention_needed'
            ? 'attention_needed'
            : clientAuthOk
            ? 'unverified'
            : 'attention_needed';

        setServices([
          {
            key: 'database',
            titleAr: 'قاعدة البيانات',
            technicalName: 'Cloud Firestore',
            status: resolvedDbStatus,
            detail: srv.database.detail,
          },
          {
            key: 'auth',
            titleAr: 'تسجيل دخول الموظفين',
            technicalName: 'Firebase Auth & Google RBAC',
            status: resolvedAuthStatus,
            detail: srv.auth.detail,
          },
          {
            key: 'uploads',
            titleAr: 'رفع وحفظ المستندات',
            technicalName: 'Express Storage & Magic Bytes',
            status: srv.uploads.status,
            detail: srv.uploads.detail,
          },
        ]);
        setEmailStatus(srv.notifications.email);
        setWhatsappStatus(srv.notifications.whatsapp);
      } else {
        setLastCheckedIso(new Date().toISOString());
        setServices([
          {
            key: 'database',
            titleAr: 'قاعدة البيانات',
            technicalName: 'Cloud Firestore',
            status: clientFirestoreOk ? 'active' : 'attention_needed',
            detail: clientFirestoreOk
              ? 'الاتصال المباشر بـ Cloud Firestore يعمل، لكن فحص الخادم لم يكتمل'
              : 'تعذر الوصول إلى الخادم أو قاعدة البيانات السحابية',
          },
          {
            key: 'auth',
            titleAr: 'تسجيل دخول الموظفين',
            technicalName: 'Firebase Auth & Google RBAC',
            status: clientAuthOk ? 'unverified' : 'attention_needed',
            detail: 'تعذر إتمام التحقق عبر نقطة فحص الخادم',
          },
          {
            key: 'uploads',
            titleAr: 'رفع وحفظ المستندات',
            technicalName: 'Express Storage & Magic Bytes',
            status: 'attention_needed',
            detail: 'تعذر التحقق من خدمة تخزين المستندات على الخادم',
          },
        ]);
      }
    } finally {
      setIsChecking(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void runLiveDiagnostics();
  }, [runLiveDiagnostics]);

  const formattedLocalCheckTime = lastCheckedIso
    ? new Date(lastCheckedIso).toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  const metaDiag = trackingDiagnostics?.diagnostics;
  const isCapiTokenOperational = Boolean(
    metaDiag &&
      metaDiag.tokenValid !== false &&
      (metaDiag.pixelVerified || (metaDiag.errorCode === 100 && metaDiag.storeSummary.sent > 0))
  );
  const metaStatus: IntegrationServiceStatus = !metaDiag
    ? 'unverified'
    : !metaDiag.capiEnabled || !metaDiag.tokenConfigured
    ? 'disabled'
    : isCapiTokenOperational
    ? 'active'
    : 'attention_needed';

  return (
    <div className="space-y-6">
      {/* Core Services Section */}
      <SectionCard
        title="الخدمات والتكاملات التشغيلية"
        subtitle="فحص فعلي مباشر لجاهزية قاعدة البيانات، مصادقة الموظفين، وتخزين المستندات وحالة التكاملات."
        icon={Database}
        actions={
          <div className="flex items-center gap-3 flex-wrap">
            {lastCheckedIso && (
              <span className="text-[12px] font-semibold text-[var(--admin-text-secondary)]">
                آخر فحص:{' '}
                <span className="font-nums text-[var(--admin-text-primary)]">
                  {formattedLocalCheckTime}
                </span>
              </span>
            )}
            <AdminButton
              variant="secondary"
              size="sm"
              leadingIcon={RefreshCw}
              loading={isChecking}
              onClick={() => void runLiveDiagnostics()}
            >
              <span>إعادة الفحص المباشر</span>
            </AdminButton>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {services.map((service) => (
            <div
              key={service.key}
              className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-bold text-[var(--admin-text-primary)]">
                    {service.titleAr}
                  </h3>
                  <ServiceStatusBadge status={service.status} />
                </div>

                <p
                  className="text-[12px] font-semibold text-[var(--admin-text-secondary)] font-nums text-right"
                  dir="ltr"
                >
                  {service.technicalName}
                </p>
              </div>

              <p
                className={[
                  'text-[12px] leading-[1.65] pt-2.5 border-t border-[var(--admin-border)]',
                  service.status === 'attention_needed'
                    ? 'font-bold text-[var(--admin-danger)]'
                    : 'text-[var(--admin-text-primary)]',
                ].join(' ')}
              >
                {service.detail}
              </p>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Meta Pixel & Conversions API v25.0 Live Diagnostics */}
      <SectionCard
        title={`تشخيص Meta Pixel و Conversions API (Graph ${metaDiag?.graphApiVersion || 'v25.0'})`}
        subtitle="مراقبة صحة التوكن، مطابقة مصدر البيانات المعتمد، وحالة سجل الأحداث الدائم في SQLite."
        icon={Activity}
        actions={<ServiceStatusBadge status={metaStatus} />}
      >
        {metaDiag ? (
          <div className="space-y-4">
            {metaDiag.testModeActive && (
              <InlineAlert
                type="warning"
                title="وضع الاختبار مفعل (META_TEST_EVENT_CODE)"
                message="متغير META_TEST_EVENT_CODE مفعل حالياً — يجب إزالته من بيئة الإنتاج فور انتهاء الاختبارات."
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 space-y-1.5 text-[12px]">
                <p className="font-bold text-[var(--admin-text-primary)]">هوية Pixel والنسخة</p>
                <p className="text-[var(--admin-text-secondary)]">
                  Pixel ID:{' '}
                  <span className="font-nums font-bold text-[var(--admin-text-primary)]" dir="ltr">
                    {metaDiag.pixelId}
                  </span>
                </p>
                <p className="text-[var(--admin-text-secondary)]">
                  Graph API:{' '}
                  <span className="font-nums font-bold text-[var(--admin-primary)]" dir="ltr">
                    {metaDiag.graphApiVersion}
                  </span>
                </p>
                <p className="text-[var(--admin-text-secondary)]">
                  نمط البيئة:{' '}
                  <span className="font-nums font-bold text-[var(--admin-text-primary)]" dir="ltr">
                    {trackingDiagnostics?.tracking.environmentMode}
                  </span>
                </p>
              </div>

              <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 space-y-1.5 text-[12px]">
                <p className="font-bold text-[var(--admin-text-primary)]">صلاحية Token ومصدر البيانات</p>
                <p className="text-[var(--admin-text-secondary)]">
                  ربط Pixel بالتوكن:{' '}
                  <span
                    className={
                      isCapiTokenOperational
                        ? 'font-bold text-[var(--admin-success)]'
                        : 'font-bold text-[var(--admin-danger)]'
                    }
                  >
                    {metaDiag.pixelVerified
                      ? `متطابق${metaDiag.pixelName ? ` (${metaDiag.pixelName})` : ''}`
                      : isCapiTokenOperational
                      ? 'صالح لإرسال الأحداث (CAPI-only Token بدون ads_read)'
                      : 'غير متحقق / مرفوض'}
                  </span>
                </p>
                <p className="text-[var(--admin-text-secondary)]">
                  حالة التوكن:{' '}
                  <span
                    className={
                      metaDiag.tokenValid === true
                        ? 'font-bold text-[var(--admin-success)]'
                        : metaDiag.tokenValid === false
                        ? 'font-bold text-[var(--admin-danger)]'
                        : 'font-bold text-[var(--admin-text-secondary)]'
                    }
                  >
                    {metaDiag.tokenValid === true
                      ? 'صالح'
                      : metaDiag.tokenValid === false
                      ? 'منتهي أو غير صالح'
                      : 'غير محدد'}
                  </span>
                </p>
                {metaDiag.scopes && metaDiag.scopes.length > 0 && (
                  <p className="text-[var(--admin-text-secondary)]">
                    الصلاحيات:{' '}
                    <span className="font-nums text-[var(--admin-text-primary)]" dir="ltr">
                      {metaDiag.scopes.join(', ')}
                    </span>
                  </p>
                )}
              </div>

              <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 space-y-1.5 text-[12px]">
                <p className="font-bold text-[var(--admin-text-primary)]">سجل الأحداث الدائم (SQLite)</p>
                <p className="text-[var(--admin-text-secondary)]">
                  الإجمالي:{' '}
                  <span className="font-nums font-bold text-[var(--admin-text-primary)]">
                    {metaDiag.storeSummary.total}
                  </span>{' '}
                  · مرسل:{' '}
                  <span className="font-nums font-bold text-[var(--admin-success)]">
                    {metaDiag.storeSummary.sent}
                  </span>
                </p>
                <p className="text-[var(--admin-text-secondary)]">
                  مجدول للمحاولة:{' '}
                  <span className="font-nums font-bold text-[var(--admin-warning)]">
                    {metaDiag.storeSummary.retryScheduled}
                  </span>{' '}
                  · مرفوض/فشل:{' '}
                  <span className="font-nums font-bold text-[var(--admin-danger)]">
                    {metaDiag.storeSummary.failed}
                  </span>
                </p>
                <p className="text-[var(--admin-text-secondary)] font-nums" dir="ltr">
                  {metaDiag.storeSummary.dbEngine}:{metaDiag.storeSummary.dbPathName}
                </p>
              </div>
            </div>

            {(metaDiag.errorCode || metaDiag.errorMessage) && (
              <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-danger-border)] bg-[var(--admin-danger-bg)] p-4 space-y-1.5 text-[12px] text-[var(--admin-danger)]">
                <p className="font-bold">
                  تشخيص رفض Meta Graph API
                  {metaDiag.errorHttpStatus ? ` (HTTP ${metaDiag.errorHttpStatus})` : ''}
                </p>
                <p className="font-nums" dir="ltr">
                  code={metaDiag.errorCode ?? 'n/a'} · subcode={metaDiag.errorSubcode ?? 'n/a'}
                  {metaDiag.errorType ? ` · type=${metaDiag.errorType}` : ''}
                  {metaDiag.fbtraceId ? ` · fbtrace_id=${metaDiag.fbtraceId}` : ''}
                </p>
                {metaDiag.errorMessage && (
                  <p className="font-nums text-[var(--admin-danger)]" dir="ltr">
                    {metaDiag.errorMessage}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="text-[13px] text-[var(--admin-text-secondary)]">
            يتوفر فحص Meta Graph API التفصيلي عند تسجيل الدخول بجلسة إدارة مصرح بها.
          </p>
        )}
      </SectionCard>

      {/* Notifications & Automation Integrations */}
      <SectionCard
        title="إشعارات البريد الإلكتروني وواتساب التلقائية"
        subtitle={
          whatsappStatus === 'active'
            ? 'تم ربط إشعارات واتساب التلقائية عبر Make.com لإرسال تأكيد الطلب فور تسجيله، مع إمكانية إعادة المحاولة من تفاصيل الطلب.'
            : 'ربط Make.com لواتساب التلقائي بانتظار ضبط عنوان الويب هوك على الخادم؛ يتوفر الإرسال اليدوي وإعادة المحاولة داخل تفاصيل كل طلب.'
        }
        icon={ShieldAlert}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-bold text-[var(--admin-text-primary)]">
                إشعارات البريد الإلكتروني
              </h3>
              <ServiceStatusBadge status={emailStatus} />
            </div>
            <p className="text-[12px] text-[var(--admin-text-secondary)]">
              مُعطّل حالياً لعدم ربط مزود SMTP مخصص لإرسال الإشعارات الآلية.
            </p>
          </div>

          <div className="rounded-[var(--admin-radius-card)] border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-bold text-[var(--admin-text-primary)]">
                إشعارات واتساب التلقائية (Make.com)
              </h3>
              <ServiceStatusBadge status={whatsappStatus} />
            </div>
            <p className="text-[12px] text-[var(--admin-text-secondary)]">
              {whatsappStatus === 'active'
                ? 'مفعّل — يرسل تأكيد الطلب تلقائياً لمرة واحدة عبر WhatsApp Business Cloud API عند حفظ الطلب.'
                : 'غير مفعّل حالياً؛ يتطلب ضبط رابط سيناريو Make.com على الخادم مع استمرار توفر زر إعادة المحاولة وواتساب اليدوي في تفاصيل الطلب.'}
            </p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
