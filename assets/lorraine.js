(() => {
  const jobs = document.querySelector('[data-jobs]');
  if (jobs) {
    const links = [...jobs.querySelectorAll('[data-job-link]')];
    const examples = [...jobs.querySelectorAll('[data-job]')];

    function showJob(hash) {
      const current = links.find(link => link.hash === hash) || links[0];
      for (const link of links) {
        if (link === current) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
      for (const example of examples) example.hidden = '#' + example.id !== current.hash;
    }

    function followJobLink() {
      showJob(location.hash);
      if (links.some(link => link.hash === location.hash)) jobs.scrollIntoView({ block: 'start' });
    }

    followJobLink();
    window.addEventListener('hashchange', followJobLink);
    jobs.querySelector('.job-nav').addEventListener('click', event => {
      const link = event.target.closest('[data-job-link]');
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      showJob(link.hash);
    });
  }

  for (const chat of document.querySelectorAll('[data-chat]')) {
    const ask = chat.querySelector('[data-ask]');
    const act = chat.querySelector('[data-act]');
    const reset = chat.querySelector('[data-reset]');
    const next = chat.querySelector('[data-next]');
    const finish = chat.querySelector('[data-finish]');
    chat.querySelector('.chat-actions').hidden = false;

    function reveal(turn, currentButton, nextButton) {
      turn.hidden = false;
      currentButton.hidden = true;
      nextButton.hidden = false;
      const response = turn.querySelector('.answer');
      response.tabIndex = -1;
      response.focus({ preventScroll: true });
      response.scrollIntoView({ block: 'nearest' });
    }

    ask.addEventListener('click', () => reveal(next, ask, act));
    act.addEventListener('click', () => {
      reveal(finish, act, reset);
      if (chat.closest('#genbrug')) {
        const bin = document.querySelector('#sample-recycle input');
        bin.checked = true;
        bin.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    reset.addEventListener('click', () => {
      next.hidden = finish.hidden = act.hidden = reset.hidden = true;
      ask.hidden = false;
      ask.focus();
    });
  }

  const nav = document.querySelector('.chapter-nav');
  if (!nav) return;
  const choices = [...nav.querySelectorAll('[data-choice]')];
  const chapters = [...document.querySelectorAll('[data-chapter]')];
  function select(hash) {
    const current = choices.find(choice => choice.hash === hash);
    if (!current) return false;
    for (const choice of choices) {
      if (choice === current) choice.setAttribute('aria-current', 'true');
      else choice.removeAttribute('aria-current');
    }
    for (const chapter of chapters) chapter.hidden = '#' + chapter.id !== hash;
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
    if (select(location.hash)) document.getElementById(location.hash.slice(1)).scrollIntoView();
    else if (!location.hash || location.hash === '#lorraine-console') select(choices[0].hash);
  });
})();
