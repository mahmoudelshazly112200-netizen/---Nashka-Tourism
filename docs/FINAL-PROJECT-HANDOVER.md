# NASHKA TOURISM — FINAL PROJECT HANDOVER

**وثيقة التسليم الهندسي والتشغيلي النهائية (المرجع المركزي الوحيد)**  
**حالة الجاهزية للإنتاج:** `READY WITH EXTERNAL CONFIGURATION`  
**آخر تحديث:** إغلاق المرحلة النهائية **FINAL 02** (الأمان، الاستقرار، الأداء، التحقق الشامل)

---

## 01 — وصف المشروع والنطاق التجاري المعتمد

منصة **نشكا للسياحة (NASHKA TOURISM)** هي منصة ويب متكاملة باللغة العربية (`RTL`) مخصصة للتقديم والمتابعة وإدارة طلبات **التأشيرة السياحية السعودية** للمتقدمين من مصر، وتشمل:

- السعر المعتمد للخدمة: **9,500 ج.م للفرد** (محسوب تلقائيًا ومتحقق منه على الواجهة والخادم وقواعد قاعدة البيانات).
- خدمة **باركود العمرة**: تُوضّح بشفافية كرسوم منفصلة (**4,500 ج.م**) عند طلبها منفصلة عن التأشيرة السياحية.
- قنوات التواصل الرسمية المعتمدة: الهاتف والواتساب `01060070093` (`+20 106 007 0093`)، البريد `Info@sauditouristvisa.online`، والنطاق المرجعي `https://sauditouristvisa.online`.

---

## 02 — البنية التقنية الفعلية (Tech Stack)

| الطبقة | التقنية والإصدار الفعلي |
| --- | --- |
| **الواجهة الأمامية** | React `19.0.1` + TypeScript `5.8` + React Router `7.13` + Tailwind CSS `4.1` |
| **أداة البناء والتجميع** | Vite `8.3` مع تقسيم المسارات (`React.lazy` + `Suspense`) وتقسيم حزم المزوّدين (`vendor-react`, `vendor-firebase`, `vendor-icons`) |
| **الخادم الخلفي (API)** | Node.js + Express `4.21` (`server.ts`) + Multer `2.1` لرفع المستندات مع فحص التوقيع الثنائي للملفات (Magic Bytes) |
| **قاعدة البيانات والمصادقة** | Firebase Cloud Firestore (معرف القاعدة: `ai-studio-nashkasauditouri-2a95419d-2f31-4111-bb11-1abcbb24cd06`) + Firebase Authentication (Google Sign-In مع صلاحيات RBAC متعددة الأدوار) |
| **الأيقونات والخطوط** | `lucide-react` + خط `Cairo` (عربي) وخط `Inter` (للأرقام) |
| **الاختبارات والتحقق** | Node Test Runner (`tsx --test`) + TypeScript (`tsc --noEmit`) + ESLint لقواعد `firestore.rules` |

---

## 03 — جميع المسارات والصفحات المعتمدة

### المسارات العامة (مفهرسة وتفاعلية)
- `/` — الصفحة الرئيسية (تُحمّل فورًا لتحسين سرعة العرض الأولي)
- `/saudi-electronic-tourist-visa` — دليل وتفاصيل التأشيرة السياحية الإلكترونية
- `/umrah-visa` — صفحة معلومات وتفاصيل تأشيرة العمرة وباركود العمرة
- `/apply` — نموذج التقديم متعدد الخطوات مع رفع الجواز والصورة الشخصية وحساب الإجمالي الفوري
- `/track` — متابعة حالة الطلب عبر رقم المرجع ورقم الهاتف مع عزل كامل للبيانات الحساسة
- `/faq` — الأسئلة الشائعة المنظمة مع البحث والفتح التدريجي
- `/contact` — صفحة التواصل المباشر وطلب معاودة الاتصال
- `/robots.txt` و `/sitemap.xml` — خريطة الموقع وتوجيهات الأرشفة (تمنع أرشفة `/admin` و`/api`)

### مسارات الإدارة والواجهات البرمجية
- `/admin/*` — لوحة الإدارة المحمية بصلاحيات الأدوار (`super_admin`، `operations_manager`، `visa_officer`، `support_agent`)، وتُحمّل كحزمة مستقلة عند الطلب فقط
- `GET /api/health` — فحص صحة الخادم والتخزين والقاعدة
- `POST /api/applications` — استقبال الطلبات الجديدة والتحقق من الملفات والسعر وتخزينها
- `GET /api/applications/track` — الاستعلام الآمن عن حالة الطلب
- `POST /api/leads` — حفظ طلبات الاستفسار والتواصل
- `POST /api/events/dispatch` — إرسال أحداث Meta Conversions API من الخادم مع منع التكرار
- `/api/admin/*` — واجهات إدارة الطلبات والمستندات والعملاء والفريق والتدقيق والتأكيدات

---

## 04 — المزايا المكتملة والأنظمة المركزية

1. **نظام التصميم والهوية البصرية (FINAL 01):** ملفات مركزية موحدة (`src/styles/design-tokens.css`، `src/styles/tokens.ts`، `docs/design-system/final-design-standard.md`) تضمن التباين (`WCAG 2.2 AA`)، أحجام اللمس (`>= 44px`)، التدرج الطباعي لخط `Cairo`، وتناوب الأسطح البصرية.
2. **المصدر الموحّد للمعلومات (SSOT):** جميع الأسعار وبيانات العلامة التجارية والتواصل في `src/constants/brand.ts` و`src/constants/content.ts` ومتطابقة مع الخادم وقواعد Firestore.
3. **نظام التقديم وحفظ البيانات:** حفظ مزدوج على الخادم وCloud Firestore مع مهلات زمنية آمنة (`AbortController`) تحافظ على بيانات المتقدم داخل النموذج عند انقطاع أو بطء الشبكة.
4. **نظام الخصوصية والتتبع:** إدارة موافقة المستخدم (`ConsentBanner` + `consentManager.ts`)، تنقية البيانات الشخصية (`piiGuard.ts`)، ودعم Meta Pixel وMeta CAPI مع توحيد `event_id` لمنع التكرار.
5. **نظام أتمتة تأكيدات واتساب (Make.com):** وحدة جاهزة (`server/makeWhatsapp.ts`) بآلية منع الإرسال المكرر وإعادة الإرسال اليدوي من لوحة الإدارة.

---

## 05 — ملخص الضوابط الأمنية وحماية البيانات

تم التحقق من تطبيق الضوابط التالية على مستوى الواجهة والخادم وقاعدة البيانات:

- **حماية قاعدة البيانات (`firestore.rules`):** سياسة رفض افتراضي (`allow read, write: if false`)، عزل كامل لبيانات العملاء والمستندات بحيث لا يقرأها إلا الموظفون المعتمدون، وتقييد استعلام التتبع العام بمفتاح مشفّر (`SHA-256`) دون كشف أرقام الهواتف أو المرفقات. واجتازت القواعد فحص `npx eslint firestore.rules` بدون أي أخطاء.
- **حماية واجهات الإدارة والمستندات:** التحقق من رموز Firebase ID Token عبر مفاتيح Google JWKS (مع مهلة `4s`)، ومقارنة آمنة زمنيًا (`crypto.timingSafeEqual`) للرمز الثابت عند تفعيله، والتحقق الصارم من نطاق مجلد الرفع (`path.resolve` + `path.sep`) مع ترويسات `Content-Security-Policy` و`Cache-Control: private, no-store` لمنع الخروج من المجلد أو عرض ملفات غير مصرح بها.
- **مكافحة التخمين والضغط (Rate Limiting):** تطبيق حدود معدّل الطلبات على التقديم (`20 / 15m`)، الاستفسارات (`30 / 15m`)، التتبع (`25 / 15m`) مع مطابقة صارمة لآخر 9 أرقام على الأقل، الأحداث (`120 / 15m`)، ومسارات الإدارة (`120 / 15m`).
- **معالجة الأخطاء بأمان:** استجابات JSON عربية موحّدة لرموز `400/404/429/500` في `/api/*` دون تسريب مسارات داخلية أو تفاصيل مكدّس الأخطاء، بالإضافة إلى `FirestoreErrorBoundary` على مستوى التطبيق لمنع الشاشات البيضاء.
- **حماية الملفات المرفوعة:** فحص التوقيع الثنائي الفعلي للملف (JPEG / PNG / WebP / PDF)، رفض ملفات PDF لصورة المتقدم الشخصية، وتحديد الحجم الأقصى (`10 MB` لكل ملف).

---

## 06 — متغيرات البيئة المطلوبة (`.env.example`)

> لا تُحفظ أي أسرار داخل الكود أو المستودع. جميع القيم التالية تُضبط في بيئة التشغيل فقط.

### متغيرات الواجهة الأمامية (`VITE_*`)
- `VITE_SITE_URL` — النطاق الإنتاجي للمنصة (مثال: `https://sauditouristvisa.online`)
- `VITE_NASHKA_PHONE` / `VITE_NASHKA_WHATSAPP` / `VITE_NASHKA_EMAIL` — بيانات التواصل عند الحاجة لتجاوز القيم الافتراضية المعتمدة
- `VITE_COMMERCIAL_REG_NO` / `VITE_TOURISM_LICENSE_NO` — اختياري (أرقام السجل التجاري والترخيص السياحي عند تفعيل عرضها)
- `VITE_SHOW_BANK_STATEMENT` — تفعيل/إخفاء خانة كشف الحساب (`true` افتراضيًا)
- `VITE_TRACKING_ENABLED` — تفعيل طبقة التتبع (`true` / `false`)
- `VITE_GTM_CONTAINER_ID` — معرّف Google Tag Manager (مثال: `GTM-XXXXXXX`)
- `VITE_META_PIXEL_ID` — معرّف Meta Pixel (الافتراضي الحالي في المنصة: `571071882231100`)
- `VITE_GA4_MEASUREMENT_ID` — معرّف Google Analytics 4 (`G-XXXXXXXXXX`)
- `VITE_META_CAPI_ENABLED` — تفعيل إرسال الأحداث للخادم من المتصفح (`true` / `false`)
- `VITE_TRACKING_DEBUG` — إبقاء القيمة `false` في الإنتاج

### متغيرات الخادم فقط (لا تُكشف للمتصفح أبدًا)
- `PORT` — منفذ الخادم (`3000`)
- `SITE_URL` — النطاق الإنتاجي لإنشاء `sitemap.xml` و`robots.txt`
- `ADMIN_ACCESS_TOKEN` — رمز وصول إداري اختياري إضافي للحالات الطارئة (يُفضّل الاعتماد الأساسي على تسجيل الدخول بحساب Google المعتمد)
- `META_CAPI_ENABLED` / `META_PIXEL_ID` / `META_ACCESS_TOKEN` / `META_GRAPH_API_VERSION` / `META_TEST_EVENT_CODE` — إعدادات Meta Conversions API
- `MAKE_WHATSAPP_WEBHOOK_URL` / `MAKE_WHATSAPP_WEBHOOK_SECRET` / `WHATSAPP_CONFIRMATION_TEMPLATE_NAME` / `WHATSAPP_CONFIRMATION_TEMPLATE_LANG` — إعدادات ربط إرسال تأكيدات واتساب عبر Make.com

---

## 07 — أوامر التشغيل والبناء والتحقق والاستعادة

```bash
# تثبيت الاعتماديات
npm install

# تشغيل بيئة التطوير (الخادم + الواجهة على المنفذ 3000)
npm run dev

# فحص الأنواع (TypeScript)
npm run lint

# تشغيل الاختبارات الآلية
npm test

# فحص قواعد أمان Firestore
npx eslint firestore.rules

# بناء نسخة الإنتاج
npm run build

# تشغيل نسخة الإنتاج
NODE_ENV=production npm start
```

### النسخة الاحتياطية والاستعادة (FINAL 02)
تم حفظ نسخة احتياطية كاملة للملفات المعدّلة قبل تنفيذ FINAL 02 في المجلد:
`.data/backups/final02_20261206/` مع ملف التوثيق وأوامر الاستعادة في `.data/backups/final02_20261206/MANIFEST.md`.

---

## 08 — حالة التكاملات الخارجية

| التكامل | الحالة الحالية | المطلوب من المالك عند الإطلاق |
| --- | --- | --- |
| **Firebase Auth & Cloud Firestore** | مهيّأ ومتصل بالمشروع | التأكد من إضافة النطاق الإنتاجي إلى Authorized Domains في Firebase Console |
| **Meta Pixel (المتصفح)** | جاهز ومرتبط بنظام الموافقة | التحقق من معرّف البيكسل النشط وضبط `VITE_TRACKING_ENABLED=true` |
| **Meta Conversions API (الخادم)** | جاهز برمجيًا (مع مهلة `5s` ومنع تكرار) | إدخال `META_ACCESS_TOKEN` وتفعيل `META_CAPI_ENABLED=true` في بيئة الاستضافة |
| **Google Tag Manager / GA4** | جاهز برمجيًا | إدخال `VITE_GTM_CONTAINER_ID` / `VITE_GA4_MEASUREMENT_ID` عند الرغبة بتفعيلها |
| **Make.com WhatsApp Confirmation** | جاهز برمجيًا (مع تحقق HTTPS ومنع التكرار) | إدخال `MAKE_WHATSAPP_WEBHOOK_URL` و`MAKE_WHATSAPP_WEBHOOK_SECRET` |

---

## 09 — القيود المعروفة وملاحظات الاعتماديات

1. **بيئة التحقق:** شملت الفحوصات المنفّذة في هذه البيئة بناء الإنتاج (`npm run build`)، فحص TypeScript (`npm run lint`)، الاختبارات الآلية (`npm test`)، فحص قواعد Firestore (`npx eslint firestore.rules`)، وقياس أحجام حزم الإنتاج. لم يتم تشغيل اختبار متصفح حي خارجي أو قياس ميداني لـ Core Web Vitals على نطاق إنتاجي حي.
2. **التخزين المحلي للملفات (`.data/uploads`):** عند النشر على استضافة سحابية مؤقتة (Stateless Containers)، يُنصح بربط مجلد `.data` بقرص تخزين دائم (Persistent Volume) أو الاعتماد على المرفقات المحفوظة سحابيًا في Firestore (مع مراعاة حد الحجم في المستندات).
3. **تدقيق الحزم (`bun audit`):** أظهر الفحص تحذيرات عابرة (Transitive Advisories) داخل تبعيات داخلية لـ `firebase` (`@grpc/grpc-js`، `websocket-driver`) وأداة التطوير `eslint` (`cross-spawn`، `minimatch`) غير المستخدمة في وقت تشغيل الإنتاج. يُنصح بتحديث `firebase` و`eslint` دوريًا عند توفر إصدارات فرعية متوافقة دون كسر التوافق.
4. **إعدادات المالك قبل التوجيه العام:**
   - ربط النطاق الرسمي (`sauditouristvisa.online`) وشهادة HTTPS في مزود الاستضافة.
   - إضافة النطاق في إعدادات Firebase Authentication (Authorized Domains).
   - إدخال مفاتيح `META_ACCESS_TOKEN` و`MAKE_WHATSAPP_WEBHOOK_URL` في متغيرات بيئة الاستضافة فقط.
   - إجراء طلب اختباري واحد ومراقبة ظهوره في `/admin` وتتبّعه عبر `/track` ثم أرشفته قبل إطلاق الحملات الإعلانية.
