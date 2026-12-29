# موقع حجامة الغردقة — Hurghada Hijama

## نظرة عامة
موقع ثابت (Static) بالكامل بسبع لغات:
- الإنجليزية (الأساس): `index.html`
- العربية (RTL): `ar/index.html`
- الألمانية: `de/index.html`
- الروسية: `ru/index.html`
- البولندية: `pl/index.html`
- الفرنسية: `fr/index.html`
- الإيطالية: `it/index.html`

الرابط المباشر: https://hurghada-hijama.pages.dev/
مستودع GitHub: https://github.com/olevar2/hurghada-hijama

## الملفات الأساسية
- `assets/site.css` — نظام التصميم الكامل (متغيرات الألوان والمسافات والخطوط والنافذة الشفافة في `:root`).
- `assets/video.js` — ملف JavaScript الوحيد (حركة الهيدر، إغلاق القوائم، إظهار العناصر عند التمرير، والنافذة الشفافة لاختيار اللغة).
- `assets/hero-1.webp` إلى `assets/hero-7.webp` — سبع صور رئيسية تتحرك تلقائيًا كل 3 ثوانٍ.
- `assets/svc-hijama.webp`، `svc-spine.webp`، `svc-massage.webp`، `svc-leech.webp`، `svc-fasd.webp` — صور الخدمات الخمس.
- `assets/hero-cups.webp` — صورة قسم أفضل الأوقات.
- `assets/video-en.webp`، `assets/video-de.webp` — صور غلاف الفيديوهين الأجنبيين (إنجليزي وألماني) في الرئيسية.
- `assets/gallery/gallery-01.webp` إلى `gallery-12.webp` — صور ألبوم الصور (`/gallery/` وفي كل اللغات السبع). لإضافة صور جديدة مستقبلًا ضعها بصيغة WebP داخل `assets/gallery/` وأضف بياناتها ووصفها في الألبوم.
- `assets/flag-*.svg` — أعلام اللغات السبع (`en`, `ar`, `de`, `ru`, `pl`, `fr`, `it`).
- `assets/brand-mark.svg`، `brand-mark-light.svg`، `og-image.png`، `apple-touch-icon.png`، `favicon-32.png` — الهوية البصرية الجديدة (زمردي ساحلي وذهبي دافئ).

## قواعد ثابتة
1. أي تعديل نصي يُطبّق على **السبع صفحات** عبر `build_site.mjs` أو بتحديث متسق لجميع اللغات.
2. وسوم `hreflang` للسبع لغات + `x-default` ووسوم `canonical` موجودة في كل صفحة.
3. رقم التواصل `+201142499399` في جميع أزرار الواتساب والاتصال والزر العائم.
4. التصميم والألوان كلها داخل متغيرات `:root` في `assets/site.css`.

## النشر
```
npx wrangler pages deploy . --project-name hurghada-hijama
```
