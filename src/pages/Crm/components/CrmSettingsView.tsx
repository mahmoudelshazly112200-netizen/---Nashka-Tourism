import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Save,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CrmVisaType,
  CrmWhatsappTemplate,
  CrmWorkspaceSettings,
} from '../../../types/crm';
import {
  CRM_RESOOL_PROVIDER_LABEL,
  CRM_RESOOL_WORKSPACE_URL,
  CRM_VISA_TYPE_LABELS,
} from '../../../utils/crmHelpers';
import { saveCrmSettings } from '../../../services/crmService';

interface CrmSettingsViewProps {
  settings: CrmWorkspaceSettings;
  onSaved: (next: CrmWorkspaceSettings) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

const VISA_TYPES_ORDER: CrmVisaType[] = [
  'tourist_standard',
  'tourist_evisa',
  'umrah',
  'visit',
  'other',
];

export function CrmSettingsView({
  settings,
  onSaved,
  onNotify,
  onError,
}: CrmSettingsViewProps) {
  const [prices, setPrices] = useState<Record<CrmVisaType, number>>(settings.defaultVisaPricesEgp);
  const [autoLogStatus, setAutoLogStatus] = useState<boolean>(settings.autoLogStatusChanges);
  const [whatsappHookEnabled, setWhatsappHookEnabled] = useState<boolean>(
    settings.whatsappHookEnabled
  );
  const [whatsappPlaceholder, setWhatsappPlaceholder] = useState<string>(
    settings.whatsappProviderPlaceholder || CRM_RESOOL_PROVIDER_LABEL
  );
  const [templates, setTemplates] = useState<CrmWhatsappTemplate[]>(settings.whatsappTemplates);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPrices({ ...settings.defaultVisaPricesEgp });
    setAutoLogStatus(settings.autoLogStatusChanges);
    setWhatsappHookEnabled(settings.whatsappHookEnabled);
    setWhatsappPlaceholder(settings.whatsappProviderPlaceholder || CRM_RESOOL_PROVIDER_LABEL);
    setTemplates(settings.whatsappTemplates.map((t) => ({ ...t })));
  }, [settings]);

  const handlePriceChange = (type: CrmVisaType, value: string) => {
    const parsed = Math.max(0, Number(value) || 0);
    setPrices((prev) => ({ ...prev, [type]: parsed }));
  };

  const handleTemplateChange = (index: number, patch: Partial<CrmWhatsappTemplate>) => {
    setTemplates((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await saveCrmSettings({
        id: 'workspace',
        defaultVisaPricesEgp: prices,
        autoLogStatusChanges: autoLogStatus,
        whatsappHookEnabled,
        whatsappProviderPlaceholder: whatsappPlaceholder.trim().slice(0, 120),
        whatsappTemplates: templates,
      });
      onSaved(saved);
      onNotify('تم حفظ إعدادات بوابة العمليات بنجاح.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="crm-stack" onSubmit={handleSave}>
      <div className="crm-page-head">
        <div>
          <h1 className="crm-h1">الإعدادات</h1>
          <p className="crm-lead">
            تخصيص الأسعار الافتراضية، قواعد التوثيق الزمني، وقوالب إشعارات واتساب الجاهزة للربط مستقبلًا.
          </p>
        </div>
        <div className="crm-head-actions">
          <button type="submit" disabled={saving} className="crm-btn crm-btn--primary">
            <Save size={18} aria-hidden="true" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}</span>
          </button>
        </div>
      </div>

      {/* Default Pricing */}
      <section className="crm-card">
        <div className="crm-card-head">
          <div>
            <h2 className="crm-h2">الأسعار الافتراضية لأنواع التأشيرات</h2>
            <p className="crm-card-sub">
              تُستخدم لتعبئة قيمة الطلب تلقائيًا عند إنشاء طلب جديد، مع إمكانية تعديل السعر لكل عميل.
            </p>
          </div>
          <SlidersHorizontal size={20} className="crm-primary" aria-hidden="true" />
        </div>

        <div className="crm-form-grid">
          {VISA_TYPES_ORDER.map((type) => (
            <label key={type} className="crm-field">
              <span>{CRM_VISA_TYPE_LABELS[type]} (ج.م / مسافر)</span>
              <input
                type="number"
                min={0}
                step={50}
                value={prices[type] ?? 0}
                onChange={(e) => handlePriceChange(type, e.target.value)}
                className="crm-input"
              />
            </label>
          ))}
        </div>

        <label className="crm-toggle-row">
          <input
            type="checkbox"
            checked={autoLogStatus}
            onChange={(e) => setAutoLogStatus(e.target.checked)}
          />
          <div>
            <div className="font-bold crm-ink text-[14px]">
              توثيق تغييرات الحالات والمدفوعات تلقائيًا في السجل الزمني
            </div>
            <div className="text-[12.5px] crm-muted">
              يضيف قيدًا زمنيًا واضحًا باسم الموظف والوقت عند كل تحديث على الطلب.
            </div>
          </div>
        </label>
      </section>

      {/* Resool Omnichannel & WhatsApp Templates */}
      <section className="crm-card">
        <div className="crm-card-head">
          <div>
            <h2 className="crm-h2">منصة Resool وقوالب إشعارات التواصل</h2>
            <p className="crm-card-sub">
              المزود المعتمد المرتبط بجميع منصات التواصل لدى نشكا (واتساب، إنستغرام، ماسنجر، تيك توك،
              وتليجرام). القوالب هنا تعمل حاليًا كمسودات محلية جاهزة للربط البرمجي لاحقًا عبر Webhooks.
            </p>
          </div>
          <span className="crm-badge crm-badge--slate">
            <MessageCircle size={13} aria-hidden="true" />
            <span>وضع مسودة محلية — الربط البرمجي غير مفعل بعد</span>
          </span>
        </div>

        <div className="crm-alert crm-alert--info">
          <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <div>
              <strong>حساب Resool المعتمد:</strong> يمكنك فتح صندوق المحادثات الموحد مباشرة أثناء
              متابعة الطلبات. وللربط الآلي لاحقًا، يتم تفعيل Incoming Webhook من داخل Resool
              Workflows وإضافته بأمان على الخادم دون وضع أي مفاتيح API داخل المتصفح.
            </div>
            <a
              href={CRM_RESOOL_WORKSPACE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="crm-btn crm-btn--secondary crm-btn--sm"
            >
              <ExternalLink size={15} aria-hidden="true" />
              <span>فتح منصة Resool</span>
            </a>
          </div>
        </div>

        <div className="crm-form-grid">
          <label className="crm-field">
            <span>مزود التواصل المعتمد (مرجعي)</span>
            <input
              type="text"
              value={whatsappPlaceholder}
              onChange={(e) => setWhatsappPlaceholder(e.target.value)}
              placeholder={CRM_RESOOL_PROVIDER_LABEL}
              className="crm-input"
            />
          </label>

          <label className="crm-toggle-row crm-toggle-row--boxed">
            <input
              type="checkbox"
              checked={whatsappHookEnabled}
              onChange={(e) => setWhatsappHookEnabled(e.target.checked)}
            />
            <div>
              <div className="font-bold crm-ink text-[13.5px]">
                تجهيز علامة الربط مع Resool Webhook لاحقًا
              </div>
              <div className="text-[12px] crm-muted">
                لا يُرسل أي إشعار تلقائي حاليًا — إعداد مرجعي استعدادًا لتفعيل الربط عبر الخادم.
              </div>
            </div>
          </label>
        </div>

        <div className="crm-stack-sm">
          {templates.map((tpl, idx) => (
            <div key={tpl.key} className="crm-subpanel">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="flex items-center gap-2 font-bold crm-ink text-[14px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tpl.enabled}
                    onChange={(e) => handleTemplateChange(idx, { enabled: e.target.checked })}
                  />
                  <span>{tpl.labelAr}</span>
                </label>
                <span className="text-[12px] crm-muted font-en" dir="ltr">
                  {tpl.key}
                </span>
              </div>
              <textarea
                rows={2}
                value={tpl.bodyAr}
                onChange={(e) => handleTemplateChange(idx, { bodyAr: e.target.value })}
                className="crm-textarea"
                aria-label={`نص قالب ${tpl.labelAr}`}
              />
            </div>
          ))}
          <p className="text-[12.5px] crm-muted m-0">
            المتغيرات المتاحة داخل القوالب:{' '}
            <span className="font-en" dir="ltr">
              {'{{name}} {{orderCode}} {{amount}} {{remaining}} {{biometricsDate}} {{biometricsCenter}}'}
            </span>
          </p>
        </div>
      </section>

      {/* Links to Existing Admin System */}
      <section className="crm-card">
        <div className="crm-card-head">
          <div>
            <h2 className="crm-h2">روابط الإدارة والصلاحيات الحالية</h2>
            <p className="crm-card-sub">
              انتقل مباشرة إلى لوحة الإدارة الأساسية لإدارة فريق العمل أو التقييمات أو سجل التدقيق.
            </p>
          </div>
          <ShieldCheck size={20} className="crm-primary" aria-hidden="true" />
        </div>

        <div className="crm-quick-links-grid">
          <Link to="/admin" className="crm-quick-link-card">
            <div>
              <div className="font-bold crm-ink">لوحة إدارة الموقع الأساسية</div>
              <div className="text-[12.5px] crm-muted mt-0.5">
                إدارة الفريق والصلاحيات، التقييمات، سجل التدقيق، وسلة المحذوفات.
              </div>
            </div>
            <ArrowLeft size={18} className="crm-primary shrink-0" aria-hidden="true" />
          </Link>

          <Link to="/apply" className="crm-quick-link-card">
            <div>
              <div className="font-bold crm-ink">نموذج التقديم الإلكتروني</div>
              <div className="text-[12.5px] crm-muted mt-0.5">
                معاينة صفحة تقديم العملاء التي تغذي قسم «الطلبات الواردة».
              </div>
            </div>
            <ArrowLeft size={18} className="crm-primary shrink-0" aria-hidden="true" />
          </Link>

          <Link to="/" className="crm-quick-link-card">
            <div>
              <div className="font-bold crm-ink">الواجهة الرئيسية لنشكا</div>
              <div className="text-[12.5px] crm-muted mt-0.5">
                العودة إلى الموقع التعريفي للعملاء وصفحات التأشيرات.
              </div>
            </div>
            <ArrowLeft size={18} className="crm-primary shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="crm-form-actions">
        <button type="submit" disabled={saving} className="crm-btn crm-btn--primary">
          <Save size={18} aria-hidden="true" />
          <span>{saving ? 'جاري حفظ الإعدادات...' : 'حفظ جميع الإعدادات'}</span>
        </button>
      </div>
    </form>
  );
}
