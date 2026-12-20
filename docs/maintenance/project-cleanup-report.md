# تقرير التنظيف الهندسي العميق (المحدّث — الجولتان 1 و2) — NASHKA TOURISM

**التاريخ:** 2026-12-20  
**الإصدار:** Intelligent Project Cleaner Agent V1.0 (Pass 1 + Pass 2)  
**نطاق القياس النشط:** جميع ملفات المشروع الفعلية باستثناء `node_modules/` و`.git/` و`.aistudio/` و`.data/` و`dist/`.

---

## 1. لوحة النتائج النهائية (المقارنة الإجمالية)

| المؤشر | قبل التنظيف | بعد الجولتين (1 + 2) | التحسين |
|---|---:|---:|---:|
| حجم المشروع النشط | 11,257,337 بايت (10.74 MB) | 4,374,721 بايت (4.17 MB) | **-61.14% (-6.56 MB)** |
| حجم التخزين شاملاً أرشيفات الاستعادة المضغوطة | 11,257,337 بايت (10.74 MB) | 10,584,470 بايت (10.09 MB) | -5.98% (محفوظ خارج الشجرة النشطة) |
| عدد الملفات النشطة | 192 | 171 | **-23 ملفًا محذوفًا** (+2 ملفات صيانة: التقرير وسكربت الفحص) |
| عدد المجلدات النشطة | 53 | 53 | حذف مجلدين فارغين (`HeroPreview`, `public/assets/aistudio`) وإضافة `docs/maintenance`, `scripts` |
| حجم `public/` | 6,405,120 بايت (~6.11 MB) | 851,398 بايت (0.81 MB) | **-86.71%** |
| حجم `src/` | 4,295,680 بايت (~4.10 MB) | 2,962,230 بايت (2.83 MB) | **-31.04%** |
| حجم `src/assets/images/` | 2,750,000+ بايت (~2.62 MB) | 1,425,439 بايت (1.36 MB) | **-48%+** |
| حجم `node_modules/` | 176 MB | 176 MB | 0 (جميع التبعيات مستخدمة أو مطلوبة) |
| حجم JavaScript (`dist/assets`) | — | 3,062,436 بايت (2.92 MB) | بناء سليم |
| حجم CSS (`dist/assets`) | — | 298,184 بايت (291 KB) | بناء سليم (`finalDepth: 0`) |
| حجم الصور المجمّعة (`dist/assets`) | — | 1,674,345 بايت (1.60 MB) | تقليص مباشر بعد حذف 6 صور غير مستخدمة |
| أخطاء البناء (`vite build`) | 0 | 0 | ناجح |
| أخطاء TypeScript (`tsc --noEmit`) | 0 | 0 | ناجح |
| الاختبارات الناجحة (`npm test`) | 65 / 66 | 65 / 66 | مستقر (نفس الاختبار القديم #54 فقط) |
| الأصول العامة غير المستخدمة | 10 | **0** | 100% نظيف |
| صور `src/assets` غير المستخدمة | 9 | **0** | 100% نظيف |
| الملفات المكررة (SHA-256) | 0 | **0** | سليم |
| المجلدات الفارغة | 0 (بعدها ظهر 2 أثناء الحذف) | **0** | نظيف |
| المراجع المكسورة | 0 | **0** | سليم |

---

## 2. جميع الملفات المحذوفة (23 ملفًا — إجمالي 6,894,808 بايت / 6.58 MB محذوفة فعليًا)

### الجولة 1 — 16 ملفًا (5,765,934 بايت / 5.50 MB)
- **أصول `public/` مهجورة (9 ملفات):**
  1. `public/assets/aistudio/NASHKA_Interactive_Hero_1b8c0f9e.html` (2,067 KB)
  2. `public/assets/aistudio/____________________________________5bec2259.png` (1,637 KB)
  3. `public/assets/hero/interactive/01_scene__panorama.webp` (158 KB)
  4. `public/assets/hero/interactive/02_scene__gradient.webp` (383 KB)
  5. `public/assets/hero/interactive/03_scene__kingdom.webp` (201 KB)
  6. `public/assets/hero/interactive/04_scene__faisaliah.webp` (241 KB)
  7. `public/assets/hero/interactive/05_scene__kafd.webp` (273 KB)
  8. `public/assets/hero/interactive/06_scene__flag.webp` (139 KB)
  9. `public/assets/hero/interactive/07_traveler__original.webp` (108 KB)
- **صور `src/assets/images/` قديمة (3 ملفات):**
  10. `src/assets/images/dest_jeddah_redsea_1794656707699.jpg` (166 KB)
  11. `src/assets/images/dest_riyadh_skyline_1794656707534.jpg` (131 KB)
  12. `src/assets/images/makkah_haram_kaaba_1794659155936.jpg` (119 KB)
- **مكونات وصفحات ميتة (4 ملفات + مجلد `src/pages/HeroPreview/`):**
  13. `src/pages/HeroPreview/NashkaHeroPreviewPage.tsx` (صفحة معاينة غير مسجّلة في الراوتر)
  14. `src/sections/Hero/HeroVisaCard.tsx` (بطاقة تأشيرة قديمة مستبدلة بنموذج `08_scene__visa.webp`)
  15. `src/components/ui/SaudiGeometricPattern.tsx` (غير مستورد في أي مكان)
  16. `src/components/ui/SectionHeading.tsx` (مستبدل بـ `SectionHeader.tsx` وغير مستورد بالكود)

### الجولة 2 — 7 أصول ميتة كانت محجوزة بمفاتيح غير مستخدمة في `GENERATED_IMAGES` (1,128,874 بايت / 1.08 MB)
17. `public/assets/aistudio/c7e5c66b-2560-48a5-9fa8-c7b6760cf820_9063390b.webp` (216 KB — `heroAmbassadorVisa`) + إزالة المجلد الفارغ `public/assets/aistudio/`
18. `src/assets/images/hero_riyadh_kingdom_portrait_1794662637800.jpg` (116 KB — `heroRiyadhPortrait`)
19. `src/assets/images/umrah_custom_user.jpg` (139 KB — `umrahCourtyard`)
20. `src/assets/images/hero_saudi_tourism_1794656705960.jpg` (140 KB — `alulaNature`)
21. `src/assets/images/saudi_shopping_boulevard_1794659161007.jpg` (192 KB — `shoppingBoulevard`)
22. `src/assets/images/saudi_family_hospitality_1794682805497.jpg` (161 KB — `familyHospitality`)
23. `src/assets/images/riyadh_season_festival_1794682805164.jpg` (139 KB — `riyadhSeasonFestival`)

*(تم تنظيف الاستيرادات والمفاتيح السبعة الميتة المقابلة من `src/constants/content.ts`.)*

---

## 3. فحص `@keyframes` والتبعيات والبيانات

- **`@keyframes` في `src/index.css`:** جميع الـ 7 حركات المعرّفة (`nashkaImgShimmer`, `nashkaFadeIn`, `nashkaDrawerSlide`, `nashkaPanelReveal`, `nk-salon-arrive`, `nk-salon-folio-arrive`, `nkSectionArrive`) **مستخدمة فعليًا (`USED`)**.
- **`package.json`:** جميع التبعيات الأساسية وتبعيات التطوير مستخدمة أو مطلوبة للبناء والتدقيق والاختبارات؛ لم تُحذف أي مكتبة.
- **مجلد `.data/` (312 KB — محمي، لم يُحذف):**
  - `capi_events.sqlite` (4,096 B), `capi_events.sqlite-shm` (32,768 B), `capi_events.sqlite-wal` (276,072 B)
  - `applications.json`, `audit_logs.json`, `leads.json`, `trashed_customers.json` (2 B لكل ملف — سجلات فارغة)
  - لا توجد مجلدات `.data/backups/` أو `.data/visual_audit/` محلية متراكمة.
- **مجلد `.aistudio/` (177 MB):** خاص ببيئة منصة AI Studio الداخلية، خارج شجرة التطبيق، ولم يتم المساس به.

---

## 4. العناصر المحمية وغير المحسومة

- **محمية بسبب ارتباط مباشر بالاختبارات (`PROTECTED`):**
  - `src/components/NashkaHero.tsx` و`public/assets/hero/saudi-tourism.{avif,jpg,webp}` — *(تصحيح ملاحظة الجولة 1: الملف موجود وتقرؤه مباشرة `src/utils/validation.test.ts:786`، لذلك تمت حمايته وعدم حذفه)*.
  - `src/components/ui/DocumentIcons.tsx` (`validation.test.ts:511`)
  - `src/sections/Hero/HeroIcons.tsx` (`validation.test.ts:1304`)
  - `src/components/evisa/PreEligibilityModal.tsx` (`validation.test.ts:1957`)
- **عناصر نشطة أساسية (`ACTIVE` / `CRITICAL`):** `public/assets/hero/interactive/08_scene__visa.webp`، الشعارات (`nashka-logo-*`, `nashka-mark.png`, `nashka-og-card.jpg`)، `firestore.rules`، `firebase-blueprint.json`، `firebase-applet-config.json`، `.env.example`، `docs/`، ونظام التصميم المركزي (`design-tokens.css`, `tokens.ts`).
- **مسودات صفحات قريبة (`UNKNOWN` / `CONDITIONAL`):** `src/constants/electronicVisaContent.ts`، `src/constants/umrahContent.ts` (لم تُحذف).

---

## 5. النسخ الاحتياطية وتعليمات الاستعادة

جميع النسخ محفوظة ومُتحقق منها (`tar -tzf`) خارج شجرة المشروع النشطة:
1. **الجولة 1 (16 ملفًا):**  
   `/.aistudio/artifacts/brain/7a0f99e8-7e04-4b0c-b414-efd08f25a904/cleanup-backup-2026-12-20.tar.gz` (5,082,262 بايت)
2. **الجولة 2 (7 ملفات):**  
   `/.aistudio/artifacts/brain/7a0f99e8-7e04-4b0c-b414-efd08f25a904/cleanup-backup-pass2-2026-12-20.tar.gz` (1,127,487 بايت)

```bash
tar -xzf /.aistudio/artifacts/brain/7a0f99e8-7e04-4b0c-b414-efd08f25a904/cleanup-backup-2026-12-20.tar.gz
tar -xzf /.aistudio/artifacts/brain/7a0f99e8-7e04-4b0c-b414-efd08f25a904/cleanup-backup-pass2-2026-12-20.tar.gz
```

---

## 6. نظام منع تراكم الملفات مستقبلًا

1. **سكربت فحص قابل لإعادة الاستخدام (Read-only افتراضيًا):**  
   تم إنشاء `scripts/audit-project.mjs` وربطه بالأمر:
   ```bash
   npm run audit:cleanup
   ```
   يفحص الأصول العامة وأصول `src/assets/` غير المستخدمة، والملفات المكررة (SHA-256)، والمجلدات الفارغة دون أي تعديل أو حذف تلقائي.
2. **تحديث `.gitignore`:** إضافة `.vite/` و`.cache/` لمنع تراكم ملفات التخزين المؤقت.

---

## 7. نتائج التحقق النهائية

- `npm run audit:cleanup`: **0 أصول عامة غير مستخدمة، 0 أصول `src/assets` غير مستخدمة، 0 ملفات مكررة، 0 مجلدات فارغة**.
- `vite build`: **ناجح (0 أخطاء)**.
- `tsc --noEmit`: **ناجح (0 أخطاء)**.
- `npm test`: **`65 / 66`** (نفس الاختبار القديم #54 لفئات هيرو/ترقيم مستبدلة).
- الخادم المحلي `/`: **`HTTP 200`**.
- اللقطات البصرية الحية: غير متاحة في هذه البيئة لعدم توفر متصفح مخفي.
- لا يمكن الجزم بنسبة 100% بخلو الكود من أي تصدير ديناميكي خارج الفحص النصي والمراجع المباشرة، وقد تم الإفصاح بوضوح عن جميع العناصر المحمية وغير المحسومة أعلاه.
