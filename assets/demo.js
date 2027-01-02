(() => {
  const danish = (document.documentElement.lang || 'da').toLowerCase().startsWith('da');
  const showroom = location.pathname.endsWith('showroom.html');

  // Preserve legacy showroom redirects and hash aliases.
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
    if (anchor && document.getElementById(anchor)) {
      page.hash = anchor;
      history.replaceState(null, '', page);
      document.getElementById(anchor).scrollIntoView();
    }
  }

  // 1) Accessible Multi-Surface Switcher ([data-surface-tabs]).
  for (const tablist of document.querySelectorAll('[data-surface-tabs]')) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const root = tablist.closest('.surface-switcher') || tablist.parentElement;
    const panels = [...root.querySelectorAll('[data-surface-panel]')];
    if (!tabs.length || !panels.length) continue;

    const activate = (tab, { focus = false, scrollTab = false } = {}) => {
      const targetId = tab.getAttribute('aria-controls') || tab.dataset.surfaceTarget;
      for (const t of tabs) {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.tabIndex = selected ? 0 : -1;
      }
      for (const panel of panels) {
        const match = panel.id === targetId || panel.dataset.surfacePanel === tab.dataset.surfaceTarget;
        if (match) {
          panel.removeAttribute('hidden');
          panel.setAttribute('tabindex', '0');
        } else {
          panel.setAttribute('hidden', 'until-found');
          panel.removeAttribute('tabindex');
        }
      }
      if (scrollTab) tab.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      if (focus) tab.focus({ preventScroll: true });
    };

    tablist.addEventListener('click', event => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) activate(tab, { scrollTab: true });
    });
    tablist.addEventListener('keydown', event => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
      const idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;
      event.preventDefault();
      let next = idx;
      if (event.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      activate(tabs[next], { focus: true, scrollTab: true });
    });
    for (const panel of panels) {
      panel.addEventListener('beforematch', () => {
        const match = tabs.find(t => t.getAttribute('aria-controls') === panel.id || t.dataset.surfaceTarget === panel.dataset.surfacePanel);
        if (match) activate(match, { scrollTab: true });
      });
    }

    const initial = tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
    activate(initial);
  }

  // 2) .sample-board screen switcher & sliders with hidden="until-found" + beforematch.
  for (const board of document.querySelectorAll('.sample-board')) {
    const choices = board.querySelector('.screen-choices');
    const tabs = choices ? [...choices.querySelectorAll('button')] : [];
    const panels = [...board.querySelectorAll('[data-panel]')];

    const selectBoardTab = (tab, { focus = false, scrollTab = false } = {}) => {
      const key = tab.dataset.screen;
      for (const option of tabs) {
        const active = option === tab;
        option.setAttribute('aria-selected', String(active));
        option.tabIndex = active ? 0 : -1;
        option.removeAttribute('aria-pressed');
      }
      for (const panel of panels) {
        const match = panel.dataset.panel === key;
        if (match) {
          panel.removeAttribute('hidden');
          panel.setAttribute('tabindex', '0');
        } else {
          panel.setAttribute('hidden', 'until-found');
          panel.removeAttribute('tabindex');
        }
      }
      if (scrollTab) tab.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      if (focus) tab.focus({ preventScroll: true });
    };

    if (choices && tabs.length && panels.length) {
      choices.hidden = false;
      const initial = tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
      selectBoardTab(initial);

      choices.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button || !tabs.includes(button)) return;
        selectBoardTab(button, { scrollTab: true });
      });
      choices.addEventListener('keydown', event => {
        const current = event.target.closest('button');
        if (!current || !tabs.includes(current)) return;
        const idx = tabs.indexOf(current);
        let next = idx;
        if (event.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        selectBoardTab(tabs[next], { focus: true, scrollTab: true });
      });
      for (const panel of panels) {
        panel.addEventListener('beforematch', () => {
          const match = tabs.find(t => t.dataset.screen === panel.dataset.panel);
          if (match) selectBoardTab(match, { scrollTab: true });
        });
      }
    }

    board.addEventListener('input', event => {
      const control = event.target;
      if (!control.dataset.range) return;
      const target = document.getElementById(control.dataset.range);
      if (!target) return;
      const number = Number(control.value).toLocaleString(danish ? 'da-DK' : 'en-GB');
      target.textContent = number + (control.dataset.unit || '');
    });
  }

  // 3) DK2 30-Day Smart Price Interactive SVG Simulator ([data-price-sim]).
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const simScenarios = {
    'mild-cheap': {
      outdoorC: 8, roomC: 21.1, p25: 138, p75: 235, p90: 295,
      spot: [52, 46, 38, 34, 41, 64, 98, 128, 118, 92, 74, 62, 58, 54, 66, 94, 134, 178, 166, 136, 108, 86, 68, 56],
      tariff: [42, 42, 42, 42, 42, 42, 68, 68, 68, 68, 68, 68, 68, 68, 68, 68, 68, 142, 142, 142, 142, 68, 68, 42]
    },
    'winter-peak': {
      outdoorC: -2, roomC: 20.3, p25: 155, p75: 260, p90: 340,
      spot: [112, 98, 88, 92, 108, 146, 198, 242, 230, 196, 172, 164, 158, 168, 194, 244, 310, 382, 345, 286, 232, 184, 148, 122],
      tariff: [42, 42, 42, 42, 42, 42, 68, 68, 68, 68, 68, 68, 68, 68, 68, 68, 68, 156, 156, 156, 156, 68, 68, 42]
    },
    'windy-negative': {
      outdoorC: 7, roomC: 21.4, p25: 132, p75: 225, p90: 285,
      spot: [-8, -14, -18, -12, -4, 12, 38, 64, 52, 28, 10, -2, -6, -10, 4, 34, 72, 118, 104, 76, 48, 26, 8, -2],
      tariff: [42, 42, 42, 42, 42, 42, 68, 68, 68, 68, 68, 68, 68, 68, 68, 68, 68, 142, 142, 142, 142, 68, 68, 42]
    }
  };
  const VAT = 1.25;
  const LEVY_ORE = 9;

  function numFmt(val) {
    return new Intl.NumberFormat(danish ? 'da-DK' : 'en-GB', {
      minimumFractionDigits: 2, maximumFractionDigits: 2
    }).format(val);
  }

  for (const sim of document.querySelectorAll('[data-price-sim]')) {
    const svg = sim.querySelector('[data-sim-svg]');
    const durationInput = sim.querySelector('[data-sim-duration]');
    const durationOut = sim.querySelector('[data-sim-duration-out]');
    const coldToggle = sim.querySelector('[data-sim-cold]');
    const roomToggle = sim.querySelector('[data-sim-room]');
    const scenarioBtns = [...sim.querySelectorAll('[data-sim-scenario]')];
    const windowOut = sim.querySelector('[data-sim-window]');
    const spotOut = sim.querySelector('[data-sim-spot]');
    const allinOut = sim.querySelector('[data-sim-allin]');
    const pillEl = sim.querySelector('[data-sim-decision]');
    const reasonEl = sim.querySelector('[data-sim-reason]');

    if (!svg) continue;

    let scenarioKey = scenarioBtns.find(b => b.getAttribute('aria-pressed') === 'true')?.dataset.simScenario || 'mild-cheap';
    if (!simScenarios[scenarioKey]) scenarioKey = 'mild-cheap';

    const getLabel = (attr, fallbackDa, fallbackEn) => sim.dataset[attr] || (danish ? fallbackDa : fallbackEn);

    const renderSim = () => {
      const s = simScenarios[scenarioKey];
      const duration = Math.max(1, Math.min(6, Number(durationInput?.value || 3)));
      if (durationOut) durationOut.textContent = duration + (danish ? ' t' : ' h');

      const allIn = s.spot.map((sp, i) => Math.max(0, Math.round((sp + s.tariff[i] + LEVY_ORE) * VAT)));
      const spotOnly = s.spot.map(sp => Math.round(sp * VAT));

      let bestStart = 0;
      let bestSum = Infinity;
      for (let i = 0; i <= 24 - duration; i++) {
        let sum = 0;
        for (let j = 0; j < duration; j++) sum += allIn[i + j];
        if (sum < bestSum) { bestSum = sum; bestStart = i; }
      }
      const winEnd = bestStart + duration;
      const avgAllIn = bestSum / duration / 100;
      const avgSpot = spotOnly.slice(bestStart, winEnd).reduce((a, b) => a + b, 0) / duration / 100;

      const peakHourPrice = Math.max(...allIn);
      const minHourPrice = Math.min(...allIn);
      const coldGuardOn = coldToggle ? coldToggle.checked : true;
      const roomGuardOn = roomToggle ? roomToggle.checked : true;

      let state = 'normal';
      let pillText = getLabel('labelNormal', 'Normal drift', 'Normal mode');
      let reason = getLabel('reasonNormal',
        'Priserne ligger omkring 30-dages middel. Varmepumpen kører normal kurve.',
        'Prices sit near the 30-day typical band. Heat pump follows its normal curve.');

      if (minHourPrice <= s.p25 && avgAllIn * 100 <= s.p25 + 30) {
        if (coldGuardOn && s.outdoorC <= 2) {
          state = 'guard-cold';
          pillText = 'guard_cold: ' + getLabel('labelGuardCold', 'Kuldevagt', 'Cold guard');
          reason = getLabel('reasonGuardCold',
            'Billig time fundet, men udetemperaturen er for lav til effektiv boost. Forvarmning pauses for at beskytte COP.',
            'Cheap hour found, but outdoor temp is too low for efficient boost. Boost is paused to protect COP.');
        } else {
          state = 'boost';
          pillText = 'boost: +1,5°C';
          reason = getLabel('reasonBoost',
            'Under 30-dages billig-tærskel og mild udetemperatur ({temp}°C). Varmepumpen forvarmer automatisk i det billigste vindue.',
            'Below the 30-day cheap threshold with mild outdoor temp ({temp}°C). Heat pump pre-warms automatically in the cheapest window.')
            .replace('{temp}', String(s.outdoorC));
        }
      } else if (peakHourPrice >= s.p90) {
        if (roomGuardOn && s.roomC < 20.6) {
          state = 'guard-room';
          pillText = 'guard_room: ' + getLabel('labelGuardRoom', 'Komfortvagt', 'Comfort floor');
          reason = getLabel('reasonGuardRoom',
            'Meget dyr spidstime ({peak} kr/kWh), men stuen er {room}°C. Nedsænkning stoppes over komfortgrænsen.',
            'Very high peak hour ({peak} DKK/kWh), but living room is {room}°C. Setback is blocked above the comfort floor.')
            .replace('{peak}', numFmt(peakHourPrice / 100))
            .replace('{room}', String(s.roomC).replace('.', danish ? ',' : '.'));
        } else {
          state = 'deep-shave';
          pillText = 'deep_shave: -2°C';
          reason = getLabel('reasonDeepShave',
            'Over 30-dages 90%-tærskel i spidstimen ({peak} kr/kWh). Varmepumpen sænker automatisk og holder stuen varm på lagret varme.',
            'Above the 30-day 90th percentile ({peak} DKK/kWh). Heat pump backs off automatically while thermal mass keeps the home comfortable.')
            .replace('{peak}', numFmt(peakHourPrice / 100));
        }
      } else if (peakHourPrice >= s.p75) {
        state = 'shave';
        pillText = 'shave: -1°C';
        reason = getLabel('reasonShave',
          'Dyrere eftermiddag/aften end typisk. Let nedsænkning uden at mærkes på komforten.',
          'Above typical 30-day afternoon/evening price. Gentle setback without hurting comfort.');
      }

      if (windowOut) windowOut.textContent = `${String(bestStart).padStart(2, '0')}:00-${String(winEnd).padStart(2, '0')}:00`;
      if (spotOut) spotOut.textContent = `${numFmt(avgSpot)} kr`;
      if (allinOut) allinOut.textContent = `${numFmt(avgAllIn)} kr`;
      if (pillEl) {
        pillEl.className = `sim-guard-pill is-${state}`;
        pillEl.textContent = pillText;
      }
      if (reasonEl) reasonEl.textContent = reason;

      const isDark = Boolean(sim.classList.contains('is-glass') || sim.closest('.glass-band'));
      const width = 640;
      const height = 210;
      const padL = 38;
      const padR = 12;
      const padT = 16;
      const padB = 26;
      const chartW = width - padL - padR;
      const chartH = height - padT - padB;
      const maxVal = Math.max(360, ...allIn) * 1.08;
      const gap = 4;
      const barW = (chartW - gap * 23) / 24;
      const yFor = val => padT + chartH - (Math.min(maxVal, Math.max(0, val)) / maxVal) * chartH;

      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.innerHTML = '';

      const winX = padL + bestStart * (barW + gap) - 2;
      const winW = duration * barW + (duration - 1) * gap + 4;
      const band = document.createElementNS(SVG_NS, 'rect');
      band.setAttribute('x', winX.toFixed(1));
      band.setAttribute('y', String(padT - 4));
      band.setAttribute('width', winW.toFixed(1));
      band.setAttribute('height', String(chartH + 4));
      band.setAttribute('rx', '6');
      band.setAttribute('fill', isDark ? 'rgba(185,199,206,0.14)' : 'rgba(17,86,97,0.10)');
      band.setAttribute('stroke', isDark ? 'rgba(185,199,206,0.58)' : 'rgba(17,86,97,0.45)');
      band.setAttribute('stroke-dasharray', '4 3');
      svg.appendChild(band);

      const drawRefLine = (val, label, color) => {
        const y = yFor(val);
        const line = document.createElementNS(SVG_NS, 'line');
        line.setAttribute('x1', String(padL));
        line.setAttribute('x2', String(width - padR));
        line.setAttribute('y1', y.toFixed(1));
        line.setAttribute('y2', y.toFixed(1));
        line.setAttribute('stroke', color);
        line.setAttribute('stroke-width', '1');
        line.setAttribute('stroke-dasharray', '3 4');
        svg.appendChild(line);

        const lbl = document.createElementNS(SVG_NS, 'text');
        lbl.setAttribute('x', String(padL - 5));
        lbl.setAttribute('y', (y + 3).toFixed(1));
        lbl.setAttribute('text-anchor', 'end');
        lbl.setAttribute('font-size', '9');
        lbl.setAttribute('font-family', 'DM Sans, system-ui, sans-serif');
        lbl.setAttribute('fill', isDark ? '#b9c7ce' : '#445760');
        lbl.textContent = label;
        svg.appendChild(lbl);
      };
      drawRefLine(s.p25, 'p25', isDark ? 'rgba(52,211,153,0.72)' : 'rgba(17,86,97,0.55)');
      drawRefLine(s.p75, 'p75', isDark ? 'rgba(217,155,82,0.72)' : 'rgba(180,120,45,0.55)');
      drawRefLine(s.p90, 'p90', isDark ? 'rgba(248,113,113,0.72)' : 'rgba(175,75,60,0.6)');

      allIn.forEach((val, hour) => {
        const x = padL + hour * (barW + gap);
        const y = yFor(val);
        const h = Math.max(4, padT + chartH - y);
        const inWin = hour >= bestStart && hour < winEnd;

        let fill = '#7e939e';
        if (val <= s.p25) fill = '#3d997b';
        else if (val >= s.p90) fill = '#c46252';
        else if (val >= s.p75) fill = '#d99b52';

        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', x.toFixed(1));
        rect.setAttribute('y', y.toFixed(1));
        rect.setAttribute('width', barW.toFixed(1));
        rect.setAttribute('height', h.toFixed(1));
        rect.setAttribute('rx', '3');
        rect.setAttribute('fill', fill);
        rect.setAttribute('fill-opacity', inWin ? '1' : '0.78');
        if (inWin) {
          rect.setAttribute('stroke', isDark ? '#eef3f5' : '#12262c');
          rect.setAttribute('stroke-width', '1.4');
        }
        svg.appendChild(rect);

        if (hour % 3 === 0 || hour === 23) {
          const tick = document.createElementNS(SVG_NS, 'text');
          tick.setAttribute('x', (x + barW / 2).toFixed(1));
          tick.setAttribute('y', String(height - 7));
          tick.setAttribute('text-anchor', 'middle');
          tick.setAttribute('font-size', '9.5');
          tick.setAttribute('font-family', 'DM Sans, system-ui, sans-serif');
          tick.setAttribute('fill', isDark ? 'rgba(185,199,206,0.88)' : '#445760');
          tick.textContent = String(hour).padStart(2, '0');
          svg.appendChild(tick);
        }
      });
    };

    for (const btn of scenarioBtns) {
      btn.addEventListener('click', () => {
        scenarioKey = btn.dataset.simScenario;
        for (const b of scenarioBtns) b.setAttribute('aria-pressed', String(b === btn));
        renderSim();
      });
    }
    durationInput?.addEventListener('input', renderSim);
    coldToggle?.addEventListener('change', renderSim);
    roomToggle?.addEventListener('change', renderSim);
    renderSim();
  }

  // 4) Published Pricing Estimator (inline on index.html#priser AND showroom.html#beregner).
  const estimators = [...document.querySelectorAll('#estimator, [data-estimator]')];
  if (!estimators.length) return;

  const numbers = new Intl.NumberFormat(danish ? 'da-DK' : 'en-GB');
  const euros = new Intl.NumberFormat('en-IE', {
    style: 'currency', currency: 'EUR', maximumFractionDigits: 0
  });
  const dkkPerEuro = 7.46038;
  const euroPrice = dkk => euros.format(Math.round(dkk / dkkPerEuro / 100) * 100);
  const roundDkk = amount => Math.round(amount / 1000) * 1000;

  for (const estimator of estimators) {
    const size = estimator.querySelector('#home-size, [data-est-size]');
    const output = estimator.querySelector('#est-price-output, [data-est-output]');
    const dkkReference = estimator.querySelector('#est-price-dkk, [data-est-dkk]');
    const summaryEl = estimator.querySelector('[data-est-summary]');
    if (!size || !output) continue;

    const getChecked = () => Array.from(estimator.querySelectorAll('input[type="checkbox"]:checked'));

    const updateEstimate = () => {
      const checked = getChecked();
      const subtotal = checked.reduce((total, input) => total + Number(input.value), 34000 + Number(size.value));
      const includingVat = Math.max(54000, subtotal * 1.25);
      const low = roundDkk(includingVat);
      const high = roundDkk(includingVat * 1.15);
      const dkkRange = numbers.format(low) + '-' + numbers.format(high);

      if (danish) {
        output.value = dkkRange + ' kr.';
      } else {
        output.value = euroPrice(low) + '-' + euroPrice(high);
        if (dkkReference) dkkReference.textContent = 'DKK ' + dkkRange;
      }

      if (summaryEl) {
        const count = checked.length;
        const tpl = summaryEl.dataset.template || (danish
          ? '{count} moduler valgt'
          : '{count} modules selected');
        summaryEl.textContent = tpl.replace('{count}', String(count));
      }
    };

    estimator.addEventListener('input', updateEstimate);
    estimator.addEventListener('submit', event => {
      event.preventDefault();
      updateEstimate();
      const scope = [
        size.selectedOptions[0].textContent.trim(),
        ...getChecked().map(input => input.parentElement.textContent.trim())
      ];
      const priceText = danish
        ? output.value + ' inkl. moms'
        : output.value + (dkkReference ? ' (' + dkkReference.textContent + ')' : '') + ' incl. VAT';
      const estimateText = scope.join(', ') + '\n' + priceText;

      if (document.getElementById('enquiry')) {
        const toastMsg = estimator.dataset.sentToast || (danish
          ? 'Estimatet er indsat i kontaktformularen.'
          : 'Estimate added to the enquiry form.');
        dispatchEvent(new CustomEvent('nf:estimate-apply', {
          detail: { service: 'turnkey', estimate: estimateText, toast: toastMsg }
        }));
        return;
      }

      const target = new URL('./', location.href);
      target.searchParams.set('service', 'turnkey');
      target.searchParams.set('estimate', estimateText);
      target.hash = 'kontakt';
      location.assign(target);
    });

    updateEstimate();
    estimator.hidden = false;
  }
})();
