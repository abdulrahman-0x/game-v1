# مطعم على مزاجك 🍳

[![Build & Package](https://github.com/abdulrahman-0x/game-v1/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/abdulrahman-0x/game-v1/actions/workflows/build.yml)

لعبة إدارة مطعم ثنائية الأبعاد بالعربية: استقبل الزبائن، افهم أمزجتهم، جهّز الأطباق بدقة وسرعة، وطوّر مطعمك قبل أن ينتهي اليوم.

## محتويات الحزمة (ZIP)

```
mataam-ala-mazajak/
├── .github/workflows/    ← GitHub Action للبناء والتغليف
├── dist/                 ← نسخة جاهزة للتشغيل (مبنية بـ Vite) — ابدأ من هنا
├── src/                   ← كود المصدر (React + TypeScript + Three.js)
├── public/                ← ملفات ثابتة
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── metadata.json
├── .env.example
└── README.md              ← هذا الملف
```

## التشغيل السريع (النسخة المبنية)

اللعبة تحتاج أن تُخدَم من خادم محلي (لا تفتح `dist/index.html` بالنقر المباشر، لأن المتصفح يمنع تحميل الوحدات من `file://`).

من داخل مجلد المشروع:

```bash
# الطريقة 1: عبر Node
npm install
npm run preview

# الطريقة 2: أي خادم ملفات ثابتة، مثال:
python3 -m http.server 8080 --directory dist
```

ثم افتح: <http://localhost:8080>

> ملاحظة: يجب خدمة الملفات من **جذر** الخادم، لأن مسارات الصور مطلقة (`/src/assets/...`).

## التشغيل للتطوير

```bash
npm install --legacy-peer-deps   # مطلوب بسبب تعارض peer dependencies بين vite 8 والحزم المرافقة
npm run dev                      # http://localhost:3000
```

أوامر أخرى:

```bash
npm run build     # إنتاج dist/
npm run preview   # معاينة النسخة المبنية
npm run lint      # فحص TypeScript (tsc --noEmit)
```

## التقنيات

- **React 19 + TypeScript** لواجهة اللعبة
- **Vite 8** للبناء والتطوير
- **Tailwind CSS 4** للتنسيق (RTL كامل)
- **Three.js** للمشهد ثلاثي الأبعاد لمنضدة المطبخ
- **Motion** للحركات، **Lucide** للأيقونات
- **Web Audio** لمؤثرات الصوت (بدون ملفات صوت خارجية)

## التكامل المستمر (GitHub Actions)

الملف: `.github/workflows/build.yml`

يشغّل تلقائيًا عند الدفع إلى `main`، وعند كل Pull Request نحو `main`، وعند إنشاء وسم `v*`، ويمكن تشغيله يدويًا من تبويب **Actions** (زر *Run workflow*).

ما يفعله:

1. تثبيت Node.js 22 وتشغيل `npm ci --legacy-peer-deps` مع تخزين مؤقت للحزم.
2. فحص TypeScript (`npm run lint`).
3. البناء (`npm run build`).
4. **اختبار دخان** للنسخة المبنية: يشغّل خادمًا مؤقتًا ويتأكد أن `index.html` والـJS والـCSS وصور الزبائن تُرجع `200`.
5. تجهيز الحزمة `mataam-ala-mazajak.zip`.
6. رفع مخرجين كـ Artifacts (مدة الحفظ 30 يومًا):
   - `mataam-ala-mazajak-dist` — مجلد `dist/` جاهز للنشر.
   - `mataam-ala-mazajak-zip` — نفس ملف ZIP الذي استلمته.

**تحميل الحزمة:** تبويب *Actions* ← آخر تشغيل ناجح ← قسم *Artifacts* أسفل الصفحة.

**إصدار رسمي:** أنشئ وسمًا وسيُرفق الملف تلقائيًا بإصدار GitHub:

```bash
git tag v1.0.0
git push origin v1.0.0
```

> لم أُضِف نشرًا تلقائيًا على GitHub Pages لأن اللعبة تستخدم مسارات مطلقة (`/assets`, `/src/assets`)، وPages لمشروع ما يخدم الموقع تحت مسار فرعي مثل `/game-v1/`؛ لذلك يبقى `dist/` جاهزًا لاستضافة تخدم من الجذر (Netlify/Vercel/Cloudflare أو نطاق مخصص).

## النشر

مجلد `dist/` مستقل تمامًا: ارفعه كما هو إلى أي استضافة ملفات ثابتة
(Netlify، Vercel، GitHub Pages بمسار جذري، Cloudflare Pages، أو خادم Nginx).

## ملاحظات

- لا توجد مفاتيح API مطلوبة لتشغيل اللعبة؛ ملف `.env.example` مرفق للتوافق فقط.
- الصور والشخصيات مضمّنة داخل `src/assets/images` ومنسوخة تلقائيًا إلى `dist/` أثناء البناء.
