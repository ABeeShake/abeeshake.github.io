/* Concept explanations link to the actual research widgets and teaching guides.
 * Includes shared keyboard navigation and teaching course-track filters. */
(() => {
  'use strict';

  const siteRoot = new URL('../', document.currentScript?.src ||
    document.querySelector('script[src$="stream-ui.js"]').src);
  const EXPLANATIONS = {
    'sequential-learning': {
      title: 'Learning one observation at a time',
      source: 'HBML · forecast simulator',
      color: 'var(--indigo)',
      note: 'A forecast is issued before its target reading arrives. When that reading arrives, HBML scores the earlier forecast and updates the weight given to each expert. A weight is that expert’s share of the combined prediction.',
      action: 'Run the simulation and add a Meal. Watch “HBML weights on each expert” as forecast errors become available. A longer horizon means a longer wait for feedback.',
      href: 'research/hbml.html#forecast-lab', link: 'Open the forecast & weights lab',
    },
    'expert-advice': {
      title: 'Combining forecasters as their errors arrive',
      source: 'HBML · delayed-feedback explorer',
      color: 'var(--indigo)',
      note: 'HBML blends expert predictions using weights based on their accumulated forecast errors. Its adaptive learning rate controls how strongly those errors change the weights; the scale-free rule adapts to the units of the losses.',
      action: 'Compare the weight on Expert A with the learning-rate plot. Change the feedback delay or switch between mg/dL and mmol/L to inspect the same rule.',
      href: 'research/hbml.html#weight-explorer', link: 'Try the weight & delay explorer',
    },
    'anytime-valid': {
      title: 'Coverage when you decide to stop',
      source: 'Anytime UQ · stopping-time simulator',
      color: 'var(--madder)',
      note: 'Anytime validity asks for a bound on the chance of a miss even when the time you inspect a prediction interval depends on the data. Good average coverage alone does not answer that question.',
      action: 'Choose “Autocorrelated”, then stop “Right after a large error”. Compare coverage at that stopping time with the “Average over every step” row. This simulator motivates the research; it does not establish a new guarantee.',
      href: 'research/anytime-uq.html#stopping-lab', link: 'Compare stopping rules in the lab',
    },
    'cgm': {
      title: 'Glucose forecasts that update with new readings',
      source: 'HBML · simulated glucose stream',
      color: 'var(--indigo)',
      note: 'The browser lab gives five lightweight forecasting experts the same simulated glucose history. HBML combines their forecasts, then revises its weights as the future readings needed to score them arrive.',
      action: 'Run the simulation, add a Meal, and switch the forecast horizon from 30 min to 2 h. Compare the forecast lines and the weights below them.',
      href: 'research/hbml.html#forecast-lab', link: 'Try the glucose forecasting lab',
    },
    'financial-risk': {
      title: 'Inspecting an interval after a shock',
      source: 'Anytime UQ · data-dependent stopping',
      color: 'var(--madder)',
      note: 'A risk interval may be inspected just after an unusually large error. That choice selects an unusual time, so average coverage may differ from coverage when you actually stop.',
      action: 'Choose “Variance jump” and “Right after a large error”. Compare the methods at that stopping rule. The data are simulated forecast errors, not market observations.',
      href: 'research/anytime-uq.html#stopping-lab', link: 'Inspect coverage after a shock',
    },
    'teaching-catalog': {
      title: 'Study a concept, then try it',
      source: 'UCLA Statistics · interactive study guides',
      color: 'var(--saffron)',
      note: 'The teaching collection contains 11 professor-specific guides across eight Statistics courses. Each guide connects discussion material with interactive labs, R snippets, and practice problems.',
      action: 'Open Monte Carlo Methods for sampling and MCMC, or filter the collection for introductory statistics, linear models, or computation.',
      href: 'teaching.html#courses-taught', link: 'Browse courses and study guides',
    },
  };

  function setupInlineReveals() {
    const terms = [...document.querySelectorAll('.inline-term[data-trace]')];
    if (!terms.length) return;
    const pop = document.createElement('aside');
    pop.id = 'term-preview';
    pop.className = 'hover-trace-popover';
    pop.hidden = true;
    pop.setAttribute('aria-label', 'Concept and related interactive lab');
    pop.innerHTML = '<h3 class="htp-title"></h3><p class="htp-source"></p>' +
      '<p class="htp-note" id="term-preview-note"></p><p class="htp-try"></p>' +
      '<a class="htp-link"></a><button class="htp-close" type="button" aria-label="Close explanation">' +
      '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button>';
    document.body.appendChild(pop);
    const title = pop.querySelector('.htp-title'), source = pop.querySelector('.htp-source');
    const note = pop.querySelector('.htp-note'), action = pop.querySelector('.htp-try');
    const link = pop.querySelector('.htp-link'), close = pop.querySelector('.htp-close');
    let active = null, pinned = null, timer;
    const cancelHide = () => clearTimeout(timer);
    function position() {
      if (!active) return;
      pop.style.maxHeight = Math.max(160, innerHeight - 28) + 'px';
      const rect = active.getBoundingClientRect(), box = pop.getBoundingClientRect();
      let top = rect.bottom + 10;
      if (top + box.height > innerHeight - 14) top = rect.top - box.height - 10;
      pop.style.top = Math.max(14, Math.min(top, innerHeight - box.height - 14)) + 'px';
      pop.style.left = Math.max(14, Math.min(rect.left, innerWidth - box.width - 14)) + 'px';
    }
    function hide() {
      cancelHide();
      active?.setAttribute('aria-expanded', 'false');
      active?.removeAttribute('aria-describedby');
      active = pinned = null;
      pop.hidden = true;
      pop.classList.remove('open');
    }
    function dismiss() {
      const trigger = active;
      if (pop.contains(document.activeElement)) trigger?.focus({ preventScroll: true });
      hide();
    }
    function show(term) {
      const data = EXPLANATIONS[term.dataset.trace];
      if (!data) return;
      cancelHide();
      if (active && active !== term) {
        active.setAttribute('aria-expanded', 'false');
        active.removeAttribute('aria-describedby');
        pinned = null;
      }
      active = term;
      title.textContent = data.title;
      source.textContent = data.source;
      note.textContent = data.note;
      action.replaceChildren();
      const strong = document.createElement('strong');
      strong.textContent = 'Try it: ';
      action.append(strong, data.action);
      link.textContent = data.link;
      link.href = new URL(data.href, siteRoot).href;
      pop.style.setProperty('--preview-color', data.color);
      pop.hidden = false;
      position();
      pop.classList.add('open');
      term.setAttribute('aria-expanded', 'true');
      term.setAttribute('aria-describedby', 'term-preview-note');
    }
    const scheduleHide = () => {
      if (!pinned && document.activeElement !== active && !pop.contains(document.activeElement)) {
        cancelHide(); timer = setTimeout(hide, 220);
      }
    };
    terms.forEach(term => {
      term.setAttribute('aria-expanded', 'false');
      term.setAttribute('aria-controls', pop.id);
      term.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') show(term); });
      term.addEventListener('pointerleave', scheduleHide);
      term.addEventListener('focus', () => show(term));
      term.addEventListener('blur', event => {
        if (!pop.contains(event.relatedTarget)) hide();
      });
      term.addEventListener('click', event => {
        event.stopPropagation();
        if (pinned === term) hide();
        else { show(term); pinned = term; }
      });
      term.addEventListener('keydown', event => {
        if ((event.key === 'Tab' && !event.shiftKey || event.key === 'ArrowDown') && active === term && !pop.hidden) {
          event.preventDefault(); pinned = term; link.focus();
        }
      });
    });
    link.addEventListener('keydown', event => {
      if (event.key === 'Tab' && event.shiftKey && active) {
        event.preventDefault(); active.focus({ preventScroll: true });
      }
    });
    close.addEventListener('click', dismiss);
    close.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || event.shiftKey || !active) return;
      const controls = [...document.querySelectorAll('a[href],button:not([disabled]),input,select,textarea')]
        .filter(node => !pop.contains(node) && node.getClientRects().length);
      const next = controls[controls.indexOf(active) + 1];
      if (next) { event.preventDefault(); hide(); next.focus(); }
    });
    pop.addEventListener('focusout', event => {
      if (!pop.contains(event.relatedTarget) && event.relatedTarget !== active) hide();
    });
    pop.addEventListener('pointerenter', cancelHide);
    pop.addEventListener('pointerleave', scheduleHide);
    document.addEventListener('click', event => {
      if (active && !pop.contains(event.target)) hide();
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') dismiss(); });
    window.addEventListener('scroll', hide, { passive: true });
    window.addEventListener('resize', hide);
  }

  function setupNavigation() {
    document.querySelectorAll('.site-nav').forEach(nav => {
      const links = [...nav.querySelectorAll('a')];
      const current = nav.querySelector('[aria-current="page"]');
      if (!current) return;
      const marker = document.createElement('span');
      marker.className = 'nav-marker';
      marker.setAttribute('aria-hidden', 'true');
      nav.appendChild(marker);
      nav.classList.add('has-marker');
      function move(link) {
        const teaching = /teaching/.test(link.getAttribute('href'));
        nav.style.setProperty('--marker-left', link.offsetLeft + 'px');
        nav.style.setProperty('--marker-width', link.offsetWidth + 'px');
        nav.style.setProperty('--marker-color', teaching ? 'var(--saffron)' : 'var(--indigo)');
      }
      links.forEach(link => {
        link.addEventListener('pointerenter', () => move(link));
        link.addEventListener('focus', () => move(link));
      });
      nav.addEventListener('pointerleave', () => move(nav.querySelector('a:focus') || current));
      nav.addEventListener('focusout', event => { if (!nav.contains(event.relatedTarget)) move(current); });
      new ResizeObserver(() => move(current)).observe(nav);
      document.fonts.ready.then(() => move(current));
      move(current);
    });
  }

  function setupCourseFilters() {
    const btns = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
    const courses = Array.from(document.querySelectorAll('[data-course-list] > [data-track]'));
    if (!btns.length || !courses.length) return;

    btns.forEach((b) => {
      b.addEventListener('click', () => {
        const f = b.dataset.filter;
        btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        courses.forEach((c) => {
          c.hidden = f !== 'all' && c.dataset.track !== f;
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupInlineReveals();
    setupNavigation();
    setupCourseFilters();
  });
})();
