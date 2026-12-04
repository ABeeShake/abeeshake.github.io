/* HBML lab: an interactive illustration of Hedging-Based Machine Learning for CGM forecasting.
 *
 * Markup:  <div class="hbml-lab"></div>  <script src="../assets/hbml-lab.js" defer></script>
 *
 * A simulated person's glucose arrives every 5 minutes. Five lightweight causal experts forecast
 * h steps ahead; the aggregator is the Orabona–Pál sqrt(t) scale-free Hedge (HBML-SFH-Sqrt) with
 * h-step delayed squared-error feedback, exactly as in Algorithm 1 of the paper:
 *   S_t = S_{t-1} + M_t^2,  L_t = max(sqrt(S_t / ln K), eps),  eta_t = 1 / L_t,
 *   p_{t+1,k} ∝ exp(-eta_t (C_{t,k} - min_j C_{t,j})).
 * Uniform averaging and Follow-the-Leader run alongside as comparators.
 */
(() => {
  'use strict';

  const STEP_MIN = 5;
  const DAY = 288;               // 5-minute slots per day
  const WINDOW = 12 * 12;        // 12 hours on screen
  const BURN_IN = 72;            // 6 hours of history before forecasting starts
  const EPS = 1e-8;
  const CLIP = [40, 400];
  const clip = (v) => Math.min(CLIP[1], Math.max(CLIP[0], v));

  // Seeded RNG so "new person" is reproducible within a session.
  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.normal = () => {
      const u = Math.max(next(), 1e-12), v = next();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    next.range = (lo, hi) => lo + (hi - lo) * next();
    return next;
  }

  /* ---------------- Glucose simulator ---------------- */

  class Person {
    constructor(seed) {
      const r = rng(seed);
      this.r = r;
      this.base = r.range(95, 150);
      this.mealGain = r.range(45, 120);      // mg/dL rise for a typical meal
      this.mealPeak = r.range(40, 80);       // minutes to peak
      this.undershoot = r.range(0.05, 0.45); // post-meal dip relative to the rise
      this.dawn = r.range(0, 30);            // early-morning rise
      this.drift = r.range(1.2, 3.5);        // slow physiological wander
      this.sensor = r.range(1.5, 4.5);       // sensor noise
      this.snackRate = r.range(0.1, 0.8);
      this.mealTimes = [r.range(6.5, 8.5), r.range(11.5, 13.5), r.range(17.5, 20)].map((h) => h * 60);
      this.events = [];                      // {t, kind: 'meal'|'exercise', size}
      this.ar = 0;
      this.y = [];
      this.startMin = 6 * 60;                // the stream starts at 06:00
      this.describe();
    }

    describe() {
      const bits = [];
      bits.push(this.base < 110 ? 'low baseline' : this.base > 135 ? 'high baseline' : 'mid-range baseline');
      bits.push(this.mealGain > 95 ? 'large meal spikes' : this.mealGain < 65 ? 'gentle meal responses' : 'moderate meal responses');
      if (this.undershoot > 0.3) bits.push('post-meal dips');
      if (this.dawn > 18) bits.push('dawn rise');
      if (this.drift > 2.8) bits.push('restless overnight');
      this.profile = bits.join(', ');
    }

    minuteOfDay(t) { return (this.startMin + t * STEP_MIN) % 1440; }

    scheduleDay(dayStartT) {
      // Meals with jittered times and sizes for the day starting at slot dayStartT (06:00).
      const r = this.r;
      for (const m of this.mealTimes) {
        const minutes = m - this.startMin + r.normal() * 30;
        this.events.push({ t: dayStartT + Math.round(minutes / STEP_MIN), kind: 'meal', size: Math.exp(r.normal() * 0.35) });
      }
      if (r() < this.snackRate) {
        const minutes = r.range(14.5, 16.5) * 60 - this.startMin;
        this.events.push({ t: dayStartT + Math.round(minutes / STEP_MIN), kind: 'meal', size: 0.35 * Math.exp(r.normal() * 0.3) });
      }
      if (r() < 0.25) {
        const minutes = r.range(16, 19) * 60 - this.startMin;
        this.events.push({ t: dayStartT + Math.round(minutes / STEP_MIN), kind: 'exercise', size: r.range(0.6, 1.2) });
      }
    }

    // Gamma-shaped response with peak 1 at p minutes.
    static bump(tau, p) { return tau <= 0 ? 0 : (tau / p) * Math.exp(1 - tau / p); }

    next() {
      const t = this.y.length;
      if (t % DAY === 0) this.scheduleDay(t);
      const m = this.minuteOfDay(t);
      let g = this.base;
      // Dawn phenomenon: a smooth rise between 04:00 and 08:00.
      const dawnPhase = (m - 240) / 240;
      if (dawnPhase > 0 && dawnPhase < 1.6) g += this.dawn * Math.sin(Math.PI * Math.min(1, dawnPhase / 1.6));
      for (const e of this.events) {
        const tau = (t - e.t) * STEP_MIN;
        if (tau <= 0 || tau > 600) continue;
        if (e.kind === 'meal') {
          g += this.mealGain * e.size * (Person.bump(tau, this.mealPeak) - this.undershoot * Person.bump(tau - this.mealPeak, this.mealPeak * 1.6));
        } else {
          g -= 45 * e.size * Person.bump(tau, 50);
        }
      }
      this.ar = 0.985 * this.ar + this.r.normal() * this.drift;
      g += this.ar + this.r.normal() * this.sensor;
      g = clip(g);
      this.y.push(g);
      return g;
    }

    addEvent(kind) {
      this.events.push({ t: this.y.length, kind, size: kind === 'meal' ? 1.1 : 1 });
    }
  }

  /* ---------------- Experts ---------------- */
  // Browser-sized stand-ins for the paper's expert families. Each sees only y[0..t].

  const persistence = { name: 'Persistence', short: 'Last reading carried forward', forecast: (y, t) => y[t] };

  const runningMean = {
    name: 'Running mean', short: 'Average of all readings so far',
    reset() { this.sum = 0; this.n = 0; },
    forecast(y, t) { while (this.n <= t) this.sum += y[this.n++]; return this.sum / this.n; },
  };

  // Linear AR(3) with intercept on the last day, refitted hourly; stands in for ARIMA.
  const ar = {
    name: 'Autoregressive', short: 'AR(3) refitted hourly on the last day (ARIMA stand-in)',
    reset() { this.coef = null; this.fitAt = -1; },
    fit(y, t) {
      const p = 3, start = Math.max(p, t - DAY + 1);
      const n = 4, A = Array.from({ length: n }, () => new Float64Array(n)), b = new Float64Array(n);
      for (let s = start; s <= t; s++) {
        const x = [1, y[s - 1], y[s - 2], y[s - 3]];
        for (let i = 0; i < n; i++) { b[i] += x[i] * y[s]; for (let j = 0; j < n; j++) A[i][j] += x[i] * x[j]; }
      }
      for (let i = 1; i < n; i++) A[i][i] += 1e-3 * (A[i][i] + 1); // light ridge for stability
      // Gaussian elimination
      for (let c = 0; c < n; c++) {
        let piv = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
        [A[c], A[piv]] = [A[piv], A[c]]; [b[c], b[piv]] = [b[piv], b[c]];
        for (let r = c + 1; r < n; r++) {
          const f = A[r][c] / A[c][c];
          for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
          b[r] -= f * b[c];
        }
      }
      const x = new Float64Array(n);
      for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
      this.coef = Array.from(x).every(isFinite) ? x : null;
      this.fitAt = t;
    },
    forecast(y, t, h) {
      if (t < 24) return y[t];
      if (this.fitAt < 0 || t - this.fitAt >= 12) this.fit(y, t);
      if (!this.coef) return y[t];
      const c = this.coef;
      let a = y[t], b = y[t - 1], d = y[t - 2];
      for (let i = 0; i < h; i++) { const v = clip(c[0] + c[1] * a + c[2] * b + c[3] * d); d = b; b = a; a = v; }
      return a;
    },
  };

  // Damped-trend exponential smoothing (Holt); stands in for ETS.
  const holt = {
    name: 'Smoothing', short: 'Damped-trend exponential smoothing (ETS stand-in)',
    alpha: 0.55, beta: 0.12, phi: 0.9,
    reset() { this.l = null; this.b = 0; this.n = 0; },
    forecast(y, t, h) {
      while (this.n <= t) {
        const v = y[this.n++];
        if (this.l === null) { this.l = v; continue; }
        const lPrev = this.l;
        this.l = this.alpha * v + (1 - this.alpha) * (lPrev + this.phi * this.b);
        this.b = this.beta * (this.l - lPrev) + (1 - this.beta) * this.phi * this.b;
      }
      let damp = 0, f = 1;
      for (let i = 1; i <= h; i++) { f *= this.phi; damp += f; }
      return this.l + damp * this.b;
    },
  };

  // Analog (k-nearest-neighbour) forecaster: finds past moments whose recent shape and time of day
  // match now and averages what happened next. It improves as the person's history grows,
  // standing in for the learned experts (XGBoost, NODE, N-HITS).
  const analog = {
    name: 'Pattern match', short: 'Nearest past analogs, learns with history (stand-in for XGBoost, NODE, N-HITS)',
    reset() {},
    forecast(y, t, h, person) {
      const L = 6, K = 12;
      const last = t - h;
      if (last - L < 36) return y[t];
      const m0 = person.minuteOfDay(t);
      const best = [];
      for (let s = L; s <= last; s++) {
        let d = 0;
        for (let j = 1; j <= L; j++) { const a = (y[t - j] - y[t]) - (y[s - j] - y[s]); d += a * a; }
        const lv = (y[t] - y[s]) / 4; d += lv * lv;
        let dm = Math.abs(person.minuteOfDay(s) - m0); dm = Math.min(dm, 1440 - dm);
        d += (dm / 30) * (dm / 30) * 6;
        if (best.length < K) { best.push([d, s]); best.sort((p, q) => p[0] - q[0]); }
        else if (d < best[K - 1][0]) { best[K - 1] = [d, s]; best.sort((p, q) => p[0] - q[0]); }
      }
      let sw = 0, sv = 0;
      for (const [d, s] of best) { const w = 1 / (1 + d / 50); sw += w; sv += w * (y[s + h] - y[s]); }
      return y[t] + sv / sw;
    },
  };

  const EXPERTS = [persistence, runningMean, ar, holt, analog];
  const K = EXPERTS.length;

  /* ---------------- Aggregators ---------------- */

  class SFHSqrt {
    constructor() { this.C = new Float64Array(K); this.S = 0; this.p = new Float64Array(K).fill(1 / K); }
    update(losses) {
      let M = 0;
      for (let k = 0; k < K; k++) { this.C[k] += losses[k]; if (losses[k] > M) M = losses[k]; }
      this.S += M * M;
      const Lt = Math.max(Math.sqrt(this.S / Math.log(K)), EPS);
      const eta = 1 / Lt;
      let minC = Infinity;
      for (let k = 0; k < K; k++) if (this.C[k] < minC) minC = this.C[k];
      let z = 0;
      for (let k = 0; k < K; k++) { this.p[k] = Math.exp(-eta * (this.C[k] - minC)); z += this.p[k]; }
      for (let k = 0; k < K; k++) this.p[k] /= z;
    }
  }

  class FTL {
    constructor() { this.C = new Float64Array(K); this.p = new Float64Array(K).fill(1 / K); }
    update(losses) {
      let minC = Infinity;
      for (let k = 0; k < K; k++) { this.C[k] += losses[k]; if (this.C[k] < minC) minC = this.C[k]; }
      let n = 0;
      for (let k = 0; k < K; k++) n += this.C[k] === minC ? 1 : 0;
      for (let k = 0; k < K; k++) this.p[k] = this.C[k] === minC ? 1 / n : 0;
    }
  }

  const combine = (p, f) => { let s = 0; for (let k = 0; k < K; k++) s += p[k] * f[k]; return s; };

  /* ---------------- Simulation state ---------------- */

  class Sim {
    constructor(seed, h) {
      this.seed = seed; this.h = h;
      this.person = new Person(seed);
      EXPERTS.forEach((e) => e.reset && e.reset());
      this.hbml = new SFHSqrt(); this.ftl = new FTL();
      this.fc = [];       // fc[target] = {f: Float64Array(K), hbml, uni, ftl, p: Float64Array(K)}
      this.weights = [];  // weights in force at each origin t
      this.sse = { exp: new Float64Array(K), hbml: 0, uni: 0, ftl: 0, n: 0 };
      for (let i = 0; i < BURN_IN; i++) this.person.next();
      for (let t = 0; t < BURN_IN; t++) this.weights.push(null);
    }

    get t() { return this.person.y.length - 1; }

    step() {
      const y = this.person.y;
      this.person.next();
      const t = this.t, h = this.h;
      // Feedback: forecasts that targeted slot t are scored now (h-step delayed).
      const due = this.fc[t];
      if (due) {
        const obs = y[t];
        const losses = new Float64Array(K);
        for (let k = 0; k < K; k++) { losses[k] = (due.f[k] - obs) ** 2; this.sse.exp[k] += losses[k]; }
        this.sse.hbml += (due.hbml - obs) ** 2;
        this.sse.uni += (due.uni - obs) ** 2;
        this.sse.ftl += (due.ftl - obs) ** 2;
        this.sse.n++;
        this.hbml.update(losses);
        this.ftl.update(losses);
      }
      // Issue new forecasts from origin t for slot t + h.
      const f = new Float64Array(K);
      for (let k = 0; k < K; k++) f[k] = clip(EXPERTS[k].forecast(y, t, h, this.person));
      const uni = f.reduce((a, b) => a + b, 0) / K;
      this.fc[t + h] = { f, hbml: combine(this.hbml.p, f), uni, ftl: combine(this.ftl.p, f), origin: t };
      this.weights[t] = Float64Array.from(this.hbml.p);
    }

    rmse() {
      const n = Math.max(1, this.sse.n);
      return {
        exp: Array.from(this.sse.exp, (v) => Math.sqrt(v / n)),
        hbml: Math.sqrt(this.sse.hbml / n), uni: Math.sqrt(this.sse.uni / n), ftl: Math.sqrt(this.sse.ftl / n),
        n: this.sse.n,
      };
    }

    clockLabel(t) {
      const m = this.person.minuteOfDay(t);
      const day = Math.floor((this.person.startMin + t * STEP_MIN) / 1440) + 1;
      return `Day ${day}, ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    }
  }

  /* ---------------- UI ---------------- */

  const SERIES_VARS = ['--hb-s1', '--hb-s2', '--hb-s3', '--hb-s4', '--hb-s5'];

  function el(tag, attrs = {}, html) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v; else e.setAttribute(k, v);
    }
    if (html != null) e.innerHTML = html;
    return e;
  }

  function segmented(label, options, value, onChange) {
    const g = el('div', { class: 'hb-seg', role: 'group', 'aria-label': label });
    const buttons = options.map(([v, text]) => {
      const b = el('button', { type: 'button', 'aria-pressed': String(v === value) }, text);
      b.addEventListener('click', () => {
        buttons.forEach((x) => x.setAttribute('aria-pressed', 'false'));
        b.setAttribute('aria-pressed', 'true');
        onChange(v);
      });
      g.appendChild(b);
      return b;
    });
    const wrap = el('div', { class: 'hb-field' });
    wrap.append(el('span', { class: 'hb-field-label' }, label), g);
    return wrap;
  }

  class Lab {
    constructor(root) {
      this.root = root;
      this.seed = 7;
      this.h = 6;
      this.speed = 4;           // steps per second
      this.playing = false;
      this.hover = null;
      this.build();
      this.reset();
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduce && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting) && !this.userPaused) { this.play(); io.disconnect(); }
        }, { threshold: 0.4 });
        io.observe(root);
      }
    }

    build() {
      const r = this.root;
      r.innerHTML = '';
      const controls = el('div', { class: 'hb-controls' });
      this.playBtn = el('button', { type: 'button', class: 'hb-play', 'aria-label': 'Play' }, '<span aria-hidden="true">▶</span> Play');
      this.playBtn.addEventListener('click', () => { if (this.playing) { this.userPaused = true; this.pause(); } else this.play(); });
      controls.appendChild(this.playBtn);
      controls.appendChild(segmented('Horizon', [[6, '30 min'], [12, '1 h'], [24, '2 h']], this.h, (v) => { this.h = v; this.reset(); }));
      controls.appendChild(segmented('Speed', [[2, 'Slow'], [4, 'Normal'], [16, 'Fast']], this.speed, (v) => { this.speed = v; }));
      const ev = el('div', { class: 'hb-field' });
      const evBtns = el('div', { class: 'hb-btns' });
      const mk = (text, title, fn) => { const b = el('button', { type: 'button', title }, text); b.addEventListener('click', fn); evBtns.appendChild(b); return b; };
      mk('Meal', 'Add a meal now', () => { this.sim.person.addEvent('meal'); this.flash('Meal added. Watch which experts catch the rise.'); });
      mk('Exercise', 'Add a bout of exercise now', () => { this.sim.person.addEvent('exercise'); this.flash('Exercise added. Glucose will dip over the next hour.'); });
      mk('Skip a day', 'Run 24 hours instantly', () => { for (let i = 0; i < DAY; i++) this.sim.step(); this.render(true); });
      mk('New person', 'Start over with different glucose dynamics', () => { this.seed = Math.floor(Math.random() * 1e9); this.reset(); this.flash('New person. Weights start uniform again.'); });
      ev.append(el('span', { class: 'hb-field-label' }, 'Events'), evBtns);
      controls.appendChild(ev);
      r.appendChild(controls);

      this.statusEl = el('p', { class: 'hb-status', 'aria-live': 'polite' });
      r.appendChild(this.statusEl);

      const charts = el('div', { class: 'hb-charts' });
      const fig1 = el('figure', { class: 'hb-fig' });
      fig1.appendChild(el('figcaption', {}, 'Glucose (mg/dL) and forecasts'));
      this.main = el('canvas', { class: 'hb-main', role: 'img', 'aria-label': 'Glucose trace with expert and HBML forecasts' });
      fig1.appendChild(this.main);
      const fig2 = el('figure', { class: 'hb-fig' });
      fig2.appendChild(el('figcaption', {}, 'HBML weights on each expert'));
      this.wcv = el('canvas', { class: 'hb-weights', role: 'img', 'aria-label': 'Stacked weights over time' });
      fig2.appendChild(this.wcv);
      charts.append(fig1, fig2);
      this.tip = el('div', { class: 'hb-tip', hidden: '' });
      charts.appendChild(this.tip);
      r.appendChild(charts);

      const side = el('div', { class: 'hb-board' });
      side.appendChild(el('h3', {}, 'Leaderboard'));
      this.summary = el('p', { class: 'hb-summary' });
      side.appendChild(this.summary);
      this.table = el('table', { class: 'hb-table' });
      side.appendChild(this.table);
      side.appendChild(el('p', { class: 'hb-note' }, 'RMSE in mg/dL over every forecast scored so far. Weight is the share HBML currently gives each expert. Dashed rows are comparison rules, not experts.'));
      r.appendChild(side);

      for (const cv of [this.main, this.wcv]) {
        new ResizeObserver(() => this.render(true)).observe(cv);
        cv.addEventListener('pointermove', (e) => this.onHover(e, cv));
        cv.addEventListener('pointerleave', () => { this.hover = null; this.tip.hidden = true; this.render(true); });
      }
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => this.render(true));
    }

    flash(msg) { this.msg = msg; this.msgUntil = performance.now() + 4000; this.renderStatus(); }

    reset() {
      this.sim = new Sim(this.seed, this.h);
      this.acc = 0;
      this.render(true);
    }

    play() {
      if (this.playing) return;
      this.playing = true;
      this.playBtn.innerHTML = '<span aria-hidden="true">❚❚</span> Pause';
      this.playBtn.setAttribute('aria-label', 'Pause');
      this.last = performance.now();
      const loop = (now) => {
        if (!this.playing) return;
        this.acc += Math.min(0.25, (now - this.last) / 1000) * this.speed;
        this.last = now;
        let stepped = false;
        while (this.acc >= 1) { this.sim.step(); this.acc -= 1; stepped = true; }
        if (stepped) this.render();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    pause() {
      this.playing = false;
      this.playBtn.innerHTML = '<span aria-hidden="true">▶</span> Play';
      this.playBtn.setAttribute('aria-label', 'Play');
    }

    colors() {
      const cs = getComputedStyle(this.root);
      const v = (n) => cs.getPropertyValue(n).trim();
      return {
        series: SERIES_VARS.map(v), hbml: v('--hb-hbml'), ink: v('--hb-ink'), soft: v('--hb-soft'),
        muted: v('--hb-muted'), grid: v('--hb-grid'), band: v('--hb-band'), surface: v('--hb-surface'),
        future: v('--hb-future'), hypo: v('--hb-hypo'),
      };
    }

    // Visible time range: the last 12 hours, then the forecast horizon drawn in a zone of fixed width
    // to the right of "now" so the forecasts stay legible at every horizon.
    range() {
      const now = this.sim.t;
      return { now, t0: Math.max(0, now - WINDOW), t1: now + this.h };
    }

    xScale(A, t0, now) {
      const h = this.h, split = A.l + (A.r - A.l) * 0.8;
      const X = (t) => (t <= now ? A.l + (t - t0) / Math.max(1, now - t0) * (split - A.l) : split + (t - now) / h * (A.r - split));
      const T = (px) => (px <= split ? t0 + (px - A.l) / (split - A.l) * (now - t0) : now + (px - split) / (A.r - split) * h);
      return { X, T, split };
    }

    fit(cv) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      return dpr;
    }

    plotArea(cv, dpr) {
      return { l: 40 * dpr, r: cv.width - 12 * dpr, t: 10 * dpr, b: cv.height - 22 * dpr };
    }

    render(force) {
      const now = performance.now();
      if (!force && this.lastRender && now - this.lastRender < 30) return;
      this.lastRender = now;
      this.drawMain();
      this.drawWeights();
      if (force || !this.lastBoard || now - this.lastBoard > 400) { this.renderBoard(); this.lastBoard = now; }
      this.renderStatus();
    }

    renderStatus() {
      const s = this.sim;
      const msg = this.msg && performance.now() < this.msgUntil ? ` · ${this.msg}` : '';
      this.statusEl.textContent = `${s.clockLabel(s.t)} · Simulated person: ${s.person.profile}${msg}`;
    }

    drawMain() {
      const cv = this.main, x = cv.getContext('2d');
      const dpr = this.fit(cv), C = this.colors(), A = this.plotArea(cv, dpr);
      const { now, t0, t1 } = this.range();
      const y = this.sim.person.y;
      x.clearRect(0, 0, cv.width, cv.height);
      // y scale: 40 to at least 300
      let ymax = 300;
      for (let t = t0; t <= now; t++) ymax = Math.max(ymax, y[t] + 20);
      const ymin = 40;
      const { X, T } = this.xScale(A, t0, now);
      const Y = (v) => A.b - (v - ymin) / (ymax - ymin) * (A.b - A.t);
      this.mainScale = { X, T, Y, t0, t1, A };

      // target range band and grid
      x.fillStyle = C.band; x.fillRect(A.l, Y(180), A.r - A.l, Y(70) - Y(180));
      x.font = `${11 * dpr}px Inter, system-ui, sans-serif`; x.fillStyle = C.muted; x.textAlign = 'right'; x.textBaseline = 'middle';
      x.strokeStyle = C.grid; x.lineWidth = 1;
      for (const v of [70, 180, 250].filter((v) => v < ymax)) {
        const yy = Math.round(Y(v)) + 0.5;
        x.beginPath(); x.moveTo(A.l, yy); x.lineTo(A.r, yy); x.stroke();
        x.fillText(String(v), A.l - 6 * dpr, yy);
      }
      // time ticks every 2 hours of clock time
      x.textAlign = 'center'; x.textBaseline = 'top';
      for (let t = t0; t <= now; t++) {
        const m = this.sim.person.minuteOfDay(t);
        if (m % 120 === 0) {
          const xx = Math.round(X(t)) + 0.5;
          x.beginPath(); x.moveTo(xx, A.b); x.lineTo(xx, A.b + 4 * dpr); x.stroke();
          x.fillText(`${String(m / 60).padStart(2, '0')}:00`, xx, A.b + 6 * dpr);
        }
      }
      // future region
      x.fillStyle = C.future; x.fillRect(X(now), A.t, X(now + this.h) - X(now), A.b - A.t);
      x.fillStyle = C.muted; x.textAlign = 'left'; x.textBaseline = 'top';
      const span = this.h === 6 ? '30 min' : this.h === 12 ? '1 h' : '2 h';
      const zoneW = X(now + this.h) - X(now) - 10 * dpr;
      const label = x.measureText(`Next ${span}`).width <= zoneW ? `Next ${span}` : `+${span}`;
      x.fillText(label, X(now) + 5 * dpr, A.t + 4 * dpr);

      // events
      for (const e of this.sim.person.events) {
        if (e.t < t0 || e.t > now) continue;
        const xx = X(e.t);
        x.fillStyle = C.soft; x.textAlign = 'center'; x.textBaseline = 'bottom';
        x.font = `600 ${10 * dpr}px Inter, system-ui, sans-serif`;
        x.fillText(e.kind === 'meal' ? 'meal' : 'exercise', xx, A.b - 3 * dpr);
        x.fillRect(xx - 0.5 * dpr, A.b - 2 * dpr, 1 * dpr, 2 * dpr);
      }

      if (now < BURN_IN) return;
      // HBML forecast trail at target times (what HBML had predicted h steps earlier)
      x.beginPath();
      let started = false;
      for (let t = Math.max(t0, BURN_IN + this.h); t <= now; t++) {
        const f = this.sim.fc[t];
        if (!f) continue;
        const px = X(t), py = Y(f.hbml);
        started ? x.lineTo(px, py) : x.moveTo(px, py); started = true;
      }
      x.strokeStyle = C.hbml; x.globalAlpha = 0.45; x.lineWidth = 2 * dpr; x.stroke(); x.globalAlpha = 1;

      // observed glucose
      x.beginPath();
      for (let t = t0; t <= now; t++) { const px = X(t), py = Y(y[t]); t === t0 ? x.moveTo(px, py) : x.lineTo(px, py); }
      x.strokeStyle = C.ink; x.lineWidth = 2 * dpr; x.stroke();

      // current forecasts: rays from now to now + h
      const cur = this.sim.fc[now + this.h];
      if (cur) {
        const y0 = Y(y[now]), xe = X(now + this.h);
        for (let k = 0; k < K; k++) {
          x.beginPath(); x.moveTo(X(now), y0); x.lineTo(xe, Y(cur.f[k]));
          x.strokeStyle = C.series[k]; x.lineWidth = 1.5 * dpr; x.globalAlpha = 0.85; x.stroke(); x.globalAlpha = 1;
          x.beginPath(); x.arc(xe, Y(cur.f[k]), 3.5 * dpr, 0, Math.PI * 2);
          x.fillStyle = C.series[k]; x.fill(); x.lineWidth = 2 * dpr; x.strokeStyle = C.surface; x.stroke();
        }
        x.beginPath(); x.moveTo(X(now), y0); x.lineTo(xe, Y(cur.hbml));
        x.strokeStyle = C.hbml; x.lineWidth = 3 * dpr; x.stroke();
        x.beginPath(); x.arc(xe, Y(cur.hbml), 5 * dpr, 0, Math.PI * 2);
        x.fillStyle = C.hbml; x.fill(); x.lineWidth = 2 * dpr; x.strokeStyle = C.surface; x.stroke();
        // direct label for HBML only
        x.fillStyle = C.ink; x.font = `700 ${11 * dpr}px Inter, system-ui, sans-serif`;
        x.textAlign = 'right'; x.textBaseline = 'bottom';
        x.fillText(`HBML ${Math.round(cur.hbml)}`, xe - 8 * dpr, Y(cur.hbml) - 6 * dpr);
      }
      // now marker
      x.fillStyle = C.ink; x.beginPath(); x.arc(X(now), Y(y[now]), 4 * dpr, 0, Math.PI * 2); x.fill();

      if (this.hover && this.hover.cv === this.main) this.drawCrosshair(x, A, dpr, C);
    }

    drawWeights() {
      const cv = this.wcv, x = cv.getContext('2d');
      const dpr = this.fit(cv), C = this.colors();
      const A = { ...this.plotArea(cv, dpr), b: cv.height - 6 * dpr };
      const { now, t0, t1 } = this.range();
      const { X, T } = this.xScale(A, t0, now);
      const Y = (v) => A.b - v * (A.b - A.t);
      this.wScale = { X, T, Y, t0, t1, A };
      x.clearRect(0, 0, cv.width, cv.height);
      x.font = `${11 * dpr}px Inter, system-ui, sans-serif`; x.fillStyle = C.muted; x.textAlign = 'right'; x.textBaseline = 'middle';
      x.fillText('100%', A.l - 6 * dpr, Y(1)); x.fillText('0', A.l - 6 * dpr, Y(0));
      x.fillStyle = C.future; x.fillRect(X(now), A.t, X(now + this.h) - X(now), A.b - A.t);
      const ts = [];
      for (let t = Math.max(t0, BURN_IN); t <= now; t++) if (this.sim.weights[t]) ts.push(t);
      if (ts.length < 2) {
        x.fillStyle = C.muted; x.textAlign = 'left';
        x.fillText('Weights appear once forecasting starts.', A.l + 6 * dpr, (A.t + A.b) / 2);
        return;
      }
      const base = new Float64Array(ts.length);
      for (let k = 0; k < K; k++) {
        x.beginPath();
        ts.forEach((t, i) => { const px = X(t), py = Y(base[i] + this.sim.weights[t][k]); i ? x.lineTo(px, py) : x.moveTo(px, py); });
        for (let i = ts.length - 1; i >= 0; i--) x.lineTo(X(ts[i]), Y(base[i]));
        x.closePath();
        x.fillStyle = C.series[k]; x.fill();
        x.strokeStyle = C.surface; x.lineWidth = 1.5 * dpr; x.stroke(); // surface gap between layers
        ts.forEach((t, i) => { base[i] += this.sim.weights[t][k]; });
      }
      if (this.hover && this.hover.cv === this.wcv) this.drawCrosshair(x, A, dpr, C);
    }

    drawCrosshair(x, A, dpr, C) {
      const px = this.hover.px;
      x.strokeStyle = C.soft; x.lineWidth = 1 * dpr; x.setLineDash([3 * dpr, 3 * dpr]);
      x.beginPath(); x.moveTo(px, A.t); x.lineTo(px, A.b); x.stroke(); x.setLineDash([]);
    }

    onHover(e, cv) {
      const rect = cv.getBoundingClientRect();
      const dpr = cv.width / rect.width;
      const px = (e.clientX - rect.left) * dpr;
      const S = cv === this.main ? this.mainScale : this.wScale;
      if (!S) return;
      const t = Math.round(S.T(px));
      const now = this.sim.t;
      if (t < S.t0 || t > now + this.h || px < S.A.l) { this.hover = null; this.tip.hidden = true; this.render(true); return; }
      this.hover = { cv, px: S.X(t), t };
      const y = this.sim.person.y, f = this.sim.fc[t], w = this.sim.weights[Math.min(t, now)];
      const C = this.colors();
      const sw = (k) => `<i style="background:${C.series[k]}"></i>`;
      let html = `<strong>${this.sim.clockLabel(t)}</strong>`;
      if (cv === this.main) {
        if (t <= now) html += `<div>Glucose <b>${Math.round(y[t])}</b> mg/dL</div>`;
        else html += '<div>Future: not yet observed</div>';
        if (f) {
          html += `<div><i class="hb-sw-hbml" style="background:${C.hbml}"></i>HBML forecast <b>${Math.round(f.hbml)}</b>${t <= now ? ` (error ${Math.round(f.hbml - y[t])})` : ''}</div>`;
          html += `<div class="hb-tip-sub">made ${this.h * STEP_MIN} min earlier</div>`;
          EXPERTS.forEach((ex, k) => { html += `<div>${sw(k)}${ex.name} ${Math.round(f.f[k])}</div>`; });
        }
      } else if (w) {
        EXPERTS.forEach((ex, k) => { html += `<div>${sw(k)}${ex.name} <b>${Math.round(w[k] * 100)}%</b></div>`; });
      }
      this.tip.innerHTML = html;
      this.tip.hidden = false;
      const host = this.tip.parentNode.getBoundingClientRect();
      const left = e.clientX - host.left, top = e.clientY - host.top;
      const tw = this.tip.offsetWidth;
      this.tip.style.left = `${left + 14 + tw > host.width ? left - tw - 14 : left + 14}px`;
      this.tip.style.top = `${Math.max(0, top - 20)}px`;
      this.render(true);
    }

    renderBoard() {
      const s = this.sim, R = s.rmse(), C = this.colors();
      const p = s.hbml.p;
      const rows = EXPERTS.map((ex, k) => ({ name: ex.name, desc: ex.short, rmse: R.exp[k], w: p[k], color: C.series[k], kind: 'expert' }));
      rows.push({ name: 'HBML', desc: 'Scale-free √t Hedge over the five experts', rmse: R.hbml, w: null, color: C.hbml, kind: 'hbml' });
      rows.push({ name: 'Uniform average', desc: 'Equal weights, no learning', rmse: R.uni, w: null, color: C.soft, kind: 'cmp' });
      rows.push({ name: 'Follow the leader', desc: 'All weight on the current best expert', rmse: R.ftl, w: null, color: C.soft, kind: 'cmp' });
      const scored = R.n > 0;
      if (scored) rows.sort((a, b) => a.rmse - b.rmse);
      const fmt = (v) => (scored ? v.toFixed(1) : '—');
      let html = '<thead><tr><th scope="col">Method</th><th scope="col" class="num">RMSE</th><th scope="col" class="num">Weight</th></tr></thead><tbody>';
      for (const r of rows) {
        const sw = r.kind === 'cmp' ? `<i class="hb-sw hb-sw-cmp" style="border-color:${r.color}"></i>` : `<i class="hb-sw${r.kind === 'hbml' ? ' hb-sw-hbml' : ''}" style="background:${r.color}"></i>`;
        const wcell = r.w == null ? '' : `<span class="hb-wbar"><span style="width:${(r.w * 100).toFixed(1)}%;background:${r.color}"></span></span>${Math.round(r.w * 100)}%`;
        html += `<tr class="hb-row-${r.kind}"><th scope="row">${sw}<span><span class="hb-name">${r.name}</span><span class="hb-desc">${r.desc}</span></span></th><td class="num">${fmt(r.rmse)}</td><td class="num hb-wcell">${wcell}</td></tr>`;
      }
      this.table.innerHTML = html + '</tbody>';

      if (!scored) {
        this.summary.textContent = 'Press play. Forecasts are scored once their target time arrives.';
        return;
      }
      let bestK = 0;
      for (let k = 1; k < K; k++) if (R.exp[k] < R.exp[bestK]) bestK = k;
      const hours = (R.n * STEP_MIN / 60).toFixed(R.n * STEP_MIN < 600 ? 1 : 0);
      const diff = R.hbml - R.exp[bestK];
      const verdict = diff <= 0
        ? `HBML is <b>${Math.abs(diff).toFixed(1)} mg/dL better</b> than the best single expert`
        : `HBML is within <b>${diff.toFixed(1)} mg/dL</b> of the best single expert`;
      this.summary.innerHTML = `After ${hours} h of scored forecasts, the best single expert is <b>${EXPERTS[bestK].name}</b>. ${verdict}, without knowing in advance which one that would be.`;
    }
  }

  function init() {
    document.querySelectorAll('.hbml-lab').forEach((root) => {
      if (!root.dataset.ready) { root.dataset.ready = '1'; new Lab(root); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
