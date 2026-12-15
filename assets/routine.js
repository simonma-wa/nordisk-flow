(() => {
  const card = document.querySelector('[data-routine]');
  const overview = document.querySelector('.home-overview');
  if (!overview) return;

  const danish = document.documentElement.lang === 'da';
  // Sample DK2 energy prices in øre/kWh for each hour from midnight to 09:00.
  const hourlyPrices = [127, 145, 113, 142, 100, 78, 94, 58, 50];

  function chargingStart(departureHour) {
    let cheapest = 0;
    for (let hour = 1; hour + 2 <= departureHour; hour++) {
      if (hourlyPrices[hour] + hourlyPrices[hour + 1] <
          hourlyPrices[cheapest] + hourlyPrices[cheapest + 1]) cheapest = hour;
    }
    return cheapest;
  }

  function clock(hour, minute = 0) {
    return String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  }

  function showPlan(hour) {
    const start = chargingStart(hour);
    const times = {
      charge: clock(start) + '–' + clock(start + 2),
      light: clock(hour - 1, 15),
      warm: clock(hour - 1, 45)
    };
    for (const output of document.querySelectorAll('[data-time]')) {
      output.textContent = times[output.dataset.time];
    }
    overview.querySelector('[data-plan-departure]').textContent = clock(hour);
  }

  // Keep the sample departure when a visitor follows a case or switches languages.
  let departure = 7;
  try {
    const saved = Number(sessionStorage.getItem('nordisk-flow-demo-departure'));
    if ([6, 7, 9].includes(saved)) departure = saved;
  } catch { /* The display also works with browser storage disabled. */ }
  showPlan(departure);

  const recycle = document.querySelector('#sample-recycle input');
  function showBinStatus() {
    overview.querySelector('[data-bin-status]').textContent = recycle.checked
      ? (danish ? 'Beholderen er sat ud' : 'Bin is out')
      : (danish ? 'Beholderen skal ud' : 'Bin to put out');
  }
  recycle.addEventListener('change', showBinStatus);
  showBinStatus();

  if (!card) return;
  const controls = card.querySelector('.routine-controls');
  const ask = card.querySelector('.routine-ask');
  const status = card.querySelector('.routine-status');

  function updatePrompt(hour) {
    const nextHour = hour === 6 ? 9 : 6;
    ask.dataset.agentTime = String(nextHour).padStart(2, '0');
    ask.children[1].textContent = (danish ? 'Bed Lorraine om afgang kl. ' :
      'Ask Lorraine to move departure to ') + clock(nextHour);
  }

  function setDeparture(hour) {
    showPlan(hour);
    updatePrompt(hour);
    try { sessionStorage.setItem('nordisk-flow-demo-departure', String(hour)); }
    catch { /* Keep the shared plan in this page when storage is disabled. */ }
  }

  card.querySelector('.routine-board-link').addEventListener('click', () => {
    document.querySelector('[data-screen="overview"]').click();
  });

  controls.addEventListener('change', event => {
    if (!event.target.matches('input[name="departure"]')) return;
    setDeparture(Number(event.target.value));
    status.textContent = danish ? 'Familietavlen har opdateret den fælles plan.' :
      'The family display updated the shared plan.';
  });

  ask.addEventListener('click', () => {
    const choice = controls.querySelector('input[value="' + ask.dataset.agentTime + '"]');
    choice.checked = true;
    const hour = Number(choice.value);
    setDeparture(hour);
    status.textContent = danish
      ? 'Lorraine har ændret afgangen til kl. ' + clock(hour) + '. Familietavlen viser nu den nye plan.'
      : 'Lorraine moved departure to ' + clock(hour) + '. The family display now shows the updated plan.';
  });

  controls.querySelector('input[value="' + String(departure).padStart(2, '0') + '"]').checked = true;
  updatePrompt(departure);
  card.querySelector('[data-static-departure]').hidden = true;
  controls.hidden = false;
  ask.hidden = false;
})();
