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
