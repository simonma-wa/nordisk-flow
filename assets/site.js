(() => {
  const page = new URL(location.href);
  const language = (document.documentElement.lang || 'da').toLowerCase().slice(0, 2);
  const danish = language === 'da';
  const base = new URL(danish ? './' : '../', page);

  // Preserve original bilingual and feature deep links on homepage only.
  const legacyLanguage = page.searchParams.get('lang')?.toLowerCase();
  const targetLanguage = ['en', 'eng'].includes(legacyLanguage) ? 'en'
    : ['da', 'dk'].includes(legacyLanguage) ? 'da' : language;
  const legacySections = [
    'nye-features', 'sammenlign', 'lorraine-showcase-wrap',
    'lorraine-console', 'hellebaek-gallery', 'hellebaek-gallery-wrap',
    'tablet-canvas', 'familietavlen', 'beregner', 'est-price-output'
  ];
  const isHome = !/\/(?:showroom|teknik|technology|404)\.html$/i.test(page.pathname);

  if (isHome && legacySections.includes(page.hash.slice(1))) {
    const target = new URL('showroom.html', base);
    if (targetLanguage === 'en') target.searchParams.set('lang', 'en');
    target.hash = page.hash;
    location.replace(target);
    return;
  }
  if (isHome && targetLanguage !== language) {
    const target = new URL(targetLanguage === 'en' ? 'en/' : './', base);
    target.search = page.search;
    target.searchParams.delete('lang');
    target.hash = page.hash;
    location.replace(target);
    return;
  }

  // Keep hash and non-lang query params across DA/EN switches.
  for (const link of document.querySelectorAll('.language a')) {
    link.addEventListener('click', () => {
      try {
        const target = new URL(link.href, location.href);
        target.hash = location.hash;
        target.search = location.search;
        target.searchParams.delete('lang');
        link.href = target.toString();
      } catch { /* Keep default link href if URL parsing fails. */ }
    });
  }

  // Single-tree responsive popover header controller.
  const header = document.querySelector('.site-header') || document.querySelector('header');
  const inner = header ? header.querySelector('.header-inner') : null;
  const wordmark = header ? header.querySelector('.wordmark') : null;
  const menu = document.getElementById('site-menu');
  const menuButton = header ? header.querySelector('.menu-button') : null;
  const supportsPopover = Boolean(menu && typeof menu.showPopover === 'function');

  function isMenuOpen() {
    if (!menu) return false;
    return supportsPopover
      ? menu.matches(':popover-open')
      : menu.classList.contains(':popover-open');
  }

  function closeMenu() {
    if (!menu || !isMenuOpen()) return;
    if (supportsPopover) {
      try { menu.hidePopover(); } catch { /* Already closed */ }
    } else {
      menu.classList.remove(':popover-open');
      if (menuButton) menuButton.setAttribute('aria-expanded', 'false');
    }
  }

  if (header && !header.hasAttribute('data-home-header')) {
    const updateScroll = () => {
      header.classList.add('is-scrolled');
    };
    updateScroll();
    addEventListener('scroll', updateScroll, { passive: true });
  }

  if (header && inner && wordmark && menu && menuButton) {
    let measureRaf = 0;

    function updateHeaderLayout() {
      const wasOpen = isMenuOpen();
      const wasWide = header.classList.contains('is-wide');

      if (supportsPopover && !wasWide && menu.hasAttribute('popover')) {
        menu.removeAttribute('popover');
      }
      header.classList.add('is-measuring');
      const gap = parseFloat(getComputedStyle(inner).columnGap || getComputedStyle(inner).gap) || 24;
      const needed = wordmark.getBoundingClientRect().width + gap + menu.scrollWidth + 8;
      const available = inner.clientWidth;
      const fitsWide = available >= needed;
      header.classList.remove('is-measuring');

      if (fitsWide) {
        header.classList.add('is-wide');
        menu.removeAttribute('popover');
        menu.classList.remove(':popover-open');
        menuButton.removeAttribute('aria-expanded');
      } else {
        header.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        if (wasOpen) {
          if (supportsPopover) {
            try { menu.showPopover(); } catch { /* Ignore if top-layer unavailable */ }
          } else {
            menu.classList.add(':popover-open');
            menuButton.setAttribute('aria-expanded', 'true');
          }
        } else if (!supportsPopover) {
          menuButton.setAttribute('aria-expanded', 'false');
        }
      }
    }

    const scheduleMeasure = () => {
      if (measureRaf) return;
      measureRaf = requestAnimationFrame(() => {
        measureRaf = 0;
        updateHeaderLayout();
      });
    };

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(scheduleMeasure);
      ro.observe(inner);
    } else {
      addEventListener('resize', scheduleMeasure, { passive: true });
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleMeasure);
    }
    updateHeaderLayout();

    menu.addEventListener('click', event => {
      if (event.target.closest('a') && !header.classList.contains('is-wide')) {
        closeMenu();
      }
    });

    if (!supportsPopover) {
      menuButton.addEventListener('click', () => {
        if (header.classList.contains('is-wide')) return;
        const nextOpen = !menu.classList.contains(':popover-open');
        menu.classList.toggle(':popover-open', nextOpen);
        menuButton.setAttribute('aria-expanded', String(nextOpen));
      });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && isMenuOpen()) {
          closeMenu();
          menuButton.focus();
        }
      });
      document.addEventListener('click', event => {
        if (isMenuOpen() && !menu.contains(event.target) && !menuButton.contains(event.target)) {
          closeMenu();
        }
      });
    }
  }

  // Update dynamic copyright year if present.
  const yearText = String(new Date().getFullYear());
  for (const node of document.querySelectorAll('[data-year]')) {
    node.textContent = yearText;
  }

  // Shared accessible toast helper.
  let toastTimer = null;
  function showToast(text) {
    if (!text) return;
    let toast = document.getElementById('nf-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'nf-toast';
      toast.className = 'nf-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 3400);
  }
  window.nfToast = showToast;

  // Clipboard helper with graceful fallback.
  async function copyText(value) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
    const helper = document.createElement('textarea');
    helper.value = value;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    const ok = document.execCommand('copy');
    helper.remove();
    return ok;
  }

  // One-click copy email button(s).
  for (const btn of document.querySelectorAll('.copy-email')) {
    btn.addEventListener('click', async () => {
      const email = btn.dataset.email || 'hej@nordiskflow.dk';
      const statusEl = btn.closest('.email-direct')?.querySelector('.copy-email-status');
      const copiedMsg = btn.dataset.copiedLabel || (danish ? 'E-mail kopieret.' : 'Email copied.');
      const failedMsg = btn.dataset.failedLabel || email;
      try {
        await copyText(email);
        if (statusEl) statusEl.textContent = copiedMsg;
        showToast(copiedMsg);
      } catch {
        if (statusEl) statusEl.textContent = failedMsg;
        showToast(failedMsg);
      }
    });
  }

  // Optional booking slot URL hook (stays hidden until data-booking-url is set).
  for (const bookingEl of document.querySelectorAll('[data-booking-url]')) {
    const raw = (bookingEl.dataset.bookingUrl || '').trim();
    if (/^https:\/\/[^\s]+$/i.test(raw)) {
      bookingEl.setAttribute('href', raw);
      bookingEl.hidden = false;
    }
  }

  // Enquiry form + quick-pick compatibility pills + estimator handoff.
  const form = document.getElementById('enquiry');
  if (!form) return;

  const interest = document.getElementById('interest');
  const firstName = document.getElementById('first-name');
  const note = document.getElementById('note');
  const draft = document.getElementById('draft');
  const copyStatus = form.querySelector('.copy-status');
  const copyDraftBtn = form.querySelector('.copy-draft');
  const fallbackDetails = form.querySelector('details.draft-fallback') || form.querySelector('details');

  const selectedService = page.searchParams.get('service');
  if (interest && selectedService && Array.from(interest.options).some(opt => opt.value === selectedService)) {
    interest.value = selectedService;
  }
  if (note && selectedService === 'turnkey' && page.searchParams.has('estimate')) {
    note.value = page.searchParams.get('estimate').slice(0, note.maxLength > 0 ? note.maxLength : 2000);
    note.classList.add('is-highlighted');
    setTimeout(() => note.classList.remove('is-highlighted'), 2800);
  }

  // Sync :user-invalid / fallback validation state with ARIA attributes.
  function syncValidity(field) {
    if (!field || typeof field.checkValidity !== 'function') return;
    const valid = field.checkValidity();
    field.classList.toggle('user-invalid-fallback', !valid);
    if (!valid) {
      field.setAttribute('aria-invalid', 'true');
      field.dataset.error = field.validationMessage || (danish ? 'Tjek feltet.' : 'Please check this field.');
    } else {
      field.removeAttribute('aria-invalid');
      delete field.dataset.error;
    }
  }

  for (const field of form.querySelectorAll('input, textarea, select')) {
    field.addEventListener('blur', () => syncValidity(field));
    field.addEventListener('invalid', () => syncValidity(field));
    field.addEventListener('input', () => {
      if (field.hasAttribute('aria-invalid') || field.classList.contains('user-invalid-fallback')) {
        syncValidity(field);
      }
    });
  }

  function buildMessage() {
    const service = interest?.selectedOptions?.[0]?.textContent || (danish ? 'Rådgivning' : 'Enquiry');
    const greeting = form.dataset.greeting || (danish ? 'Hej Simon,' : 'Hi Simon,');
    const intro = form.dataset.intro || (danish ? 'Jeg vil gerne høre mere om' : 'I would like to ask about');
    const signoff = form.dataset.signoff || (danish ? 'Venlig hilsen' : 'Best regards');
    const closing = firstName?.value.trim() ? signoff + '\n' + firstName.value.trim() : '';
    return {
      subject: 'Nordisk Flow: ' + service,
      body: [greeting, intro + ' ' + service.toLowerCase() + '.', note?.value.trim() || '', closing]
        .filter(Boolean).join('\n\n')
    };
  }

  function updateDraft() {
    if (!draft) return;
    const { subject, body } = buildMessage();
    const subjectLabel = form.dataset.subjectLabel || (danish ? 'Emne: ' : 'Subject: ');
    draft.value = subjectLabel + subject + '\n\n' + body;
    if (copyStatus) copyStatus.textContent = '';
  }

  // Quick-pick compatibility pills toggle owned gear line inside #note cleanly.
  const compatPills = [...document.querySelectorAll('[data-compat-pill]')];
  if (compatPills.length && note) {
    const ownedPrefix = form.dataset.ownedPrefix ||
      document.querySelector('.compat-group')?.dataset.ownedPrefix ||
      (danish ? 'Vi har allerede: ' : 'We already have: ');

    const syncOwnedLine = () => {
      const active = compatPills
        .filter(pill => pill.getAttribute('aria-pressed') === 'true')
        .map(pill => pill.dataset.compatValue || pill.textContent.trim());
      const lines = note.value.split('\n').filter(line => !line.startsWith(ownedPrefix));
      if (active.length) {
        lines.push(ownedPrefix + active.join(', '));
      }
      const next = lines.join('\n').replace(/^\n+|\n+$/g, '');
      const limit = note.maxLength > 0 ? note.maxLength : 2000;
      note.value = next.slice(0, limit);
      updateDraft();
    };

    for (const pill of compatPills) {
      pill.addEventListener('click', () => {
        const nextPressed = pill.getAttribute('aria-pressed') !== 'true';
        pill.setAttribute('aria-pressed', String(nextPressed));
        syncOwnedLine();
      });
    }
  }

  // Seamless in-page estimator handoff (fires from demo.js when on same page).
  addEventListener('nf:estimate-apply', event => {
    const detail = event.detail || {};
    if (interest && detail.service && Array.from(interest.options).some(opt => opt.value === detail.service)) {
      interest.value = detail.service;
    }
    if (note && detail.estimate) {
      const limit = note.maxLength > 0 ? note.maxLength : 2000;
      note.value = String(detail.estimate).slice(0, limit);
      note.classList.add('is-highlighted');
      setTimeout(() => note.classList.remove('is-highlighted'), 2800);
    }
    updateDraft();
    const target = document.getElementById('kontakt') || form;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => note?.focus({ preventScroll: true }), reduced ? 0 : 450);
    if (detail.toast) showToast(detail.toast);
  });

  form.addEventListener('input', updateDraft);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const { subject, body } = buildMessage();
    updateDraft();
    if (fallbackDetails) fallbackDetails.open = true;
    const email = form.dataset.email || 'hej@nordiskflow.dk';
    const toastMsg = form.dataset.submitToast || (danish
      ? 'Udkast åbnet. Brug evt. Kopiér hvis du bruger webmail.'
      : 'Draft opened. Use Copy below if you prefer webmail.');
    showToast(toastMsg);
    location.href = 'mailto:' + email + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body.replaceAll('\n', '\r\n'));
  });

  if (copyDraftBtn && draft) {
    copyDraftBtn.addEventListener('click', async () => {
      const okMsg = copyDraftBtn.dataset.copiedLabel || (danish ? 'Kopieret.' : 'Copied.');
      const failMsg = copyDraftBtn.dataset.failedLabel || (danish ? 'Teksten er markeret. Vælg Kopiér.' : 'Text selected. Choose Copy.');
      try {
        await copyText(draft.value);
        if (copyStatus) copyStatus.textContent = okMsg;
        showToast(okMsg);
      } catch {
        draft.focus();
        draft.select();
        if (copyStatus) copyStatus.textContent = failMsg;
      }
    });
  }

  updateDraft();
  form.hidden = false;
})();
