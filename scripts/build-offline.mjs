#!/usr/bin/env node
/**
 * يبني نسخة "أوفلاين" تعمل بالنقر المباشر على index.html (file://) بدون خادم.
 *
 * السبب: النسخة الافتراضية تخرج مع <script type="module" src="/assets/....js">
 * ومسارات مطلقة، والمتصفح يمنع تحميل وحدات ES والملفات ذات المسارات المطلقة
 * من بروتوكول file:// — فتظهر شاشة بيضاء.
 *
 * الحل هنا: نضمّن JS وCSS داخل index.html، ونضمّن الصور كـ base64، فيصبح
 * الناتج ملفًا واحدًا (dist-offline/index.html) يعمل بالنقر المزدوج من أي مكان.
 *
 * للاحتفاظ بالصور كملفات منفصلة بدل تضمينها: node scripts/build-offline.mjs --no-single
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const outDir = path.join(root, 'dist-offline');

console.log('▸ بناء dist/ بواسطة Vite...');
execSync('npx vite build', { cwd: root, stdio: 'inherit' });

console.log('▸ نسخ dist/ إلى dist-offline/...');
fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(distDir, outDir, { recursive: true });

const htmlPath = path.join(outDir, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

// 1) تضمين ملف الـ JS (module) داخل الصفحة
const scriptRe = /<script\b[^>]*\bsrc="([^"]+\.js)"[^>]*><\/script>/g;
const scripts = [...html.matchAll(scriptRe)];
if (scripts.length === 0) {
  throw new Error('لم أجد وسم <script src="...js"> في dist/index.html');
}
for (const m of scripts) {
  const jsPath = path.join(outDir, m[1].replace(/^\//, ''));
  let js = fs.readFileSync(jsPath, 'utf8');
  // مسارات الصور المطلقة -> نسبية
  js = js.split('/src/assets/').join('./src/assets/');
  // حماية من إغلاق الوسم داخل النص
  js = js.split('</script>').join('<\\/script>');
  // split/join بدل replace لتجنب تفسير $ في الكود المصغّر
  html = html.split(m[0]).join(`<script type="module">\n${js}\n</script>`);
}

// 2) تضمين ملف الـ CSS داخل الصفحة
const cssRe = /<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/g;
for (const m of [...html.matchAll(cssRe)]) {
  const cssPath = path.join(outDir, m[1].replace(/^\//, ''));
  let css = fs.readFileSync(cssPath, 'utf8');
  css = css.split('/src/assets/').join('./src/assets/');
  html = html.split(m[0]).join(`<style>\n${css}\n</style>`);
}

// 3) أي رابط مطلق متبقٍ لملفات المشروع -> نسبي
html = html.replace(/(href|src)="\/(?!\/)/g, '$1="./');

// 4) تنظيف وسوم التحميل المسبق لأن كل شيء أصبح مضمّنًا
html = html.replace(/\s*<link\b[^>]*rel="modulepreload"[^>]*>/g, '');

// 5) ملاحظة واضحة داخل الصفحة المصدرية فقط (تعليق HTML)
html = html.replace(
  '<head>',
  `<head>\n    <!-- نسخة أوفلاين: JS وCSS والصور مضمّنة. تعمل بفتح الملف مباشرة. -->`
);

// 5) تضمين الصور كـ base64 (ملف واحد يعمل من أي مكان)
const single = !process.argv.includes('--no-single');
const imagesDir = path.join(outDir, 'src/assets/images');
let embeddedImages = 0;
if (single) {
  embeddedImages = fs.readdirSync(imagesDir).length;
  for (const file of fs.readdirSync(imagesDir)) {
    const ext = path.extname(file).toLowerCase();
    const mime =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    const dataUri = `data:${mime};base64,${fs
      .readFileSync(path.join(imagesDir, file))
      .toString('base64')}`;
    const rel = `./src/assets/images/${file}`;
    const abs = `/src/assets/images/${file}`;
    html = html.split(rel).join(dataUri).split(abs).join(dataUri);
  }
  if (html.includes('./src/assets/images/')) {
    throw new Error('بقي مسار صورة غير مضمّن في index.html');
  }
  fs.rmSync(path.join(outDir, 'src'), { recursive: true, force: true });
  fs.rmSync(path.join(outDir, 'assets'), { recursive: true, force: true });
}

// التحقق
const remaining = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]*)"/g)];
if (remaining.length > 0) {
  throw new Error(`روابط مطلقة متبقية: ${remaining.map((r) => r[1]).join(', ')}`);
}
if (!single) {
  if (!fs.existsSync(imagesDir) || fs.readdirSync(imagesDir).length === 0) {
    throw new Error('مجلد الصور غير موجود في dist-offline/src/assets/images');
  }
}

fs.writeFileSync(htmlPath, html, 'utf8');

const sizeMb = (fs.statSync(htmlPath).size / 1048576).toFixed(2);
console.log(`✓ تم: dist-offline/index.html (${sizeMb} MB) — افتحه بالنقر المزدوج.`);
console.log(
  single
    ? `  ملف واحد مستقل (JS + CSS + ${embeddedImages} صور مضمّنة).`
    : '  الصور محفوظة كملفات في dist-offline/src/assets/images'
);
