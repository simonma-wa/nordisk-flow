(() => {
  const root = document.documentElement;
  const stage = document.querySelector('[data-parallax-stage]');
  const header = document.querySelector('[data-home-header]');
  const params = new URLSearchParams(location.search);

  const reducedParam = params.get('reducedMotion') === '1';
  const reducedMedia = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = reducedParam || reducedMedia;
  const manualP = params.has('p') ? Math.max(0, Math.min(1, Number(params.get('p')) || 0)) : null;
  const wantsScreenshot = params.get('screenshot') === '1';

  if (reduced) {
    root.dataset.reducedMotion = 'true';
  }

  // Home header visibility: hidden at y=0, revealed once scrolled >= 48px, focused, or reducedMotion=1
  function updateHeaderState() {
    if (!header) return;
    const menu = header.querySelector('.site-menu');
    const menuOpen = menu && (menu.matches(':popover-open') || menu.classList.contains(':popover-open'));
    const hasFocus = header.contains(document.activeElement);
    const shouldShow = reduced || menuOpen || hasFocus || scrollY >= 48 || (manualP !== null && manualP >= 0.08);
    header.classList.toggle('is-scrolled', shouldShow);
    header.inert = !shouldShow;
  }

  if (header) {
    updateHeaderState();
    addEventListener('scroll', updateHeaderState, { passive: true });
    header.addEventListener('focusin', updateHeaderState);
    header.addEventListener('focusout', () => setTimeout(updateHeaderState, 0));
    const skip = document.querySelector('.skip');
    if (skip) {
      skip.addEventListener('focus', () => {
        header.inert = false;
      });
    }
    const menu = header.querySelector('.site-menu');
    if (menu) {
      menu.addEventListener('toggle', updateHeaderState);
    }
  }

  if (!stage) {
    if (wantsScreenshot) scheduleScreenshotReady();
    return;
  }

  // Deterministic ?p=<0..1> mode for QA captures
  if (manualP !== null) {
    root.dataset.parallaxMode = 'manual';
    stage.style.setProperty('--p', String(manualP));
    if (header) updateHeaderState();
  } else if (!reduced) {
    const nativeScrollSupported = typeof CSS !== 'undefined' &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

    if (!nativeScrollSupported) {
      root.dataset.parallaxMode = 'manual';
      let stageActive = true;
      let ticking = false;

      const applyScrollP = () => {
        ticking = false;
        if (!stageActive) return;
        const rect = stage.getBoundingClientRect();
        const span = Math.max(1, rect.height);
        const progress = Math.max(0, Math.min(1, -rect.top / span));
        stage.style.setProperty('--p', progress.toFixed(4));
      };

      const observer = new IntersectionObserver(entries => {
        stageActive = entries.some(entry => entry.isIntersecting);
        if (stageActive) applyScrollP();
      }, { rootMargin: '120px 0px' });
      observer.observe(stage);

      addEventListener('scroll', () => {
        if (!ticking && stageActive) {
          ticking = true;
          requestAnimationFrame(applyScrollP);
        }
      }, { passive: true });
      applyScrollP();
    }

    // Subtle opposing fine-pointer parallax (desktop hover devices only)
    if (matchMedia('(pointer: fine)').matches) {
      let targetX = 0;
      let targetY = 0;
      let currentX = 0;
      let currentY = 0;
      let rafId = 0;

      const tick = () => {
        currentX += (targetX - currentX) * 0.1;
        currentY += (targetY - currentY) * 0.1;
        stage.style.setProperty('--px', currentX.toFixed(4));
        stage.style.setProperty('--py', currentY.toFixed(4));
        if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = 0;
        }
      };

      stage.addEventListener('pointermove', event => {
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        if (!rafId) rafId = requestAnimationFrame(tick);
      }, { passive: true });

      stage.addEventListener('pointerleave', () => {
        targetX = 0;
        targetY = 0;
        if (!rafId) rafId = requestAnimationFrame(tick);
      });
    }
  }

  function collectTextBoxes() {
    const selectors = 'h1, h2, h3, p, a, button, li, figcaption, label, summary, dt, dd, strong, span';
    const seen = new Set();
    const boxes = [];
    for (const el of document.querySelectorAll(selectors)) {
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) continue;
      // Only include elements that hold direct non-empty text
      const directText = [...el.childNodes]
        .filter(node => node.nodeType === Node.TEXT_NODE)
        .map(node => node.textContent.trim())
        .join(' ')
        .trim();
      if (!directText) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      if (rect.bottom < 0 || rect.top > innerHeight) continue;
      if (rect.right < 0 || rect.left > innerWidth) continue;
      const key = Math.round(rect.left) + ':' + Math.round(rect.top) + ':' + directText.slice(0, 20);
      if (seen.has(key)) continue;
      seen.add(key);
      boxes.push({
        label: directText.slice(0, 60),
        color: style.color,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        x0: Math.round(rect.left),
        y0: Math.round(rect.top),
        x1: Math.round(rect.right),
        y1: Math.round(rect.bottom)
      });
    }
    return boxes;
  }

  function waitForImage(img) {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise(resolve => {
      const done = () => resolve();
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, 4000);
    });
  }

  function scheduleScreenshotReady() {
    const imgs = stage ? [...stage.querySelectorAll('img')] : [];
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.all([fontsReady, ...imgs.map(waitForImage)]).then(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.__QA_TEXT_BOXES__ = collectTextBoxes();
          document.body.id = 'screenshot-ready';
        });
      });
    });
  }

  if (wantsScreenshot) {
    scheduleScreenshotReady();
  }
})();
