(() => {
  const danish = (document.documentElement.lang || 'da').toLowerCase().startsWith('da');

  // 1) Grouped Screen Gallery Tabs ([data-gallery-groups]).
  const gallery = document.querySelector('.tour-gallery');
  if (gallery) {
    const groupTablist = gallery.querySelector('[data-gallery-groups]');
    const groupTabs = groupTablist ? [...groupTablist.querySelectorAll('[role="tab"]')] : [];
    const thumbs = [...gallery.querySelectorAll('.gallery-thumb[data-screen-id]')];
    const choices = [...gallery.querySelectorAll('[data-view]')];
    const screens = [...gallery.querySelectorAll('[data-screen]')];

    const showScreen = (screenId, updateHash = false) => {
      const current = screens.find(s => s.id === screenId) || screens[0];
      if (!current) return;
      screens.forEach(screen => { screen.hidden = screen !== current; });
      for (const link of choices) {
        if (link.dataset.view === current.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
      for (const thumb of thumbs) {
        if (thumb.dataset.screenId === current.id) thumb.setAttribute('aria-current', 'true');
        else thumb.removeAttribute('aria-current');
      }
      if (updateHash && location.hash !== '#' + current.id) {
        history.pushState(null, '', '#' + current.id);
      }
      const isScreenHash = screens.some(s => '#' + s.id === location.hash);
      if (updateHash || isScreenHash) {
        for (const link of document.querySelectorAll('.language a')) {
          link.hash = '#' + current.id;
        }
      }
    };

    const filterGroup = groupTab => {
      const group = groupTab.dataset.groupValue || 'all';
      for (const tab of groupTabs) {
        const selected = tab === groupTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.setAttribute('tabindex', selected ? '0' : '-1');
      }
      let firstVisibleId = null;
      for (const thumb of thumbs) {
        const groups = (thumb.dataset.group || '').split(/\s+/).filter(Boolean);
        const show = group === 'all' || groups.includes(group);
        thumb.hidden = !show;
        if (show && !firstVisibleId) firstVisibleId = thumb.dataset.screenId;
      }
      if (firstVisibleId) {
        const activeScreen = screens.find(s => !s.hidden);
        const activeThumb = thumbs.find(t => t.dataset.screenId === activeScreen?.id);
        if (!activeThumb || activeThumb.hidden) showScreen(firstVisibleId, false);
      }
    };

    if (screens.length) {
      gallery.dataset.enhanced = '';
      const initialId = location.hash.slice(1);
      showScreen(initialId, false);
      window.addEventListener('hashchange', () => showScreen(location.hash.slice(1), false));
    }

    if (groupTablist && groupTabs.length) {
      groupTablist.addEventListener('click', event => {
        const tab = event.target.closest('[role="tab"]');
        if (tab) filterGroup(tab);
      });
      groupTablist.addEventListener('keydown', event => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
        const idx = groupTabs.indexOf(document.activeElement);
        if (idx === -1) return;
        event.preventDefault();
        let next = idx;
        if (event.key === 'ArrowRight') next = (idx + 1) % groupTabs.length;
        else if (event.key === 'ArrowLeft') next = (idx - 1 + groupTabs.length) % groupTabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = groupTabs.length - 1;
        groupTabs[next].focus();
        filterGroup(groupTabs[next]);
      });
      const initialTab = groupTabs.find(t => t.getAttribute('aria-selected') === 'true') || groupTabs[0];
      filterGroup(initialTab);
    }

    for (const thumb of thumbs) {
      thumb.addEventListener('click', () => showScreen(thumb.dataset.screenId, true));
    }

    const tourChoices = gallery.querySelector('.tour-choices');
    if (tourChoices) {
      tourChoices.addEventListener('click', event => {
        const link = event.target.closest('[data-view]');
        if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        showScreen(link.dataset.view, true);
      });
    }

    document.querySelectorAll('[data-open-view]').forEach(trigger => {
      trigger.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const target = trigger.dataset.openView;
        if (target) showScreen(target, false);
      });
    });
  }

  // 2) In-page <dialog> Lightbox (hooks [data-lightbox-trigger] and .tour-shot).
  const lightboxTriggers = [...document.querySelectorAll('[data-lightbox-trigger], .tour-shot')];
  if (lightboxTriggers.length) {
    let dialog = document.getElementById('lightbox');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'lightbox';
      dialog.className = 'lightbox';
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-label', danish ? 'Skærmvisning' : 'Screenshot viewer');
      dialog.innerHTML = `
        <div class="lightbox-inner">
          <div class="lightbox-head">
            <span class="lightbox-count" data-lb-count>1 / 1</span>
            <button type="button" class="lightbox-close" data-lb-close aria-label="${danish ? 'Luk' : 'Close'}">×</button>
          </div>
          <div class="lightbox-stage">
            <button type="button" class="lightbox-nav lightbox-prev" data-lb-prev aria-label="${danish ? 'Forrige skærm' : 'Previous screen'}">‹</button>
            <img data-lb-img alt="">
            <button type="button" class="lightbox-nav lightbox-next" data-lb-next aria-label="${danish ? 'Næste skærm' : 'Next screen'}">›</button>
          </div>
          <div class="lightbox-caption">
            <strong data-lb-title></strong>
            <span data-lb-desc></span>
          </div>
        </div>`;
      document.body.appendChild(dialog);
    }

    const lbImg = dialog.querySelector('[data-lb-img]');
    const lbTitle = dialog.querySelector('[data-lb-title]');
    const lbDesc = dialog.querySelector('[data-lb-desc]');
    const lbCount = dialog.querySelector('[data-lb-count]');
    const lbClose = dialog.querySelector('[data-lb-close]');
    const lbPrev = dialog.querySelector('[data-lb-prev]');
    const lbNext = dialog.querySelector('[data-lb-next]');

    // Build deduplicated ordered list of images.
    const items = lightboxTriggers.map(trigger => {
      const img = trigger.querySelector('img');
      const figure = trigger.closest('figure');
      const href = trigger.dataset.lightboxSrc || trigger.getAttribute('href') || img?.currentSrc || img?.src || '';
      return {
        trigger,
        src: href,
        alt: img?.alt || '',
        title: trigger.dataset.lightboxTitle || figure?.querySelector('h3')?.textContent?.trim() || img?.alt || '',
        desc: trigger.dataset.lightboxCaption || figure?.querySelector('figcaption p')?.textContent?.trim() || ''
      };
    }).filter(item => item.src);

    let currentIndex = 0;
    let lastTrigger = null;

    const renderIndex = idx => {
      if (!items.length) return;
      currentIndex = (idx + items.length) % items.length;
      const item = items[currentIndex];
      lbImg.src = item.src;
      lbImg.alt = item.alt;
      lbTitle.textContent = item.title;
      lbDesc.textContent = item.desc;
      lbCount.textContent = `${currentIndex + 1} / ${items.length}`;
      const multi = items.length > 1;
      if (lbPrev) lbPrev.hidden = !multi;
      if (lbNext) lbNext.hidden = !multi;
    };

    const openLightbox = (idx, trigger) => {
      lastTrigger = trigger;
      renderIndex(idx);
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
      lbClose?.focus();
    };

    const closeLightbox = () => {
      if (dialog.open) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
      if (lastTrigger) {
        lastTrigger.focus({ preventScroll: true });
        lastTrigger = null;
      }
    };

    items.forEach((item, idx) => {
      item.trigger.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openLightbox(idx, item.trigger);
      });
    });

    lbClose?.addEventListener('click', closeLightbox);
    lbPrev?.addEventListener('click', () => renderIndex(currentIndex - 1));
    lbNext?.addEventListener('click', () => renderIndex(currentIndex + 1));

    // Click backdrop to close.
    dialog.addEventListener('click', event => {
      if (event.target === dialog) closeLightbox();
    });

    // Ensure Escape returns focus cleanly.
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeLightbox();
    });

    // Keyboard navigation while open.
    dialog.addEventListener('keydown', event => {
      if (!dialog.open) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); renderIndex(currentIndex + 1); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); renderIndex(currentIndex - 1); }
      else if (event.key === 'Escape') { event.preventDefault(); closeLightbox(); }
    });
  }

  // 3) Integrations Directory Filter ([data-integrations-filter] / [data-integrations-search]).
  for (const filterBar of document.querySelectorAll('[data-integrations-filter]')) {
    const scope = filterBar.closest('section') || document;
    const pills = [...filterBar.querySelectorAll('[data-filter-value]')];
    const search = scope.querySelector('[data-integrations-search]');
    const rows = [...scope.querySelectorAll('[data-integration-row]')];
    const countEl = scope.querySelector('[data-integrations-count]');
    if (!rows.length) continue;

    let activeCat = pills.find(p => p.getAttribute('aria-pressed') === 'true')?.dataset.filterValue || 'all';

    const apply = () => {
      const q = (search?.value || '').trim().toLowerCase();
      let shown = 0;
      for (const row of rows) {
        const cats = (row.dataset.category || '').toLowerCase().split(/\s+/).filter(Boolean);
        const status = (row.dataset.status || '').toLowerCase();
        const catMatch = activeCat === 'all' || cats.includes(activeCat) || status === activeCat;
        const textMatch = !q || row.textContent.toLowerCase().includes(q);
        const show = catMatch && textMatch;
        row.hidden = !show;
        if (show) shown += 1;
      }
      if (countEl) {
        const tpl = countEl.dataset.countTemplate || '{n} / {total}';
        countEl.textContent = tpl.replace('{n}', String(shown)).replace('{total}', String(rows.length));
      }
    };

    filterBar.addEventListener('click', event => {
      const pill = event.target.closest('[data-filter-value]');
      if (!pill) return;
      activeCat = (pill.dataset.filterValue || 'all').toLowerCase();
      for (const p of pills) p.setAttribute('aria-pressed', String(p === pill));
      apply();
    });
    search?.addEventListener('input', apply);
    apply();
  }
})();
