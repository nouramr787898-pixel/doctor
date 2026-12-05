import { createHash } from 'node:crypto';
import { access, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { center, images, services } from './content.mjs';

const exists = path => access(path).then(() => true, () => false);
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export async function build() {
  const out = resolve('dist');
  await mkdir(out, { recursive: true });
  await cp('public', out, { recursive: true });
  const fonts = 'node_modules/@fontsource/ibm-plex-sans-arabic';
  await mkdir(join(out, 'fonts'), { recursive: true });
  for (const weight of [400, 500, 600, 700]) {
    for (const subset of ['arabic', 'latin']) {
      const name = `ibm-plex-sans-arabic-${subset}-${weight}-normal.woff2`;
      await cp(join(fonts, 'files', name), join(out, 'fonts', name));
    }
  }
  const fontLicense = await readFile(join(fonts, 'LICENSE'), 'utf8');
  await writeFile(join(out, 'fonts', 'LICENSE'), fontLicense);
  const portrait = center.portrait || (await exists('public/doctor.webp') ? '/doctor.webp' : null);
  const logo = center.logo || (await exists('public/logo.png') ? '/logo.png' : null);
  const siteUrl = process.env.SITE_URL ? new URL(process.env.SITE_URL) : null;
  const site = siteUrl?.origin ?? '';
  const base = siteUrl?.pathname.replace(/\/+$/, '') ?? '';
  const asset = path => path.startsWith('/') && !path.startsWith('//') ? base + path : path;
  const versionedAsset = async filename => {
    const contents = await readFile(join('public', filename));
    const version = createHash('sha256').update(contents).digest('hex').slice(0, 12);
    return `${base}/${filename}?v=${version}`;
  };
  const [stylesheet, script] = await Promise.all([
    versionedAsset('site.css'),
    versionedAsset('site.js'),
  ]);
  const shareImage = site ? new URL(asset('/doctor-share.jpg'), site).href : null;
  const paths = ['', 'services/', 'doctor/', 'gallery/', 'booking/', 'contact/', ...services.map(s => `services/${s[0]}/`)];
  const map = center.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(center.address[0])}`;

  for (const lang of [0, 1]) {
    const en = lang === 1;
    const locale = en ? 'en' : 'ar';
    const t = (ar, english) => en ? english : ar;
    const localePath = en ? '/en/' : '/';
    const root = base + localePath;
    const other = base + (en ? '/' : '/en/');
    const name = center.name[lang];
    const book = t('احجز موعدك', 'Book a visit');
    const nav = [['', t('الرئيسية', 'Home')], ['services/', t('الخدمات', 'Services')], ['doctor/', t('عن الدكتور', 'The Doctor')], ['gallery/', t('المعرض', 'Gallery')], ['contact/', t('تواصل معنا', 'Contact')]];
    const arrow = '<span class="arrow" aria-hidden="true"></span>';
    const link = (label, path, style = 'primary') => `<a class="button ${style}" href="${path}">${label} ${arrow}</a>`;
    const symbol = '<span class="symbol" aria-hidden="true">✚</span>';
    const brand = `<a class="brand" href="${root}">${logo ? `<span class="brand-mark"><img src="${escape(asset(logo))}" alt=""></span>` : symbol}<span><strong>${name}</strong><small>${center.specialty[lang]}</small></span></a>`;
    const intro = logo ? `<div class="site-intro" aria-hidden="true" hidden><div class="intro-content"><div class="intro-logo"><img src="${escape(asset(logo))}" alt="" width="144" height="144"></div><p>${name}</p><span class="intro-line"></span></div></div>` : '';
    const photo = (id, size = 840) => `https://images.unsplash.com/photo-${id}?auto=format&amp;fit=crop&amp;w=${size}&amp;q=82`;
    const stock = (id, description) => `<figure class="stock"><img src="${photo(id)}" alt="${description}" loading="lazy" width="840" height="560"><figcaption>${t('صورة طبية توضيحية', 'Illustrative medical photograph')}</figcaption></figure>`;
    const doctorImage = (linked = true) => {
      const visual = portrait
        ? `<img src="${escape(asset(portrait))}" alt="${center.doctor[lang]}" width="1280" height="1920">`
        : `<div class="portrait-placeholder" aria-hidden="true"><span>أ ح</span></div>`;
      return linked ? `<a class="portrait" href="${root}doctor/" aria-label="${center.doctor[lang]}">${visual}</a>` : `<div class="portrait">${visual}</div>`;
    };
    const phoneLink = `<a href="tel:${center.tel}"><bdi>${center.phone}</bdi></a>`;
    const addressLink = `<a href="${escape(map)}" target="_blank" rel="noopener noreferrer">${center.address[lang]}</a>`;
    const contacts = () => `<div class="contact-grid"><div><span>${t('اتصل بنا', 'Call us')}</span>${phoneLink}</div><div><span>${t('موقع المركز', 'Location')}</span>${addressLink}</div><div><span>${t('مواعيد الحجز', 'Booking hours')}</span><strong>${center.hours[lang]}</strong></div></div>`;
    const serviceCards = () => `<div class="cards">${services.map(([slug, ar, english, , intro], i) => `<a class="service-card" href="${root}services/${slug}/"><span class="service-icon icon-${i}" aria-hidden="true"></span><h3>${t(ar, english)}</h3><p>${intro[lang]}</p><span class="card-more">${t('تفاصيل الخدمة', 'Service details')} ${arrow}</span></a>`).join('')}</div>`;
    const crumb = (title, service = false) => `<nav class="crumb" aria-label="${t('مسار الصفحة', 'Breadcrumb')}"><a href="${root}">${nav[0][1]}</a><span aria-hidden="true">/</span>${service ? `<a href="${root}services/">${nav[1][1]}</a><span aria-hidden="true">/</span>` : ''}<span aria-current="page">${title}</span></nav>`;
    const pageHead = (title, description, service = false) => `<section class="page-head"><div class="wrap">${crumb(title, service)}<h1>${title}</h1><p>${description}</p></div></section>`;
    const about = t('يقدم المركز استشارات ومتابعة في أمراض النساء والتوليد وتأخر الإنجاب، مع تقييم الحالة ومناقشة خيارات الفحص والمتابعة في كل زيارة.', 'The center offers consultations and follow-up in gynecology, obstetrics and fertility, with an individual assessment and a discussion of your care options.');
    const care = t('رعاية متخصصة لصحة المرأة', 'Specialist care for women');
    const home = `<section class="hero"><div class="wrap hero-grid"><div class="hero-copy"><p class="eyebrow">${center.specialty[lang]}</p><h1>${t('مركز الدكتور<br><em>أحمد حمزة</em>', 'Dr. Ahmed Hamza<br><em>Center</em>')}</h1><p class="hero-description">${t('رعاية متخصصة لصحة المرأة، من متابعة الحمل إلى استشارات تأخر الإنجاب.', 'Specialist care for women, from pregnancy follow-up to fertility consultations.')}</p><div class="actions">${link(book, root + 'booking/')}${link(t('استكشف خدماتنا', 'Explore services'), root + 'services/', 'outline')}</div></div><div class="hero-visual">${doctorImage()}<div class="hero-caption"><span class="caption-mark" aria-hidden="true"></span><div><strong>${center.doctor[lang]}</strong><span>${center.title[lang]}</span></div></div></div></div></section>
      <section class="strip" aria-label="${t('بيانات التواصل', 'Contact details')}"><div class="wrap">${contacts()}</div></section>
      <section class="section services-section"><div class="wrap"><div class="section-heading"><div><p class="eyebrow">${t('الخدمات الطبية', 'Medical services')}</p><h2>${care}</h2></div><p>${t('تعرّفي على خدمات المركز وما يمكن مناقشته خلال الاستشارة.', 'Explore our services and what to discuss during a consultation.')}</p></div>${serviceCards()}</div></section>
      <section class="section tint"><div class="wrap split">${doctorImage()}<div><p class="eyebrow">${t('عن المركز', 'About the center')}</p><h2>${center.doctor[lang]}</h2><p class="credential">${center.title[lang]}</p><p>${about}</p>${link(t('الملف التعريفي', 'Doctor profile'), root + 'doctor/', 'outline')}</div></div></section>
      <section class="section wrap"><h2>${t('لماذا تختارين المركز؟', 'Why choose the center?')}</h2><div class="cards compact">${[
        [t('تقييم يناسب حالتك', 'Individual assessment'), t('تبدأ الاستشارة بمراجعة التاريخ الصحي والأعراض.', 'Your consultation begins with a review of your history and symptoms.')],
        [t('شرح واضح للخيارات', 'Clear discussion of options'), t('ناقشي الفحوص والخيارات المتاحة واطرحي أسئلتك.', 'Discuss tests and treatment options and bring your questions.')],
        [t('متابعة حسب الحاجة', 'Follow-up tailored to you'), t('تتحدد خطوات المتابعة وفقًا لنتائج التقييم.', 'Follow-up is guided by your assessment.')],
      ].map(([title, desc]) => `<article class="service-card"><h3>${title}</h3><p>${desc}</p></article>`).join('')}</div></section>
      <section class="section visit"><div class="wrap"><h2>${t('تواصلي مع المركز', 'Contact the center')}</h2>${contacts()}<div class="actions">${link(book, root + 'booking/')}${link(t('صفحة التواصل', 'Contact page'), root + 'contact/', 'outline')}</div></div></section>`;

    const field = (label, input) => `<label><span>${label}</span>${input}</label>`;
    const nameField = field(t('الاسم', 'Name'), '<input name="name" autocomplete="name" maxlength="100" required>');
    const telField = field(t('رقم الهاتف', 'Phone number'), '<input name="phone" type="tel" autocomplete="tel" dir="ltr" maxlength="25" pattern="[+0-9٠-٩۰-۹\\s\\-]{7,25}" required>');
    const form = booking => `<form class="form-card" data-local-form><div class="form-grid">${nameField}${telField}${booking ? field(t('الخدمة المطلوبة', 'Service'), `<select name="service" required><option value="">${t('اختاري الخدمة', 'Select a service')}</option>${services.map(([slug, ar, english]) => `<option value="${slug}">${t(ar, english)}</option>`).join('')}</select>`) + field(t('التاريخ المفضل', 'Preferred date'), '<input type="date" name="date" required>') + field(t('الوقت المفضل', 'Preferred time'), '<input type="time" name="time" required>') : ''}</div>${field(booking ? t('ملاحظات إضافية (اختياري)', 'Additional notes (optional)') : t('رسالتك', 'Message'), `<textarea name="message" rows="4" maxlength="1200"${booking ? '' : ' required'}></textarea>`)}
      <p class="form-note">${t('النموذج للتجهيز فقط. لتأكيد الموعد أو إرسال استفسارك، اتصلي بالمركز.', 'Use this form to prepare your details. Call the center to confirm a visit or share your inquiry.')}</p>
      <button class="button primary" type="submit" disabled>${booking ? t('تجهيز طلب الحجز', 'Prepare booking request') : t('تجهيز الرسالة', 'Prepare message')}</button>
      <noscript><p>${t('يرجى الاتصال بالمركز لاستخدام الخدمة.', 'Please call the center to use this service.')} ${phoneLink}</p></noscript>
      <div class="feedback" role="status" hidden>${booking ? t('طلب الحجز جاهز للمراجعة. لم يُرسل ولم يتأكد الموعد.', 'Your request is ready to review. It has not been sent and no appointment is confirmed.') : t('رسالتك جاهزة للمراجعة ولم تُرسل.', 'Your message is ready to review and has not been sent.')} ${phoneLink}</div></form>`;

    for (const path of paths) {
      let title = name;
      let description = about;
      let body = home;
      if (path === 'services/') {
        title = nav[1][1];
        body = pageHead(title, care) + `<section class="section wrap">${serviceCards()}</section>`;
      } else if (path === 'doctor/') {
        title = center.doctor[lang];
        description = center.title[lang];
        body = pageHead(title, description) + `<section class="section wrap split">${doctorImage(false)}<div><h2>${t('عن الدكتور والمركز', 'About the doctor and center')}</h2><p>${description}</p><p>${about}</p>${link(book, root + 'booking/')}</div></section>`;
      } else if (path === 'gallery/') {
        title = nav[3][1];
        description = t('صور تعريفية وتوضيحية عن الرعاية الطبية.', 'Profile and illustrative healthcare photographs.');
        body = pageHead(title, description) + `<section class="section wrap gallery">${portrait ? doctorImage() : ''}${stock(images.clinic, t('ممر في منشأة طبية', 'Corridor in a medical facility'))}${stock(images.lab, t('مختبر طبي', 'Medical laboratory'))}${stock(images.care, t('أدوات للرعاية الصحية', 'Healthcare equipment'))}</section>`;
      } else if (path === 'booking/') {
        title = book;
        description = t('جهّزي بيانات زيارتك ثم اتصلي بالمركز لتأكيد الموعد.', 'Prepare your visit details and call the center to confirm an appointment.');
        body = pageHead(title, description) + `<section class="section wrap form-layout">${form(true)}<aside class="aside"><h2>${t('الحجز بالهاتف', 'Book by phone')}</h2><p>${phoneLink}</p><p>${center.hours[lang]}</p>${link(t('اتصال مباشر', 'Call now'), 'tel:' + center.tel)}</aside></section>`;
      } else if (path === 'contact/') {
        title = nav[4][1];
        description = center.address[lang];
        body = pageHead(title, description) + `<section class="section wrap form-layout"><div><h2>${t('استفسار للمركز', 'Contact inquiry')}</h2>${form(false)}</div><aside class="aside">${contacts()}<div class="actions">${link(t('اتصال مباشر', 'Call now'), 'tel:' + center.tel)}${center.whatsapp ? link('WhatsApp', escape(center.whatsapp), 'outline') : ''}</div>${center.map ? '' : `<p>${t('رابط العنوان يفتح البحث في الخرائط. يرجى الاتصال لتأكيد الموقع قبل الزيارة.', 'The address opens a Maps search. Please call to confirm the location before visiting.')}</p>`}</aside></section>`;
      } else if (path.startsWith('services/')) {
        const [, ar, english, image, intro, overview, when, prepare, faq] = services.find(s => path === `services/${s[0]}/`);
        const slug = path.split('/')[1];
        title = t(ar, english);
        description = intro[lang];
        body = pageHead(title, description, true) + `<section class="section wrap form-layout"><article class="article"><h2>${t('عن الخدمة', 'About this service')}</h2><p>${overview[lang]}</p><h2>${t('متى تستشيرين الطبيب؟', 'When to consult the doctor')}</h2><p>${when[lang]}</p><h2>${t('الاستعداد للاستشارة', 'Preparing for the visit')}</h2><p>${prepare[lang]}</p><h2>${t('أسئلة شائعة', 'Frequently asked questions')}</h2><details><summary>${faq[lang]}</summary><p>${faq[lang + 2]}</p></details><p class="form-note">${t('يحدد الطبيب التشخيص والخطة العلاجية بعد تقييم الحالة.', 'The doctor determines diagnosis and treatment after an individual assessment.')}</p></article><aside>${stock(image, t('صورة طبية تعليمية', 'Educational medical photograph'))}<div class="aside"><h2>${t('استشيري الطبيب', 'Consult the doctor')}</h2>${link(book, root + 'booking/?service=' + slug)}</div></aside></section>`;
      }
      const fullTitle = path ? `${title} | ${name}` : name;
      const url = root + path;
      const schema = {
        '@context': 'https://schema.org', '@type': 'MedicalClinic', name,
        telephone: center.tel, description: about,
        address: { '@type': 'PostalAddress', streetAddress: center.address[lang], addressLocality: 'Kom Hamada', addressRegion: 'Beheira', addressCountry: 'EG' },
        ...(site && { url: site + root, ...(portrait && { image: new URL(asset(portrait), site).href }) }),
      };
      const file = join(out, localePath, path, 'index.html');
      await mkdir(join(file, '..'), { recursive: true });
      await writeFile(file, `<!doctype html>
<html lang="${locale}" dir="${t('rtl','ltr')}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(fullTitle)}</title><meta name="description" content="${escape(description)}">
<meta property="og:title" content="${escape(fullTitle)}"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="website"><meta property="og:locale" content="${t('ar_EG','en_US')}">
${site ? `<link rel="canonical" href="${escape(site + url)}"><meta property="og:url" content="${escape(site + url)}"><link rel="alternate" hreflang="ar" href="${escape(site + base + '/' + path)}"><link rel="alternate" hreflang="en" href="${escape(site + base + '/en/' + path)}">` : ''}
${shareImage ? `<meta property="og:image" content="${escape(shareImage)}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${escape(center.doctor[lang])}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${escape(shareImage)}">` : ''}
<link rel="icon" href="${base}/logo.png" type="image/png"><link rel="stylesheet" href="${stylesheet}"><script src="${script}" defer></script>
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script></head>
<body>${intro}<a class="skip" href="#main">${t('انتقل إلى المحتوى','Skip to content')}</a><header class="header"><div class="wrap header-inner">${brand}<button type="button" class="menu-toggle" aria-controls="navigation" aria-expanded="false" hidden>${t('القائمة', 'Menu')}</button><nav id="navigation" aria-label="${t('التنقل الرئيسي','Main navigation')}">${nav.map(([href, label]) => `<a href="${root + href}"${href === path || (href === 'services/' && path.startsWith(href)) ? ` aria-current="${href === path ? 'page' : 'location'}"` : ''}>${label}</a>`).join('')}</nav><div class="header-actions"><a class="language" href="${other + path}" lang="${t('en','ar')}" data-language>${t('EN','العربية')}</a>${link(book, root + 'booking/')}</div></div></header>
<main id="main">${body}</main><footer class="footer"><div class="wrap footer-inner">${brand}<div>${addressLink}${phoneLink}</div><nav aria-label="${t('روابط إضافية','Additional links')}"><a href="${root}services/">${nav[1][1]}</a><a href="${root}contact/">${nav[4][1]}</a></nav></div></footer>
</body></html>`);
    }
  }
  if (site) {
    const locs = paths.flatMap(path => ['/', '/en/'].map(root => `<url><loc>${escape(site + base + root + path)}</loc></url>`));
    await writeFile(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs.join('')}</urlset>`);
    await writeFile(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site}${base}/sitemap.xml\n`);
  } else {
    await Promise.all(['sitemap.xml', 'robots.txt'].map(file => rm(join(out, file), { force: true })));
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await build();
