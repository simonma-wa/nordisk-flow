(() => {
  const danish = document.documentElement.lang === 'da';
  const showroom = location.pathname.endsWith('showroom.html');
  if (showroom) {
    const page = new URL(location.href);
    const requested = page.searchParams.get('lang')?.toLowerCase();
    if ((danish && ['en', 'eng'].includes(requested)) || (!danish && ['da', 'dk'].includes(requested))) {
      const target = new URL(danish ? 'en/showroom.html' : '../showroom.html', page);
      target.hash = page.hash;
      location.replace(target);
      return;
    }
    const aliases = {
      hellebaek: 'familietavlen', 'hellebaek-gallery': 'familietavlen', 'hellebaek-gallery-wrap': 'familietavlen',
      'tablet-canvas': 'familietavlen', priser: 'beregner', sammenlign: 'beregner',
      'nye-features': 'lorraine-console', 'lorraine-showcase-wrap': 'lorraine-console', faq: 'lorraine-console'
    };
    const anchor = aliases[page.hash.slice(1)];
    if (anchor) {
      page.hash = anchor;
      history.replaceState(null, '', page);
      document.getElementById(anchor).scrollIntoView();
    }
    document.querySelectorAll('.language a').forEach(link => {
      link.addEventListener('click', () => { link.hash = location.hash; });
    });
    const menu = document.querySelector('.mobile-menu');
    menu.addEventListener('click', event => { if (event.target.closest('a')) menu.open = false; });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); }
    });
  }

  for (const board of document.querySelectorAll('.sample-board')) {
    const choices = board.querySelector('.screen-choices');
    choices.hidden = false;
    choices.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      for (const option of choices.querySelectorAll('button')) {
        option.setAttribute('aria-pressed', String(option === button));
      }
      for (const panel of board.querySelectorAll('[data-panel]')) {
        panel.hidden = panel.dataset.panel !== button.dataset.screen;
      }
    });
    board.addEventListener('input', event => {
      const control = event.target;
      if (!control.dataset.range) return;
      const number = Number(control.value).toLocaleString(danish ? 'da-DK' : 'en-GB');
      document.getElementById(control.dataset.range).textContent = number + control.dataset.unit;
    });
  }

  const estimator = document.getElementById('estimator');
  if (!estimator) return;
  const size = document.getElementById('home-size');
  const output = document.getElementById('est-price-output');
  const dkkReference = document.getElementById('est-price-dkk');
  const numbers = new Intl.NumberFormat(danish ? 'da-DK' : 'en-GB');
  const euros = new Intl.NumberFormat('en-IE', {
    style: 'currency', currency: 'EUR', maximumFractionDigits: 0
  });
  // Rounded EUR equivalents use Denmark’s central rate in DKK per euro.
  const dkkPerEuro = 7.46038;
  const euroPrice = dkk => euros.format(Math.round(dkk / dkkPerEuro / 100) * 100);
  const roundDkk = amount => Math.round(amount / 1000) * 1000;
  const selected = () => Array.from(estimator.querySelectorAll('input:checked'));

  function updateEstimate() {
    const subtotal = selected().reduce((total, input) => total + Number(input.value), 34000 + Number(size.value));
    const includingVat = Math.max(54000, subtotal * 1.25);
    const low = roundDkk(includingVat);
    const high = roundDkk(includingVat * 1.15);
    const dkkRange = numbers.format(low) + '–' + numbers.format(high);
    if (danish) {
      output.value = dkkRange + ' kr.';
    } else {
      output.value = euroPrice(low) + '–' + euroPrice(high);
      dkkReference.textContent = 'DKK ' + dkkRange;
    }
  }
  estimator.addEventListener('input', updateEstimate);
  estimator.addEventListener('submit', event => {
    event.preventDefault();
    updateEstimate();
    const scope = [size.selectedOptions[0].textContent, ...selected().map(input => input.parentElement.textContent.trim())];
    const target = new URL('./', location.href);
    target.searchParams.set('service', 'turnkey');
    const priceText = danish ? output.value + ' inkl. moms'
      : output.value + ' (' + dkkReference.textContent + ') incl. VAT';
    target.searchParams.set('estimate', scope.join(', ') + '\n' + priceText);
    target.hash = 'kontakt';
    location.assign(target);
  });
  updateEstimate();
  estimator.hidden = false;
})();
