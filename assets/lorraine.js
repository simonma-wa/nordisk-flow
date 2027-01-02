(() => {
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animateTrace(container) {
    if (reducedMotion()) return;
    const chips = container.querySelectorAll('.trace-chip');
    chips.forEach((chip, i) => {
      chip.classList.remove('is-entering');
      chip.style.animationDelay = `${i * 70}ms`;
      void chip.offsetWidth;
      chip.classList.add('is-entering');
    });
  }

  function initTablist({ container, tabs, panels, getTabId, onSelect }) {
    if (!container || !tabs.length || !panels.length) return null;

    function activate(tab, { focus = false, scrollTab = false, triggerCallback = true, animate = false } = {}) {
      const targetId = getTabId(tab);
      for (const item of tabs) {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        if (item.hasAttribute('aria-current')) item.removeAttribute('aria-current');
      }
      for (const panel of panels) {
        const match = panel.id === targetId;
        if (match) {
          panel.removeAttribute('hidden');
          panel.setAttribute('tabindex', '0');
          if (animate) animateTrace(panel);
        } else {
          panel.setAttribute('hidden', 'until-found');
          panel.removeAttribute('tabindex');
        }
      }
      if (scrollTab) {
        tab.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      }
      if (focus) tab.focus({ preventScroll: true });
      if (triggerCallback && onSelect) onSelect(targetId, tab);
    }

    container.addEventListener('click', event => {
      const tab = event.target.closest('[role="tab"], [data-job-tab], [data-job-link], [data-choice]');
      if (!tab || !tabs.includes(tab)) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      activate(tab, { scrollTab: true, animate: true });
    });

    container.addEventListener('keydown', event => {
      const current = event.target.closest('[role="tab"], [data-job-tab], [data-job-link], [data-choice]');
      if (!current || !tabs.includes(current)) return;
      const index = tabs.indexOf(current);
      let nextIndex = index;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;
      else return;
      event.preventDefault();
      activate(tabs[nextIndex], { focus: true, scrollTab: true, animate: true });
    });

    for (const panel of panels) {
      panel.addEventListener('beforematch', () => {
        const match = tabs.find(tab => getTabId(tab) === panel.id);
        if (match) activate(match, { scrollTab: true });
      });
    }

    return { activate };
  }

  // 1) "2+2=5" Use-Case Category Filter.
  for (const filterGroup of document.querySelectorAll('[data-usecase-filter]')) {
    const scopeId = filterGroup.dataset.usecaseTarget;
    const scope = scopeId ? document.getElementById(scopeId) : filterGroup.closest('section') || document;
    const buttons = [...filterGroup.querySelectorAll('[data-filter-value]')];
    const cards = [...scope.querySelectorAll('[data-usecase-card]')];
    const countEl = scope.querySelector('[data-usecase-count]');
    const emptyEl = scope.querySelector('[data-usecase-empty]');

    if (!buttons.length || !cards.length) continue;

    const applyFilter = value => {
      let visible = 0;
      for (const btn of buttons) {
        btn.setAttribute('aria-pressed', String(btn.dataset.filterValue === value));
      }
      for (const card of cards) {
        const cats = (card.dataset.category || '').split(/\s+/).filter(Boolean);
        const show = value === 'all' || cats.includes(value);
        card.hidden = !show;
        if (show) visible += 1;
      }
      if (countEl) {
        const tpl = countEl.dataset.countTemplate || '{n} / {total}';
        countEl.textContent = tpl.replace('{n}', String(visible)).replace('{total}', String(cards.length));
      }
      if (emptyEl) emptyEl.hidden = visible !== 0;
    };

    filterGroup.addEventListener('click', event => {
      const btn = event.target.closest('[data-filter-value]');
      if (!btn) return;
      applyFilter(btn.dataset.filterValue || 'all');
    });

    const initial = buttons.find(btn => btn.getAttribute('aria-pressed') === 'true')?.dataset.filterValue || 'all';
    applyFilter(initial);
  }

  // 2) Homepage Lorraine Task Switcher ([data-jobs]).
  const jobs = document.querySelector('[data-jobs]');
  if (jobs) {
    const jobNav = jobs.querySelector('.job-nav');
    const jobTabs = jobNav ? [...jobNav.querySelectorAll('[data-job-tab], [data-job-link]')] : [];
    const jobPanels = [...jobs.querySelectorAll('[data-job]')];
    const getJobId = tab => tab.dataset.jobTab || (tab.hash ? tab.hash.slice(1) : '');

    const jobController = initTablist({
      container: jobNav,
      tabs: jobTabs,
      panels: jobPanels,
      getTabId: getJobId,
      onSelect: id => {
        const nextHash = '#' + id;
        if (location.hash !== nextHash) history.pushState(null, '', nextHash);
      }
    });

    function syncJobFromHash(scrollToCard) {
      const requested = location.hash.slice(1);
      const match = jobTabs.find(tab => getJobId(tab) === requested);
      if (jobController) {
        jobController.activate(match || jobTabs[0], { triggerCallback: false });
      }
      if (scrollToCard && match) jobs.scrollIntoView({ block: 'start' });
    }

    syncJobFromHash(true);
    addEventListener('hashchange', () => syncJobFromHash(true));
  }

  // 3) Guided Conversations ([data-chat]) with visual tool-trace stagger.
  for (const chat of document.querySelectorAll('[data-chat]')) {
    const ask = chat.querySelector('[data-ask]');
    const act = chat.querySelector('[data-act]');
    const reset = chat.querySelector('[data-reset]');
    const next = chat.querySelector('[data-next]');
    const finish = chat.querySelector('[data-finish]');
    const actions = chat.querySelector('.chat-actions');
    if (actions) actions.hidden = false;
    if (!ask || !next || !finish) continue;

    function reveal(turn, currentBtn, nextBtn) {
      turn.hidden = false;
      animateTrace(turn);
      if (currentBtn) currentBtn.hidden = true;
      if (nextBtn) nextBtn.hidden = false;
      const response = turn.querySelector('.answer');
      if (response) {
        response.tabIndex = -1;
        response.focus({ preventScroll: true });
        response.scrollIntoView({ block: 'nearest' });
      }
    }

    ask.addEventListener('click', () => reveal(next, ask, act || reset));
    if (act) {
      act.addEventListener('click', () => {
        reveal(finish, act, reset);
        if (chat.closest('#genbrug')) {
          const bin = document.querySelector('#sample-recycle input');
          if (bin) {
            bin.checked = true;
            bin.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
    }
    if (reset) {
      reset.addEventListener('click', () => {
        next.hidden = true;
        finish.hidden = true;
        if (act) act.hidden = true;
        reset.hidden = true;
        ask.hidden = false;
        ask.focus();
      });
    }
  }

  // 4) Showroom Chapter Navigation (.chapter-nav).
  const nav = document.querySelector('.chapter-nav');
  if (!nav) return;
  const chapterTabs = [...nav.querySelectorAll('[data-choice]')];
  const chapters = [...document.querySelectorAll('[data-chapter]')];
  const getChapterId = tab => {
    const raw = tab.dataset.choice || tab.getAttribute('href') || '';
    return raw.startsWith('#') ? raw.slice(1) : raw;
  };

  const chapterController = initTablist({
    container: nav,
    tabs: chapterTabs,
    panels: chapters,
    getTabId: getChapterId,
    onSelect: id => {
      const nextHash = '#' + id;
      if (location.hash !== nextHash) history.pushState(null, '', nextHash);
    }
  });

  function syncChapterFromHash(scrollToPanel) {
    const requested = location.hash.slice(1);
    const match = chapterTabs.find(tab => getChapterId(tab) === requested);
    if (chapterController) {
      chapterController.activate(match || chapterTabs[0], { triggerCallback: false });
    }
    if (scrollToPanel && match) {
      document.getElementById(requested)?.scrollIntoView({ block: 'start' });
    }
  }

  syncChapterFromHash(false);
  addEventListener('hashchange', () => {
    const requested = location.hash.slice(1);
    if (chapterTabs.some(tab => getChapterId(tab) === requested)) {
      syncChapterFromHash(true);
    } else if (!requested || requested === 'lorraine-console') {
      syncChapterFromHash(false);
    }
  });
})();
