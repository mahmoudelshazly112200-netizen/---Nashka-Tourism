# NASHKA DIGITAL VISUAL IDENTITY SYSTEM
# النظام المرجعي الموحد للهوية البصرية الرقمية — نشكا للسياحة

> **المرجعية التنفيذية:** يُمثّل هذا المستند المرجع الأعلى للهوية البصرية الرقمية لمنصة **نشكا للسياحة (`Nashka Tourism`)** الخاصة بخدمة **التأشيرة السياحية السعودية (`Saudi Tourist Visa`)**، وهو مرتبط ارتباطاً مباشراً بطبقات الرموز التصميمية في `src/styles/design-tokens.css` و`src/styles/tokens.ts`.
> **حالة الاعتماد:** وثيقة حوكمة معمارية وبصرية مُعتمدة بعد إتمام المراحل `PROMPT 01` حتى `PROMPT 06`.

---

## 01 — شخصية العلامة التجارية (`Brand Personality`)

تعكس الهوية البصرية الرقمية لشركة **نشكا للسياحة** توازناً مدروساً بين **الوقار المؤسسي** و**الفخامة الهادئة**:

1. **الاحترافية والموثوقية (`Institutional Authority`):** الانطباع الأول يشبه مكتباً استشارياً مرخصاً ومنظماً، لا موقعاً تجارياً صاخباً؛ لذلك يعتمد التصميم على مساحات بيضاء نقية، خطوط عربية هندسية واضحة، وحدود شعرية دقيقة.
2. **الشفافية والوضوح (`Transparent Precision`):** إبراز التفاصيل المالية (`9,500 جنيه`)، المدة الزمنية (`3 أيام عمل`)، والمستندات المطلوبة دون غموض أو إبهار زخرفي يشتت الانتباه.
3. **الفخامة المتزنة والهدوء (`Balanced Luxury & Calmness`):** حضور الذهب الشمباني (`#C9A13B`) بوصفه علامة قيمة وتمييز مدروسة فوق النيلي الملكي (`#2E2F7F`) والكحلي المعماري (`#1B1C54`)، مع تجنب التشبع المفرط أو التدرجات الصارخة.
4. **الراحة النفسية في الرحلة الرقمية (`Psychological Reassurance`):** إيقاع بصري مريح في اتجاه `RTL` يقود المسافر بسلاسة من الاطمئنان إلى الفهم ثم تقديم الطلب.

---

## 02 — مبادئ التصميم البصري (`Visual Design Principles`)

- **نظام الواحد الصحيح (`Single Source of Truth`):** تُستمد كل القيم البصرية من `src/styles/design-tokens.css` (طبقات `Tier 1 / Tier 2 / Tier 3`) و`src/styles/tokens.ts`.
- **الوضوح قبل الزخرفة (`Clarity Over Ornament`):** كل حد (`Border`) أو ظل (`Shadow`) أو لون يجب أن يؤدي وظيفة إدراكية (فصل مستوى، تحديد حالة، توجيه فعل).
- **انضباط الاستدارة (`Zero-Pill & Radius Discipline`):** الحفاظ الصارم على مقياس الاستدارة الهندسي (`8 / 10 / 12 / 14 / 16 / 20px`) ومنع الأزرار أو الشارات البيضاوية العشوائية (`rounded-full` مقتصر على الصور الدائرية والرموز الرقمية الدائرية فقط).
- **التناوب الإيقاعي للأسطح (`Rhythmic Surface Alternation`):** تناوب هادئ بين الأبيض النقي (`Canvas`) والرمادي السحابي (`Subtle`) مع كتل ارتكاز داكنة (`Dark Navy`) للتأكيد والثقة.

---

## 03 — هوية الألوان وتدرجها الوظيفي (`Color Identity & Token Mapping`)

تتبع الهوية البصرية **توزيعاً هرمياً صارماً** مرتبطاً مباشرة بالرموز التصميمية:

### أ. الألوان الأساسية للهوية (`Core Brand Colors`)
| الدور الوظيفي | الاسم المعتمد | القيمة Hex | الرمز المركزي CSS Variable | الاستخدام الحصري |
| :--- | :--- | :--- | :--- | :--- |
| اللون الأساسي التفاعلي | Royal Indigo | `#2E2F7F` | `--color-primary` (`--primitive-royal-700`) | العناوين الرئيسية `H1/H2`، أزرار التقديم الأساسية، الحالات النشطة، الروابط الرئيسية |
| الأساسي التفاعلي (تحويم) | Deep Hover Royal | `#232466` | `--color-primary-hover` (`--primitive-royal-800`) | حالة التحويم (`hover`) على الأزرار والأسطح الملكية |
| الداكن المعماري | Deep Architectural Navy | `#1B1C54` | `--color-primary-dark` (`--primitive-royal-900`) | التذييل (`Footer`)، قسم `Testimonials`، بطاقة التسعير وبطاقة `WhyNashka` الداكنة، نص فوق الأزرار الذهبية |
| الكحلي الليلي العميق | Midnight Dark Stage | `#12133D` | `--color-midnight-navy` (`--primitive-royal-950`) | التدرج اللوني لحماية تباين النصوص فوق الصور (`JourneySection` Scrim) |
| الذهبي التراثي | Nashka Heritage Gold | `#C9A13B` | `--color-gold` (`--primitive-gold-400`) | أزرار التحويل المميزة على الخلفيات الداكنة، الحدود النشطة، أيقونات الهيرو والتذييل |
| الذهبي عالي التباين | Accessible Gold Text | `#88681C` | `--color-gold-accessible` (`--primitive-gold-text-aa`) | **إلزامي** لأي نص أو ترقيم ذهبي فوق خلفيات فاتحة لتحقيق معيار `WCAG 2.2 AA` (`5.19:1` على الأبيض) — انظر `color-system.md` |
| الذهبي الناعم (سطح) | Gold Soft Tint | `#FBF7EC` | `--color-gold-soft` (`--primitive-gold-50`) | صناديق أيقونات الخطوات والمزايا المضمنة، الأكورديون المفتوح، بطاقة كشف الحساب |

### ب. الألوان المحايدة والأسطح (`Neutral & Ink Hierarchy`)
- **Canvas Surface (`--color-surface-canvas`):** `#FFFFFF` — الخلفية الرئيسية للهيرو والأقسام الفاتحة والبطاقات.
- **Subtle Surface (`--color-surface-subtle`):** `#F7F8FB` — خلفية الأقسام المتبادلة وخلفيات البطاقات الثانوية.
- **Primary Ink (`--color-text-primary`):** `#161616` — العناوين الفرعية والنصوص الأساسية.
- **Secondary Ink (`--color-text-secondary`):** `#4B5565` — الوصف والتفاصيل الإرشادية.
- **Hairline Border (`--color-border-hairline`):** `#DFE5EC` — الفواصل والحدود الهيكلية للبطاقات.

### ج. الألوان الدلالية (`Semantic Feedback`)
- **Success:** `#16A36A` / `#15803D` (`--color-success` / `--color-success-text`) على `#ECFDF5` — تأكيد الجاهزية والنجاح.
- **Warning:** `#C98515` / `#B45309` (`--color-warning` / `--color-warning-text`) على `#FFF8EB` — الملاحظات الشرطية.
- **Error:** `#DC3545` / `#B82534` (`--color-error` / `--color-error-hover`) على `#FEF2F2` — تنبيهات التحقق والأخطاء.

---

## 04 — الهوية الطباعية (`Typography Identity`)

- **الخط العربي الأساسي:** `'Cairo', system-ui, -apple-system, sans-serif` (`--font-arabic` / `--font-heading` / `--font-body`).
- **خط الأرقام واللاتينية:** `'Inter', 'Cairo', sans-serif` (`--font-nums`) مع خصائص `tabular-nums` و`dir="ltr"` و`[unicode-bidi:isolate]` للأرقام التسلسلية والأسعار والهواتف والتواريخ.
- **الأوزان المعتمدة فقط:** `400` (`--fw-regular`), `600` (`--fw-semibold`), `700` (`--fw-bold`).
- **الارتفاعات السطرية المرجعية:** `H1` (`1.25`)، `H2` (`1.35`)، `H3/H4` (`1.40`)، النصوص الموجزة (`1.50`)، الفقرات (`1.65`)، الأرقام البارزة (`1.15`).
- **توازن العرض القرائي (`Measure`):** أقصى عرض مريح للفقرات `44ch–44rem`، مع تناسق تام في `RTL`.

---

## 05 — نظام الشعار وقواعد استخدامه (`Logo System — NashkaLogo`)

تُدير وحدة `src/components/ui/NashkaLogo.tsx` كافة ظهورات شعار **نشكا للسياحة**:

1. **النسخة الفاتحة (`variant="light"`):**
   - الأصل: `/assets/nashka-logo-light-transparent.png`.
   - الاستخدام: الشريط العلوي (`Navbar`) على خلفية `#FFFFFF` وأي صفحة عامة ذات سطح فاتح.
   - الارتفاع المعياري في الهيدر (`size="header"`): من `32px` على الهاتف إلى `54px` على الشاشات فائقة العرض (`1920px+`).
2. **النسخة الداكنة (`variant="dark"`):**
   - الأصل: `/assets/nashka-logo-white-transparent.png`.
   - الاستخدام: التذييل (`Footer`) ولوحة الإدارة ذات الخلفية الكحلية `#1B1C54` (`--comp-footer-bg`).
3. **العلامة المختصرة (`variant="mark"`):**
   - الأصل: `/assets/aistudio/PROFILE_PICTURE-19_980081a6.jpg`.
   - الخلفية الحاضنة المعتمدة: `bg-[var(--color-primary-dark)]` (`#1B1C54`) بإطار مستدير `rounded-xl` (`12px`)؛ **يُمنع** استخدام ألوان زرقاء خارج اللوحة مثل `#171C91`.
4. **قواعد الحماية (`Clearspace & Integrity`):**
   - الحفاظ على هامش أمان لا يقل عن `8px` عمودياً و`12px` أفقياً داخل شريط التنقل.
   - استخدام `object-contain` مع `dir="ltr"` لضمان ثبات الشعار الثنائي (الرمز + كلمة `Nashka` + `نشكا للسياحة`) دون تشويه أو تمديد.

---

## 06 — الأشكال وزوايا الاستدارة (`Shape & Border-Radius Scale`)

يُحظر إدخال قيم استدارة خارج هذا الجدول المربوط بـ `src/styles/design-tokens.css`:

| الرمز | القيمة | الدور البصري |
| :--- | :--- | :--- |
| `--radius-xs` | `6px` | الروابط الفرعية المركّزة وأزرار النص الدقيقة |
| `--radius-sm` | `8px` | الشارات (`Badges`)، فواصل العناوين، شارات الأرقام |
| `--radius-control` | `10px` | صناديق الأيقونات (`NashkaIconBox`)، أزرار القائمة العائمة والأزرار الصغيرة |
| `--radius-md` / `--radius-btn` | `12px` | **كافة الأزرار وحقول الإدخال** (`--comp-btn-radius`, `--comp-input-radius`) |
| `--radius-panel` | `14px` | عناصر الأكورديون (`FaqAccordion`) ولوحات القائمة العائمة |
| `--radius-lg` / `--radius-card` | `16px` | البطاقات القياسية، بطاقات الصور، التقييمات، وخطوات التقديم |
| `--radius-xl` | `20px` | الحاويات المعمارية الكبرى (`Pricing`، `Benefits`، `VisaDetails`، `FinalCtaSection`) |
| `--radius-full` | `9999px` | **حصرياً** للصور الشخصية الدائرية، شارات ترقيم الخطوات (`01–05`)، والمُشغّل العائم الدائري |

---

## 07 — الأسطح والطبقات البصرية (`Surface & Layering Architecture`)

1. **منطق تناوب الأسطح في الصفحة الرئيسية (`HomePage`):**
   - `HeroSection`: `canvas` (`#FFFFFF`) مع توهج محيطي فائق الخفة خلف صورة المعالم.
   - `VisaDetailsSection`: `subtle` (`#F7F8FB`).
   - `VisaBenefitsSection`: `canvas` (`#FFFFFF`).
   - `RequiredDocumentsSection`: `subtle` (`#F7F8FB`).
   - `ApplicationStepsSection`: `canvas` (`#FFFFFF`).
   - `PricingSection`: `subtle` (`#F7F8FB`).
   - `WhyNashkaSection`: `canvas` (`#FFFFFF`).
   - `JourneySection`: `subtle` (`#F7F8FB`).
   - `TestimonialsSection`: `dark` (`#1B1C54`).
   - `FaqSection`: `canvas` (`#FFFFFF`).
   - `FinalCtaSection`: `subtle` (`#F7F8FB`).
   - `Footer`: `--comp-footer-bg` (`#1B1C54`).
2. **طبقات التراكب (`Z-Index Scale`):**
   `base (0)` -> `elevated (10)` -> `dropdown (40)` -> `sticky-nav (50)` -> `consent-banner (55)` -> `floating-cta (60)` -> `drawer-backdrop (65)` -> `drawer (70)` -> `modal (80)` -> `toast (90)`.

---

## 08 — الحدود والظلال والعمق (`Borders, Shadows & Elevation`)

- **الحدود (`Borders`):** الاعتماد الأساسي على الحد الشعري `1px solid var(--color-border-hairline)` (`#DFE5EC`) لتعريف البطاقات دون ثقل بصري. عند التركيز أو الاختيار أو التمييز الذهبي يُستخدم `--color-gold` أو `--color-gold-border`.
- **الظلال (`Shadows`):** ظلال زرقاء داكنة ناعمة وموحدة الشفافية مشتقة من الكحلي والملكي بدلاً من الرمادي الباهت:
  - `--shadow-card`: `0 2px 10px -6px rgba(46, 47, 127, 0.06)` (بطاقات قياسية).
  - `--shadow-card-hover`: `0 10px 24px -14px rgba(46, 47, 127, 0.14)` (بطاقات نشطة).
  - `--shadow-elevated`: `0 16px 36px -16px rgba(27, 28, 84, 0.18)` (حاويات البطولة والأقسام البارزة).
  - `--shadow-header-scrolled` / `--shadow-modal` / `--shadow-floating-cta` / `--shadow-floating-menu`.

---

## 09 — نظام الصور والمعالجة البصرية (`Imagery & Visual Treatment`)

1. **صورة الهيرو (`HeroSection`):** عمل فني معزول على خلفية نقية بتكوين متوازن (`aspect-square`, `object-contain`, `mix-blend-multiply`) مع ظل مدمج لطيف (`rgba(46,47,127,0.1)`).
2. **معرض الوجهات السعودية (`JourneySection`):** صور فوتوغرافية عالية الدقة (`16/10` أو `aspect-square` في الجوال، `lg:grid-rows-[240px/272px]` في الحاسوب) داخل `figure` بزوايا `16px` وحد `#DFE5EC`.
   - **قاعدة الحماية اللونية للنصوص:** يجب وجود طبقة تدرج سفلية من الكحلي الليلي (`--gradient-journey-scrim` بارتفاع `58%`) مع ظل نصي (`--shadow-journey-text`) لضمان وضوح الأسماء البيضاء (`الرياض`, `جدة`, `العُلا`, `مكة المكرمة`, `المدينة المنورة`) حتى فوق الرخام والساحات المضيئة.
3. **الصور الشخصية (`TestimonialsSection`):** صور دائرية (`48px–52px`, `object-cover object-top`) محاطة بإطار ذهبي خفيف (`border-[#C9A13B]/60`) مع بديل أحرف أولى داخل دائرة ملكية عند تعذر التحميل.
4. **حماية التحميل (`ResilientImage`):** جميع الصور داخل البطاقات تمر عبر `ResilientImage` لضمان عرض شيمر متدرج ثم بديل مؤسسي عند فشل المصدر دون أي أيقونة مكسورة.

---

## 10 — نظام الأيقونات وقواعد توحيدها (`Iconography System`)

1. **الأيقونات الخطية الموحدة (`Lucide + NashkaIcon`):**
   - المقاسات المعيارية: `18px` (`sm`), `20px` (`md`), `24px` (`lg`) بسُمك موحد `strokeWidth={1.85–1.9}`.
   - التوظيف اللوني داخل `NashkaIconBox`:
     - صندوق رمادي/ملكي (`--comp-icon-box-bg`): للمستندات الأولية ومعايير العمل.
     - صندوق ذهبي ناعم (`--comp-icon-box-gold-bg`): للمزايا المتضمنة في الباقة وخطوات التقديم ومستند البصمة المشروط.
2. **أيقونات الهيرو الهندسية (`HeroIcons.tsx`):** شبكة `24x24` بسمك `1.7` ولون `currentColor`.
3. **أيقونات المستندات المخصصة (`DocumentIcons.tsx`):** أيقونات خطية ثنائية اللون (`currentColor` + لمسة ذهبية `var(--color-gold, #C9A13B)`). يُحظر أي fallback ذهبي خارجي مثل `#D5A43B`.
4. **أيقونات مميزات التأشيرة التصويرية (`BenefitIcons.tsx`):** مصنفة كأيقونات توضيحية غنية (`rich spot illustrations`, `80x80` viewBox) مُجمّعة في قسم `VisaBenefitsSection` فقط.

---

## 11 — تصنيفات البطاقات الوظيفية (`Functional Card Categories`)

1. **بطاقات البيانات المصفوفية (`Specification Matrix` — `VisaDetailsSection`):** شبكة `gap-px` فوق `#DFE5EC` داخل إطار `20px` واحد؛ بدون ظلال فردية.
2. **بطاقة الاختيار والتفاصيل (`Interactive List + Spotlight` — `VisaBenefitsSection`, `WhyNashkaSection`):** قائمة صفوف متراصة مقترنة بلوحة ارتكاز عمودية (`Subtle` أو `Dark Navy #1B1C54`) تحتوي على `justify-center` وتباعد داخلي متماثل.
3. **بطاقة التسعير (`Hero Value Card` — `PricingSection`):** بطاقة سعر كحلية `#1B1C54` عالية التركيز بجانب بطاقة تفاصيل بيضاء لتفكيك التكلفة.
4. **بطاقات العملية (`Process Cards` — `ApplicationStepsSection`):** بطاقات بيضاء بشارات أرقام ملكية `01–05` متصلة بخط ذهبي.
5. **بطاقات الثقة والتقييمات (`Dark Testimonial Cards`):** `#232466` فوق `#1B1C54` مع حد `border-white/15` وتحويم ذهبي.

---

## 12 — التسلسل البصري للأزرار (`Button Visual Hierarchy`)

جميع الأزرار مبنية على `src/components/ui/Button.tsx` بارتفاع لمسي لا يقل عن `44px` (`sm`), `48px` (`md`), `52px` (`lg`) واستدارة موحدة `12px`:

1. **`primary` (`#2E2F7F` + نص أبيض):** الإجراء الأساسي على الأسطح الفاتحة (`قدّم طلبك الآن`).
2. **`gold` (`#C9A13B` + نص `#1B1C54`):** الإجراء التحويلي الأبرز على الأسطح الداكنة (`ابدأ طلبك` في التسعير و`FinalCtaSection` و`WhyNashkaSection`).
3. **`darkGlass` (`white/10` + حد `white/25`):** الإجراء الثانوي على الأسطح الداكنة (`تتبع طلب سابق`).
4. **`secondary` / `outline`:** الإجراءات المساندة على الخلفيات الفاتحة (`تتبع طلبك` في الهيدر، `طلب اتصال` في الأسئلة).
5. **`ghost` / `destructive`:** مسارات التنقل الخفيفة وإجراءات الحذف داخل اللوحة فقط.

---

## 13 — حالات التفاعل والاستجابة (`Interaction & Feedback States`)

- **التحويم (`Hover`):** انتقال ناعم (`180ms–220ms cubic-bezier(0.16, 1, 0.3, 1)`): تغميق طفيف للزر الأساسي أو إبراز الحد بالذهبي (`--comp-card-border-hover`) دون قفزات مبالغ فيها.
- **الضغط (`Active`):** انزياح مجهري منضبط (`active:translate-y-[0.5px]`).
- **التركيز (`Focus Visible`):** إطار `outline-2 outline-offset-2` باللون الملكي على الفاتح، أو الذهبي/الأبيض على الداكن.
- **تقليل الحركة (`Reduced Motion`):** احترام تلقائي لـ `prefers-reduced-motion: reduce` في `NashkaReveal` وأزرار التحويم.

---

## 14 — قواعد الاتساق البصري بين الأقسام (`Cross-Section Consistency Rules`)

1. جميع الأقسام تستخدم `NashkaSection` و`SectionHeading` لضمان تطابق المسافات الرأسية (`48 / 64 / 80px`) والعناوين الموحدة.
2. لا يُسمح ببطاقتين داكنتين متجاورتين رأسياً دون فاصل أو سطح متباين؛ لذلك تأتي `TestimonialsSection` الداكنة بعد `JourneySection` وقبل `FaqSection` البيضاء.
3. الترقيم التسلسلي (`01`, `02`, ...) يلتزم دائماً بـ `font-nums tabular-nums` مع `--color-gold-accessible` (`#88681C`) على الخلفيات الفاتحة لضمان التباين (`WCAG 2.2 AA`).

---

## 15 — الاستثناءات المعمارية المعتمدة (`Approved Visual Exceptions`)

1. **تدرجات `BenefitIcons.tsx` التوضيحية:** يُسمح مؤقتاً باستخدام درجات الأزرق التكميلية (`#1E25A8`, `#2A36BF`, `#161A8D`) ومعرّفات التدرج القائمة (بما فيها `nashkaLeadRoyal`) داخل أيقونات المزايا المرسومة حتى المرحلة المخصصة لتدقيق الألوان والأيقونات.
2. **التوهج المحيطي في الهيرو (`HeroSection`):** التدرج الشعاعي فائق الخفة (`opacity 0.045`) خلف صورة الحقيبة والمعالم معتمد لربط العمل الفني بالخلفية البيضاء.
3. **اتجاه محاذاة `SectionHeading`:** توسيط العناوين في الأقسام المصفوفية (`VisaDetails`, `Benefits`, `Steps`, `Pricing`, `Testimonials`, `Faq`) ومحاذاة البداية (`start`) في الأقسام ذات العمود الجانبي (`Documents`, `WhyNashka`, `Journey`).

---

## 16 — المحظورات البصرية (`Strict Visual Prohibitions`)

- **يُمنع** إدخال ألوان نيون أو درجات أزرق/ذهبي خارج اللوحة المعتمدة (`#D5A43B`, `#171C91` وغيرها).
- **يُمنع** وضع نصوص بيضاء فوق صور فوتوغرافية دون طبقة حماية لونية (`Scrim`) واضحة التباين.
- **يُمنع** استخدام أزرار أو شارات مستديرة بالكامل (`rounded-full` pill buttons).
- **يُمنع** تقليص المساحة اللمسية لأي عنصر تفاعلي عن `44×44px`.
- **يُمنع** تداخل العناصر العائمة (`FloatingWhatsApp` و`ConsentBanner`) مع أي محتوى أو تذييل.

---

## 17 — معايير القبول والتدقيق المستقبلية (`Future Acceptance Criteria`)

قبل اعتماد أي تعديل بصري مستقبلي أو إضافة قسم جديد، يجب التحقق من:
1. ربط كافة الألوان والظلال والاستدارات بـ `src/styles/design-tokens.css` (أو تسجيل التعارض رسمياً).
2. اجتياز الفحص الآلي في `src/utils/validation.test.ts` (`npm test`) دون أخطاء.
3. فحص لقطات الشاشة الفعلية عبر المقاسات المرجعية (`320` إلى `1920px`) مع `0px` تجاوز أفقي و`0` أخطاء تباين أو تراكب.
