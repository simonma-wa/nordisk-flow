(() => {
  const danish = (document.documentElement.lang || 'da').toLowerCase().startsWith('da');

  // 1) Grouped Screen Gallery Tabs ([data-gallery-groups]) + 18-screen tour tabs.
  const gallery = document.querySelector('.tour-gallery');
  if (gallery) {
    const groupTablist = gallery.querySelector('[data-gallery-groups]');
    const groupTabs = groupTablist ? [...groupTablist.querySelectorAll('[role="tab"]')] : [];
    const thumbs = [...gallery.querySelectorAll('.gallery-thumb[data-screen-id]')];
    const choicesWrap = gallery.querySelector('.tour-choices');
    const choices = [...gallery.querySelectorAll('[data-view]')];
    const screens = [...gallery.querySelectorAll('[data-screen]')];

    const showScreen = (screenId, { updateHash = false, focus = false, scrollTab = false } = {}) => {
      const current = screens.find(s => s.id === screenId) || screens[0];
      if (!current) return;
      for (const screen of screens) {
        if (screen === current) {
          screen.removeAttribute('hidden');
          screen.setAttribute('tabindex', '0');
        } else {
          screen.setAttribute('hidden', 'until-found');
          screen.removeAttribute('tabindex');
        }
      }
      for (const tab of choices) {
        const selected = tab.dataset.view === current.id;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        tab.removeAttribute('aria-current');
        if (selected && scrollTab) tab.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        if (selected && focus) tab.focus({ preventScroll: true });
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

    const filterGroup = (groupTab, { scrollTab = false } = {}) => {
      const group = groupTab.dataset.groupValue || 'all';
      for (const tab of groupTabs) {
        const selected = tab === groupTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
      }
      if (scrollTab) groupTab.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      let firstVisibleId = null;
      for (const thumb of thumbs) {
        const groups = (thumb.dataset.group || '').split(/\s+/).filter(Boolean);
        const show = group === 'all' || groups.includes(group);
        thumb.hidden = !show;
        if (show && !firstVisibleId) firstVisibleId = thumb.dataset.screenId;
      }
      if (firstVisibleId) {
        const activeScreen = screens.find(s => !s.hasAttribute('hidden'));
        const activeThumb = thumbs.find(t => t.dataset.screenId === activeScreen?.id);
        if (!activeThumb || activeThumb.hidden) showScreen(firstVisibleId);
      }
    };

    if (screens.length) {
      gallery.dataset.enhanced = '';
      showScreen(location.hash.slice(1));
      addEventListener('hashchange', () => showScreen(location.hash.slice(1)));
      for (const screen of screens) {
        screen.addEventListener('beforematch', () => {
          showScreen(screen.id, { updateHash: true, scrollTab: true });
        });
      }
    }

    if (groupTablist && groupTabs.length) {
      groupTablist.addEventListener('click', event => {
        const tab = event.target.closest('[role="tab"]');
        if (tab) filterGroup(tab, { scrollTab: true });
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
        filterGroup(groupTabs[next], { scrollTab: true });
      });
      const initialTab = groupTabs.find(t => t.getAttribute('aria-selected') === 'true') || groupTabs[0];
      filterGroup(initialTab);
    }

    for (const thumb of thumbs) {
      thumb.addEventListener('click', () => showScreen(thumb.dataset.screenId, { updateHash: true }));
    }

    if (choicesWrap) {
      choicesWrap.addEventListener('click', event => {
        const tab = event.target.closest('[data-view]');
        if (!tab || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        showScreen(tab.dataset.view, { updateHash: true, scrollTab: true });
      });
      choicesWrap.addEventListener('keydown', event => {
        const current = event.target.closest('[data-view]');
        if (!current) return;
        const idx = choices.indexOf(current);
        let next = idx;
        if (event.key === 'ArrowRight') next = (idx + 1) % choices.length;
        else if (event.key === 'ArrowLeft') next = (idx - 1 + choices.length) % choices.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = choices.length - 1;
        else return;
        event.preventDefault();
        showScreen(choices[next].dataset.view, { updateHash: true, focus: true, scrollTab: true });
      });
    }

    document.querySelectorAll('[data-open-view]').forEach(trigger => {
      trigger.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const target = trigger.dataset.openView;
        if (target) showScreen(target, { scrollTab: true });
      });
    });
  }

  // 2) Native <dialog> Lightbox (supports both #screen-lightbox and #lightbox + .tour-expand).
  const lightboxTriggers = [...document.querySelectorAll('[data-lightbox-trigger], .tour-shot, .tour-expand')];
  if (lightboxTriggers.length) {
    let dialog = document.getElementById('screen-lightbox') || document.getElementById('lightbox');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'screen-lightbox';
      dialog.className = 'lightbox';
      dialog.setAttribute('closedby', 'any');
      dialog.setAttribute('aria-labelledby', 'lightbox-title');
      dialog.innerHTML = `
        <div class="lightbox-inner">
          <div class="lightbox-head">
            <span class="lightbox-count" data-lb-count>1 / 1</span>
            <h1 id="lightbox-title" data-lightbox-title>${danish ? 'Skærmvisning' : 'Screenshot viewer'}</h1>
            <form method="dialog"><button type="submit" class="lightbox-close" data-lb-close aria-label="${danish ? 'Luk' : 'Close'}">${danish ? 'Luk' : 'Close'}</button></form>
          </div>
          <div class="lightbox-stage">
            <button type="button" class="lightbox-nav lightbox-prev" data-lb-prev aria-label="${danish ? 'Forrige skærm' : 'Previous screen'}">‹</button>
            <img data-lightbox-img data-lb-img alt="">
            <button type="button" class="lightbox-nav lightbox-next" data-lb-next aria-label="${danish ? 'Næste skærm' : 'Next screen'}">›</button>
          </div>
          <div class="lightbox-caption">
            <strong data-lb-title></strong>
            <p data-lightbox-caption data-lb-desc></p>
          </div>
        </div>`;
      document.body.appendChild(dialog);
    }

    const lbImg = dialog.querySelector('[data-lightbox-img], [data-lb-img]');
    const lbTitle = dialog.querySelector('[data-lightbox-title], [data-lb-title]');
    const lbDesc = dialog.querySelector('[data-lightbox-caption], [data-lb-desc]');
    const lbCount = dialog.querySelector('[data-lb-count]');
    const lbClose = dialog.querySelector('[data-lb-close], .lightbox-close');
    const lbPrev = dialog.querySelector('[data-lb-prev]');
    const lbNext = dialog.querySelector('[data-lb-next]');

    const supportsOverlayTransition = typeof CSS !== 'undefined' &&
      CSS.supports('transition-behavior', 'allow-discrete') &&
      CSS.supports('overlay', 'auto');

    // Deduplicate image list by resolved src so .tour-shot and .tour-expand don't double-count.
    const uniqueBySrc = new Map();
    for (const trigger of lightboxTriggers) {
      const img = trigger.querySelector('img') || trigger.closest('figure')?.querySelector('img');
      const figure = trigger.closest('figure');
      const href = trigger.dataset.lightboxSrc || trigger.getAttribute('href') || img?.currentSrc || img?.src || '';
      if (!href) continue;
      if (!uniqueBySrc.has(href)) {
        uniqueBySrc.set(href, {
          src: href,
          alt: img?.alt || '',
          title: trigger.dataset.lightboxTitle || figure?.querySelector('h3')?.textContent?.trim() || img?.alt || '',
          desc: trigger.dataset.lightboxCaption || figure?.querySelector('figcaption p')?.textContent?.trim() || ''
        });
      }
    }
    const items = [...uniqueBySrc.values()];
    const indexBySrc = new Map(items.map((item, i) => [item.src, i]));

    let currentIndex = 0;
    let closing = false;
    let lastTrigger = null;

    const renderIndex = idx => {
      if (!items.length || !lbImg) return;
      currentIndex = (idx + items.length) % items.length;
      const item = items[currentIndex];
      lbImg.src = item.src;
      lbImg.alt = item.alt;
      if (lbTitle) lbTitle.textContent = item.title;
      if (lbDesc) lbDesc.textContent = item.desc;
      if (lbCount) lbCount.textContent = `${currentIndex + 1} / ${items.length}`;
      const multi = items.length > 1;
      if (lbPrev) lbPrev.hidden = !multi;
      if (lbNext) lbNext.hidden = !multi;
    };

    const closeTopLayer = () => {
      if (!dialog.open || closing) return;
      const restoreFocus = () => {
        if (lastTrigger) {
          lastTrigger.focus({ preventScroll: true });
          lastTrigger = null;
        }
      };
      if (supportsOverlayTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        dialog.close();
        restoreFocus();
        return;
      }
      closing = true;
      dialog.classList.add('is-closing');
      const finish = () => {
        closing = false;
        dialog.classList.remove('is-closing');
        if (dialog.open) dialog.close();
        restoreFocus();
      };
      const timer = setTimeout(finish, 240);
      dialog.addEventListener('transitionend', () => {
        clearTimeout(timer);
        finish();
      }, { once: true });
    };

    const openLightbox = (trigger) => {
      const img = trigger.querySelector('img') || trigger.closest('figure')?.querySelector('img');
      const href = trigger.dataset.lightboxSrc || trigger.getAttribute('href') || img?.currentSrc || img?.src || '';
      const idx = indexBySrc.has(href) ? indexBySrc.get(href) : 0;
      lastTrigger = trigger;
      renderIndex(idx);
      dialog.classList.remove('is-closing');
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      lbClose?.focus();
    };

    document.addEventListener('click', event => {
      const trigger = event.target.closest('[data-lightbox-trigger], .tour-shot, .tour-expand');
      if (!trigger || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openLightbox(trigger);
    });

    if (lbClose && lbClose.getAttribute('type') !== 'submit') {
      lbClose.addEventListener('click', () => closeTopLayer());
    }
    lbPrev?.addEventListener('click', () => renderIndex(currentIndex - 1));
    lbNext?.addEventListener('click', () => renderIndex(currentIndex + 1));

    // Fallback for browsers without native closedby="any" light dismiss.
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) closeTopLayer();
    });

    dialog.addEventListener('cancel', event => {
      if (!supportsOverlayTransition) {
        event.preventDefault();
        closeTopLayer();
      }
    });

    dialog.addEventListener('keydown', event => {
      if (!dialog.open) return;
      if (event.key === 'ArrowRight' && items.length > 1) { event.preventDefault(); renderIndex(currentIndex + 1); }
      else if (event.key === 'ArrowLeft' && items.length > 1) { event.preventDefault(); renderIndex(currentIndex - 1); }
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
