const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
if (menu && navigation) {
  document.querySelector('.header').classList.add('menu-enhanced');
  menu.hidden = false;
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') === 'false';
    menu.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('open', open);
  });
}

const date = document.querySelector('input[type=date]');
if (date) {
  const today = new Date();
  date.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

const service = document.querySelector('select[name=service]');
const selection = new URLSearchParams(location.search).get('service');
if (service && [...service.options].some(option => option.value === selection)) {
  service.value = selection;
  const language = document.querySelector('[data-language]');
  const destination = new URL(language.href);
  destination.searchParams.set('service', selection);
  language.href = destination.href;
}

for (const form of document.querySelectorAll('[data-local-form]')) {
  const button = form.querySelector('button[type=submit]');
  const feedback = form.querySelector('[role=status]');
  form.addEventListener('submit', event => {
    event.preventDefault();
    feedback.hidden = false;
  });
  form.addEventListener('input', () => {
    feedback.hidden = true;
  });
  button.disabled = false;
}

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

function startPageMotion() {
  if (motionPreference.matches) return;

  document.body.classList.add('page-motion');
  if (!('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('section-arrival');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.1 });

  const sections = document.querySelectorAll(
    '.strip .contact-grid, .section-heading, .service-card, .split > *, .section .article > *, .form-card, .aside, .stock, .gallery .portrait, .visit .wrap'
  );
  for (const section of sections) observer.observe(section);

  motionPreference.addEventListener('change', event => {
    if (event.matches) observer.disconnect();
  });
}

const intro = document.querySelector('.site-intro');
const introKey = 'ahmed-hamza-logo-intro';
let showIntro = Boolean(intro) && !motionPreference.matches && !location.hash;
if (showIntro) {
  try {
    showIntro = !sessionStorage.getItem(introKey);
    if (showIntro) sessionStorage.setItem(introKey, 'shown');
  } catch {
    // The intro still works when session storage is unavailable.
  }
}

if (showIntro) {
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const finishIntro = () => {
    clearTimeout(fallback);
    intro.hidden = true;
    listeners.abort();
    startPageMotion();
  };
  const fallback = setTimeout(finishIntro, 2300);
  intro.addEventListener('animationend', event => {
    if (event.target === intro) finishIntro();
  }, options);
  addEventListener('pointerdown', finishIntro, { ...options, once: true });
  addEventListener('keydown', finishIntro, { ...options, once: true });
  motionPreference.addEventListener('change', event => {
    if (event.matches) finishIntro();
  }, options);
  intro.hidden = false;
} else {
  startPageMotion();
}
