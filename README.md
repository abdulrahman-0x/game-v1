# مطعم على مزاجك 🍳

[![Build & Package](https://github.com/abdulrahman-0x/game-v1/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/abdulrahman-0x/game-v1/actions/workflows/build.yml)

لعبة إدارة مطعم ثنائية الأبعاد بالعربية: استقبل الزبائن، افهم أمزجتهم، جهّز الأطباق بدقة وسرعة، وطوّر مطعمك قبل أن ينتهي اليوم.

## محتويات الحزمة (ZIP)

```
mataam-ala-mazajak/
├── .github/workflows/    ← GitHub Action للبناء والتغليف
├── dist-offline/
│   └── index.html         ← ⭐ نسخة أوفلاين: ملف واحد، افتحه بالنقر المزدوج فورًا
├── dist/                  ← نسخة للاستضافة على خادم (Vite build)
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

## ليه تظهر شاشة بيضاء عند فتح `index.html`؟

النسخة العادية من Vite تُنتج:

```html
<script type="module" src="/assets/index-xxxx.js"></script>
```

والمتصفح **يحجب** هذا النوع من الملفات عند فتح الصفحة من القرص مباشرة (`file://`):

- وحدات ES (`type="module"`) لا تُحمَّل من `file://` لأسباب أمنية (CORS).
- المسارات المطلقة (`/assets/...`, `/src/assets/...`) تعني جذر القرص `C:\` أو `/` وليس مجلد المشروع.

النتيجة: الصفحة تُفتح لكنها تبقى فارغة. الحل إمّا خادم محلي، أو **النسخة الأوفلاين** أدناه.

## ⭐ التشغيل المباشر بدون خادم

افتح الملف:

```
dist-offline/index.html
```

بالنقر المزدوج في أي متصفح. هذه نسخة **ملف واحد** (~5.6 ميجابايت):

- JavaScript وCSS مضمّنان داخل الصفحة (بدون أي طلب ملفات خارجية).
- الصور الست مضمّنة كـ base64.
- لا تحتاج Node ولا خادم ولا إنترنت (الخطوط فقط تُحمَّل من Google، ولو انقطعت يعمل البديل).

لتوليدها من المصدر:

```bash
npm install --legacy-peer-deps
npm run build:offline
```

> ملاحظة: النسخة الأوفلاين مخصّصة للعب المباشر/التوزيع. للاستضافة استخدم `dist/` مع خادم يخدم من الجذر.

## التشغيل عبر خادم محلي (نسخة dist)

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
npm run build           # إنتاج dist/ (للاستضافة)
npm run build:offline   # إنتاج dist-offline/index.html (ملف واحد يعمل بالنقر المزدوج)
npm run preview         # معاينة النسخة المبنية
npm run lint           # فحص TypeScript (tsc --noEmit)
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
3. البناء (`npm run build`) ثم النسخة الأوفلاين (`npm run build:offline`).
4. **اختبار دخان** للنسخة المبنية: يشغّل خادمًا مؤقتًا ويتأكد أن `index.html` والـJS والـCSS وصور الزبائن تُرجع `200`.
5. **تحقق من النسخة الأوفلاين**: لا يوجد أي سكربت خارجي، الـJS مضمّن، والصور الست مضمّنة كـ base64.
6. تجهيز الحزمة `mataam-ala-mazajak.zip`.
7. رفع ثلاثة مخرجات كـ Artifacts (مدة الحفظ 30 يومًا):
   - `mataam-ala-mazajak-dist` — مجلد `dist/` جاهز للنشر على استضافة.
   - `mataam-ala-mazajak-offline-html` — ملف `index.html` الواحد الذي يعمل بالنقر المزدوج.
   - `mataam-ala-mazajak-zip` — الحزمة الكاملة.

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
