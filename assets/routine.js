(() => {
  const card = document.querySelector('[data-routine]');
  const overview = document.querySelector('.home-overview');
  const glassCard = document.querySelector('[data-routine-glass]');
  if (!card && !overview && !glassCard) return;

  const danish = (document.documentElement.lang || 'da').toLowerCase().startsWith('da');
  // Illustrative DK2 hourly prices (øre/kWh) from 00:00 to 09:00.
  const hourlyPrices = [127, 145, 113, 142, 100, 78, 94, 58, 50];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function chargingStart(departureHour) {
    let cheapest = 0;
    for (let hour = 1; hour + 2 <= departureHour; hour++) {
      if (hourlyPrices[hour] + hourlyPrices[hour + 1] <
          hourlyPrices[cheapest] + hourlyPrices[cheapest + 1]) {
        cheapest = hour;
      }
    }
    return cheapest;
  }

  function clock(hour, minute = 0) {
    return String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  }

  function renderChart(svg, startHour, departureHour) {
    if (!svg) return;
    const width = 360;
    const height = 88;
    const padTop = 10;
    const padBottom = 18;
    const usableH = height - padTop - padBottom;
    const maxPrice = Math.max(...hourlyPrices);
    const barGap = 6;
    const barW = (width - barGap * (hourlyPrices.length - 1)) / hourlyPrices.length;

    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.innerHTML = '';

    const labelTpl = svg.dataset.ariaTemplate || (danish
      ? 'Illustrativ DK2 elpris 00–09. Billigste 2-timers vindue: {window}.'
      : 'Illustrative DK2 price 00–09. Cheapest 2-hour window: {window}.');
    svg.setAttribute('aria-label', labelTpl.replace('{window}', clock(startHour) + '–' + clock(startHour + 2)));

    hourlyPrices.forEach((price, hour) => {
      const h = Math.max(8, (price / maxPrice) * usableH);
      const x = hour * (barW + barGap);
      const y = padTop + (usableH - h);
      const inWindow = hour === startHour || hour === startHour + 1;
      const pastDeparture = hour >= departureHour;

      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', x.toFixed(1));
      rect.setAttribute('y', y.toFixed(1));
      rect.setAttribute('width', barW.toFixed(1));
      rect.setAttribute('height', h.toFixed(1));
      rect.setAttribute('rx', '4');
      if (inWindow) {
        rect.setAttribute('fill', '#f2e1c4');
      } else if (pastDeparture) {
        rect.setAttribute('fill', 'rgba(255,255,255,0.14)');
      } else {
        rect.setAttribute('fill', 'rgba(132,193,136,0.45)');
      }
      svg.appendChild(rect);

      if (inWindow || hour % 2 === 0 || hour === hourlyPrices.length - 1) {
        const text = document.createElementNS(SVG_NS, 'text');
        text.setAttribute('x', (x + barW / 2).toFixed(1));
        text.setAttribute('y', String(height - 3));
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('font-size', '9.5');
        text.setAttribute('font-family', 'DM Sans, system-ui, sans-serif');
        text.setAttribute('font-weight', inWindow ? '700' : '400');
        text.setAttribute('fill', inWindow ? '#f2e1c4' : 'rgba(200,210,198,0.78)');
        text.textContent = String(hour).padStart(2, '0');
        svg.appendChild(text);
      }
    });
  }

  function showPlan(hour) {
    const start = chargingStart(hour);
    const windowAvg = Math.round((hourlyPrices[start] + hourlyPrices[start + 1]) / 2);
    const peakAvg = Math.round(Math.max(...hourlyPrices.slice(0, hour)));
    const times = {
      charge: clock(start) + '–' + clock(start + 2),
      light: clock(hour - 1, 15),
      warm: clock(hour - 1, 45)
    };

    for (const output of document.querySelectorAll('[data-time]')) {
      if (times[output.dataset.time]) output.textContent = times[output.dataset.time];
    }
    if (overview) {
      const depEl = overview.querySelector('[data-plan-departure]');
      if (depEl) depEl.textContent = clock(hour);
    }

    // Update Liquid Glass mini-status card (if rendered on page).
    if (glassCard) {
      const set = (selector, text) => {
        const el = glassCard.querySelector(selector);
        if (el) el.textContent = text;
      };
      set('[data-glass-departure]', clock(hour));
      set('[data-glass-charge]', times.charge);
      set('[data-glass-light]', times.light);
      set('[data-glass-warm]', times.warm);
      const unit = glassCard.dataset.priceUnit || (danish ? 'øre/kWh' : 'øre/kWh');
      set('[data-glass-price]', `${windowAvg} ${unit}`);
      const delta = Math.max(0, Math.round(((peakAvg - windowAvg) / peakAvg) * 100));
      const saveTpl = glassCard.dataset.savingsTemplate || (danish
        ? '{pct}% under dyreste nat-time'
        : '{pct}% below overnight peak');
      set('[data-glass-savings]', saveTpl.replace('{pct}', String(delta)));
      renderChart(glassCard.querySelector('[data-routine-chart]'), start, hour);
    }

    // Also render any standalone chart outside [data-routine-glass].
    for (const svg of document.querySelectorAll('[data-routine-chart]')) {
      if (!glassCard || !glassCard.contains(svg)) renderChart(svg, start, hour);
    }
  }

  // Shared state across homepage, showroom, and DA/EN switch.
  let departure = 7;
  try {
    const saved = Number(sessionStorage.getItem('nordisk-flow-demo-departure'));
    if ([6, 7, 9].includes(saved)) departure = saved;
  } catch { /* Graceful fallback when storage is disabled. */ }
  showPlan(departure);

  // Recycling bin sync (optional widget present on showroom/legacy pages).
  const recycle = document.querySelector('#sample-recycle input');
  if (recycle) {
    const showBinStatus = () => {
      const binOut = recycle.dataset.outLabel || (danish ? 'Beholderen er sat ud' : 'Bin is out');
      const binIn = recycle.dataset.inLabel || (danish ? 'Beholderen skal ud' : 'Bin to put out');
      const statusText = recycle.checked ? binOut : binIn;
      const overviewBin = overview?.querySelector('[data-bin-status]');
      if (overviewBin) overviewBin.textContent = statusText;
      const glassBin = glassCard?.querySelector('[data-glass-bin]');
      if (glassBin) glassBin.textContent = statusText;
    };
    recycle.addEventListener('change', showBinStatus);
    showBinStatus();
  }

  if (!card) return;
  const controls = card.querySelector('.routine-controls');
  const ask = card.querySelector('.routine-ask');
  const status = card.querySelector('.routine-status');
  const boardLink = card.querySelector('.routine-board-link');

  function updatePrompt(hour) {
    if (!ask) return;
    const nextHour = hour === 6 ? 9 : 6;
    ask.dataset.agentTime = String(nextHour).padStart(2, '0');
    const promptPrefix = ask.dataset.promptPrefix || (danish
      ? 'Bed Lorraine om afgang kl. '
      : 'Ask Lorraine to move departure to ');
    const textSpan = ask.querySelector('[data-ask-text]') || ask.children[1];
    if (textSpan) textSpan.textContent = promptPrefix + clock(nextHour);
  }

  function setDeparture(hour) {
    showPlan(hour);
    updatePrompt(hour);
    try { sessionStorage.setItem('nordisk-flow-demo-departure', String(hour)); }
    catch { /* Keep state in-page when storage is blocked. */ }
  }

  if (boardLink) {
    boardLink.addEventListener('click', () => {
      const overviewBtn = document.querySelector('[data-screen="overview"]');
      if (overviewBtn) overviewBtn.click();
    });
  }

  if (controls) {
    controls.addEventListener('change', event => {
      if (!event.target.matches('input[name="departure"]')) return;
      setDeparture(Number(event.target.value));
      if (status) {
        status.textContent = card.dataset.updatedMessage || (danish
          ? 'Planen er opdateret på tværs af ladning, lys, kabine og skærme.'
          : 'Plan updated across charging, lighting, pre-heat and displays.');
      }
    });
    const currentInput = controls.querySelector(`input[value="${String(departure).padStart(2, '0')}"]`);
    if (currentInput) currentInput.checked = true;
    controls.hidden = false;
  }

  if (ask) {
    ask.addEventListener('click', () => {
      const choice = controls?.querySelector(`input[value="${ask.dataset.agentTime}"]`);
      if (!choice) return;
      choice.checked = true;
      const hour = Number(choice.value);
      setDeparture(hour);
      if (status) {
        const tpl = ask.dataset.movedMessage || (danish
          ? 'Lorraine har ændret afgangen til kl. {time}. Hele planen er synkroniseret.'
          : 'Lorraine moved departure to {time}. The shared plan is now synced.');
        status.textContent = tpl.replace('{time}', clock(hour));
      }
    });
    updatePrompt(departure);
    ask.hidden = false;
  }

  const staticDep = card.querySelector('[data-static-departure]');
  if (staticDep) staticDep.hidden = true;
})();
