# NASHKA MASTER COLOR SYSTEM
# النظام المركزي الشامل للألوان والتباين والتوازن اللوني — نشكا للسياحة

> **المرجعية التنفيذية:** يُمثّل هذا المستند المرجع الأعلى والملزم لإدارة الألوان والتباين في منصة **نشكا للسياحة (`Nashka Tourism`)** الخاصة بخدمة **التأشيرة السياحية السعودية (`Saudi Tourist Visa`)**، وهو متكامل ومتزامن آلياً مع `src/styles/design-tokens.css` و`src/styles/tokens.ts` ومستند الهوية البصرية `docs/design-system/visual-identity.md`.
> **حالة الاعتماد:** وثيقة حوكمة لونية وتباينية مُعتمدة وفق نتائج المراحل `PROMPT 01` حتى `PROMPT 07` ومعايير `WCAG 2.2 AA`.

---

## 01 — فلسفة الألوان (`Color Philosophy`)

تُبنى المنظومة اللونية لمنصة **نشكا للسياحة** على قاعدة إدراكية واضحة: **الثقة المؤسسية أولاً، ثم التوجيه الهادئ نحو الإجراء**. فالمسافر المصري الباحث عن تأشيرة سياحية سعودية (`7,400 جنيه` شامل الرسوم الحكومية وخدمات التقديم) يحتاج إلى بيئة رقمية توحي بالوقار، الدقة الحكومية المنظمة، والشفافية دون صخب إعلاني.

1. **الاقتصاد اللوني والصفاء (`Chromatic Restraint`):** تقييد الألوان الأساسية بالنيلي الملكي (`#2E2F7F`) والكحلي المعماري (`#1B1C54`) والذهب التراثي (`#C9A13B`) فوق أسطح بيضاء وسحابية نقية.
2. **الوظيفة قبل الزينة (`Color With Cognitive Purpose`):** لا يُضاف أي لون لأغراض التلوين العشوائي؛ بل لتحديد الهرمية، فصل الأقسام، إبراز السعر والضمانات، أو إظهار حالة التفاعل والتحقق.
3. **التكامل مع القابلية للوصول (`Accessibility By Architecture`):** كل درجة ذهبية أو حمراء أو خضراء أو حدود إدخال مضبوطة داخل الطبقتين `Tier 1` و`Tier 2` لتحقيق `WCAG 2.2 AA` افتراضياً دون اعتماد على اجتهاد فردي داخل الصفحات.

---

## 02 — التسلسل الهرمي للعلامة اللونية (`Brand Color Hierarchy`)

| المستوى | الدور الوظيفي | العائلة اللونية | الرمز الدلالي المعتمد | الوظيفة البصرية الحصرية |
| :--- | :--- | :--- | :--- | :--- |
| **المستوى الأول (الأساس القاعدي)** | الأسطح والقراءة | الأبيض النقي / السحابي / الحبر الداكن | `--color-surface-canvas` / `--color-surface-subtle` / `--color-text-primary` | خلفية 60%+ من الصفحة، النصوص الطويلة، البطاقات القياسية |
| **المستوى الثاني (الهوية المؤسسية)** | السلطة والهيكلة | النيلي الملكي والكحلي المعماري | `--color-primary` / `--color-primary-hover` / `--color-primary-dark` / `--color-midnight-navy` | العناوين `H1/H2`، أزرار التقديم على الفاتح، قسم `Testimonials`، `Footer`، لوحة السعر |
| **المستوى الثالث (التمييز والتحويل)** | التوجيه والقيمة | الذهب الشمباني والذهب عالي التباين | `--color-gold` / `--color-gold-accessible` / `--color-gold-star` / `--color-gold-soft` | أزرار التحويل على الداكن، الحدود النشطة، الأرقام التسلسلية المتوافقة مع `AA` |
| **المستوى الرابع (الدلالة والتنبيه)** | الاستجابة والتحقق | الأخضر / الكهرماني / القرمزي / الرمادي الواضح | `--color-success-text` / `--color-warning-text` / `--color-error-text` / `--color-control-border` | حالات النجاح والأخطاء وإطارات المدخلات وصناديق الاختيار (`>= 3:1`) |

---

## 03 — قاعدة التوازن اللوني 60–30–10 (`60-30-10 Color Balance Rule`)

لضمان الراحة النفسية والبصرية ومنع التشبع الزائد، تلتزم جميع صفحات المنصة بتوزيع المساحات اللونية التالي:

- **60% ألوان محايدة نظيفة (`Neutral Surfaces`):** الأبيض النقي (`#FFFFFF`) والرمادي السحابي (`#F7F8FB`) والفواصل الشعرية (`#DFE5EC`) — تمنح العين راحة قرائية واسعة وتبرز المحتوى القانوني والمستندات.
- **30% ألوان الهيكلية المؤسسية (`Royal & Architectural Navy`):** النيلي الملكي (`#2E2F7F`) والكحلي العميق (`#1B1C54`) في العناوين، شارات الخطوات، الهيدر، التذييل، وكتل الارتكاز الداكنة (`Pricing` و`WhyNashka` و`Testimonials`).
- **10% ألوان التمييز والدلالة (`Heritage Gold & Feedback`):** الذهب التراثي (`#C9A13B`) والذهب عالي التباين (`#88681C`) والذهب المضيء (`#F2C96B`) إلى جانب إشارات النجاح والتحذير والخطأ عند الحاجة فقط.

---

## 04 — التفسير النفسي والتسويقي للألوان (`Psychological & Conversion Rationale`)

1. **النيلي الملكي والكحلي المعماري (`#2E2F7F` / `#1B1C54`):** يرتبطان تاريخياً بالوثوقية الدبلوماسية والمؤسسات الرسمية وخدمات السفر عالية الدقة؛ ما يقلل تردد العميل قبل رفع جواز السفر وصورته الشخصية.
2. **الأبيض النقي والسحابي (`#FFFFFF` / `#F7F8FB`):** يعكسان الوضوح والشفافية المالية وعدم إخفاء أي رسوم إضافية عن سعر `7,400 جنيه`.
3. **الذهب الشمباني (`#C9A13B` / `#88681C`):** يرمز إلى الرقي العربي والخليجي المنسجم مع وجهة المملكة العربية السعودية دون فجاجة، ويوجه النظر تلقائياً نحو أزرار التحويل ومؤشرات الترتيب.
4. **الأحمر الدلالي المنضبط والأخضر الموثوق (`#B82534` / `#15803D`):** يمنحان وضوحاً فورياً في التحقق من النموذج (`VisaApplicationForm` و`TrackPage`) دون إرباك قرائي.

---

## 05 — نظام اللوحة الكامل ذو الطبقات الثلاث (`Full 3-Tier Palette System`)

يُدار النظام بالكامل عبر ملف واحد للحقيقة البرمجية `src/styles/design-tokens.css` ويُطابق برمجياً عبر `src/styles/tokens.ts`:

### أ. الطبقة الأولى — الرموز الأولية (`Tier 1: Primitive Colors`)
- **عائلة النيلي الملكي (`Royal Scale`):**
  `--primitive-royal-50: #F2F3FA`, `--primitive-royal-100: #E2E5F5`, `--primitive-royal-200: #C6CBEB`, `--primitive-royal-300: #9DA4DB`, `--primitive-royal-400: #6D74C3`, `--primitive-royal-500: #464DA3`, `--primitive-royal-600: #383B92`, `--primitive-royal-700: #2E2F7F`, `--primitive-royal-800: #232466`, `--primitive-royal-900: #1B1C54`, `--primitive-royal-950: #12133D`, `--primitive-royal-surface-card: #272973`.
- **عائلة الذهب التراثي (`Gold Scale`):**
  `--primitive-gold-50: #FBF7EC`, `--primitive-gold-100: #F5EBD0`, `--primitive-gold-200: #E8D6A4`, `--primitive-gold-300: #DBBE72`, `--primitive-gold-400: #C9A13B`, `--primitive-gold-500: #B8902E`, `--primitive-gold-600: #947221`, `--primitive-gold-text-aa: #88681C`, `--primitive-gold-active-bg: #B08828`, `--primitive-gold-highlight: #F2C96B`, `--primitive-gold-700: #7A5C19`, `--primitive-gold-800: #5E4612`, `--primitive-gold-900: #42310C`.
- **الأسطح والأحبار المحايدة (`Neutral & Ink Scale`):**
  `--primitive-white: #FFFFFF`, `--primitive-cloud: #F7F8FB`, `--primitive-gray-border: #DFE5EC`, `--primitive-gray-subtle: #EDF1F6`, `--primitive-sky-tint: #DCE3F5`, `--primitive-sky-rail: #E9EEF9`, `--primitive-sky-card-tint: #E4E9F6`, `--primitive-sky-soft: #EEF1FA`, `--primitive-warm-sand: #F7F1E2`, `--primitive-ink-black: #161616`, `--primitive-slate-muted: #4B5565`, `--primitive-slate-placeholder: #647084`, `--primitive-slate-border: #7E8A9D`.
- **الحالات الدلالية (`Semantic Primitives`):**
  `--primitive-success-700: #15803D`, `--primitive-success-600: #16A36A`, `--primitive-success-50: #ECFDF5`, `--primitive-warning-700: #B45309`, `--primitive-warning-600: #C98515`, `--primitive-warning-50: #FFF8EB`, `--primitive-error-700: #B82534`, `--primitive-error-600: #DC3545`, `--primitive-error-50: #FEF2F2`, `--primitive-whatsapp-green: #25D366`.

### ب. الطبقة الثانية والثالثة — الدلالية والمكوّنات (`Tier 2 & Tier 3`)
- ترتبط كل أسطح الواجهة وأزرارها ومدخلاتها برموز دلالية (`--color-*`) ومكوّنات (`--comp-*`) داخل `src/styles/design-tokens.css` (الأقسام `2.1` و`2.2` و`3.1–3.7`).

---

## 06 — خريطة الألوان الدلالية (`Semantic Color Mapping`)

| الرمز الدلالي CSS Variable | القيمة المرجعية | الدور الحصري |
| :--- | :--- | :--- |
| `--color-surface-canvas` | `#FFFFFF` | الخلفية الفاتحة الأساسية والبطاقات المرتفعة |
| `--color-surface-subtle` | `#F7F8FB` | الأقسام المتبادلة وخلفيات البطاقات الثانوية |
| `--color-surface-dark` / `--color-primary-dark` | `#1B1C54` | الأقسام الداكنة (`Testimonials`، `Footer`) ونص الأزرار الذهبية |
| `--color-surface-dark-card` | `#272973` | بطاقات التقييم الداكنة في حالة التفاعل |
| `--color-midnight-navy` | `#12133D` | أساس التدرج الواقي فوق الصور الداكنة (`--gradient-journey-scrim`) |
| `--color-primary` / `--color-primary-hover` | `#2E2F7F` / `#232466` | العناوين الأساسية، أزرار التقديم، الروابط، حالات التركيز |
| `--color-gold` / `--color-gold-hover` / `--color-gold-active` | `#C9A13B` / `#B8902E` / `#B08828` | أزرار التحويل الذهبية وحالاتها الثلاث فوق `#1B1C54` |
| `--color-gold-accessible` | `#88681C` | **إلزامي** لجميع النصوص والشارات والأيقونات الذهبية الصغيرة فوق الفاتح |
| `--color-gold-star` | `#F2C96B` | النجوم والشارات المضيئة فوق الخلفيات الداكنة `#1B1C54` / `#232466` |
| `--color-text-primary` / `--color-text-secondary` | `#161616` / `#4B5565` | النص الأساسي والوصف التفسيري |
| `--color-control-border` | `#7E8A9D` | حدود حقول الإدخال وصناديق الاختيار (`>= 3:1` وفق `WCAG 1.4.11`) |
| `--color-error-text` / `--color-error-bg` | `#B82534` / `#FEF2F2` | نصوص الأخطاء وشارات الفشل |
| `--color-success-text` / `--color-success-bg` | `#15803D` / `#ECFDF5` | نصوص الجاهزية والنجاح ورسائل الاعتماد |

---

## 07 — معايير التباين والتحديثات الإلزامية (`WCAG 2.2 AA Contrast Standards`)

اعتمدت المنظومة الحدود الدنيا الصارمة لمعيار `WCAG 2.2 Level AA`:
- **النص العادي (`< 18pt / < 14pt bold`):** `>= 4.5:1`.
- **النص الكبير (`>= 18pt / >= 14pt bold`) وشارات العناصر والحدود التفاعلية (`WCAG 1.4.11`):** `>= 3.0:1`.

### إصلاحات التباين المعتمدة (قبل vs بعد):
1. **النص الذهبي على الأسطح الفاتحة (`--color-gold-accessible`):** تغيّر من `#947221` (فشل `4.48:1` على الأبيض و`4.22:1` على `#F7F8FB` و`4.18:1` على `#FBF7EC`) إلى **`#88681C`** ليحقق **`5.19:1`** على الأبيض و**`4.89:1`** على السحابي و**`4.85:1`** على `#FBF7EC` و**`4.61:1`** على `#F7F1E2`.
2. **حالة الضغط للزر الذهبي (`--color-gold-active`):** تغيّرت الخلفية النشطة من `#A68025` (`4.28:1` مع `#1B1C54`) إلى **`#B08828`** ليحقق **`4.77:1`**.
3. **رسائل الخطأ الدلالية (`--color-error-text`):** انتقلت نصوص الأخطاء من `#DC3545` (`4.14:1` على `#FEF2F2` و`3.97:1` على `#FDECEE`) إلى **`#B82534`** لتحقق **`5.73:1`** على `#FEF2F2` و**`6.00:1`** على الأبيض.
4. **رسائل النجاح والتأكيد (`--color-success-text`):** توحّدت نصوص النجاح فوق الأبيض والأسطح الفاتحة إلى **`#15803D`** (`5.02:1` على الأبيض و`4.79:1` على `#ECFDF5`) بدلاً من `#16A36A` (`3.24:1`).
5. **حدود الحقول وصناديق الاختيار (`--color-control-border`):** رُقّيت الحدود غير المحددة من `#CBD5E1` (`1.48:1`) و`#DFE5EC` (`1.26:1`) إلى **`#7E8A9D`** لتحقق **`3.49:1`** على الأبيض و**`3.29:1`** على `#F7F8FB` (`>= 3.0:1`).
6. **طبقة حماية الصور (`--gradient-journey-scrim`):** تعزّزت طبقة التدرج الداكن إلى ارتفاع `58%` وبنقاط توقف كثيفة من الكحلي الليلي (`0.96 -> 0.88 -> 0.56 -> 0`) مع `--shadow-journey-text` لحماية النصوص البيضاء فوق أكثر البكسلات إشراقاً.

---

## 08 — مصفوفة التباين النصي (`Text Contrast Matrix`)

| اللون الأمامي (`Foreground`) | السطح الخلفي (`Background`) | نسبة التباين المحققة | التوافق مع `WCAG 2.2 AA` |
| :--- | :--- | :--- | :--- |
| `#161616` (`--color-text-primary`) | `#FFFFFF` (`--color-surface-canvas`) | **`17.92:1`** | اجتياز `AAA` / `AA` |
| `#161616` (`--color-text-primary`) | `#F7F8FB` (`--color-surface-subtle`) | **`16.90:1`** | اجتياز `AAA` / `AA` |
| `#4B5565` (`--color-text-secondary`) | `#FFFFFF` (`--color-surface-canvas`) | **`7.49:1`** | اجتياز `AAA` / `AA` |
| `#4B5565` (`--color-text-secondary`) | `#F7F8FB` (`--color-surface-subtle`) | **`7.06:1`** | اجتياز `AAA` / `AA` |
| `#2E2F7F` (`--color-primary`) | `#FFFFFF` (`--color-surface-canvas`) | **`11.09:1`** | اجتياز `AAA` / `AA` |
| `#2E2F7F` (`--color-primary`) | `#F7F8FB` (`--color-surface-subtle`) | **`10.46:1`** | اجتياز `AAA` / `AA` |
| `#88681C` (`--color-gold-accessible`) | `#FFFFFF` (`--color-surface-canvas`) | **`5.19:1`** | اجتياز `AA` |
| `#88681C` (`--color-gold-accessible`) | `#F7F8FB` (`--color-surface-subtle`) | **`4.89:1`** | اجتياز `AA` |
| `#88681C` (`--color-gold-accessible`) | `#FBF7EC` (`--color-gold-soft`) | **`4.85:1`** | اجتياز `AA` |
| `#88681C` (`--color-gold-accessible`) | `#F7F1E2` (`--color-warm-sand`) | **`4.61:1`** | اجتياز `AA` |
| `#1B1C54` (`--color-primary-dark`) | `#C9A13B` (`--color-gold`) | **`6.43:1`** | اجتياز `AA` |
| `#1B1C54` (`--color-primary-dark`) | `#B8902E` (`--color-gold-hover`) | **`5.29:1`** | اجتياز `AA` |
| `#1B1C54` (`--color-primary-dark`) | `#B08828` (`--color-gold-active`) | **`4.77:1`** | اجتياز `AA` |
| `#FFFFFF` (`--color-text-inverse`) | `#1B1C54` (`--color-primary-dark`) | **`15.49:1`** | اجتياز `AAA` / `AA` |
| `#DCE3F5` (`--color-text-inverse-muted`) | `#1B1C54` (`--color-primary-dark`) | **`12.16:1`** | اجتياز `AAA` / `AA` |
| `#F2C96B` (`--color-gold-star`) | `#1B1C54` (`--color-primary-dark`) | **`10.03:1`** | اجتياز `AAA` / `AA` |
| `#B82534` (`--color-error-text`) | `#FEF2F2` (`--color-error-bg`) | **`5.73:1`** | اجتياز `AA` |
| `#15803D` (`--color-success-text`) | `#ECFDF5` (`--color-success-bg`) | **`4.79:1`** | اجتياز `AA` |

---

## 09 — ألوان الأزرار وحالاتها التفاعلية (`Button & Interactive State Colors`)

تدار كافة الأزرار عبر `src/components/ui/Button.tsx` والرموز `3.3` في `design-tokens.css`:

| النوع (`Variant`) | الخلفية الافتراضية | التحويم (`Hover`) | الضغط (`Active`) | النص | التركيز (`Focus Ring`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `primary` | `--comp-btn-primary-bg` (`#2E2F7F`) | `--comp-btn-primary-bg-hover` (`#232466`) | `--comp-btn-primary-bg-active` (`#1B1C54`) | `--color-white` (`#FFFFFF`) | `--color-focus-ring` |
| `gold` | `--comp-btn-gold-bg` (`#C9A13B`) | `--comp-btn-gold-bg-hover` (`#B8902E`) | `--comp-btn-gold-bg-active` (`#B08828`) | `--comp-btn-gold-text` (`#1B1C54`) | `--color-focus-ring-dark` |
| `secondary` | `--comp-btn-secondary-bg` (`#EEF1FA`) | `--comp-btn-secondary-bg-hover` (`#DCE3F5`) | `--color-border-subtle` | `--comp-btn-secondary-text` (`#2E2F7F`) | `--color-focus-ring` |
| `outline` | `--comp-btn-outline-bg` (`#FFFFFF`) | `--color-surface-subtle` (`#F7F8FB`) | `--color-border-subtle` | `--comp-btn-outline-text` (`#2E2F7F`) | `--color-focus-ring` |
| `darkGlass` | `rgba(255,255,255,0.10)` | `rgba(255,255,255,0.18)` | `rgba(255,255,255,0.22)` | `#FFFFFF` + حدود `white/25` | `--color-focus-ring-dark` |
| `destructive` | `--comp-btn-destructive-bg` (`#FEF2F2`) | `--color-error-border` | `--color-error-hover` | `--comp-btn-destructive-text` (`#B82534`) | `--color-error-text` |

---

## 10 — قواعد ألوان البطاقات والأسطح والمدخلات (`Card, Surface & Form Color Rules`)

1. **فصل البطاقة عن القسم:** أي بطاقة فوق `--color-surface-canvas` (`#FFFFFF`) تستخدم حدوداً شعرية `1px solid var(--color-border-hairline)` أو خلفية `--color-surface-subtle` (`#F7F8FB`)؛ والبطاقات فوق السحابي تستخدم خلفية `#FFFFFF` وحدود `--color-border-hairline`.
2. **البطاقة المميزة (`Gold Soft Highlight`):** تُستخدم حصراً للمسارات النشطة وبطاقة كشف الحساب والمستند المشروط (`bg-[var(--color-gold-soft)]` + حدود `--color-gold` / `--color-gold-border`).
3. **حقول الإدخال والاختيار (`FormControls`):** تستخدم حدوداً واضحة `--comp-input-border` (`#7E8A9D`) لضمان تمييز الحقول بسهولة على الهواتف وفي الإضاءة العالية (`>= 3:1`)، وتتحول إلى `--color-primary` عند التركيز أو `--color-error-text` عند الخطأ.

---

## 11 — قواعد الأقسام الفاتحة مقابل الداكنة (`Light vs Dark Section Rules`)

1. **منع التتابع الداكن:** لا يجوز وضع قسمين داكنين أو بطاقتين داكنتين كبيرتين متلاصقتين دون سطح فاتح فاصل (`Canvas` أو `Subtle`)؛ ولذلك تقع `TestimonialsSection` (`--color-surface-dark`) بين `JourneySection` (`#F7F8FB`) و`FaqSection` (`#FFFFFF`).
2. **النص على السطح الداكن:** يُحظر استخدام أي نص رمادي باهت (`#4B5565`) أو ذهبي قاتم (`#88681C`/`#947221`) فوق `#1B1C54` أو `#232466`؛ بل يُستخدم حصراً `#FFFFFF` (`--color-text-inverse`), `#DCE3F5` (`--color-text-inverse-muted`), و`#F2C96B` (`--color-gold-star`).

---

## 12 — قواعد تباين الصور والطبقات الواقية (`Image & Overlay Contrast Rules`)

- **طبقة الحماية فوق الصور الفوتوغرافية (`Scrim Rule`):** كل نص أبيض أو ذهبي يعلو صورة فوتوغرافية (`JourneySection`, `ElectronicTouristVisaPage` hero showcase, `UmrahVisaPage`) يجب أن يستقر فوق `bg-[image:var(--gradient-journey-scrim)]` بارتفاع `>= 58%` مع تطبيق `[text-shadow:var(--shadow-journey-text)]` لضمان عدم اختلاط الحروف البيضاء بملامح الرخام أو الأضواء.
- **الصور الشخصية والبدائل (`Avatars`):** تحاط صور التقييمات بإطار `--color-gold/60` على خلفية ملكية داكنة مع بديل نصي عالي التباين عند تعذر التحميل.

---

## 13 — قواعد ألوان الأيقونات (`Icon Color Rules`)

1. **الأيقونات الخطية الموحدة (`NashkaIcon` و`Lucide`):** تلتزم بأدوار `--color-primary`, `--color-gold-accessible` على الفاتح، `--color-gold-star` على الداكن، و`--color-error-text` للحالات التحذيرية الحذفية.
2. **أيقونات المستندات ثنائية اللون (`DocumentIcons.tsx`):** تعتمد `currentColor` للأجزاء الملكية و`var(--color-gold, #C9A13B)` لللمسة الذهبية (دون أي hex بديل خارج اللوحة).
3. **أيقونات المزايا التوضيحية (`BenefitIcons.tsx`):** تُحافظ على عملها الفني الكامل ومعرّفات التدرج القائمة (بما فيها `nashkaLeadRoyal`) كاستثناء موثق ومعتمد دون تعديل.

---

## 14 — إرشادات القابلية للوصول (`Accessibility Guidelines`)

1. **عدم الاعتماد على اللون وحده (`Non-Color Indicators`):** الأخطاء وحالات النجاح والاختيار التبويبي تقترن دائماً بنص وصفي، أيقونة دلالية، أو سمة `aria-invalid` / `aria-selected` / `aria-expanded`.
2. **مؤشر التركيز الدائم (`Focus Visibility`):** كل زر ورابط وحقل يلتزم بـ `outline-2 outline-offset-2` واضح التباين (`--color-focus-ring` على الفاتح، `--color-focus-ring-dark` على الداكن).
3. **اتساق الدلالات اللونية:** اللون `#2E2F7F` للإجراء والمعلومات، `#B82534` للخطأ، `#15803D` للنجاح، و`#88681C`/`#C9A13B` للتمييز والتوجيه.

---

## 15 — المحظورات الصارمة والاستثناءات الموثقة (`Strict Prohibitions & Approved Exceptions`)

### المحظورات الصارمة:
- **يُمنع** استخدام `#C9A13B` أو `#947221` أو `#F2C96B` كنص أو أيقونة صغيرة فوق الخلفيات الفاتحة (`#FFFFFF`, `#F7F8FB`, `#FBF7EC`).
- **يُمنع** إدخال قيم Hex عشوائية أو درجات أزرق/ذهبي خارج الرموز المركزية (مثل `#171C91`, `#D5A43B`, `#D5AD47`, `#070B3A`, `#0B0E42`).
- **يُمنع** إعادة استخدام حدود `#CBD5E1` أو `#DFE5EC` لحقول الإدخال وصناديق الاختيار التفاعلية.
- **يُمنع** عرض نص أبيض فوق أي صورة دون طبقة `--gradient-journey-scrim`.

### الاستثناءات الموثقة والمعتمدة:
1. **`src/sections/Benefits/BenefitIcons.tsx`:** الرسومات التوضيحية الغنية وتدرجات الأزرق ومُعرّف `nashkaLeadRoyal` مستثناة بالكامل لحفظ التكوين الفني المعتمد.
2. **أيقونة علامة واتساب `#25D366` (`--primitive-whatsapp-green`):** مستثناة داخل حاويتها المخصصة احتراماً للهوية التجارية الرسمية لـ WhatsApp.
3. **لوحة الإدارة (`src/pages/Admin/*`):** مستثناة من إعادة التصميم اللوني في هذه المرحلة للحفاظ على استقرار أدوات الإدارة الداخلية.
4. **الصور الفوتوغرافية (`src/assets/images/*`):** محفوظة دون فلاتر تلوين مضافة.
5. **الاحتياط البرمجي في `src/components/ui/DocumentIcons.tsx`:** صيغة `var(--color-gold, #C9A13B)` مقبولة كقيمة fallback لمتغير CSS الرسمي.

---

## 16 — قواعد الحوكمة والاعتماد (`Governance & Approval Rules`)

1. يُحظر كتابة ألوان `Hex` أو `rgba` مباشرة داخل المكونات أو الصفحات العامة الجديدة؛ ويجب استهلاك متغيرات `--color-*` و`--comp-*` من `src/styles/design-tokens.css` أو `NASHKA_DESIGN_TOKENS` من `src/styles/tokens.ts`.
2. أي تحديث مستقبلي للوحة الألوان يتطلب:
   - تحديث `src/styles/design-tokens.css` و`src/styles/tokens.ts` بالتوازي.
   - تحديث هذه الوثيقة (`docs/design-system/color-system.md`) و`docs/design-system/visual-identity.md`.
   - اجتياز جميع اختبارات التباين والتطابق في `src/utils/validation.test.ts` (`npm test`) والفحص البصري الفعلي عبر جميع المقاسات.
