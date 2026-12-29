(() => {
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  // 2) Homepage Lorraine 4-Task Switcher ([data-jobs]).
  const jobs = document.querySelector('[data-jobs]');
  if (jobs) {
    const links = [...jobs.querySelectorAll('[data-job-link]')];
    const examples = [...jobs.querySelectorAll('[data-job]')];
    const jobNav = jobs.querySelector('.job-nav');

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

    function showJob(hash, shouldAnimate = false) {
      const current = links.find(link => link.hash === hash) || links[0];
      if (!current) return;
      for (const link of links) {
        if (link === current) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
      for (const example of examples) {
        const match = '#' + example.id === current.hash;
        example.hidden = !match;
        if (match && shouldAnimate) animateTrace(example);
      }
    }

    function followJobLink() {
      showJob(location.hash, false);
      if (links.some(link => link.hash === location.hash)) {
        jobs.scrollIntoView({ block: 'start' });
      }
    }

    followJobLink();
    window.addEventListener('hashchange', followJobLink);

    if (jobNav) {
      jobNav.addEventListener('click', event => {
        const link = event.target.closest('[data-job-link]');
        if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
        showJob(link.hash, true);
      });
      jobNav.addEventListener('keydown', event => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
        const idx = links.indexOf(document.activeElement);
        if (idx === -1) return;
        event.preventDefault();
        let nextIdx = idx;
        if (event.key === 'ArrowRight') nextIdx = (idx + 1) % links.length;
        else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + links.length) % links.length;
        else if (event.key === 'Home') nextIdx = 0;
        else if (event.key === 'End') nextIdx = links.length - 1;
        links[nextIdx].focus();
        links[nextIdx].click();
      });
    }
  }

  // 3) Guided Conversations ([data-chat]) with visual tool-trace stagger.
  function revealTrace(container) {
    if (reducedMotion()) return;
    const chips = container.querySelectorAll('.trace-chip');
    chips.forEach((chip, i) => {
      chip.classList.remove('is-entering');
      chip.style.animationDelay = `${i * 80}ms`;
      void chip.offsetWidth;
      chip.classList.add('is-entering');
    });
  }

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
      revealTrace(turn);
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
  const choices = [...nav.querySelectorAll('[data-choice]')];
  const chapters = [...document.querySelectorAll('[data-chapter]')];
  if (!choices.length || !chapters.length) return;

  function select(hash) {
    const current = choices.find(choice => choice.hash === hash);
    if (!current) return false;
    for (const choice of choices) {
      if (choice === current) choice.setAttribute('aria-current', 'true');
      else choice.removeAttribute('aria-current');
    }
    for (const chapter of chapters) {
      chapter.hidden = '#' + chapter.id !== hash;
    }
    return true;
  }

  if (!select(location.hash)) select(choices[0].hash);
  nav.addEventListener('click', event => {
    const choice = event.target.closest('[data-choice]');
    if (!choice || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(choice.hash);
    if (location.hash !== choice.hash) history.pushState(null, '', choice.hash);
  });
  window.addEventListener('hashchange', () => {
    if (select(location.hash)) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    } else if (!location.hash || location.hash === '#lorraine-console') {
      select(choices[0].hash);
    }
  });
})();
