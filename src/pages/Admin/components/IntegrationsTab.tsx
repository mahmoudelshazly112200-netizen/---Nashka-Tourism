import React, { useCallback, useEffect, useState } from 'react';
import { doc, getDocFromServer } from 'firebase/firestore';
import { AlertTriangle, CheckCircle2, Clock, Database, RefreshCw, ShieldAlert } from 'lucide-react';
import { auth, db } from '../../../firebase';
import { fetchBackendIntegrationHealth } from '../../../services/applicationService';
import { IntegrationServiceStatus } from '../../../types/admin';
import { Button } from '../../../components/ui/Button';
import { NashkaIconBox } from '../../../components/ui/NashkaIcon';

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
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#E9F8F0] border border-[#16A36A]/30 text-xs font-bold text-[#15803D] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>نشط</span>
      </span>
    );
  }
  if (status === 'unverified') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FEF9C3] border border-[#FDE047] text-xs font-bold text-[#854D0E] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>لم يتم التحقق</span>
      </span>
    );
  }
  if (status === 'attention_needed') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-xs font-bold text-[#991B1B] whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>تحتاج إلى متابعة</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F1F5F9] border border-[#CBD5E1] text-xs font-bold text-[#334155] whitespace-nowrap">
      <span>غير مفعّل</span>
    </span>
  );
}

export function IntegrationsTab() {
  const [services, setServices] = useState<CoreServiceCard[]>(INITIAL_SERVICES);
  const [emailStatus, setEmailStatus] = useState<IntegrationServiceStatus>('disabled');
  const [whatsappStatus, setWhatsappStatus] = useState<IntegrationServiceStatus>('disabled');
  const [lastCheckedIso, setLastCheckedIso] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  const runLiveDiagnostics = useCallback(async () => {
    setIsChecking(true);
    try {
      const [backendRes, firestoreCheckResult] = await Promise.allSettled([
        fetchBackendIntegrationHealth(true),
        getDocFromServer(doc(db, 'applicationTracking', `trk_${'0'.repeat(64)}`)),
      ]);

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
  }, []);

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

  return (
    <div className="space-y-6">
      {/* Core Services Section */}
      <div className="bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DFE5EC] pb-4">
          <div className="flex items-start gap-3">
            <NashkaIconBox icon={Database} size="md" tone="goldRing" shape="circle" className="mt-0.5 shrink-0" />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-[#1B1C54]">
                الخدمات والتكاملات التشغيلية
              </h1>
              <p className="text-xs sm:text-sm text-[#4B5565] mt-0.5">
                فحص فعلي مباشر لجاهزية قاعدة البيانات، مصادقة الموظفين، وتخزين المستندات وحالة التكاملات.
              </p>
              {lastCheckedIso && (
                <p className="text-xs font-semibold text-[#2E2F7F] mt-1.5 flex flex-wrap items-center gap-2">
                  <span>آخر فحص فعلي:</span>
                  {formattedLocalCheckTime && (
                    <span className="font-nums font-bold">{formattedLocalCheckTime}</span>
                  )}
                  <span className="text-[#4B5565] font-nums" dir="ltr">
                    ({lastCheckedIso.slice(0, 19).replace('T', ' ')} UTC)
                  </span>
                </p>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            leadingIcon={RefreshCw}
            isLoading={isChecking}
            onClick={() => void runLiveDiagnostics()}
            className="min-h-[44px] sm:min-h-[40px] self-start sm:self-auto"
          >
            <span>إعادة الفحص المباشر</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {services.map((service) => (
            <div
              key={service.key}
              className="rounded-xl border border-[#DFE5EC] hover:border-[#C9A13B] bg-[#F7F8FB] p-4 flex flex-col justify-between gap-3 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-[#1B1C54]">
                    {service.titleAr}
                  </h2>
                  <ServiceStatusBadge status={service.status} />
                </div>

                <p className="text-xs font-semibold text-[#4B5565] font-nums text-right" dir="ltr">
                  {service.technicalName}
                </p>
              </div>

              <p
                className={[
                  'text-xs leading-[1.65] pt-2.5 border-t border-[#DFE5EC]',
                  service.status === 'attention_needed'
                    ? 'font-bold text-[#991B1B]'
                    : 'text-[#161616]',
                ].join(' ')}
              >
                {service.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Notifications & Automation Integrations */}
      <div className="bg-white rounded-2xl border border-[#DFE5EC] shadow-[var(--shadow-card)] p-4 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <NashkaIconBox icon={ShieldAlert} size="sm" tone="goldRing" shape="circle" iconTone="gold" className="mt-0.5 shrink-0" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#1B1C54]">
              إشعارات البريد الإلكتروني وواتساب التلقائية
            </h2>
            <p className="text-xs sm:text-sm text-[#4B5565] mt-0.5">
              {whatsappStatus === 'active'
                ? 'تم ربط إشعارات واتساب التلقائية عبر Make.com لإرسال تأكيد الطلب فور تسجيله، مع إمكانية إعادة المحاولة من تفاصيل الطلب.'
                : 'ربط Make.com لواتساب التلقائي بانتظار ضبط عنوان الويب هوك على الخادم؛ يتوفر الإرسال اليدوي وإعادة المحاولة داخل تفاصيل كل طلب.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#DFE5EC] hover:border-[#C9A13B] bg-[#F7F8FB] p-4 space-y-1.5 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#1B1C54]">إشعارات البريد الإلكتروني</h3>
              <ServiceStatusBadge status={emailStatus} />
            </div>
            <p className="text-xs text-[#4B5565]">
              مُعطّل حالياً لعدم ربط مزود SMTP مخصص لإرسال الإشعارات الآلية.
            </p>
          </div>

          <div className="rounded-xl border border-[#DFE5EC] hover:border-[#C9A13B] bg-[#F7F8FB] p-4 space-y-1.5 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#1B1C54]">
                إشعارات واتساب التلقائية (Make.com)
              </h3>
              <ServiceStatusBadge status={whatsappStatus} />
            </div>
            <p className="text-xs text-[#4B5565]">
              {whatsappStatus === 'active'
                ? 'مفعّل — يرسل تأكيد الطلب تلقائياً لمرة واحدة عبر WhatsApp Business Cloud API عند حفظ الطلب.'
                : 'غير مفعّل حالياً؛ يتطلب ضبط رابط سيناريو Make.com على الخادم مع استمرار توفر زر إعادة المحاولة وواتساب اليدوي في تفاصيل الطلب.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
