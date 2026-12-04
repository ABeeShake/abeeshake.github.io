/* Interactive method & analysis visualizations for HBML:
 *  1) <div class="hbml-scale-viz"></div>  -- Delayed feedback & scale-free Hedge (mg/dL vs mmol/L)
 *  2) <div class="hbml-clarke-viz"></div> -- Interactive Clarke Error Grid clinical zone explorer
 */
(() => {
  'use strict';

  const MG_PER_MMOL = 18.0182;
  const EPS = 1e-8;

  const el = (tag, attrs = {}, html) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else e.setAttribute(k, v);
    }
    if (html != null) e.innerHTML = html;
    return e;
  };

  function fitCanvas(cv) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(cv.clientWidth * dpr);
    const h = Math.round(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    return dpr;
  }

  function themeColors(root) {
    const cs = getComputedStyle(root);
    const v = (n) => cs.getPropertyValue(n).trim();
    return {
      s1: v('--hb-s1') || '#eb6834',
      s2: v('--hb-s2') || '#1baf7a',
      s3: v('--hb-s3') || '#eda100',
      hbml: v('--hb-hbml') || '#3E41C2',
      ink: v('--hb-ink') || '#15192B',
      soft: v('--hb-soft') || '#4A5064',
      muted: v('--hb-muted') || '#6B7084',
      grid: v('--hb-grid') || '#E6E2D8',
      surface: v('--hb-surface') || '#FFFFFF',
      hypo: v('--hb-hypo') || '#C8601B',
    };
  }

  /* =========================================================================
   * 1. Delayed Feedback & Scale-Free Hedge Explorer
   * ========================================================================= */
  class ScaleViz {
    constructor(root) {
      this.root = root;
      this.unit = 'mgdl';     // 'mgdl' | 'mmol'
      this.delay = 6;         // 6 (30m), 24 (2h), 60 (5h) in 5-min steps
      this.shiftAt = 80;
      this.T = 180;
      this.build();
      this.render();
    }

    build() {
      const r = this.root;
      r.innerHTML = '';
      r.classList.add('hb-viz-card');

      const head = el('div', { class: 'hb-viz-head' });
      head.appendChild(el('h3', {}, 'Delayed feedback & unit-invariant learning rate'));

      const ctl = el('div', { class: 'hb-viz-controls' });
      ctl.appendChild(this.seg('Units', [['mgdl', 'mg/dL'], ['mmol', 'mmol/L']], this.unit, (v) => {
        this.unit = v;
        this.render();
      }));
      ctl.appendChild(this.seg('Feedback delay h', [[6, '30 min (6 steps)'], [24, '2 h (24 steps)'], [60, '5 h (60 steps)']], this.delay, (v) => {
        this.delay = v;
        this.render();
      }));
      head.appendChild(ctl);
      r.appendChild(head);

      this.readout = el('p', { class: 'hb-status' });
      r.appendChild(this.readout);

      const grid = el('div', { class: 'hb-viz-grid' });
      const f1 = el('figure', { class: 'hb-fig' });
      f1.appendChild(el('figcaption', {}, 'Weight on Expert A across a regime shift (step 80)'));
      this.cvW = el('canvas', { class: 'hb-viz-cv', role: 'img', 'aria-label': 'Weight assigned to Expert A over time for scale-free Hedge, fixed-rate Hedge, and Follow-the-Leader' });
      f1.appendChild(this.cvW);

      const f2 = el('figure', { class: 'hb-fig' });
      f2.appendChild(el('figcaption', {}, 'Adaptive learning rate ηₜ (log scale)'));
      this.cvEta = el('canvas', { class: 'hb-viz-cv', role: 'img', 'aria-label': 'Adaptive learning rate over time' });
      f2.appendChild(this.cvEta);

      grid.append(f1, f2);
      r.appendChild(grid);

      this.note = el('p', { class: 'hb-viz-note' });
      r.appendChild(this.note);

      for (const cv of [this.cvW, this.cvEta]) {
        new ResizeObserver(() => this.render()).observe(cv);
      }
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => this.render());
    }

    seg(label, opts, cur, onChange) {
      const wrap = el('div', { class: 'hb-field' });
      wrap.appendChild(el('span', { class: 'hb-field-label' }, label));
      const g = el('div', { class: 'hb-seg', role: 'group', 'aria-label': label });
      const btns = opts.map(([val, txt]) => {
        const b = el('button', { type: 'button', 'aria-pressed': String(val === cur) }, txt);
        b.addEventListener('click', () => {
          btns.forEach((x) => x.setAttribute('aria-pressed', 'false'));
          b.setAttribute('aria-pressed', 'true');
          onChange(val);
        });
        g.appendChild(b);
        return b;
      });
      wrap.appendChild(g);
      return wrap;
    }

    simulate() {
      // Two synthetic experts: before step 80, Expert B is more accurate (err ~ 12 vs 24 mg/dL);
      // after step 80, Expert A becomes more accurate (err ~ 11 vs 28 mg/dL).
      // Losses are delayed by h = this.delay steps; scaled by (1/18.0182)^2 in mmol/L.
      const scale = this.unit === 'mmol' ? 1 / MG_PER_MMOL : 1;
      const h = this.delay;
      const T = this.T;
      const K = 2;
      const fixedEta = 0.0008; // Tuned for mg/dL squared errors (~300-800)

      const errA = new Float64Array(T + h + 1);
      const errB = new Float64Array(T + h + 1);
      for (let t = 0; t <= T + h; t++) {
        const wave = Math.sin(t * 0.37) * 3.5 + Math.cos(t * 0.19) * 2.0;
        if (t < this.shiftAt) {
          errA[t] = (24 + wave) * scale;
          errB[t] = (12 + 0.5 * wave) * scale;
        } else {
          errA[t] = (11 + 0.5 * wave) * scale;
          errB[t] = (28 + wave) * scale;
        }
      }

      const wSFH = new Float64Array(T);
      const wFixed = new Float64Array(T);
      const wFTL = new Float64Array(T);
      const etaSFH = new Float64Array(T);
      const etaFixArr = new Float64Array(T);

      let cA = 0, cB = 0, S = 0;
      let pSFH = 0.5, pFix = 0.5, pFTL = 0.5;
      let curEta = 0;

      for (let t = 0; t < T; t++) {
        wSFH[t] = pSFH;
        wFixed[t] = pFix;
        wFTL[t] = pFTL;
        etaSFH[t] = curEta;
        etaFixArr[t] = fixedEta;

        // Observe delayed feedback for forecast made at t - h (when t >= h)
        if (t >= h) {
          const lA = errA[t] * errA[t];
          const lB = errB[t] * errB[t];
          cA += lA;
          cB += lB;
          const M = Math.max(lA, lB);
          S += M * M;
          const Lt = Math.max(Math.sqrt(S / Math.log(K)), EPS);
          curEta = 1 / Lt;
          const minC = Math.min(cA, cB);
          const uA = Math.exp(-curEta * (cA - minC));
          const uB = Math.exp(-curEta * (cB - minC));
          pSFH = uA / (uA + uB);

          const fA = Math.exp(-fixedEta * (cA - minC));
          const fB = Math.exp(-fixedEta * (cB - minC));
          pFix = fA / (fA + fB);

          pFTL = cA < cB ? 1 : cB < cA ? 0 : 0.5;
        }
      }
      return { wSFH, wFixed, wFTL, etaSFH, etaFixArr, scale };
    }

    render() {
      const C = themeColors(this.root);
      const sim = this.simulate();
      const T = this.T;
      const last = T - 1;
      const unitLabel = this.unit === 'mmol' ? 'mmol/L' : 'mg/dL';

      this.readout.innerHTML =
        `<b>Unit:</b> ${unitLabel} · <b>Delay:</b> ${this.delay} steps · ` +
        `Final Expert A weight — <span style="color:${C.hbml};font-weight:700">HBML-SFH-Sqrt ${(sim.wSFH[last] * 100).toFixed(1)}%</span> · ` +
        `<span style="color:${C.s1};font-weight:700">Fixed-η Hedge ${(sim.wFixed[last] * 100).toFixed(1)}%</span> · ` +
        `<span style="color:${C.s2};font-weight:700">FTL ${(sim.wFTL[last] * 100).toFixed(1)}%</span>`;

      this.drawWeights(sim, C);
      this.drawEta(sim, C);

      this.note.textContent = this.unit === 'mmol'
        ? 'In mmol/L, squared errors shrink by 18.02² ≈ 325×. Fixed-η Hedge tuned for mg/dL barely moves from 50%, whereas HBML-SFH-Sqrt rescales ηₜ automatically and produces the exact same weights.'
        : 'Until t = h, no forecast has matured so all weights stay uniform (50%). Longer horizons delay when the regime shift at t = 80 enters the cumulative losses. Switch to mmol/L to see scale invariance.';
    }

    drawWeights(sim, C) {
      const cv = this.cvW, x = cv.getContext('2d'), dpr = fitCanvas(cv), T = this.T;
      const A = { l: 38 * dpr, r: cv.width - 12 * dpr, t: 16 * dpr, b: cv.height - 24 * dpr };
      const X = (t) => A.l + (t / (T - 1)) * (A.r - A.l);
      const Y = (w) => A.b - w * (A.b - A.t);
      x.clearRect(0, 0, cv.width, cv.height);

      // Delay window shading
      x.fillStyle = C.grid;
      x.globalAlpha = 0.45;
      x.fillRect(A.l, A.t, X(Math.min(this.delay, T - 1)) - A.l, A.b - A.t);
      x.globalAlpha = 1;

      x.font = `${10.5 * dpr}px Inter, system-ui, sans-serif`;
      x.fillStyle = C.muted;
      x.textAlign = 'left';
      x.textBaseline = 'top';
      x.fillText(`delay h = ${this.delay}`, A.l + 4 * dpr, A.t + 3 * dpr);

      // Grid
      x.strokeStyle = C.grid;
      x.lineWidth = 1;
      x.textAlign = 'right';
      x.textBaseline = 'middle';
      for (const p of [0, 0.5, 1]) {
        const yy = Math.round(Y(p)) + 0.5;
        x.beginPath(); x.moveTo(A.l, yy); x.lineTo(A.r, yy); x.stroke();
        x.fillText(`${Math.round(p * 100)}%`, A.l - 5 * dpr, yy);
      }

      // Regime shift marker
      const sx = X(this.shiftAt);
      x.save();
      x.setLineDash([4 * dpr, 4 * dpr]);
      x.strokeStyle = C.soft;
      x.beginPath(); x.moveTo(sx, A.t); x.lineTo(sx, A.b); x.stroke();
      x.restore();
      x.fillStyle = C.soft;
      x.textAlign = 'left';
      x.textBaseline = 'top';
      x.fillText('shift', sx + 4 * dpr, A.t + 3 * dpr);

      // Series
      const drawLine = (arr, color, width, dash = []) => {
        x.save();
        x.strokeStyle = color;
        x.lineWidth = width * dpr;
        if (dash.length) x.setLineDash(dash.map((d) => d * dpr));
        x.beginPath();
        for (let t = 0; t < T; t++) {
          const px = X(t), py = Y(arr[t]);
          t === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
        }
        x.stroke();
        x.restore();
      };

      drawLine(sim.wFTL, C.s2, 1.5, [4, 3]);
      drawLine(sim.wFixed, C.s1, 2);
      drawLine(sim.wSFH, C.hbml, 2.5);

      // X ticks
      x.fillStyle = C.muted;
      x.textAlign = 'center';
      x.textBaseline = 'top';
      for (const t of [0, 60, 120, 179]) {
        x.textAlign = t === 179 ? 'right' : t === 0 ? 'left' : 'center';
        x.fillText(String(t), X(t), A.b + 5 * dpr);
      }
    }

    drawEta(sim, C) {
      const cv = this.cvEta, x = cv.getContext('2d'), dpr = fitCanvas(cv), T = this.T;
      const A = { l: 46 * dpr, r: cv.width - 12 * dpr, t: 16 * dpr, b: cv.height - 24 * dpr };
      const vals = [];
      for (let t = this.delay; t < T; t++) {
        if (sim.etaSFH[t] > 0) vals.push(Math.log10(sim.etaSFH[t]));
        vals.push(Math.log10(sim.etaFixArr[t]));
      }
      const lo = Math.floor(Math.min(...vals, -4));
      const hi = Math.ceil(Math.max(...vals, 0));
      const X = (t) => A.l + (t / (T - 1)) * (A.r - A.l);
      const Y = (v) => A.b - ((Math.log10(Math.max(v, 1e-12)) - lo) / Math.max(1, hi - lo)) * (A.b - A.t);
      x.clearRect(0, 0, cv.width, cv.height);

      x.font = `${10.5 * dpr}px Inter, system-ui, sans-serif`;
      x.strokeStyle = C.grid;
      x.lineWidth = 1;
      x.fillStyle = C.muted;
      x.textAlign = 'right';
      x.textBaseline = 'middle';
      for (let p = lo; p <= hi; p++) {
        const yy = Math.round(A.b - ((p - lo) / Math.max(1, hi - lo)) * (A.b - A.t)) + 0.5;
        x.beginPath(); x.moveTo(A.l, yy); x.lineTo(A.r, yy); x.stroke();
        x.fillText(`1e${p}`, A.l - 5 * dpr, yy);
      }

      // Fixed eta line
      x.save();
      x.strokeStyle = C.s1;
      x.lineWidth = 1.8 * dpr;
      x.setLineDash([4 * dpr, 3 * dpr]);
      const fy = Y(sim.etaFixArr[0]);
      x.beginPath(); x.moveTo(A.l, fy); x.lineTo(A.r, fy); x.stroke();
      x.restore();

      // Adaptive SFH eta
      x.strokeStyle = C.hbml;
      x.lineWidth = 2.4 * dpr;
      x.beginPath();
      let pen = false;
      for (let t = this.delay; t < T; t++) {
        if (sim.etaSFH[t] <= 0) continue;
        const px = X(t), py = Y(sim.etaSFH[t]);
        pen ? x.lineTo(px, py) : x.moveTo(px, py);
        pen = true;
      }
      x.stroke();

      x.fillStyle = C.muted;
      x.textAlign = 'center';
      x.textBaseline = 'top';
      for (const t of [0, 60, 120, 179]) {
        x.textAlign = t === 179 ? 'right' : t === 0 ? 'left' : 'center';
        x.fillText(String(t), X(t), A.b + 5 * dpr);
      }
    }
  }

  /* =========================================================================
   * 2. Interactive Clarke Error Grid Explorer
   * ========================================================================= */
  function clarkeZone(r, p) {
    if (Math.abs(r - p) <= 0.2 * r || (r < 70 && p < 70)) return 'A';
    if (r <= 70 && p >= 180) return 'E1';
    if (r >= 180 && p <= 70) return 'E2';
    if ((r >= 70 && r <= 290 && p >= r + 110) || (r >= 130 && r <= 180 && p <= (7 / 5) * r - 182)) return 'C';
    if (r <= 70 && r > 0 && p >= 70 && p <= 180) return 'D1';
    if (r >= 240 && p >= 70 && p <= 180) return 'D2';
    return 'B';
  }

  const ZONE_INFO = {
    A: { title: 'Zone A — Clinically accurate', desc: 'Within ±20% of the reference reading, or both values are below 70 mg/dL. Leads to clinically correct treatment decisions.' },
    B: { title: 'Zone B — Benign error', desc: 'Outside ±20%, but acting on the forecast would not lead to inappropriate treatment.' },
    C: { title: 'Zone C — Overcorrection', desc: 'Risk of unnecessary correction that could push true glucose out of the target range.' },
    D1: { title: 'Zone D — Missed hypoglycemia', desc: 'True glucose is hypoglycemic (≤ 70 mg/dL), but the forecast stays in the 70–180 mg/dL normal range and misses the warning.' },
    D2: { title: 'Zone D — Missed hyperglycemia', desc: 'True glucose is hyperglycemic (≥ 240 mg/dL), while the forecast sits in the 70–180 mg/dL normal range.' },
    E1: { title: 'Zone E — Erroneous treatment (hypo → hyper)', desc: 'True glucose is ≤ 70 mg/dL while the forecast predicts ≥ 180 mg/dL, risking insulin dosing during hypoglycemia.' },
    E2: { title: 'Zone E — Erroneous treatment (hyper → hypo)', desc: 'True glucose is ≥ 180 mg/dL while the forecast predicts ≤ 70 mg/dL, risking rescue carbohydrates during hyperglycemia.' },
  };

  class ClarkeViz {
    constructor(root) {
      this.root = root;
      this.ref = 62;
      this.pred = 115;
      this.dragging = false;
      this.build();
      this.render();
    }

    build() {
      const r = this.root;
      r.innerHTML = '';
      r.classList.add('hb-viz-card');

      const head = el('div', { class: 'hb-viz-head' });
      head.appendChild(el('h3', {}, 'Why point RMSE alone is not enough: Clarke Error Grid'));
      const presets = el('div', { class: 'hb-btns' });
      [
        ['Zone A (hypo)', 58, 64],
        ['Zone B', 140, 185],
        ['Zone C', 120, 250],
        ['Zone D (missed hypo)', 55, 115],
        ['Zone E (opposite extreme)', 60, 210],
      ].forEach(([label, rv, pv]) => {
        const b = el('button', { type: 'button' }, label);
        b.addEventListener('click', () => { this.ref = rv; this.pred = pv; this.render(); });
        presets.appendChild(b);
      });
      head.appendChild(presets);
      r.appendChild(head);

      const layout = el('div', { class: 'hb-clarke-grid' });
      this.cv = el('canvas', { class: 'hb-clarke-cv', role: 'img', 'aria-label': 'Interactive Clarke Error Grid; click or drag to move the forecast-reference pair' });
      layout.appendChild(this.cv);

      const info = el('div', { class: 'hb-clarke-info' });
      this.badge = el('div', { class: 'hb-zone-badge' });
      this.coords = el('p', { class: 'hb-status' });
      this.desc = el('p', { class: 'hb-viz-note' });
      this.sameErr = el('p', { class: 'hb-viz-note' });
      info.append(this.badge, this.coords, this.desc, this.sameErr);
      layout.appendChild(info);
      r.appendChild(layout);

      const updateFromPointer = (e) => {
        if (!this.bounds) return;
        const rect = this.cv.getBoundingClientRect();
        const dpr = this.cv.width / rect.width;
        const px = (e.clientX - rect.left) * dpr;
        const py = (e.clientY - rect.top) * dpr;
        const { A } = this.bounds;
        const rv = Math.round(Math.max(10, Math.min(395, ((px - A.l) / (A.r - A.l)) * 400)));
        const pv = Math.round(Math.max(10, Math.min(395, ((A.b - py) / (A.b - A.t)) * 400)));
        this.ref = rv;
        this.pred = pv;
        this.render();
      };

      this.cv.addEventListener('pointerdown', (e) => {
        this.dragging = true;
        this.cv.setPointerCapture?.(e.pointerId);
        updateFromPointer(e);
      });
      this.cv.addEventListener('pointermove', (e) => {
        if (this.dragging) updateFromPointer(e);
      });
      window.addEventListener('pointerup', () => { this.dragging = false; });
      new ResizeObserver(() => this.render()).observe(this.cv);
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => this.render());
    }

    render() {
      const C = themeColors(this.root);
      const zone = clarkeZone(this.ref, this.pred);
      const info = ZONE_INFO[zone];
      const err = this.pred - this.ref;
      const absErr = Math.abs(err);

      const zoneColor = zone === 'A' ? C.s2 : zone === 'B' ? C.s3 : zone === 'C' ? C.s1 : C.hypo;
      this.badge.textContent = info.title;
      this.badge.style.borderColor = zoneColor;
      this.badge.style.color = zoneColor;

      this.coords.innerHTML =
        `Reference: <b>${this.ref} mg/dL</b> · Forecast: <b>${this.pred} mg/dL</b> · ` +
        `Error: <b>${err >= 0 ? '+' : ''}${err} mg/dL</b> (|err| = ${absErr} mg/dL)`;
      this.desc.textContent = info.desc;

      // Show why identical absolute error behaves differently at 220 mg/dL
      const altRef = this.ref < 140 ? 220 : 60;
      const altPred = Math.max(10, Math.min(395, altRef + err));
      const altZone = clarkeZone(altRef, altPred);
      this.sameErr.textContent =
        `Click or drag on the grid: the exact same ${err >= 0 ? '+' : ''}${err} mg/dL error at reference ${altRef} mg/dL (forecast ${altPred} mg/dL) lands in Zone ${altZone[0]}.`;

      // Draw grid
      const cv = this.cv, x = cv.getContext('2d'), dpr = fitCanvas(cv);
      const padL = 42 * dpr, padR = 14 * dpr, padT = 14 * dpr, padB = 34 * dpr;
      const side = Math.min(cv.width - padL - padR, cv.height - padT - padB);
      const A = { l: padL, r: padL + side, t: padT, b: padT + side };
      this.bounds = { A };
      const X = (v) => A.l + (v / 400) * (A.r - A.l);
      const Y = (v) => A.b - (v / 400) * (A.b - A.t);

      x.clearRect(0, 0, cv.width, cv.height);

      // Subtle shading for Zone A (safe corridor)
      x.save();
      x.fillStyle = C.s2;
      x.globalAlpha = 0.09;
      x.beginPath();
      x.moveTo(X(0), Y(70));
      x.lineTo(X(175 / 3), Y(70));
      x.lineTo(X(333.333), Y(400));
      x.lineTo(X(400), Y(400));
      x.lineTo(X(400), Y(320));
      x.lineTo(X(70), Y(56));
      x.lineTo(X(70), Y(0));
      x.lineTo(X(0), Y(0));
      x.closePath();
      x.fill();
      x.restore();

      // Grid ticks
      x.strokeStyle = C.grid;
      x.lineWidth = 1;
      x.font = `${10 * dpr}px Inter, system-ui, sans-serif`;
      x.fillStyle = C.muted;
      for (const v of [0, 70, 180, 240, 300, 400]) {
        const px = Math.round(X(v)) + 0.5;
        const py = Math.round(Y(v)) + 0.5;
        x.beginPath(); x.moveTo(px, A.t); x.lineTo(px, A.b); x.stroke();
        x.beginPath(); x.moveTo(A.l, py); x.lineTo(A.r, py); x.stroke();
        x.textAlign = 'center'; x.textBaseline = 'top';
        x.fillText(String(v), px, A.b + 5 * dpr);
        x.textAlign = 'right'; x.textBaseline = 'middle';
        x.fillText(String(v), A.l - 6 * dpr, py);
      }

      // Axis labels
      x.fillStyle = C.soft;
      x.font = `600 ${11 * dpr}px Inter, system-ui, sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'top';
      x.fillText('Reference glucose (mg/dL)', (A.l + A.r) / 2, A.b + 19 * dpr);

      // Diagonal identity
      x.save();
      x.setLineDash([4 * dpr, 4 * dpr]);
      x.strokeStyle = C.muted;
      x.lineWidth = 1.2 * dpr;
      x.beginPath(); x.moveTo(X(0), Y(0)); x.lineTo(X(400), Y(400)); x.stroke();
      x.restore();

      // Exact Clarke zone boundary segments (matching visualizations.py)
      const segs = [
        [0, 70, 175 / 3, 70],
        [175 / 3, 70, 333.333, 400],
        [70, 84, 70, 400],
        [0, 180, 70, 180],
        [70, 180, 290, 400],
        [70, 0, 70, 56],
        [70, 56, 400, 320],
        [180, 0, 180, 70],
        [180, 70, 400, 70],
        [240, 70, 240, 180],
        [240, 180, 400, 180],
        [130, 0, 180, 70],
      ];
      x.strokeStyle = C.ink;
      x.lineWidth = 1.4 * dpr;
      x.globalAlpha = 0.72;
      for (const [x1, y1, x2, y2] of segs) {
        x.beginPath();
        x.moveTo(X(x1), Y(y1));
        x.lineTo(X(x2), Y(y2));
        x.stroke();
      }
      x.globalAlpha = 1;

      // Border
      x.strokeRect(A.l, A.t, A.r - A.l, A.b - A.t);

      // Zone labels
      x.font = `700 ${12 * dpr}px "Space Grotesk", Inter, sans-serif`;
      x.fillStyle = C.soft;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      [
        ['A', 35, 28],
        ['A', 220, 220],
        ['B', 355, 255],
        ['B', 275, 365],
        ['C', 155, 365],
        ['C', 162, 22],
        ['D', 35, 125],
        ['D', 355, 125],
        ['E', 35, 365],
        ['E', 355, 28],
      ].forEach(([lbl, gx, gy]) => x.fillText(lbl, X(gx), Y(gy)));

      // Interactive point
      const px = X(this.ref), py = Y(this.pred);
      x.beginPath();
      x.arc(px, py, 7 * dpr, 0, Math.PI * 2);
      x.fillStyle = zoneColor;
      x.fill();
      x.lineWidth = 2.5 * dpr;
      x.strokeStyle = C.surface;
      x.stroke();
    }
  }

  function init() {
    document.querySelectorAll('.hbml-scale-viz').forEach((r) => {
      if (!r.dataset.ready) { r.dataset.ready = '1'; new ScaleViz(r); }
    });
    document.querySelectorAll('.hbml-clarke-viz').forEach((r) => {
      if (!r.dataset.ready) { r.dataset.ready = '1'; new ClarkeViz(r); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
