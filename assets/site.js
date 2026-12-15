(() => {
  const page = new URL(location.href);
  const language = document.documentElement.lang;
  const danish = language === 'da';
  const base = new URL(danish ? './' : '../', page);

  // Keep the original bilingual and feature deep links usable.
  const legacyLanguage = page.searchParams.get('lang')?.toLowerCase();
  const targetLanguage = ['en', 'eng'].includes(legacyLanguage) ? 'en'
    : ['da', 'dk'].includes(legacyLanguage) ? 'da' : language;
  const legacySections = ['nye-features', 'sammenlign', 'lorraine-showcase-wrap',
    'lorraine-console', 'hellebaek-gallery', 'hellebaek-gallery-wrap', 'tablet-canvas',
    'familietavlen', 'beregner', 'est-price-output'];
  if (legacySections.includes(page.hash.slice(1))) {
    const target = new URL('showroom.html', base);
    if (targetLanguage === 'en') target.searchParams.set('lang', 'en');
    target.hash = page.hash;
    location.replace(target);
    return;
  }
  if (targetLanguage !== language) {
    const target = new URL(targetLanguage === 'en' ? 'en/' : './', base);
    target.search = page.search;
    target.searchParams.delete('lang');
    target.hash = page.hash;
    location.replace(target);
    return;
  }

  for (const link of document.querySelectorAll('.language a')) {
    link.addEventListener('click', () => {
      const target = new URL(link.href);
      target.hash = location.hash;
      target.search = location.search;
      target.searchParams.delete('lang');
      link.href = target;
    });
  }

  const menu = document.querySelector('.mobile-menu');
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });

  const form = document.getElementById('enquiry');
  const interest = document.getElementById('interest');
  const firstName = document.getElementById('first-name');
  const note = document.getElementById('note');
  const draft = document.getElementById('draft');
  const copyStatus = document.querySelector('.copy-status');

  // Only service selections and the estimator's generated scope arrive from the showroom.
  const selected = page.searchParams.get('service');
  if (Array.from(interest.options).some(option => option.value === selected)) interest.value = selected;
  if (selected === 'turnkey' && page.searchParams.has('estimate')) {
    note.value = page.searchParams.get('estimate').slice(0, note.maxLength);
  }

  function message() {
    const service = interest.selectedOptions[0].textContent;
    const greeting = danish ? 'Hej Simon,' : 'Hi Simon,';
    const intro = danish ? 'Jeg vil gerne høre mere om' : 'I would like to ask about';
    const signoff = danish ? 'Venlig hilsen' : 'Best regards';
    const closing = firstName.value.trim() ? signoff + '\n' + firstName.value.trim() : '';
    return {
      subject: 'Nordisk Flow · ' + service,
      body: [greeting, intro + ' ' + service.toLowerCase() + '.', note.value.trim(), closing].filter(Boolean).join('\n\n')
    };
  }
  function updateDraft() {
    const { subject, body } = message();
    draft.value = (danish ? 'Emne: ' : 'Subject: ') + subject + '\n\n' + body;
    copyStatus.textContent = '';
  }
  form.addEventListener('input', updateDraft);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const { subject, body } = message();
    updateDraft();
    form.querySelector('details').open = true;
    location.href = 'mailto:hej@nordiskflow.dk?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body.replaceAll('\n', '\r\n'));
  });
  document.querySelector('.copy-draft').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      copyStatus.textContent = danish ? 'Kopieret.' : 'Copied.';
    } catch {
      draft.focus();
      draft.select();
      copyStatus.textContent = danish ? 'Teksten er markeret. Vælg Kopiér.' : 'Text selected. Choose Copy.';
    }
  });
  updateDraft();
  form.hidden = false;
})();
