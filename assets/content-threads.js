/* Flowing interval ribbons connect topics to content. The translucent envelopes
 * stay still; highlighting a topic sends a more active center signal downstream. */
(() => {
  'use strict';
  const svg = document.querySelector('.homepage-threads');
  if (!svg) return;
  const ns = 'http://www.w3.org/2000/svg';
  const voices = ['indigo', 'madder', 'saffron'];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = document.querySelector('[data-thread-pause]');
  const curves = new Map();
  let paused = motion.matches, scheduled = 0, animation = 0, lastFrame = 0;
  let hovered = null, active = '', elapsed = 0;
  const element = (tag, attrs) => {
    const node = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  };
  const box = node => {
    const rect = node.getBoundingClientRect();
    return { left: rect.left, right: rect.right, top: rect.top + scrollY,
      bottom: rect.bottom + scrollY, width: rect.width, height: rect.height };
  };
  const path = points => points.map((p, index) =>
    (index ? 'L ' : 'M ') + p.x.toFixed(2) + ' ' + p.y.toFixed(2)).join(' ');
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  // Hermite interpolation gives a continuous tangent while time (page y) always
  // increases. Width changes independently, like an adaptive interval envelope.
  function sample(knots, width, index) {
    const result = [];
    const slope = i => {
      const a = knots[Math.max(0, i - 1)], b = knots[Math.min(knots.length - 1, i + 1)];
      return (b.x - a.x) / Math.max(1, b.y - a.y);
    };
    for (let i = 0; i < knots.length - 1; i++) {
      const a = knots[i], b = knots[i + 1], dy = b.y - a.y;
      const steps = Math.max(3, Math.ceil(dy / 9));
      for (let step = 0; step < steps; step++) {
        const t = step / steps, t2 = t * t, t3 = t2 * t;
        const x = (2 * t3 - 3 * t2 + 1) * a.x + (t3 - 2 * t2 + t) * dy * slope(i) +
          (-2 * t3 + 3 * t2) * b.x + (t3 - t2) * dy * slope(i + 1);
        const dx = ((6 * t2 - 6 * t) * a.x + (3 * t2 - 4 * t + 1) * dy * slope(i) +
          (-6 * t2 + 6 * t) * b.x + (3 * t2 - 2 * t) * dy * slope(i + 1)) / dy;
        const y = a.y + t * dy, norm = Math.hypot(1, dx);
        const halfWidth = clamp(width * .066, 32, 88) *
          (.85 + .17 * Math.sin(y / 163 + index * 1.9) + .12 * Math.cos(y / 91 + index));
        result.push({ x, y, nx: 1 / norm, ny: -dx / norm, halfWidth });
      }
    }
    const end = knots.at(-1), previous = result.at(-1);
    result.push({ ...previous, x: end.x, y: end.y });
    return result;
  }
  function draw() {
    scheduled = 0;
    const width = document.documentElement.clientWidth;
    const footer = box(document.querySelector('.site-footer'));
    const height = Math.ceil(footer.bottom);
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.style.height = height + 'px';
    svg.replaceChildren();
    curves.clear();
    const wrap = document.querySelector('main > .wrap');
    const padding = parseFloat(getComputedStyle(wrap).paddingLeft);
    const wrapBox = box(wrap), left = wrapBox.left + padding;
    const contentWidth = wrapBox.width - padding * 2;
    const hero = box(document.querySelector('.hero-grid'));
    const guide = box(document.querySelector('.thread-guide'));
    const header = document.querySelector('.site-header');
    const position = fraction => clamp(left + contentWidth * fraction, 22, width - 22);
    voices.forEach((voice, index) => {
      const origin = document.querySelector('[data-thread-origin~="' + voice + '"]');
      if (!origin) return;
      const originBox = origin.getBoundingClientRect();
      const chapter = box(document.querySelector(voice === 'saffron' ? '#teaching-stream' : '#research-stream'));
      const entries = [...document.querySelectorAll('.stream-entry[data-voice="' + voice + '"]')];
      const knots = [
        { x: originBox.left + originBox.width / 2 + (index === 1 ? 7 : 0),
          y: originBox.bottom - header.getBoundingClientRect().top },
        { x: position([.31, .66, .80][index]), y: hero.top + hero.height * .19 },
        { x: position([.57, .25, .44][index]), y: hero.top + hero.height * .66 },
        { x: position([.24, .53, .73][index]), y: guide.top + guide.height * .52 },
        { x: chapter.left + chapter.width * [.36, .68, .54][index],
          y: chapter.top + Math.min(70, chapter.height * .1) },
        ...entries.map((node, order) => {
          const entry = box(node);
          return { x: entry.left + entry.width * (order % 2 ? .68 : .39),
            y: entry.top + entry.height * .48 };
        }),
        { x: position([.27, .54, .79][index]), y: footer.top - 14 },
        { x: position([.39, .43, .68][index]), y: height + 45 },
      ].sort((a, b) => a.y - b.y).filter((point, i, points) => !i || point.y - points[i - 1].y > 18);

      // Keep the mobile route in the page's interior even while research and
      // teaching stack into widely separated sections.
      const flowing = [];
      knots.forEach((point, i) => {
        if (i) {
          const previous = knots[i - 1], gap = point.y - previous.y;
          const segments = Math.ceil(gap / 310);
          for (let part = 1; part < segments; part++) {
            const t = part / segments;
            flowing.push({
              x: clamp(previous.x + (point.x - previous.x) * t +
                Math.sin(t * Math.PI) * Math.sin(i * 1.8 + index) * contentWidth * .22,
                position(.1), position(.9)),
              y: previous.y + gap * t,
            });
          }
        }
        flowing.push(point);
      });
      const samples = sample(flowing, width, index);
      // Bounds share the same time coordinate. This keeps the envelope smooth
      // even at tight turns, without offset-curve cusps or self intersections.
      const upper = samples.map(p => ({ x: p.x + p.halfWidth, y: p.y }));
      const lower = samples.map(p => ({ x: p.x - p.halfWidth, y: p.y })).reverse();
      const envelope = path(upper) + ' ' + path(lower).replace(/^M /, 'L ') + ' Z';
      const route = path(samples);
      const group = element('g', { class: 'content-thread thread-' + voice, 'data-thread-voice': voice });
      const center = element('path', { d: route, class: 'thread-backbone' });
      const flow = element('path', { d: route, class: 'thread-flow', pathLength: '1000' });
      group.append(element('path', { d: envelope, class: 'thread-envelope' }), center, flow);
      svg.appendChild(group);
      curves.set(voice, { samples, route, center, flow });
    });
    if (active && !paused) startAnimation();
  }
  function schedule() {
    if (!scheduled) scheduled = requestAnimationFrame(draw);
  }
  function animate(now) {
    animation = 0;
    if (paused || document.hidden || !active) { lastFrame = 0; return; }
    if (!lastFrame || now - lastFrame >= 32) {
      elapsed += lastFrame ? Math.min(.08, (now - lastFrame) / 1000) : 0;
      lastFrame = now;
      active.split(' ').forEach(voice => {
        const curve = curves.get(voice);
        if (!curve) return;
        const index = voices.indexOf(voice);
        const amplitude = Math.min(6, innerWidth * .011);
        const signal = curve.samples.map((p, i) => {
          // The moving signal stays well inside the unchanged envelope.
          const offset = amplitude * (.55 * Math.sin(p.y * .043 - elapsed * 2.7 + index) +
            .28 * Math.sin(p.y * .091 - elapsed * 4.1) +
            .17 * Math.cos(p.y * .017 - elapsed * 1.5));
          const taper = Math.min(1, i / 10);
          return { x: p.x + p.nx * offset * taper, y: p.y + p.ny * offset * taper };
        });
        const d = path(signal);
        curve.center.setAttribute('d', d);
        curve.flow.setAttribute('d', d);
      });
    }
    animation = requestAnimationFrame(animate);
  }
  function startAnimation() {
    if (!animation && active && !paused && !document.hidden) animation = requestAnimationFrame(animate);
  }
  function stopAnimation() {
    cancelAnimationFrame(animation); animation = 0; lastFrame = 0;
  }
  function refreshActive() {
    const focused = document.activeElement?.closest('[data-thread], [data-thread-origin]');
    const node = hovered || focused;
    const next = node?.dataset.thread || node?.dataset.threadOrigin || '';
    if (active === next) return;
    stopAnimation();
    curves.forEach(curve => {
      curve.center.setAttribute('d', curve.route);
      curve.flow.setAttribute('d', curve.route);
    });
    active = next;
    if (active) document.body.dataset.threadActive = active;
    else delete document.body.dataset.threadActive;
    startAnimation();
  }
  function updatePause() {
    document.body.dataset.threadsPaused = String(paused);
    pause.setAttribute('aria-pressed', String(paused));
    pause.textContent = paused ? 'Resume streams' : 'Pause streams';
    if (paused) stopAnimation(); else startAnimation();
  }
  pause.addEventListener('click', () => { paused = !paused; updatePause(); });
  motion.addEventListener('change', () => { paused = motion.matches; updatePause(); });
  document.querySelectorAll('[data-thread], [data-thread-origin]').forEach(node => {
    node.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') { hovered = node; refreshActive(); }
    });
    node.addEventListener('pointerleave', () => { hovered = null; refreshActive(); });
    node.addEventListener('focus', () => { hovered = null; refreshActive(); });
    node.addEventListener('blur', () => queueMicrotask(refreshActive));
  });
  document.addEventListener('visibilitychange', () => {
    document.body.dataset.threadsHidden = String(document.hidden);
    if (document.hidden) stopAnimation(); else startAnimation();
  });
  new ResizeObserver(schedule).observe(document.querySelector('main'));
  addEventListener('resize', schedule);
  document.fonts.ready.then(schedule);
  document.querySelector('.hero-grid').addEventListener('animationend', schedule, { once: true });
  updatePause();
  schedule();
})();
