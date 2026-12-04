/* Interactive method visualizations for Anytime-Valid Prediction Intervals:
 *  1) <div class="uq-unimodal-viz"></div> -- Unimodal VP multiplier & LP over-scale betting constants c_U(M)
 *  2) <div class="uq-box-viz"></div>      -- Live 2D e-process parameter-box certification & covariate index
 */
(() => {
  'use strict';

  // Exact audited c_U(M) constants from UQProject (K = 9, 0.01 safety margin)
  const CU_TABLE = [
    { M: 0.25, cU: 0.036 },
    { M: 1.0,  cU: 0.156 },
    { M: 3.0,  cU: 0.411 },
    { M: 4.5,  cU: 0.561 },
    { M: 6.0,  cU: 0.670 },
    { M: 10.0, cU: 0.807 },
    { M: 15.0, cU: 0.873 },
    { M: 20.0, cU: 0.905 },
    { M: 30.0, cU: 0.935 },
    { M: 50.0, cU: 0.958 },
  ];
  const K_MOMENT = 9;
  const DELTA = 0.02;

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
      c1: v('--uq-c1') || '#2a78d6',
      c2: v('--uq-c2') || '#eb6834',
      c3: v('--uq-c3') || '#1baf7a',
      ink: v('--uq-ink') || '#15192B',
      soft: v('--uq-soft') || '#4A5064',
      muted: v('--uq-muted') || '#6B7084',
      grid: v('--uq-grid') || '#E6E2D8',
      dot: v('--uq-dot') || 'rgba(21, 25, 43, 0.35)',
      surface: v('--uq-surface') || '#FFFFFF',
      accent: v('--accent') || '#3E41C2',
    };
  }

  // Inverse standard normal CDF (Acklam rational approximation)
  function normInv(p) {
    const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239];
    const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
    const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
    const plow = 0.02425, phigh = 1 - plow;
    let q, r;
    if (p < plow) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p > phigh) {
      q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    q = p - 0.5;
    r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }

  /* =========================================================================
   * 1. Unimodal Multiplier & LP Over-Scale Betting Constants Explorer
   * ========================================================================= */
  class UnimodalViz {
    constructor(root) {
      this.root = root;
      this.alpha = 0.10;
      this.mIdx = 5; // M = 10.0
      this.build();
      this.render();
    }

    build() {
      const r = this.root;
      r.innerHTML = '';
      r.classList.add('uq-panel');

      const head = el('div', { class: 'uq-panel-head' });
      head.appendChild(el('h3', {}, 'Why unimodality matters: interval multipliers and betting constants'));
      r.appendChild(head);

      const ctl = el('div', { class: 'uq-viz-controls' });

      const fAlpha = el('div', { class: 'uq-viz-ctl' });
      this.alphaLbl = el('label', {});
      this.alphaInput = el('input', { type: 'range', min: '0.04', max: '0.20', step: '0.01', value: String(this.alpha) });
      this.alphaInput.addEventListener('input', () => {
        this.alpha = parseFloat(this.alphaInput.value);
        this.render();
      });
      fAlpha.append(this.alphaLbl, this.alphaInput);

      const fM = el('div', { class: 'uq-viz-ctl' });
      this.mLbl = el('label', {});
      this.mInput = el('input', { type: 'range', min: '0', max: String(CU_TABLE.length - 1), step: '1', value: String(this.mIdx) });
      this.mInput.addEventListener('input', () => {
        this.mIdx = parseInt(this.mInput.value, 10);
        this.render();
      });
      fM.append(this.mLbl, this.mInput);

      ctl.append(fAlpha, fM);
      r.appendChild(ctl);

      this.readout = el('p', { class: 'uq-note' });
      r.appendChild(this.readout);

      const grid = el('div', { class: 'uq-viz-grid' });
      const p1 = el('div', {});
      p1.appendChild(el('div', { class: 'uq-viz-subhead' }, 'Interval multiplier q(α′) across distribution classes'));
      this.cvQ = el('canvas', { class: 'uq-viz-cv', role: 'img', 'aria-label': 'Interval multiplier q vs miss budget alpha for Gaussian, Unimodal Vysochanskij-Petunin, and fourth-moment classes' });
      p1.appendChild(this.cvQ);

      const p2 = el('div', {});
      p2.appendChild(el('div', { class: 'uq-viz-subhead' }, 'Over-scale constant cᵤ(M) vs moments-only bound 1 − K/(4M)'));
      this.cvC = el('canvas', { class: 'uq-viz-cv', role: 'img', 'aria-label': 'Over-scale constant c_U(M) from unimodal linear program versus moments-only bound' });
      p2.appendChild(this.cvC);

      grid.append(p1, p2);
      r.appendChild(grid);

      this.note = el('p', { class: 'uq-note' });
      r.appendChild(this.note);

      for (const cv of [this.cvQ, this.cvC]) {
        new ResizeObserver(() => this.render()).observe(cv);
      }
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => this.render());
    }

    render() {
      const C = themeColors(this.root);
      const aPrime = 1 - (1 - this.alpha) / (1 - DELTA);
      const qVP = Math.sqrt(4 / (9 * aPrime));
      const qGauss = normInv(1 - aPrime / 2);
      const qMom = Math.pow(K_MOMENT / aPrime, 0.25);

      const { M, cU } = CU_TABLE[this.mIdx];
      const momBound = 1 - K_MOMENT / (4 * M);

      this.alphaLbl.innerHTML = `<span>Target miss budget α (δ = 0.02 ⇒ α′ = ${aPrime.toFixed(4)})</span><b>${(this.alpha * 100).toFixed(0)}%</b>`;
      this.mLbl.innerHTML = `<span>Truncation threshold M</span><b>${M}</b>`;

      this.readout.innerHTML =
        `Multipliers at α′ = ${aPrime.toFixed(4)}: ` +
        `<span style="color:${C.c1};font-weight:700">Gaussian ${qGauss.toFixed(2)}</span> · ` +
        `<span style="color:${C.c3};font-weight:700">Unimodal VP ${qVP.toFixed(2)}</span> (${(qVP / qGauss).toFixed(2)}× Gaussian) · ` +
        `<span style="color:${C.c2};font-weight:700">4th-moment only ${qMom.toFixed(2)}</span>. ` +
        `At M = ${M}, unimodal <b>cᵤ(M) = ${cU.toFixed(3)}</b> vs moments-only <b>${momBound.toFixed(3)}</b>.`;

      this.drawMultipliers(C, aPrime, qVP, qGauss, qMom);
      this.drawConstants(C, M, cU, momBound);

      this.note.textContent = momBound <= 0
        ? `At M = ${M}, moment bounds alone give 1 − K/(4M) ≤ 0, leaving zero over-scale betting power; unimodality keeps cᵤ(M) = ${cU.toFixed(3)} > 0.`
        : `At M = ${M}, a candidate overstating σ by factor 1/ρ earns over-scale evidence whenever ρ² < cᵤ(M) = ${cU.toFixed(3)} (i.e. overstatement > ${(1 / Math.sqrt(cU)).toFixed(2)}×).`;
    }

    drawMultipliers(C, aPrime, qVP, qGauss, qMom) {
      const cv = this.cvQ, x = cv.getContext('2d'), dpr = fitCanvas(cv);
      const A = { l: 38 * dpr, r: cv.width - 12 * dpr, t: 16 * dpr, b: cv.height - 26 * dpr };
      const X = (a) => A.l + ((a - 0.03) / 0.18) * (A.r - A.l);
      const ymax = 5.0;
      const Y = (q) => A.b - (Math.min(ymax, q) / ymax) * (A.b - A.t);
      x.clearRect(0, 0, cv.width, cv.height);

      x.font = `${10.5 * dpr}px Inter, system-ui, sans-serif`;
      x.strokeStyle = C.grid;
      x.lineWidth = 1;
      x.fillStyle = C.muted;
      x.textAlign = 'right';
      x.textBaseline = 'middle';
      for (const q of [1, 2, 3, 4, 5]) {
        const yy = Math.round(Y(q)) + 0.5;
        x.beginPath(); x.moveTo(A.l, yy); x.lineTo(A.r, yy); x.stroke();
        x.fillText(String(q), A.l - 5 * dpr, yy);
      }

      const plotCurve = (fn, color, dash = []) => {
        x.save();
        x.strokeStyle = color;
        x.lineWidth = 2.2 * dpr;
        if (dash.length) x.setLineDash(dash.map((d) => d * dpr));
        x.beginPath();
        for (let i = 0; i <= 60; i++) {
          const a = 0.035 + (i / 60) * 0.175;
          const ap = 1 - (1 - a) / (1 - DELTA);
          const px = X(a), py = Y(fn(ap));
          i === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
        }
        x.stroke();
        x.restore();
      };

      plotCurve((ap) => Math.pow(K_MOMENT / ap, 0.25), C.c2, [4, 3]);
      plotCurve((ap) => Math.sqrt(4 / (9 * ap)), C.c3);
      plotCurve((ap) => normInv(1 - ap / 2), C.c1, [2, 2]);

      // Vertical marker at current alpha
      const ax = X(this.alpha);
      x.save();
      x.strokeStyle = C.soft;
      x.lineWidth = 1.2 * dpr;
      x.setLineDash([3 * dpr, 3 * dpr]);
      x.beginPath(); x.moveTo(ax, A.t); x.lineTo(ax, A.b); x.stroke();
      x.restore();

      for (const [val, col] of [[qGauss, C.c1], [qVP, C.c3], [qMom, C.c2]]) {
        x.beginPath();
        x.arc(ax, Y(val), 4.5 * dpr, 0, Math.PI * 2);
        x.fillStyle = col;
        x.fill();
        x.lineWidth = 2 * dpr;
        x.strokeStyle = C.surface;
        x.stroke();
      }

      x.fillStyle = C.muted;
      x.textAlign = 'center';
      x.textBaseline = 'top';
      for (const a of [0.05, 0.10, 0.15, 0.20]) {
        x.fillText(`${Math.round(a * 100)}%`, X(a), A.b + 6 * dpr);
      }
    }

    drawConstants(C, selM, selCU, selMom) {
      const cv = this.cvC, x = cv.getContext('2d'), dpr = fitCanvas(cv);
      const A = { l: 40 * dpr, r: cv.width - 12 * dpr, t: 16 * dpr, b: cv.height - 26 * dpr };
      const X = (i) => A.l + (i / (CU_TABLE.length - 1)) * (A.r - A.l);
      const Y = (v) => A.b - ((Math.max(-0.5, Math.min(1.05, v)) + 0.5) / 1.55) * (A.b - A.t);
      x.clearRect(0, 0, cv.width, cv.height);

      x.font = `${10.5 * dpr}px Inter, system-ui, sans-serif`;
      x.strokeStyle = C.grid;
      x.lineWidth = 1;
      x.fillStyle = C.muted;
      x.textAlign = 'right';
      x.textBaseline = 'middle';
      for (const v of [-0.5, 0, 0.5, 1.0]) {
        const yy = Math.round(Y(v)) + 0.5;
        x.beginPath(); x.moveTo(A.l, yy); x.lineTo(A.r, yy); x.stroke();
        x.fillText(v.toFixed(1), A.l - 5 * dpr, yy);
      }

      // Zero line emphasis
      const zy = Math.round(Y(0)) + 0.5;
      x.strokeStyle = C.soft;
      x.beginPath(); x.moveTo(A.l, zy); x.lineTo(A.r, zy); x.stroke();

      // Moments-only curve 1 - 9/(4M)
      x.save();
      x.strokeStyle = C.c2;
      x.lineWidth = 2 * dpr;
      x.setLineDash([4 * dpr, 3 * dpr]);
      x.beginPath();
      CU_TABLE.forEach((row, i) => {
        const mb = Math.max(-0.5, 1 - K_MOMENT / (4 * row.M));
        const px = X(i), py = Y(mb);
        i === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
      });
      x.stroke();
      x.restore();

      // Unimodal LP constant c_U(M)
      x.strokeStyle = C.c3;
      x.lineWidth = 2.4 * dpr;
      x.beginPath();
      CU_TABLE.forEach((row, i) => {
        const px = X(i), py = Y(row.cU);
        i === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
      });
      x.stroke();

      // Points & highlight selected M
      const sx = X(this.mIdx);
      x.save();
      x.strokeStyle = C.soft;
      x.setLineDash([3 * dpr, 3 * dpr]);
      x.beginPath(); x.moveTo(sx, A.t); x.lineTo(sx, A.b); x.stroke();
      x.restore();

      CU_TABLE.forEach((row, i) => {
        const active = i === this.mIdx;
        x.beginPath();
        x.arc(X(i), Y(row.cU), (active ? 5.5 : 3) * dpr, 0, Math.PI * 2);
        x.fillStyle = C.c3;
        x.fill();
        if (active) {
          x.lineWidth = 2 * dpr;
          x.strokeStyle = C.surface;
          x.stroke();
        }
      });

      if (selMom >= -0.5) {
        x.beginPath();
        x.arc(sx, Y(selMom), 4.5 * dpr, 0, Math.PI * 2);
        x.fillStyle = C.c2;
        x.fill();
        x.lineWidth = 2 * dpr;
        x.strokeStyle = C.surface;
        x.stroke();
      }

      x.fillStyle = C.muted;
      x.textAlign = 'center';
      x.textBaseline = 'top';
      CU_TABLE.forEach((row, i) => {
        if (i % 2 === 0 || i === CU_TABLE.length - 1) {
          x.fillText(`M=${row.M}`, X(i), A.b + 6 * dpr);
        }
      });
    }
  }

  /* =========================================================================
   * 2. Live 2D E-Process Parameter-Box Certification Visualizer
   * ========================================================================= */
  function rng(seed) {
    let a = seed >>> 0;
    const u = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    u.normal = () => {
      const x = Math.max(u(), 1e-12), y = u();
      return Math.sqrt(-2 * Math.log(x)) * Math.cos(2 * Math.PI * y);
    };
    return u;
  }

  class BoxCertViz {
    constructor(root) {
      this.root = root;
      this.seed = 42;
      this.useCov = false;
      this.playing = false;
      this.T = 300;
      this.omega = 0.05;
      this.trueAlpha = 0.10;
      this.trueBeta = 0.84;
      this.qVP = Math.sqrt(4 / (9 * (1 - 0.90 / 0.98))); // alpha=0.10, delta=0.02
      this.build();
      this.reset();
    }

    build() {
      const r = this.root;
      r.innerHTML = '';
      r.classList.add('uq-panel');

      const head = el('div', { class: 'uq-panel-head' });
      head.appendChild(el('h3', {}, 'Inside the algorithm: parameter-box certification via e-processes'));
      const btns = el('div', { class: 'uq-chips' });
      this.playBtn = el('button', { type: 'button', 'aria-pressed': 'false' }, '▶ Play');
      this.playBtn.addEventListener('click', () => (this.playing ? this.pause() : this.play()));
      const stepBtn = el('button', { type: 'button' }, '+10 steps');
      stepBtn.addEventListener('click', () => { this.pause(); for (let i = 0; i < 10; i++) this.step(); this.render(); });
      this.covBtn = el('button', { type: 'button', 'aria-pressed': String(this.useCov) }, 'Predictable variance covariate: Off');
      this.covBtn.addEventListener('click', () => {
        this.useCov = !this.useCov;
        this.covBtn.setAttribute('aria-pressed', String(this.useCov));
        this.covBtn.textContent = `Predictable variance covariate: ${this.useCov ? 'On' : 'Off'}`;
        this.reset();
      });
      const rstBtn = el('button', { type: 'button' }, 'New stream');
      rstBtn.addEventListener('click', () => { this.seed = Math.floor(Math.random() * 1e9); this.reset(); });
      btns.append(this.playBtn, stepBtn, this.covBtn, rstBtn);
      head.appendChild(btns);
      r.appendChild(head);

      this.status = el('p', { class: 'uq-note' });
      r.appendChild(this.status);

      const grid = el('div', { class: 'uq-viz-grid' });
      const p1 = el('div', {});
      p1.appendChild(el('div', { class: 'uq-viz-subhead' }, 'Parameter boxes in (α, β): active (indigo) vs pruned (faded)'));
      this.cvBox = el('canvas', { class: 'uq-viz-cv', role: 'img', 'aria-label': 'Parameter boxes in alpha-beta space showing certified survival vs elimination' });
      p1.appendChild(this.cvBox);

      const p2 = el('div', {});
      p2.appendChild(el('div', { class: 'uq-viz-subhead' }, 'Certified interval ± q·σ̂_hi around observations'));
      this.cvPath = el('canvas', { class: 'uq-viz-cv', role: 'img', 'aria-label': 'Observations and anytime-valid prediction band over time' });
      p2.appendChild(this.cvPath);

      grid.append(p1, p2);
      r.appendChild(grid);

      this.note = el('p', { class: 'uq-note' },
        'Each box tracks a worst-case lower bound on its e-process wealth using truncated second-moment bets (cᵤ = 0.807 at M = 10). Once certified wealth crosses 1/δ = 50, the box is discarded; the star marks the true parameters.');
      r.appendChild(this.note);

      for (const cv of [this.cvBox, this.cvPath]) {
        new ResizeObserver(() => this.render()).observe(cv);
      }
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => this.render());
    }

    reset() {
      this.pause();
      const rand = rng(this.seed);
      // Generate T steps of GARCH(1,1) with optional predictable covariate pulse v_t
      this.y = new Float64Array(this.T + 1);
      this.v = new Float64Array(this.T + 1);
      this.sigTrue = new Float64Array(this.T + 1);
      let s2 = this.omega / (1 - this.trueAlpha - this.trueBeta);
      let prevE2 = s2;
      for (let t = 1; t <= this.T; t++) {
        const pulse = (t >= 110 && t <= 125) || (t >= 220 && t <= 232) ? 2.4 : 1.0;
        this.v[t] = pulse;
        s2 = this.omega + this.trueAlpha * (prevE2 / (t > 1 ? this.v[t - 1] : 1)) + this.trueBeta * s2;
        // The true data experiences the pulse; toggle useCov controls whether the method knows v[t].
        const sig = Math.sqrt(s2 * pulse);
        this.sigTrue[t] = sig;
        const z = rand.normal();
        this.y[t] = sig * z;
        prevE2 = this.y[t] * this.y[t];
      }

      // Initialize 12 x 12 box grid over alpha in [0.02, 0.22], beta in [0.64, 0.92]
      this.boxes = [];
      const na = 12, nb = 12;
      const a0 = 0.02, a1 = 0.22, b0 = 0.64, b1 = 0.92;
      const da = (a1 - a0) / na, db = (b1 - b0) / nb;
      for (let i = 0; i < na; i++) {
        for (let j = 0; j < nb; j++) {
          const al = a0 + i * da, ah = al + da;
          const bl = b0 + j * db, bh = bl + db;
          if (al + bl >= 0.99) continue;
          const bhCap = Math.min(bh, 0.985 - al);
          if (bhCap <= bl) continue;
          this.boxes.push({
            al, ah, bl, bh: bhCap,
            s2lo: 1.0, s2hi: 1.0,
            logW: 0,
            alive: true,
            prunedAt: null,
          });
        }
      }

      this.t = 0;
      this.ewma = 1.0;
      this.sigHi = new Float64Array(this.T + 1);
      // Warm-step first 30 observations gently
      for (let k = 0; k < 25; k++) this.step();
      this.render();
    }

    step() {
      if (this.t >= this.T) { this.pause(); return; }
      this.t++;
      const t = this.t;
      const vt = this.useCov ? this.v[t] : 1.0;
      const prevV = this.useCov && t > 1 ? this.v[t - 1] : 1.0;
      const e2prev = t > 1 ? (this.y[t - 1] * this.y[t - 1]) / prevV : 1.0;
      const e2curr = (this.y[t] * this.y[t]) / vt;

      // Update each box's variance recursion bounds before observing y[t]
      let maxSigHi = 0;
      for (const b of this.boxes) {
        b.s2lo = this.omega + b.al * e2prev + b.bl * b.s2lo;
        b.s2hi = this.omega + b.ah * e2prev + Math.min(b.bh, 0.985 - b.ah) * b.s2hi;
        if (b.alive) {
          const sHi = Math.sqrt(b.s2hi * vt);
          if (sHi > maxSigHi) maxSigHi = sHi;
        }
      }
      this.sigHi[t] = maxSigHi > 0 ? maxSigHi : Math.sqrt(this.ewma * vt);

      // Predictable EWMA reference for choosing bet direction/size (independent of candidate box)
      const M = 10.0, cU = 0.807, thr = Math.log(1 / DELTA);
      const sHat = Math.sqrt(this.ewma);

      for (const b of this.boxes) {
        if (!b.alive) continue;
        const sLo = Math.sqrt(b.s2lo);
        const sHi = Math.sqrt(b.s2hi);
        const z2Lo = Math.min(e2curr / b.s2hi, M); // smallest z^2 on box
        const z2Hi = Math.min(e2curr / b.s2lo, M); // largest z^2 on box
        const rhoMid = sHat / Math.sqrt(sLo * sHi);
        if (Math.abs(Math.log(rhoMid)) > 0.08) {
          if (rhoMid > 1) {
            // Candidate understates scale -> under-scale bet g^uparrow
            const lam = Math.min(0.45, 0.25 * (rhoMid - 1));
            const gMin = Math.max(1e-4, 1 + lam * (z2Lo - 1));
            b.logW += Math.log(gMin);
          } else {
            // Candidate overstates scale -> over-scale bet g^downarrow
            const lamP = Math.min(0.45 / (M - cU), 0.35 * (1 - rhoMid) / (M - cU));
            const gMin = Math.max(1e-4, 1 + lamP * (cU - z2Hi));
            b.logW += Math.log(gMin);
          }
          if (b.logW >= thr) {
            b.alive = false;
            b.prunedAt = t;
          }
        }
      }

      this.ewma = 0.90 * this.ewma + 0.10 * e2curr;
    }

    play() {
      if (this.playing) return;
      if (this.t >= this.T) this.reset();
      this.playing = true;
      this.playBtn.textContent = '❚❚ Pause';
      this.playBtn.setAttribute('aria-pressed', 'true');
      const tick = () => {
        if (!this.playing) return;
        for (let i = 0; i < 3; i++) this.step();
        this.render();
        if (this.t >= this.T) this.pause();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    pause() {
      this.playing = false;
      this.playBtn.textContent = '▶ Play';
      this.playBtn.setAttribute('aria-pressed', 'false');
    }

    render() {
      const C = themeColors(this.root);
      const aliveCount = this.boxes.filter((b) => b.alive).length;
      this.status.innerHTML =
        `<b>Step t = ${this.t} / ${this.T}</b> · Surviving boxes: <b>${aliveCount} / ${this.boxes.length}</b> · ` +
        `Upper scale envelope σ̂<sub>hi</sub>: <b>${(this.sigHi[this.t] || 0).toFixed(2)}</b> · ` +
        `Band half-width (q = ${this.qVP.toFixed(2)}): <b>±${((this.sigHi[this.t] || 0) * this.qVP).toFixed(2)}</b>`;
      this.drawBoxes(C);
      this.drawPath(C);
    }

    drawBoxes(C) {
      const cv = this.cvBox, x = cv.getContext('2d'), dpr = fitCanvas(cv);
      const A = { l: 42 * dpr, r: cv.width - 14 * dpr, t: 14 * dpr, b: cv.height - 28 * dpr };
      const X = (a) => A.l + ((a - 0.02) / 0.20) * (A.r - A.l);
      const Y = (b) => A.b - ((b - 0.64) / 0.28) * (A.b - A.t);
      x.clearRect(0, 0, cv.width, cv.height);

      // Stability triangle boundary alpha + beta = 0.99
      x.save();
      x.strokeStyle = C.grid;
      x.lineWidth = 1.5 * dpr;
      x.setLineDash([4 * dpr, 4 * dpr]);
      x.beginPath();
      x.moveTo(X(0.07), Y(0.92));
      x.lineTo(X(0.22), Y(0.77));
      x.stroke();
      x.restore();

      for (const b of this.boxes) {
        const x0 = X(b.al), x1 = X(b.ah), y0 = Y(b.bh), y1 = Y(b.bl);
        if (b.alive) {
          x.fillStyle = C.accent;
          x.globalAlpha = 0.24;
          x.fillRect(x0 + 0.5, y0 + 0.5, Math.max(1, x1 - x0 - 1), Math.max(1, y1 - y0 - 1));
          x.globalAlpha = 0.65;
          x.strokeStyle = C.accent;
          x.lineWidth = 1;
          x.strokeRect(x0 + 0.5, y0 + 0.5, Math.max(1, x1 - x0 - 1), Math.max(1, y1 - y0 - 1));
        } else {
          x.fillStyle = C.grid;
          x.globalAlpha = 0.35;
          x.fillRect(x0 + 0.5, y0 + 0.5, Math.max(1, x1 - x0 - 1), Math.max(1, y1 - y0 - 1));
        }
      }
      x.globalAlpha = 1;

      // True parameter marker
      const tx = X(this.trueAlpha), ty = Y(this.trueBeta);
      x.beginPath();
      x.arc(tx, ty, 5 * dpr, 0, Math.PI * 2);
      x.fillStyle = C.c2;
      x.fill();
      x.lineWidth = 2 * dpr;
      x.strokeStyle = C.surface;
      x.stroke();

      // Axes
      x.font = `${10.5 * dpr}px Inter, system-ui, sans-serif`;
      x.fillStyle = C.muted;
      x.textAlign = 'center';
      x.textBaseline = 'top';
      for (const a of [0.02, 0.08, 0.14, 0.20]) x.fillText(a.toFixed(2), X(a), A.b + 5 * dpr);
      x.fillStyle = C.soft;
      x.fillText('α (ARCH)', (A.l + A.r) / 2, A.b + 17 * dpr);

      x.fillStyle = C.muted;
      x.textAlign = 'right';
      x.textBaseline = 'middle';
      for (const b of [0.65, 0.75, 0.85, 0.92]) x.fillText(b.toFixed(2), A.l - 5 * dpr, Y(b));
    }

    drawPath(C) {
      const cv = this.cvPath, x = cv.getContext('2d'), dpr = fitCanvas(cv);
      const A = { l: 34 * dpr, r: cv.width - 10 * dpr, t: 14 * dpr, b: cv.height - 26 * dpr };
      let ymax = 6;
      for (let t = 1; t <= this.t; t++) {
        ymax = Math.max(ymax, Math.min(14, Math.abs(this.y[t]) * 1.1), Math.min(14, this.sigHi[t] * this.qVP * 1.05));
      }
      const X = (t) => A.l + ((t - 1) / (this.T - 1)) * (A.r - A.l);
      const Y = (v) => (A.t + A.b) / 2 - (Math.max(-ymax, Math.min(ymax, v)) / ymax) * ((A.b - A.t) / 2);
      x.clearRect(0, 0, cv.width, cv.height);

      // Highlight covariate shock windows
      x.fillStyle = C.c2;
      x.globalAlpha = 0.08;
      for (const [s0, s1] of [[110, 125], [220, 232]]) {
        x.fillRect(X(s0), A.t, X(s1) - X(s0), A.b - A.t);
      }
      x.globalAlpha = 1;

      // Grid
      x.font = `${10.5 * dpr}px Inter, system-ui, sans-serif`;
      x.strokeStyle = C.grid;
      x.lineWidth = 1;
      x.fillStyle = C.muted;
      x.textAlign = 'right';
      x.textBaseline = 'middle';
      for (const v of [-5, 0, 5]) {
        if (Math.abs(v) >= ymax) continue;
        const yy = Math.round(Y(v)) + 0.5;
        x.beginPath(); x.moveTo(A.l, yy); x.lineTo(A.r, yy); x.stroke();
        x.fillText(String(v), A.l - 5 * dpr, yy);
      }

      if (this.t > 1) {
        // Shaded interval band
        x.save();
        x.fillStyle = C.c3;
        x.globalAlpha = 0.14;
        x.beginPath();
        for (let t = 1; t <= this.t; t++) {
          const px = X(t), py = Y(this.sigHi[t] * this.qVP);
          t === 1 ? x.moveTo(px, py) : x.lineTo(px, py);
        }
        for (let t = this.t; t >= 1; t--) {
          x.lineTo(X(t), Y(-this.sigHi[t] * this.qVP));
        }
        x.closePath();
        x.fill();
        x.restore();

        // Band edges
        x.strokeStyle = C.c3;
        x.lineWidth = 1.6 * dpr;
        for (const sgn of [1, -1]) {
          x.beginPath();
          for (let t = 1; t <= this.t; t++) {
            const px = X(t), py = Y(sgn * this.sigHi[t] * this.qVP);
            t === 1 ? x.moveTo(px, py) : x.lineTo(px, py);
          }
          x.stroke();
        }

        // Observations
        x.fillStyle = C.ink;
        const r = 1.8 * dpr;
        for (let t = 1; t <= this.t; t++) {
          x.fillRect(X(t) - r / 2, Y(this.y[t]) - r / 2, r, r);
        }
      }

      x.fillStyle = C.muted;
      x.textAlign = 'center';
      x.textBaseline = 'top';
      for (const t of [1, 100, 200, 300]) {
        x.textAlign = t === 300 ? 'right' : t === 1 ? 'left' : 'center';
        x.fillText(String(t), X(t), A.b + 5 * dpr);
      }
    }
  }

  function init() {
    document.querySelectorAll('.uq-unimodal-viz').forEach((r) => {
      if (!r.dataset.ready) { r.dataset.ready = '1'; new UnimodalViz(r); }
    });
    document.querySelectorAll('.uq-box-viz').forEach((r) => {
      if (!r.dataset.ready) { r.dataset.ready = '1'; new BoxCertViz(r); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
