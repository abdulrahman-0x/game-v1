# مطعم على مزاجك 🍳

لعبة إدارة مطعم ثنائية الأبعاد بالعربية: استقبل الزبائن، افهم أمزجتهم، جهّز الأطباق بدقة وسرعة، وطوّر مطعمك قبل أن ينتهي اليوم.

## محتويات الحزمة (ZIP)

```
mataam-ala-mazajak/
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

## النشر

مجلد `dist/` مستقل تمامًا: ارفعه كما هو إلى أي استضافة ملفات ثابتة
(Netlify، Vercel، GitHub Pages بمسار جذري، Cloudflare Pages، أو خادم Nginx).

## ملاحظات

- لا توجد مفاتيح API مطلوبة لتشغيل اللعبة؛ ملف `.env.example` مرفق للتوافق فقط.
- الصور والشخصيات مضمّنة داخل `src/assets/images` ومنسوخة تلقائيًا إلى `dist/` أثناء البناء.
