(() => {
  const gallery = document.querySelector('.tour-gallery');
  const choices = [...gallery.querySelectorAll('[data-view]')];
  const screens = [...gallery.querySelectorAll('[data-screen]')];

  function showScreen() {
    const requested = location.hash.slice(1);
    const current = screens.find(screen => screen.id === requested) || screens[0];
    screens.forEach(screen => { screen.hidden = screen !== current; });
    for (const link of choices) {
      if (link.dataset.view === current.id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    for (const link of document.querySelectorAll('.language a')) link.hash = location.hash;
  }

  gallery.dataset.enhanced = '';
  showScreen();
  window.addEventListener('hashchange', showScreen);

  // Keep the picker in view when changing screens. Ordinary links still work without JavaScript.
  gallery.querySelector('.tour-choices').addEventListener('click', event => {
    const link = event.target.closest('[data-view]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    showScreen();
  });

  // Reveal the destination before a link further down the page scrolls to it.
  document.querySelectorAll('[data-open-view]').forEach(trigger => {
    trigger.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = document.getElementById(event.currentTarget.dataset.openView);
      if (target) target.hidden = false;
    });
  });

  const menu = document.querySelector('.mobile-menu');
  menu.addEventListener('click', event => { if (event.target.closest('a')) menu.open = false; });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
})();
