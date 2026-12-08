/* Interactive lab engines for Stats 10, 13, 100C, 101A, 102A, and 102B study guides.
 * Requires study-guide.js loaded first. Each .bench[data-lab="..."] self-mounts on DOMContentLoaded. */
(() => {
  'use strict';

  function fitCanvas(cv) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return dpr;
  }

  function cssCols() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, d) => cs.getPropertyValue(n).trim() || d;
    return {
      ind: v('--ind', '#2B2F7F'),
      org: v('--org', '#9E2B54'),
      ok: v('--ok', '#15805A'),
      bad: v('--bad', '#B83B2A'),
      ink: v('--ink', '#151822'),
      soft: v('--soft', '#43485C'),
      grid: v('--grid', '#E2DED4'),
      panel: v('--panel', '#FFFFFF'),
      track: v('--track', '#EAE7DF'),
    };
  }

  function makeHist(vals, lo, hi, bins) {
    const bw = (hi - lo) / bins;
    const cnt = new Array(bins).fill(0);
    for (const v of vals) {
      const i = Math.max(0, Math.min(bins - 1, Math.floor((v - lo) / bw)));
      cnt[i]++;
    }
    const n = Math.max(1, vals.length);
    return cnt.map((c, i) => [lo + (i + 0.5) * bw, c / (n * bw)]);
  }

  function statCards(items) {
    const box = el('div', { class: 'stats' });
    const out = {};
    items.forEach(([key, label, col]) => {
      const s = el('div', { class: 'stat' });
      s.appendChild(el('div', { class: 'k' }, label));
      const v = el('div', { class: 'v' });
      if (col) v.style.color = col;
      s.appendChild(v);
      box.appendChild(s);
      out[key] = v;
    });
    return { box, out };
  }

  function slider(id, label, min, max, step, val, fmt = (v) => v) {
    const wrap = el('div', {});
    const lbl = el('label', { for: id });
    lbl.appendChild(el('span', {}, label));
    const out = el('output', { id: `${id}v` }, String(fmt(val)));
    lbl.appendChild(out);
    const inp = el('input', { type: 'range', id, min: String(min), max: String(max), step: String(step), value: String(val) });
    wrap.append(lbl, inp);
    return { wrap, inp, out };
  }

  /* 1. Skewness, Outliers, Center & Spread (Stats 10 Mod 1, Stats 13 Mod 2) */
  function mountSkewCenter(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sSkew = slider('skSkew', 'Right-skewness strength', 0, 2.5, 0.1, 0.8, (v) => Number(v).toFixed(1));
    const sOut = slider('skOut', 'Outliers added (at x = 42)', 0, 8, 1, 0, (v) => v);
    const btn = el('button', { type: 'button' }, 'Resample n = 120');
    const btns = el('div', { class: 'btns' }, '');
    btns.appendChild(btn);
    const verdict = el('div', { class: 'verdict' });
    left.append(sSkew.wrap, sOut.wrap, btns, verdict);

    const { box, out } = statCards([
      ['mean', 'Mean (x̄)', 'var(--ind)'],
      ['med', 'Median', 'var(--org)'],
      ['sd', 'SD (s)', 'var(--ind)'],
      ['iqr', 'IQR (Q₃ − Q₁)', 'var(--org)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    const key = el('div', { class: 'key' }, '<span style="color:var(--ind)">Dashed indigo: Mean</span><span style="color:var(--org)">Solid orange: Median</span>');
    right.append(box, fig, key);
    root.append(left, right);

    let baseZ = Array.from({ length: 120 }, () => rn());
    function draw() {
      const sk = parseFloat(sSkew.inp.value);
      const nOut = parseInt(sOut.inp.value, 10);
      sSkew.out.textContent = sk.toFixed(1);
      sOut.out.textContent = String(nOut);
      const vals = baseZ.map((z) => 10 + 3 * z + sk * Math.exp(Math.min(2.2, 0.55 * z)));
      for (let i = 0; i < nOut; i++) vals.push(42 + (i % 3));
      const m = mean(vals), md = median(vals), s = sd(vals);
      const iqr = quantile(vals, 0.75) - quantile(vals, 0.25);
      out.mean.textContent = m.toFixed(2);
      out.med.textContent = md.toFixed(2);
      out.sd.textContent = s.toFixed(2);
      out.iqr.textContent = iqr.toFixed(2);

      const lo = Math.min(0, Math.floor(Math.min(...vals)) - 1);
      const hi = Math.max(30, Math.ceil(Math.max(...vals)) + 1);
      const bars = makeHist(vals, lo, hi, 22);
      const ymax = Math.max(0.05, ...bars.map((b) => b[1])) * 1.15;
      plot(fig, {
        x: [lo, hi], y: [0, ymax],
        xt: [lo, Math.round((lo + hi) / 2), hi],
        yt: [0, +(ymax / 2).toFixed(2), +ymax.toFixed(2)],
        xl: 'Observed value',
        series: [
          { pts: bars, bars: true, c: 'var(--ind)', op: 0.35 },
          { vline: m, c: 'var(--ind)' },
          { vline: md, c: 'var(--org)', solid: true },
        ],
      });
      verdict.textContent = Math.abs(m - md) > 0.8
        ? `Skew & outliers pull the mean (${m.toFixed(2)}) away from the median (${md.toFixed(2)}) and inflate SD (${s.toFixed(2)}) relative to IQR (${iqr.toFixed(2)}).`
        : 'Data are roughly symmetric: mean and median sit close together.';
    }
    btn.addEventListener('click', () => { baseZ = Array.from({ length: 120 }, () => rn()); draw(); });
    sSkew.inp.addEventListener('input', draw);
    sOut.inp.addEventListener('input', draw);
    draw();
  }

  /* 2. OLS Regression & Residuals / Leverage (Stats 10 Mod 2, Stats 101A Mod 1 & Mod 2) */
  function mountOls(root, mode) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const isLev = mode === 'leverage';
    const pts = [];
    for (let i = 0; i < 18; i++) {
      const x = 1 + i * 0.45;
      pts.push([x, 2 + 1.4 * x + rn() * 1.1]);
    }
    let dragPt = isLev ? [11.5, 4.0] : null;
    let showBands = mode === 'ci-pi';

    const btns = el('div', { class: 'btns' });
    if (isLev) {
      const sX = slider('levX', 'Test point x*', 0.5, 13, 0.25, 11.5, (v) => Number(v).toFixed(2));
      const sY = slider('levY', 'Test point y*', -2, 22, 0.25, 4.0, (v) => Number(v).toFixed(2));
      left.append(sX.wrap, sY.wrap);
      const bHigh = el('button', { type: 'button' }, 'High leverage, bad residual');
      const bLine = el('button', { type: 'button' }, 'High leverage, on line');
      bHigh.addEventListener('click', () => { sX.inp.value = '12.0'; sY.inp.value = '2.5'; updateDrag(); });
      bLine.addEventListener('click', () => { sX.inp.value = '12.0'; sY.inp.value = '18.8'; updateDrag(); });
      btns.append(bHigh, bLine);
      sX.inp.addEventListener('input', updateDrag);
      sY.inp.addEventListener('input', updateDrag);
      function updateDrag() {
        dragPt = [parseFloat(sX.inp.value), parseFloat(sY.inp.value)];
        sX.out.textContent = dragPt[0].toFixed(2);
        sY.out.textContent = dragPt[1].toFixed(2);
        draw();
      }
    } else {
      const sNoise = slider('olsNoise', 'Residual noise σ', 0.4, 3.5, 0.1, 1.1, (v) => Number(v).toFixed(1));
      const sN = slider('olsN', 'Sample size n', 10, 60, 2, 24, (v) => v);
      left.append(sNoise.wrap, sN.wrap);
      const bBand = el('button', { type: 'button', class: showBands ? 'active' : '' }, 'Toggle 95% CI vs PI bands');
      const bRes = el('button', { type: 'button' }, 'Resample data');
      bBand.addEventListener('click', () => { showBands = !showBands; bBand.classList.toggle('active', showBands); draw(); });
      bRes.addEventListener('click', () => { regen(); draw(); });
      btns.append(bBand, bRes);
      sNoise.inp.addEventListener('input', () => { regen(); draw(); });
      sN.inp.addEventListener('input', () => { regen(); draw(); });
      function regen() {
        const n = parseInt(sN.inp.value, 10), sig = parseFloat(sNoise.inp.value);
        sN.out.textContent = String(n);
        sNoise.out.textContent = sig.toFixed(1);
        pts.length = 0;
        for (let i = 0; i < n; i++) {
          const x = 1 + (i / (n - 1)) * 8;
          pts.push([x, 2 + 1.4 * x + rn() * sig]);
        }
      }
      regen();
    }
    const verdict = el('div', { class: 'verdict' });
    left.append(btns, verdict);

    const { box, out } = statCards(isLev ? [
      ['b1', 'Slope β̂₁', 'var(--ind)'],
      ['lev', 'Point leverage h*', 'var(--org)'],
      ['cook', 'Cook’s D*', 'var(--bad)'],
      ['r2', 'R²', 'var(--ok)'],
    ] : [
      ['b0', 'Intercept β̂₀', 'var(--ind)'],
      ['b1', 'Slope β̂₁', 'var(--ind)'],
      ['r2', 'R²', 'var(--ok)'],
      ['se', 'Residual SE (s)', 'var(--org)'],
    ]);

    const fig1 = el('div', { class: 'fig short' }, '<svg></svg>');
    const fig2 = el('div', { class: 'fig short', style: 'margin-top:10px' }, '<svg></svg>');
    const key = el('div', { class: 'key' }, isLev
      ? '<span style="color:var(--ind)">Indigo line: OLS with test point</span><span style="color:var(--org)">Orange dot: movable test point (x*, y*)</span>'
      : '<span style="color:var(--ind)">Solid indigo: OLS fit (dark band = 95% CI)</span><span style="color:var(--org)">Light band: 95% Prediction Interval</span>');
    right.append(box, fig1, fig2, key);
    root.append(left, right);

    function draw() {
      const all = dragPt ? [...pts, dragPt] : [...pts];
      const n = all.length;
      const mx = mean(all.map((p) => p[0])), my = mean(all.map((p) => p[1]));
      let sxx = 0, sxy = 0, syy = 0;
      for (const [x, y] of all) {
        sxx += (x - mx) ** 2;
        sxy += (x - mx) * (y - my);
        syy += (y - my) ** 2;
      }
      const b1 = sxy / Math.max(1e-9, sxx);
      const b0 = my - b1 * mx;
      const res = all.map(([x, y]) => y - (b0 + b1 * x));
      const rss = res.reduce((a, r) => a + r * r, 0);
      const s = Math.sqrt(rss / Math.max(1, n - 2));
      const r2 = Math.max(0, 1 - rss / Math.max(1e-9, syy));

      const xmax = isLev ? 13.5 : 10;
      const linePts = [[0.5, b0 + 0.5 * b1], [xmax, b0 + xmax * b1]];
      const series1 = [{ pts: linePts, c: 'var(--ind)', w: 2.5 }];

      if (showBands && !isLev) {
        const ciBand = [], piBand = [];
        const tcrit = window.Stats100C ? window.Stats100C.tCritical(n - 2) : 2.02;
        for (let i = 0; i <= 30; i++) {
          const x = 0.8 + (i / 30) * 8.4;
          const yh = b0 + b1 * x;
          const seCI = s * Math.sqrt(1 / n + ((x - mx) ** 2) / sxx);
          const sePI = s * Math.sqrt(1 + 1 / n + ((x - mx) ** 2) / sxx);
          ciBand.push([x, yh - tcrit * seCI, yh + tcrit * seCI]);
          piBand.push([x, yh - tcrit * sePI, yh + tcrit * sePI]);
        }
        series1.unshift({ pts: piBand, band: true, c: 'var(--org)', op: 0.14 });
        series1.unshift({ pts: ciBand, band: true, c: 'var(--ind)', op: 0.22 });
      }
      series1.push({ pts: pts.map(([x, y]) => [x, y, 3.5]), dots: true, line: false, c: 'var(--ink)' });
      if (dragPt) series1.push({ pts: [[dragPt[0], dragPt[1], 6.5]], dots: true, line: false, c: 'var(--org)' });

      plot(fig1, {
        x: [0, xmax], y: [-3, 23],
        xt: [0, 4, 8, 12], yt: [0, 8, 16, 22],
        xl: 'x', series: series1,
      });

      const resPts = all.map(([x], i) => [x, res[i], dragPt && i === n - 1 ? 6 : 3.5, dragPt && i === n - 1 ? 'var(--org)' : 'var(--ind)']);
      const rmax = Math.max(3, ...res.map((r) => Math.abs(r))) * 1.15;
      plot(fig2, {
        x: [0, xmax], y: [-rmax, rmax],
        xt: [0, 4, 8, 12], yt: [-Math.round(rmax), 0, Math.round(rmax)],
        xl: 'Residuals eᵢ = yᵢ − ŷᵢ vs. x',
        series: [
          { hline: 0, c: 'var(--soft)' },
          { segs: all.map(([x], i) => [x, 0, x, res[i]]), c: 'var(--soft)', op: 0.45 },
          { pts: resPts, dots: true, line: false, c: 'var(--ind)' },
        ],
      });

      if (isLev && dragPt) {
        const hStar = 1 / n + ((dragPt[0] - mx) ** 2) / sxx;
        const eStar = res[n - 1];
        const stdRes = eStar / Math.max(1e-6, s * Math.sqrt(Math.max(1e-4, 1 - hStar)));
        const cook = (stdRes * stdRes / 2) * (hStar / Math.max(1e-4, 1 - hStar));
        out.b1.textContent = b1.toFixed(2);
        out.lev.textContent = hStar.toFixed(3);
        out.cook.textContent = cook.toFixed(2);
        out.r2.textContent = r2.toFixed(3);
        const flag = cook > 4 / (n - 2);
        verdict.className = `verdict ${flag ? 'bad' : 'good'}`;
        verdict.textContent = flag
          ? `Influential point! Cook's D = ${cook.toFixed(2)} > 4/(n−2) = ${(4 / (n - 2)).toFixed(2)} pulls the regression slope.`
          : `Low influence (Cook's D = ${cook.toFixed(2)}): high leverage alone does not distort the fit if y* lies near the trend.`;
      } else {
        out.b0.textContent = b0.toFixed(2);
        out.b1.textContent = b1.toFixed(2);
        out.r2.textContent = r2.toFixed(3);
        out.se.textContent = s.toFixed(2);
        verdict.textContent = showBands
          ? 'Notice the Prediction Interval (orange) is strictly wider than the Confidence Interval (indigo) because it includes irreducible noise ε*.'
          : 'Residuals scatter around 0 with sum ∑eᵢ = 0 guaranteed by least squares.';
      }
    }
    draw();
  }

  /* 3. Bayes' Rule Diagnostic Testing (Stats 10 Mod 3) */
  function mountBayes(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sPrev = slider('byPrev', 'Disease prevalence P(D)', 0.005, 0.30, 0.005, 0.01, (v) => `${(v * 100).toFixed(1)}%`);
    const sSens = slider('bySens', 'Sensitivity P(+ | D)', 0.50, 0.999, 0.005, 0.99, (v) => `${(v * 100).toFixed(1)}%`);
    const sSpec = slider('bySpec', 'Specificity P(− | Dᶜ)', 0.50, 0.999, 0.005, 0.97, (v) => `${(v * 100).toFixed(1)}%`);
    const verdict = el('div', { class: 'verdict' });
    left.append(sPrev.wrap, sSens.wrap, sSpec.wrap, verdict);

    const { box, out } = statCards([
      ['tp', 'True Positives (per 10k)', 'var(--ok)'],
      ['fp', 'False Positives (per 10k)', 'var(--org)'],
      ['pos', 'Total P(+)', 'var(--ind)'],
      ['ppv', 'PPV = P(D | +)', 'var(--ind)'],
    ]);
    const fig = el('div', { class: 'fig short' }, '<svg></svg>');
    const note = el('p', { class: 'note' }, 'Bars compare probabilities out of all positive tests: even a 99%-sensitive, 97%-specific test yields many false positives when prevalence is rare.');
    right.append(box, fig, note);
    root.append(left, right);

    function draw() {
      const prev = parseFloat(sPrev.inp.value);
      const sens = parseFloat(sSens.inp.value);
      const spec = parseFloat(sSpec.inp.value);
      sPrev.out.textContent = `${(prev * 100).toFixed(1)}%`;
      sSens.out.textContent = `${(sens * 100).toFixed(1)}%`;
      sSpec.out.textContent = `${(spec * 100).toFixed(1)}%`;

      const tp = prev * sens;
      const fp = (1 - prev) * (1 - spec);
      const pPos = tp + fp;
      const ppv = tp / pPos;

      out.tp.textContent = (tp * 10000).toFixed(0);
      out.fp.textContent = (fp * 10000).toFixed(0);
      out.pos.textContent = `${(pPos * 100).toFixed(2)}%`;
      out.ppv.textContent = `${(ppv * 100).toFixed(1)}%`;

      plot(fig, {
        x: [0.3, 3.7], y: [0, 1],
        xt: [1, 2, 3], fx: (t) => ['', 'P(D | +)', 'P(Dᶜ | +)', 'P(+)'][t],
        yt: [0, 0.25, 0.5, 0.75, 1],
        series: [
          { pts: [[1, ppv]], bars: true, bw: 56, c: 'var(--ok)', op: 0.75 },
          { pts: [[2, 1 - ppv]], bars: true, bw: 56, c: 'var(--org)', op: 0.75 },
          { pts: [[3, pPos]], bars: true, bw: 56, c: 'var(--ind)', op: 0.65 },
        ],
      });

      verdict.textContent = `Out of ${((pPos) * 10000).toFixed(0)} positive tests per 10,000 people, only ${(tp * 10000).toFixed(0)} truly have the condition (PPV = ${(ppv * 100).toFixed(1)}%).`;
    }
    [sPrev.inp, sSens.inp, sSpec.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 4. CLT Sampling Distribution of p_hat (Stats 10 Mod 4) */
  function mountCLT(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sP = slider('cltP', 'Population proportion p', 0.05, 0.95, 0.05, 0.15, (v) => Number(v).toFixed(2));
    const sN = slider('cltN', 'Sample size n', 5, 200, 5, 30, (v) => v);
    const sM = slider('cltM', 'Repetitions M', 100, 2000, 100, 1000, (v) => v);
    const btn = el('button', { type: 'button' }, 'Resample M draws');
    const btns = el('div', { class: 'btns' }, ''); btns.appendChild(btn);
    const verdict = el('div', { class: 'verdict' });
    left.append(sP.wrap, sN.wrap, sM.wrap, btns, verdict);

    const { box, out } = statCards([
      ['empM', 'Mean of p̂', 'var(--ind)'],
      ['empSD', 'Simulated SD', 'var(--ind)'],
      ['thSD', 'Theory √(p(1−p)/n)', 'var(--org)'],
      ['np', 'min(np, n(1−p))', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    const key = el('div', { class: 'key' }, '<span style="color:var(--ind)">Bars: Simulated p̂</span><span style="color:var(--org)">Orange curve: CLT Normal approximation</span>');
    right.append(box, fig, key);
    root.append(left, right);

    function draw() {
      const p = parseFloat(sP.inp.value), n = parseInt(sN.inp.value, 10), M = parseInt(sM.inp.value, 10);
      sP.out.textContent = p.toFixed(2); sN.out.textContent = String(n); sM.out.textContent = String(M);
      const phats = [];
      for (let m = 0; m < M; m++) {
        let cnt = 0;
        for (let i = 0; i < n; i++) if (Math.random() < p) cnt++;
        phats.push(cnt / n);
      }
      const empM = mean(phats), empSD = sd(phats), thSD = Math.sqrt(p * (1 - p) / n);
      out.empM.textContent = empM.toFixed(3);
      out.empSD.textContent = empSD.toFixed(3);
      out.thSD.textContent = thSD.toFixed(3);
      const cond = Math.min(n * p, n * (1 - p));
      out.np.textContent = cond.toFixed(1);

      const lo = Math.max(0, p - 4 * thSD), hi = Math.min(1, p + 4 * thSD);
      const bars = makeHist(phats, lo, hi, 18);
      const curve = [];
      for (let i = 0; i <= 60; i++) {
        const x = lo + (i / 60) * (hi - lo);
        curve.push([x, normPDF((x - p) / thSD) / thSD]);
      }
      const ymax = Math.max(...bars.map((b) => b[1]), ...curve.map((c) => c[1])) * 1.15;
      plot(fig, {
        x: [lo, hi], y: [0, ymax],
        xt: [+lo.toFixed(2), +p.toFixed(2), +hi.toFixed(2)],
        yt: [0, +(ymax / 2).toFixed(1), +ymax.toFixed(1)],
        xl: 'Sample proportion p̂',
        series: [
          { pts: bars, bars: true, c: 'var(--ind)', op: 0.35 },
          { pts: curve, c: 'var(--org)', w: 2.5 },
        ],
      });
      verdict.className = `verdict ${cond >= 10 ? 'good' : 'bad'}`;
      verdict.textContent = cond >= 10
        ? `np = ${(n * p).toFixed(1)} ≥ 10 and n(1−p) = ${(n * (1 - p)).toFixed(1)} ≥ 10: Normal CLT overlay closely matches the histogram.`
        : `min(np, n(1−p)) = ${cond.toFixed(1)} < 10: discreteness and skew are still visible until n grows larger.`;
    }
    [sP.inp, sN.inp, sM.inp].forEach((i) => i.addEventListener('input', draw));
    btn.addEventListener('click', draw);
    draw();
  }

  /* 5. CI & One-Sample z-Test (Stats 10 Mod 5, Stats 13 Mod 3) */
  function mountCIHtest(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sP0 = slider('htP0', 'Null proportion p₀', 0.05, 0.50, 0.01, 0.10, (v) => Number(v).toFixed(2));
    const sPhat = slider('htPhat', 'Observed sample p̂', 0.02, 0.55, 0.01, 0.16, (v) => Number(v).toFixed(2));
    const sN = slider('htN', 'Sample size n', 30, 500, 10, 150, (v) => v);
    const sLvl = slider('htLvl', 'Confidence level (1 − α)', 0.90, 0.99, 0.01, 0.95, (v) => `${Math.round(v * 100)}%`);
    const verdict = el('div', { class: 'verdict' });
    left.append(sP0.wrap, sPhat.wrap, sN.wrap, sLvl.wrap, verdict);

    const { box, out } = statCards([
      ['z', 'z-statistic', 'var(--ind)'],
      ['pval', 'One-sided p-val', 'var(--org)'],
      ['ci', 'CI for p', 'var(--ok)'],
      ['dec', 'At α level', 'var(--ind)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--ind)">Null N(0,1) curve</span><span style="color:var(--org)">Shaded tail = p-value</span>'));
    root.append(left, right);

    function draw() {
      const p0 = parseFloat(sP0.inp.value), ph = parseFloat(sPhat.inp.value);
      const n = parseInt(sN.inp.value, 10), lvl = parseFloat(sLvl.inp.value);
      sP0.out.textContent = p0.toFixed(2); sPhat.out.textContent = ph.toFixed(2);
      sN.out.textContent = String(n); sLvl.out.textContent = `${Math.round(lvl * 100)}%`;

      const se0 = Math.sqrt(p0 * (1 - p0) / n);
      const seCI = Math.sqrt(ph * (1 - ph) / n);
      const z = (ph - p0) / se0;
      const pval = 1 - normCDF(z);
      const alpha = 1 - lvl;
      // Approximate z* for 90..99%
      let lo = 0, hi = 4;
      for (let k = 0; k < 25; k++) { const mid = 0.5 * (lo + hi); if (normCDF(mid) < 1 - alpha / 2) lo = mid; else hi = mid; }
      const zStar = 0.5 * (lo + hi);
      const ciLo = Math.max(0, ph - zStar * seCI), ciHi = Math.min(1, ph + zStar * seCI);

      out.z.textContent = z.toFixed(2);
      out.pval.textContent = pval < 0.001 ? '< 0.001' : pval.toFixed(4);
      out.ci.textContent = `[${ciLo.toFixed(3)}, ${ciHi.toFixed(3)}]`;
      const rej = pval <= alpha;
      out.dec.textContent = rej ? 'Reject H₀' : 'Fail to reject';

      const curve = [], tail = [];
      for (let i = 0; i <= 80; i++) {
        const x = -4 + (i / 80) * 8;
        const y = normPDF(x);
        curve.push([x, y]);
        if (x >= Math.max(-4, Math.min(4, z))) tail.push([x, y]);
      }
      plot(fig, {
        x: [-4, 4], y: [0, 0.45],
        xt: [-3, -1.5, 0, 1.5, 3], yt: [0, 0.2, 0.4],
        xl: 'Standardized z under H₀: p = p₀',
        series: [
          { pts: tail, area: true, c: 'var(--org)', op: 0.35 },
          { pts: curve, c: 'var(--ind)', w: 2.4 },
          { vline: Math.max(-4, Math.min(4, z)), c: 'var(--org)', solid: true },
        ],
      });

      verdict.className = `verdict ${rej ? 'bad' : 'good'}`;
      verdict.textContent = rej
        ? `p-value (${pval.toFixed(4)}) ≤ α (${alpha.toFixed(2)}): reject H₀ in favor of p > ${p0.toFixed(2)}.`
        : `p-value (${pval.toFixed(4)}) > α (${alpha.toFixed(2)}): insufficient evidence against H₀.`;
    }
    [sP0.inp, sPhat.inp, sN.inp, sLvl.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 6. Conditional Group Comparison / mosaic notation (Stats 13 Mod 1) */
  function mountGroupMosaic(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sD = slider('gmDiff', 'Group difference (μ_B − μ_A)', -4, 4, 0.2, 1.8, (v) => Number(v).toFixed(1));
    const sSD = slider('gmSD', 'Within-group spread (σ)', 0.8, 3.5, 0.1, 1.5, (v) => Number(v).toFixed(1));
    const btn = el('button', { type: 'button' }, 'Resample groups');
    const btns = el('div', { class: 'btns' }); btns.appendChild(btn);
    const verdict = el('div', { class: 'verdict' });
    left.append(sD.wrap, sSD.wrap, btns, verdict);

    const { box, out } = statCards([
      ['mA', 'mean(y ~ A)', 'var(--ind)'],
      ['mB', 'mean(y ~ B)', 'var(--org)'],
      ['sA', 'sd(y ~ A)', 'var(--ind)'],
      ['sB', 'sd(y ~ B)', 'var(--org)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--ind)">Indigo: Group A</span><span style="color:var(--org)">Orange: Group B</span>'));
    root.append(left, right);

    let zA = Array.from({ length: 80 }, () => rn()), zB = Array.from({ length: 80 }, () => rn());
    function draw() {
      const d = parseFloat(sD.inp.value), sig = parseFloat(sSD.inp.value);
      sD.out.textContent = d.toFixed(1); sSD.out.textContent = sig.toFixed(1);
      const A = zA.map((z) => 10 + sig * z), B = zB.map((z) => 10 + d + sig * z);
      out.mA.textContent = mean(A).toFixed(2); out.mB.textContent = mean(B).toFixed(2);
      out.sA.textContent = sd(A).toFixed(2); out.sB.textContent = sd(B).toFixed(2);

      const lo = 2, hi = 20;
      const hA = makeHist(A, lo, hi, 18), hB = makeHist(B, lo, hi, 18);
      const ymax = Math.max(0.1, ...hA.map((x) => x[1]), ...hB.map((x) => x[1])) * 1.15;
      plot(fig, {
        x: [lo, hi], y: [0, ymax], xt: [2, 8, 14, 20], yt: [0, +(ymax / 2).toFixed(2), +ymax.toFixed(2)],
        xl: 'Outcome y | group',
        series: [
          { pts: hA, bars: true, c: 'var(--ind)', op: 0.40 },
          { pts: hB, bars: true, c: 'var(--org)', op: 0.40 },
          { vline: mean(A), c: 'var(--ind)' },
          { vline: mean(B), c: 'var(--org)' },
        ],
      });
      verdict.textContent = `Conditioning y ~ group shifts center from ${mean(A).toFixed(2)} to ${mean(B).toFixed(2)} (observed gap ${(mean(B) - mean(A)).toFixed(2)}).`;
    }
    btn.addEventListener('click', () => { zA = Array.from({ length: 80 }, () => rn()); zB = Array.from({ length: 80 }, () => rn()); draw(); });
    [sD.inp, sSD.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 7. Non-Parametric Bootstrap & Permutation Test (Stats 13 Mod 4, Stats 102A Mod 5) */
  function mountPermBoot(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    let mode = 'perm';
    const tabs = el('div', { class: 'tabs' });
    const bPerm = el('button', { type: 'button', class: 'active' }, 'Two-sample Permutation Test');
    const bBoot = el('button', { type: 'button' }, 'One-sample Bootstrap');
    tabs.append(bPerm, bBoot);

    const sDiff = slider('pbDiff', 'True group separation', 0, 3.0, 0.2, 1.2, (v) => Number(v).toFixed(1));
    const sB = slider('pbB', 'Resamples B', 100, 1500, 100, 500, (v) => v);
    const btn = el('button', { type: 'button' }, 'Run B resamples');
    const btns = el('div', { class: 'btns' }); btns.appendChild(btn);
    const verdict = el('div', { class: 'verdict' });
    left.append(tabs, sDiff.wrap, sB.wrap, btns, verdict);

    const { box, out } = statCards([
      ['obs', 'Observed stat', 'var(--org)'],
      ['pval', 'Empirical p / CI', 'var(--ind)'],
      ['sd', 'Null / Boot SE', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--ind)">Histogram: Resampled distribution</span><span style="color:var(--org)">Vertical line: Observed statistic</span>'));
    root.append(left, right);

    bPerm.addEventListener('click', () => { mode = 'perm'; bPerm.classList.add('active'); bBoot.classList.remove('active'); draw(); });
    bBoot.addEventListener('click', () => { mode = 'boot'; bBoot.classList.add('active'); bPerm.classList.remove('active'); draw(); });

    function draw() {
      const d = parseFloat(sDiff.inp.value), B = parseInt(sB.inp.value, 10);
      sDiff.out.textContent = d.toFixed(1); sB.out.textContent = String(B);
      const g1 = Array.from({ length: 18 }, (_, i) => 10 + ((i % 5) - 2) * 0.65);
      const g2 = Array.from({ length: 18 }, (_, i) => 10 + d + ((i % 5) - 2) * 0.65);

      const stats = [];
      let obs = 0;
      if (mode === 'perm') {
        obs = mean(g2) - mean(g1);
        const pool = [...g1, ...g2];
        for (let b = 0; b < B; b++) {
          const idx = [...pool];
          for (let i = idx.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [idx[i], idx[j]] = [idx[j], idx[i]];
          }
          stats.push(mean(idx.slice(18)) - mean(idx.slice(0, 18)));
        }
        const pval = stats.filter((v) => Math.abs(v) >= Math.abs(obs)).length / B;
        out.obs.textContent = obs.toFixed(2);
        out.pval.textContent = `p = ${pval.toFixed(3)}`;
        out.sd.textContent = sd(stats).toFixed(2);
        verdict.textContent = `Under H₀ (exchangeable labels), ${Math.round(pval * 100)}% of shuffled differences exceed |${obs.toFixed(2)}|.`;
      } else {
        obs = mean(g2);
        for (let b = 0; b < B; b++) {
          let s = 0;
          for (let i = 0; i < g2.length; i++) s += g2[Math.floor(Math.random() * g2.length)];
          stats.push(s / g2.length);
        }
        const ciLo = quantile(stats, 0.025), ciHi = quantile(stats, 0.975);
        out.obs.textContent = obs.toFixed(2);
        out.pval.textContent = `[${ciLo.toFixed(2)}, ${ciHi.toFixed(2)}]`;
        out.sd.textContent = sd(stats).toFixed(2);
        verdict.textContent = `95% percentile bootstrap interval from sampling with replacement: [${ciLo.toFixed(2)}, ${ciHi.toFixed(2)}].`;
      }

      const lo = Math.min(...stats, obs) - 0.3, hi = Math.max(...stats, obs) + 0.3;
      const bars = makeHist(stats, lo, hi, 20);
      const ymax = Math.max(0.1, ...bars.map((x) => x[1])) * 1.15;
      plot(fig, {
        x: [lo, hi], y: [0, ymax],
        xt: [+lo.toFixed(1), +((lo + hi) / 2).toFixed(1), +hi.toFixed(1)],
        yt: [0, +(ymax / 2).toFixed(2), +ymax.toFixed(2)],
        xl: mode === 'perm' ? 'Null differences (x̄₂ − x̄₁)' : 'Bootstrap means x̄*',
        series: [
          { pts: bars, bars: true, c: 'var(--ind)', op: 0.42 },
          { vline: obs, c: 'var(--org)', solid: true },
        ],
      });
    }
    [sDiff.inp, sB.inp].forEach((i) => i.addEventListener('input', draw));
    btn.addEventListener('click', draw);
    draw();
  }

  /* 8. Box-Cox Power Transformation (Stats 101A Mod 3) */
  function mountBoxCox(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sLam = slider('bcLam', 'Power λ (λ = 0 uses log(y))', -1.0, 2.0, 0.1, 1.0, (v) => Number(v).toFixed(1));
    const bLog = el('button', { type: 'button' }, 'λ = 0 (log)');
    const bSqrt = el('button', { type: 'button' }, 'λ = 0.5 (√y)');
    const bRaw = el('button', { type: 'button' }, 'λ = 1.0 (untransformed)');
    const btns = el('div', { class: 'btns' }); btns.append(bLog, bSqrt, bRaw);
    const verdict = el('div', { class: 'verdict' });
    left.append(sLam.wrap, btns, verdict);

    const { box, out } = statCards([
      ['lam', 'Power λ', 'var(--ind)'],
      ['r2', 'Linear fit R²', 'var(--ok)'],
      ['b1', 'Slope β̂₁', 'var(--org)'],
    ]);
    const fig1 = el('div', { class: 'fig short' }, '<svg></svg>');
    const fig2 = el('div', { class: 'fig short', style: 'margin-top:10px' }, '<svg></svg>');
    right.append(box, fig1, fig2);
    root.append(left, right);

    const raw = Array.from({ length: 30 }, (_, i) => {
      const x = 0.5 + (i / 29) * 4.0;
      const y = Math.exp(0.5 + 0.55 * x + (Math.sin(i * 2.1) * 0.16));
      return [x, y];
    });

    function draw() {
      const lam = parseFloat(sLam.inp.value);
      sLam.out.textContent = lam.toFixed(1);
      out.lam.textContent = Math.abs(lam) < 0.05 ? '0 (log)' : lam.toFixed(1);

      const tPts = raw.map(([x, y]) => [x, Math.abs(lam) < 0.05 ? Math.log(y) : (Math.pow(y, lam) - 1) / lam]);
      const mx = mean(tPts.map((p) => p[0])), my = mean(tPts.map((p) => p[1]));
      let sxx = 0, sxy = 0, syy = 0;
      for (const [x, y] of tPts) { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); syy += (y - my) ** 2; }
      const b1 = sxy / sxx, b0 = my - b1 * mx;
      const res = tPts.map(([x, y]) => y - (b0 + b1 * x));
      const rss = res.reduce((a, r) => a + r * r, 0);
      const r2 = 1 - rss / syy;

      out.r2.textContent = r2.toFixed(3);
      out.b1.textContent = b1.toFixed(2);
      const yMin = Math.min(...tPts.map((p) => p[1])), yMax = Math.max(...tPts.map((p) => p[1]));
      const pad = Math.max(0.2, (yMax - yMin) * 0.12);
      plot(fig1, {
        x: [0.3, 4.7], y: [yMin - pad, yMax + pad],
        xt: [1, 2, 3, 4], yt: [+yMin.toFixed(1), +((yMin + yMax) / 2).toFixed(1), +yMax.toFixed(1)],
        xl: 'Predictor x vs. transformed y^(λ)',
        series: [
          { pts: [[0.5, b0 + 0.5 * b1], [4.5, b0 + 4.5 * b1]], c: 'var(--ind)', w: 2.3 },
          { pts: tPts, dots: true, line: false, c: 'var(--org)' },
        ],
      });
      const rMax = Math.max(0.2, ...res.map((r) => Math.abs(r))) * 1.2;
      plot(fig2, {
        x: [0.3, 4.7], y: [-rMax, rMax],
        xt: [1, 2, 3, 4], yt: [-+rMax.toFixed(1), 0, +rMax.toFixed(1)],
        xl: 'Residuals after transformation',
        series: [
          { hline: 0, c: 'var(--soft)' },
          { pts: tPts.map(([x], i) => [x, res[i]]), dots: true, line: false, c: 'var(--ind)' },
        ],
      });
      verdict.className = `verdict ${Math.abs(lam) < 0.15 ? 'good' : ''}`;
      verdict.textContent = Math.abs(lam) < 0.15
        ? 'At λ ≈ 0 (log transform), the exponential curve straightens and residual spread stabilizes!'
        : 'Try sliding λ toward 0 to remove both curvature and fanning residuals.';
    }
    bLog.addEventListener('click', () => { sLam.inp.value = '0'; draw(); });
    bSqrt.addEventListener('click', () => { sLam.inp.value = '0.5'; draw(); });
    bRaw.addEventListener('click', () => { sLam.inp.value = '1.0'; draw(); });
    sLam.inp.addEventListener('input', draw);
    draw();
  }

  /* 9. Multicollinearity & VIF (Stats 101A Mod 4, Stats 100C Mod 3) */
  function mountVIF(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sRho = slider('vifRho', 'Correlation Corr(x₁, x₂)', 0, 0.98, 0.02, 0.80, (v) => Number(v).toFixed(2));
    const btn = el('button', { type: 'button' }, 'Simulate 40 fitted (β̂₁, β̂₂) pairs');
    const btns = el('div', { class: 'btns' }); btns.appendChild(btn);
    const verdict = el('div', { class: 'verdict' });
    left.append(sRho.wrap, btns, verdict);

    const { box, out } = statCards([
      ['vif', 'VIF = 1/(1−ρ²)', 'var(--org)'],
      ['se', 'SE inflation √VIF', 'var(--ind)'],
      ['sd1', 'Empirical SD(β̂₁)', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--ind)">Dots: Repeated OLS estimates (β̂₁, β̂₂)</span><span style="color:var(--org)">Orange dot: True (2, 2)</span>'));
    root.append(left, right);

    function draw() {
      const rho = parseFloat(sRho.inp.value);
      sRho.out.textContent = rho.toFixed(2);
      const vif = 1 / (1 - rho * rho);
      out.vif.textContent = vif.toFixed(2);
      out.se.textContent = `${Math.sqrt(vif).toFixed(2)}×`;

      // Base design n = 50
      const n = 50;
      const x1 = Array.from({ length: n }, (_, i) => ((i / (n - 1)) - 0.5) * 3.4);
      const orth = Array.from({ length: n }, (_, i) => Math.sin(i * 1.7));
      const x2 = x1.map((v, i) => rho * v + Math.sqrt(1 - rho * rho) * orth[i]);
      let a11 = 0, a12 = 0, a22 = 0;
      for (let i = 0; i < n; i++) { a11 += x1[i] * x1[i]; a12 += x1[i] * x2[i]; a22 += x2[i] * x2[i]; }
      const det = a11 * a22 - a12 * a12;

      const ests = [];
      for (let rep = 0; rep < 40; rep++) {
        let b1y = 0, b2y = 0;
        for (let i = 0; i < n; i++) {
          const y = 2 * x1[i] + 2 * x2[i] + rn() * 1.2;
          b1y += x1[i] * y; b2y += x2[i] * y;
        }
        ests.push([(a22 * b1y - a12 * b2y) / det, (-a12 * b1y + a11 * b2y) / det]);
      }
      out.sd1.textContent = sd(ests.map((p) => p[0])).toFixed(2);

      const lim = Math.max(4, Math.min(14, 2 + 2.5 * Math.sqrt(vif)));
      plot(fig, {
        x: [2 - lim, 2 + lim], y: [2 - lim, 2 + lim],
        xt: [+(2 - lim).toFixed(0), 2, +(2 + lim).toFixed(0)],
        yt: [+(2 - lim).toFixed(0), 2, +(2 + lim).toFixed(0)],
        xl: 'Estimated β̂₁ vs. β̂₂',
        series: [
          { hline: 0, c: 'var(--soft)' },
          { vline: 0, c: 'var(--soft)' },
          { pts: ests, dots: true, line: false, c: 'var(--ind)', r: 4 },
          { pts: [[2, 2, 6.5]], dots: true, line: false, c: 'var(--org)' },
        ],
      });
      verdict.className = `verdict ${vif > 5 ? 'bad' : 'good'}`;
      verdict.textContent = vif > 5
        ? `High collinearity (VIF = ${vif.toFixed(1)}): β̂₁ and β̂₂ trade off along the −45° ridge and can even flip signs (< 0) despite true β = (2, 2).`
        : 'Low collinearity: parameter estimates cluster tightly around the true (2, 2).';
    }
    sRho.inp.addEventListener('input', draw);
    btn.addEventListener('click', draw);
    draw();
  }

  /* 10. Logistic Regression Curve & Decision Boundary (Stats 101A Mod 5) */
  function mountLogistic(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sB0 = slider('logB0', 'Intercept β₀', -6, 6, 0.2, -1.0, (v) => Number(v).toFixed(1));
    const sB1 = slider('logB1', 'Slope β₁ (log-odds per unit x)', -3, 3, 0.1, 1.2, (v) => Number(v).toFixed(1));
    const verdict = el('div', { class: 'verdict' });
    left.append(sB0.wrap, sB1.wrap, verdict);

    const { box, out } = statCards([
      ['odds', 'Odds ratio e^{β₁}', 'var(--ind)'],
      ['bound', '50% boundary −β₀/β₁', 'var(--org)'],
      ['dev', 'Deviance G²', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig);
    root.append(left, right);

    const sample = [
      [-3, 0], [-2.5, 0], [-1.8, 0], [-1.2, 0], [-0.5, 0], [-0.2, 1], [0.2, 0], [0.6, 1],
      [1.1, 0], [1.4, 1], [1.8, 1], [2.4, 1], [3.0, 1], [3.5, 1],
    ];

    function draw() {
      const b0 = parseFloat(sB0.inp.value), b1 = parseFloat(sB1.inp.value);
      sB0.out.textContent = b0.toFixed(1); sB1.out.textContent = b1.toFixed(1);
      const pFn = (x) => 1 / (1 + Math.exp(-(b0 + b1 * x)));

      let dev = 0;
      for (const [x, y] of sample) {
        const p = Math.min(1 - 1e-6, Math.max(1e-6, pFn(x)));
        dev += -2 * (y * Math.log(p) + (1 - y) * Math.log(1 - p));
      }
      out.odds.textContent = Math.exp(b1).toFixed(2);
      out.bound.textContent = Math.abs(b1) < 0.05 ? '±∞' : (-b0 / b1).toFixed(2);
      out.dev.textContent = dev.toFixed(2);

      const curve = [];
      for (let i = 0; i <= 70; i++) {
        const x = -4 + (i / 70) * 8;
        curve.push([x, pFn(x)]);
      }
      const series = [
        { hline: 0.5, c: 'var(--soft)' },
        { pts: curve, c: 'var(--ind)', w: 2.5 },
        { pts: sample.map(([x, y]) => [x, y, 4.5, y ? 'var(--ok)' : 'var(--org)']), dots: true, line: false, c: 'var(--ink)' },
      ];
      if (Math.abs(b1) >= 0.05) {
        const xb = -b0 / b1;
        if (xb >= -4 && xb <= 4) series.push({ vline: xb, c: 'var(--org)' });
      }
      plot(fig, { x: [-4, 4], y: [-0.08, 1.08], xt: [-4, -2, 0, 2, 4], yt: [0, 0.5, 1], xl: 'Predictor x vs. P(Y = 1 | x)', series });
      verdict.textContent = `Each +1 increase in x multiplies odds p/(1−p) by exp(${b1.toFixed(1)}) = ${Math.exp(b1).toFixed(2)}.`;
    }
    [sB0.inp, sB1.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 11. Column Space & Orthogonal Projection (Stats 100C Mod 1 & Mod 2) */
  function mountColspace(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sAng = slider('csAng', 'Subspace Col(X) angle θ', -70, 70, 2, 26, (v) => `${v}°`);
    const sYx = slider('csYx', 'Response component y₁', -4, 4, 0.2, 2.8, (v) => Number(v).toFixed(1));
    const sYy = slider('csYy', 'Response component y₂', -4, 4, 0.2, 3.2, (v) => Number(v).toFixed(1));
    const verdict = el('div', { class: 'verdict' });
    left.append(sAng.wrap, sYx.wrap, sYy.wrap, verdict);

    const { box, out } = statCards([
      ['normY', '‖y‖²', 'var(--ink)'],
      ['normYh', '‖ŷ‖² (Hy)', 'var(--ind)'],
      ['normE', '‖e‖² ((I−H)y)', 'var(--org)'],
      ['dot', '⟨ŷ, e⟩', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--ind)">Indigo: ŷ = Hy in Col(X)</span><span style="color:var(--org)">Orange: orthogonal residual e = (I−H)y</span>'));
    root.append(left, right);

    function draw() {
      const th = (parseFloat(sAng.inp.value) * Math.PI) / 180;
      const y1 = parseFloat(sYx.inp.value), y2 = parseFloat(sYy.inp.value);
      sAng.out.textContent = `${sAng.inp.value}°`; sYx.out.textContent = y1.toFixed(1); sYy.out.textContent = y2.toFixed(1);

      const u1 = Math.cos(th), u2 = Math.sin(th);
      const proj = y1 * u1 + y2 * u2;
      const yh1 = proj * u1, yh2 = proj * u2;
      const e1 = y1 - yh1, e2 = y2 - yh2;

      const nY = y1 * y1 + y2 * y2, nYh = yh1 * yh1 + yh2 * yh2, nE = e1 * e1 + e2 * e2;
      out.normY.textContent = nY.toFixed(2);
      out.normYh.textContent = nYh.toFixed(2);
      out.normE.textContent = nE.toFixed(2);
      out.dot.textContent = (yh1 * e1 + yh2 * e2).toFixed(4);

      plot(fig, {
        x: [-5, 5], y: [-5, 5], xt: [-4, -2, 0, 2, 4], yt: [-4, -2, 0, 2, 4],
        xl: 'Orthogonal decomposition y = Hy + (I − H)y',
        series: [
          { segs: [[-5 * u1, -5 * u2, 5 * u1, 5 * u2]], c: 'var(--soft)', dash: true, op: 0.45 },
          { segs: [[0, 0, y1, y2]], c: 'var(--ink)', w: 2.2 },
          { segs: [[0, 0, yh1, yh2]], c: 'var(--ind)', w: 3 },
          { segs: [[yh1, yh2, y1, y2]], c: 'var(--org)', w: 2.5, dash: true },
          { pts: [[y1, y2, 5, 'var(--ink)'], [yh1, yh2, 5, 'var(--ind)']], dots: true, line: false, c: 'var(--ind)' },
        ],
      });
      verdict.className = 'verdict good';
      verdict.textContent = `Pythagorean identity: ‖y‖² = ${nY.toFixed(2)} = ‖ŷ‖² + ‖e‖² = ${(nYh + nE).toFixed(2)}, with Xᵀe = 0.`;
    }
    [sAng.inp, sYx.inp, sYy.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 12. Partial F-Test Tail Explorer (Stats 100C Mod 4) */
  function mountFTest(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sD1 = slider('ftD1', 'Numerator df₁ = q (constraints)', 1, 10, 1, 3, (v) => v);
    const sD2 = slider('ftD2', 'Denominator df₂ = n − p − 1', 5, 60, 1, 20, (v) => v);
    const sF = slider('ftF', 'Observed F-statistic', 0.2, 8.0, 0.1, 3.2, (v) => Number(v).toFixed(1));
    if (window.Stats100C) {
      sD1.inp.value = '1';
      sD2.inp.min = '1';
      sD2.inp.value = '1';
      sF.inp.min = '0';
      sF.inp.max = '12';
      sF.inp.step = '0.001';
      sF.inp.value = String(25 / 3);
    }
    const verdict = el('div', { class: 'verdict' });
    left.append(sD1.wrap, sD2.wrap, sF.wrap, verdict);

    const { box, out } = statCards([
      ['fobs', 'Observed F', 'var(--org)'],
      ['pval', 'Tail p-value', 'var(--ind)'],
      ['meanF', 'Null mean (finite for df₂ > 2)', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig);
    root.append(left, right);

    function logGamma(z) {
      const p = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
      if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
      z -= 1; let x = 0.99999999999980993;
      for (let i = 0; i < p.length; i++) x += p[i] / (z + i + 1);
      const t = z + p.length - 0.5;
      return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
    }
    function fPDF(x, d1, d2) {
      if (x <= 0) return 0;
      const c = logGamma(0.5 * (d1 + d2)) - logGamma(0.5 * d1) - logGamma(0.5 * d2) + 0.5 * d1 * Math.log(d1 / d2);
      return Math.exp(c + (0.5 * d1 - 1) * Math.log(x) - 0.5 * (d1 + d2) * Math.log(1 + (d1 / d2) * x));
    }

    function draw() {
      const d1 = parseInt(sD1.inp.value, 10), d2 = parseInt(sD2.inp.value, 10), F = parseFloat(sF.inp.value);
      const digits = window.Stats100C ? 3 : 1;
      sD1.out.textContent = String(d1); sD2.out.textContent = String(d2); sF.out.textContent = F.toFixed(digits);
      // Numeric upper-tail integration
      const xmax = 12, steps = 400, dx = xmax / steps;
      const curve = [], tail = [];
      let pval = 0, ymax = 0;
      for (let i = 1; i <= steps; i++) {
        const x = i * dx, y = fPDF(x, d1, d2);
        ymax = Math.max(ymax, y);
        if (x <= 8.5) curve.push([x, y]);
        if (x >= F) { pval += y * dx; if (x <= 8.5) tail.push([x, y]); }
      }
      if (window.Stats100C) pval = window.Stats100C.fTail(F, d1, d2);
      out.fobs.textContent = F.toFixed(digits);
      out.pval.textContent = pval < 0.001 ? '< 0.001' : pval.toFixed(4);
      out.meanF.textContent = d2 > 2 ? (d2 / (d2 - 2)).toFixed(2) : '∞';
      plot(fig, {
        x: [0, 8.5], y: [0, Math.min(1.5, ymax * 1.12)],
        xt: [0, 2, 4, 6, 8], yt: [0, 0.4, 0.8],
        xl: `F(${d1}, ${d2}) distribution under H₀`,
        series: [
          { pts: tail, area: true, c: 'var(--org)', op: 0.35 },
          { pts: curve, c: 'var(--ind)', w: 2.4 },
          { vline: F, c: 'var(--org)', solid: true },
        ],
      });
      verdict.className = `verdict ${pval <= 0.05 ? 'bad' : 'good'}`;
      verdict.textContent = pval <= 0.05
        ? `p = ${pval.toFixed(4)} ≤ 0.05: reject H₀ at the 5% level under the stated null model.`
        : `p = ${pval.toFixed(4)} > 0.05: do not reject H₀ at the 5% level. This does not establish that H₀ is true.`;
    }
    [sD1.inp, sD2.inp, sF.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 13. R Coercion & Pre-Allocation Scaling (Stats 102A Mod 1) */
  function mountRVectorize(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const pool = [
      ['TRUE', 'logical'],
      ['1L', 'integer'],
      ['2.5', 'double'],
      ['"hello"', 'character'],
      ['list(a = 1)', 'list'],
    ];
    const active = new Set([0, 1]);
    left.appendChild(el('p', { class: 'note', style: 'margin-top:0' }, 'Toggle elements inside <code>c(...)</code> to test R’s implicit coercion hierarchy: <b>logical &lt; integer &lt; double &lt; character &lt; list</b>.'));
    const btns = el('div', { class: 'btns' });
    pool.forEach(([tok], idx) => {
      const b = el('button', { type: 'button', class: active.has(idx) ? 'active' : '' }, tok);
      b.addEventListener('click', () => {
        if (active.has(idx) && active.size > 1) active.delete(idx);
        else active.add(idx);
        b.classList.toggle('active', active.has(idx));
        draw();
      });
      btns.appendChild(b);
    });
    const outCode = el('div', { class: 'verdict' });
    left.append(btns, outCode);

    const { box, out } = statCards([
      ['typ', 'typeof(c(...))', 'var(--ind)'],
      ['mode', 'Structure', 'var(--org)'],
    ]);
    const fig = el('div', { class: 'fig short' }, '<svg></svg>');
    right.append(box, fig, el('p', { class: 'note' }, 'Right plot compares quadratic O(n²) memory copy cost of dynamic growth (<code>x[i] &lt;- i</code>) vs O(n) pre-allocation &amp; C-level vectorization.'));
    root.append(left, right);

    function draw() {
      const sel = [...active].sort().map((i) => pool[i]);
      const rank = Math.max(...sel.map(([, t]) => ['logical', 'integer', 'double', 'character', 'list'].indexOf(t)));
      const resType = ['logical', 'integer', 'double', 'character', 'list'][rank];
      out.typ.textContent = `"${resType}"`;
      out.mode.textContent = resType === 'list' ? 'Generic list' : 'Atomic vector';
      outCode.textContent = `c(${sel.map(([t]) => t).join(', ')})  →  typeof() = "${resType}"`;

      const dyn = [], pre = [], vec = [];
      for (let i = 1; i <= 10; i++) {
        const n = i * 10;
        dyn.push([n, 0.008 * n * n]);
        pre.push([n, 0.12 * n]);
        vec.push([n, 0.02 * n]);
      }
      plot(fig, {
        x: [10, 100], y: [0, 85], xt: [10, 40, 70, 100], yt: [0, 40, 80],
        xl: 'Vector length n (thousands) vs. relative ops',
        series: [
          { pts: dyn, c: 'var(--org)', w: 2.5 },
          { pts: pre, c: 'var(--ind)', w: 2.5 },
          { pts: vec, c: 'var(--ok)', w: 2.5, dash: true },
        ],
      });
    }
    draw();
  }

  /* 14. Live Regex Pattern Matcher (Stats 102A Mod 2) */
  function mountRegex(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    left.appendChild(el('label', { for: 'rxPat' }, '<span>Regular expression pattern</span>'));
    const patInp = el('input', { type: 'text', id: 'rxPat', value: '([A-Za-z]+)-(\\d+)' });
    left.appendChild(patInp);
    const presets = el('div', { class: 'btns' });
    [
      ['Word-Number', '([A-Za-z]+)-(\\d+)'],
      ['UCLA Email', '[a-z0-9._]+@ucla\\.edu'],
      ['Digits only', '\\d+'],
      ['Starts with S', '^S\\w+'],
    ].forEach(([lbl, rx]) => {
      const b = el('button', { type: 'button' }, lbl);
      b.addEventListener('click', () => { patInp.value = rx; draw(); });
      presets.appendChild(b);
    });
    const txtLbl = el('label', { for: 'rxTxt' }, '<span>Test lines (one string per line)</span>');
    const txtInp = el('textarea', { id: 'rxTxt', rows: '5' }, 'Stats-102A: Winter 2026\nStats-100C: Spring 2025\nbruin12@ucla.edu\nitem-404 not found');
    const verdict = el('div', { class: 'verdict' });
    left.append(presets, txtLbl, txtInp, verdict);

    const outBox = el('div', { class: 'regex-out' });
    right.append(el('h3', {}, 'Highlighted matches & captured groups'), outBox);
    root.append(left, right);

    function esc(s) { return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
    function draw() {
      let re;
      try {
        re = new RegExp(patInp.value, 'gm');
      } catch (err) {
        verdict.className = 'verdict bad';
        verdict.textContent = `Invalid regex: ${err.message}`;
        return;
      }
      const lines = txtInp.value.split('\n');
      let total = 0;
      const htmlLines = lines.map((line) => {
        if (!patInp.value) return esc(line);
        const lineRe = new RegExp(patInp.value, 'g');
        let last = 0, out = '', m;
        while ((m = lineRe.exec(line)) !== null) {
          if (m[0] === '') { lineRe.lastIndex++; continue; }
          total++;
          out += esc(line.slice(last, m.index)) + `<span class="regex-hit">${esc(m[0])}</span>`;
          last = m.index + m[0].length;
        }
        return out + esc(line.slice(last));
      });
      outBox.innerHTML = htmlLines.join('\n');
      verdict.className = 'verdict good';
      verdict.textContent = `Matched ${total} occurrence${total === 1 ? '' : 's'} across ${lines.length} lines.`;
    }
    patInp.addEventListener('input', draw);
    txtInp.addEventListener('input', draw);
    draw();
  }

  /* 15. Mini-Floating Point Bit Decoder (Stats 102A Mod 3) */
  function mountMiniFloat(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    // 1 sign + 4 exponent (bias = 7) + 3 mantissa = 8 bits
    let bits = [0, 1, 0, 0, 0, 1, 1, 0]; // 3.5 = +1.11_2 * 2^(8-7)
    const row = el('div', { class: 'bits-row' });
    const btns = bits.map((b, idx) => {
      const cls = `bit-btn ${idx === 0 ? 'bit-sign' : idx <= 4 ? 'bit-exp' : ''}`;
      const btn = el('button', { type: 'button', class: cls }, String(b));
      btn.addEventListener('click', () => { bits[idx] ^= 1; draw(); });
      row.appendChild(btn);
      return btn;
    });

    const presets = el('div', { class: 'btns' });
    [
      ['3.5 (+1.11 × 2¹)', [0, 1, 0, 0, 0, 1, 1, 0]],
      ['Denormalized (0.0039)', [0, 0, 0, 0, 0, 0, 1, 0]],
      ['+Inf (all exp=1, mant=0)', [0, 1, 1, 1, 1, 0, 0, 0]],
      ['NaN (all exp=1, mant≠0)', [0, 1, 1, 1, 1, 0, 1, 0]],
    ].forEach(([lbl, arr]) => {
      const b = el('button', { type: 'button' }, lbl);
      b.addEventListener('click', () => { bits = [...arr]; draw(); });
      presets.appendChild(b);
    });
    const verdict = el('div', { class: 'verdict' });
    left.append(el('p', { class: 'note', style: 'margin-top:0' }, 'Click any bit: <b style="color:var(--org)">[Sign (1)]</b> <b style="color:var(--ind)">[Exponent (4, bias=7)]</b> [Mantissa (3)].'), row, presets, verdict);

    const { box, out } = statCards([
      ['sgn', 'Sign (−1)ˢ', 'var(--org)'],
      ['exp', 'Exp (e − bias)', 'var(--ind)'],
      ['val', 'Decimal value', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig short' }, '<svg></svg>');
    right.append(box, fig, el('p', { class: 'note' }, 'Tick marks below show all representable positive values near [0, 8]: notice spacing doubles with each power of 2.'));
    root.append(left, right);

    function decode(bArr) {
      const s = bArr[0], e = bArr[1] * 8 + bArr[2] * 4 + bArr[3] * 2 + bArr[4];
      const m = bArr[5] * 0.5 + bArr[6] * 0.25 + bArr[7] * 0.125;
      if (e === 15) return m === 0 ? (s ? -Infinity : Infinity) : NaN;
      if (e === 0) return (s ? -1 : 1) * m * Math.pow(2, 1 - 7); // denormalized
      return (s ? -1 : 1) * (1 + m) * Math.pow(2, e - 7);
    }

    function draw() {
      bits.forEach((b, i) => { btns[i].textContent = String(b); });
      const s = bits[0], e = bits[1] * 8 + bits[2] * 4 + bits[3] * 2 + bits[4];
      const mBits = bits.slice(5).join('');
      const val = decode(bits);
      out.sgn.textContent = s ? '−1' : '+1';
      out.exp.textContent = e === 0 ? 'denorm (−6)' : e === 15 ? 'special (15)' : `${e} − 7 = ${e - 7}`;
      out.val.textContent = Number.isNaN(val) ? 'NaN' : !Number.isFinite(val) ? (val > 0 ? '+Inf' : '−Inf') : val.toPrecision(4);

      verdict.textContent = e === 15
        ? (val !== val ? 'All exponent bits = 1 and non-zero mantissa → NaN.' : 'All exponent bits = 1 and mantissa = 0 → ±Inf.')
        : e === 0
          ? `Exponent bits = 0000 (denormalized): implicit leading bit is 0 → (${s ? '−1' : '+1'}) × 0.${mBits}₂ × 2⁻⁶.`
          : `Normalized: (${s ? '−1' : '+1'}) × 1.${mBits}₂ × 2^(${e - 7}) = ${val}.`;

      const ticks = [];
      for (let ei = 0; ei < 11; ei++) {
        for (let mi = 0; mi < 8; mi++) {
          const v = ei === 0 ? (mi / 8) * Math.pow(2, -6) : (1 + mi / 8) * Math.pow(2, ei - 7);
          if (v <= 8) ticks.push([v, 0.2, v, 0.7]);
        }
      }
      const series = [{ segs: ticks, c: 'var(--ind)', op: 0.45 }];
      if (Number.isFinite(val) && Math.abs(val) <= 8) series.push({ vline: Math.abs(val), c: 'var(--org)', solid: true });
      plot(fig, { x: [0, 8], y: [0, 1], xt: [0, 1, 2, 4, 8], yt: [], xl: 'Representable positive magnitudes on [0, 8]', series });
    }
    draw();
  }

  /* 16. Root-Finding Stepper: Newton, Secant, Bisection, Fixed-Point (Stats 102A Mod 4) */
  function mountRootFinding(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    let meth = 'newton';
    const tabs = el('div', { class: 'tabs' });
    const mBtns = [['newton', 'Newton–Raphson'], ['secant', 'Secant'], ['bisect', 'Bisection']].map(([k, l]) => {
      const b = el('button', { type: 'button', class: k === meth ? 'active' : '' }, l);
      b.addEventListener('click', () => { meth = k; mBtns.forEach((x) => x.classList.toggle('active', x === b)); draw(); });
      tabs.appendChild(b);
      return b;
    });
    const sX0 = slider('rfX0', 'Initial guess x₀', 0.2, 3.0, 0.1, 2.8, (v) => Number(v).toFixed(1));
    const sK = slider('rfK', 'Iterations shown', 1, 8, 1, 4, (v) => v);
    const verdict = el('div', { class: 'verdict' });
    left.append(tabs, sX0.wrap, sK.wrap, verdict);

    const { box, out } = statCards([
      ['xk', 'Current xₖ', 'var(--ind)'],
      ['fxk', '|f(xₖ)|', 'var(--org)'],
      ['err', '|xₖ − x*|', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig);
    root.append(left, right);

    const f = (x) => x * x * x - x - 2;
    const fp = (x) => 3 * x * x - 1;
    const xStar = 1.5213797068;

    function draw() {
      const x0 = parseFloat(sX0.inp.value), K = parseInt(sK.inp.value, 10);
      sX0.out.textContent = x0.toFixed(1); sK.out.textContent = String(K);
      const seq = [x0];
      const segs = [];
      if (meth === 'newton') {
        let x = x0;
        for (let k = 0; k < K; k++) {
          const xn = x - f(x) / fp(x);
          segs.push([x, 0, x, f(x)], [x, f(x), xn, 0]);
          x = xn;
          seq.push(x);
        }
      } else if (meth === 'secant') {
        let xm = Math.max(0.1, x0 - 0.5), x = x0;
        for (let k = 0; k < K; k++) {
          const denom = f(x) - f(xm);
          if (Math.abs(denom) < 1e-10) break;
          const xn = x - f(x) * (x - xm) / denom;
          segs.push([xm, f(xm), x, f(x)], [x, f(x), xn, 0]);
          xm = x; x = xn; seq.push(x);
        }
      } else {
        let a = 1.0, b = 2.5;
        for (let k = 0; k < K; k++) {
          const mid = 0.5 * (a + b);
          seq.push(mid);
          if (f(a) * f(mid) <= 0) b = mid; else a = mid;
        }
      }
      const last = seq[seq.length - 1];
      out.xk.textContent = last.toFixed(5);
      out.fxk.textContent = Math.abs(f(last)).toExponential(2);
      out.err.textContent = Math.abs(last - xStar).toExponential(2);

      const curve = [];
      for (let i = 0; i <= 70; i++) {
        const x = 0.1 + (i / 70) * 3.0;
        curve.push([x, f(x)]);
      }
      plot(fig, {
        x: [0.1, 3.1], y: [-4, 22], xt: [0.5, 1.5, 2.5], yt: [-3, 0, 10, 20],
        xl: 'f(x) = x³ − x − 2 (true root x* ≈ 1.5214)',
        series: [
          { hline: 0, c: 'var(--soft)' },
          { segs, c: 'var(--org)', dash: true },
          { pts: curve, c: 'var(--ind)', w: 2.4 },
          { pts: seq.map((xv) => [xv, f(xv), 4.5]), dots: true, line: false, c: 'var(--org)' },
        ],
      });
      verdict.textContent = meth === 'newton'
        ? 'Newton–Raphson achieves quadratic convergence when x₀ is close to x* and f′(x) ≠ 0.'
        : meth === 'secant'
          ? 'Secant approximates f′ with two previous points—superlinear (~1.618) without needing derivatives.'
          : 'Bisection halves the bracket every iteration—guaranteed linear convergence whenever f(a)f(b) < 0.';
    }
    [sX0.inp, sK.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 17. 2D Optimization Contour Explorer (Stats 102A Mod 5, Stats 102B Mod 1 & 2) */
  function mountOptim(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    let algo = 'gd';
    const tabs = el('div', { class: 'tabs' });
    const aBtns = [['gd', 'Gradient Descent'], ['cg', 'Conjugate Gradient'], ['newton', 'Newton'], ['coord', 'Coordinate Descent']].map(([k, l]) => {
      const b = el('button', { type: 'button', class: k === algo ? 'active' : '' }, l);
      b.addEventListener('click', () => { algo = k; aBtns.forEach((x) => x.classList.toggle('active', x === b)); draw(); });
      tabs.appendChild(b);
      return b;
    });
    const sEta = slider('optEta', 'Gradient step size α', 0.02, 0.42, 0.02, 0.14, (v) => Number(v).toFixed(2));
    const sCond = slider('optCond', 'Bowl conditioning κ (eccentricity)', 1, 10, 1, 5, (v) => `${v}×`);
    const verdict = el('div', { class: 'verdict' });
    left.append(tabs, sEta.wrap, sCond.wrap, verdict);

    const { box, out } = statCards([
      ['f', 'Final f(x)', 'var(--ind)'],
      ['steps', 'Steps plotted', 'var(--org)'],
      ['conv', 'Status', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig);
    root.append(left, right);

    function draw() {
      const eta = parseFloat(sEta.inp.value), kap = parseFloat(sCond.inp.value);
      sEta.out.textContent = eta.toFixed(2); sCond.out.textContent = `${kap}×`;
      // f(x, y) = 0.5 * (x^2 + kap * y^2)
      const f = (x, y) => 0.5 * (x * x + kap * y * y);
      const path = [[-3.5, 2.2]];
      let [x, y] = path[0];
      if (algo === 'cg') {
        let gx = x, gy = kap * y;
        let px = -gx, py = -gy;
        for (let k = 0; k < 2; k++) {
          const gg = gx * gx + gy * gy;
          if (gg < 1e-12) break;
          const denom = px * px + kap * py * py;
          const a = gg / denom;
          x += a * px; y += a * py;
          path.push([x, y]);
          const ngx = x, ngy = kap * y;
          const beta = (ngx * ngx + ngy * ngy) / gg;
          px = -ngx + beta * px;
          py = -ngy + beta * py;
          gx = ngx; gy = ngy;
        }
      } else {
        for (let k = 0; k < 20; k++) {
          if (algo === 'gd') {
            x = x - eta * x;
            y = y - eta * kap * y;
          } else if (algo === 'newton') {
            x = 0; y = 0;
          } else {
            if (k % 2 === 0) x = 0; else y = 0;
          }
          path.push([x, y]);
          if (Math.abs(x) > 12 || Math.abs(y) > 12) break;
        }
      }
      const fin = f(x, y);
      out.f.textContent = fin > 1e3 ? '> 1000' : fin.toExponential(2);
      out.steps.textContent = String(path.length - 1);
      const div = fin > 50;
      out.conv.textContent = div ? 'Diverges!' : fin < 1e-2 ? 'Converged' : 'Approaching';

      const series = [];
      for (const lvl of [1, 4, 9, 16]) {
        const ring = [];
        for (let i = 0; i <= 48; i++) {
          const th = (i / 48) * 2 * Math.PI;
          ring.push([Math.sqrt(2 * lvl) * Math.cos(th), Math.sqrt(2 * lvl / kap) * Math.sin(th)]);
        }
        series.push({ pts: ring, c: 'var(--soft)', w: 1, dash: true });
      }
      series.push({ pts: path, c: div ? 'var(--bad)' : 'var(--ind)', w: 2.3, dots: true, r: 3.5 });
      series.push({ pts: [[0, 0, 5]], dots: true, line: false, c: 'var(--ok)' });
      plot(fig, { x: [-4.5, 4.5], y: [-4.5, 4.5], xt: [-4, 0, 4], yt: [-4, 0, 4], xl: 'Trajectory on contours of f(x, y) = ½(x² + κy²)', series });
      verdict.className = `verdict ${div ? 'bad' : 'good'}`;
      verdict.textContent = algo === 'gd'
        ? (div ? `Step size α = ${eta.toFixed(2)} exceeds 2/κ = ${(2 / kap).toFixed(2)} along the steep axis — gradient descent explodes!` : `Notice zig-zagging when κ = ${kap} is large; steepest safe step is bounded by 2/κ = ${(2 / kap).toFixed(2)}.`)
        : algo === 'cg'
          ? `Conjugate Gradient builds A-conjugate directions (uᵀAv = 0) and reaches the 2D quadratic exact minimum in at most n = 2 steps without inverting H!`
          : algo === 'newton'
            ? 'Newton rescales by the inverse Hessian H⁻¹ and jumps straight to the quadratic minimum in 1 step.'
            : 'Coordinate descent optimizes one coordinate at a time (each move is axis-aligned).';
    }
    [sEta.inp, sCond.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 18. 1D Gaussian Mixture EM Stepper (Stats 102B Mod 3) */
  function mountEM(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sStep = slider('emStep', 'EM iterations', 0, 15, 1, 3, (v) => v);
    const verdict = el('div', { class: 'verdict' });
    left.append(sStep.wrap, verdict);

    const { box, out } = statCards([
      ['m1', 'μ̂₁', 'var(--ind)'],
      ['m2', 'μ̂₂', 'var(--org)'],
      ['pi', 'π̂₁', 'var(--ok)'],
      ['ll', 'Log-likelihood', 'var(--ind)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig);
    root.append(left, right);

    const data = [-2.4, -2.1, -1.9, -1.6, -1.3, -1.1, -0.8, 1.3, 1.7, 2.0, 2.2, 2.5, 2.7, 3.0];

    function draw() {
      const K = parseInt(sStep.inp.value, 10);
      sStep.out.textContent = String(K);
      let pi1 = 0.5, mu1 = -0.3, mu2 = 0.5, s1 = 1.5, s2 = 1.5;
      const g = (x, mu, sig) => normPDF((x - mu) / sig) / sig;
      for (let it = 0; it < K; it++) {
        // E-step
        const gam = data.map((x) => {
          const a = pi1 * g(x, mu1, s1), b = (1 - pi1) * g(x, mu2, s2);
          return a / (a + b);
        });
        // M-step
        const n1 = gam.reduce((a, b) => a + b, 0), n2 = data.length - n1;
        pi1 = n1 / data.length;
        mu1 = data.reduce((acc, x, i) => acc + gam[i] * x, 0) / n1;
        mu2 = data.reduce((acc, x, i) => acc + (1 - gam[i]) * x, 0) / n2;
        s1 = Math.sqrt(Math.max(0.15, data.reduce((acc, x, i) => acc + gam[i] * (x - mu1) ** 2, 0) / n1));
        s2 = Math.sqrt(Math.max(0.15, data.reduce((acc, x, i) => acc + (1 - gam[i]) * (x - mu2) ** 2, 0) / n2));
      }
      const ll = data.reduce((acc, x) => acc + Math.log(pi1 * g(x, mu1, s1) + (1 - pi1) * g(x, mu2, s2)), 0);
      out.m1.textContent = mu1.toFixed(2); out.m2.textContent = mu2.toFixed(2);
      out.pi.textContent = pi1.toFixed(2); out.ll.textContent = ll.toFixed(2);

      const c1 = [], c2 = [], mix = [];
      for (let i = 0; i <= 70; i++) {
        const x = -4 + (i / 70) * 8;
        const y1 = pi1 * g(x, mu1, s1), y2 = (1 - pi1) * g(x, mu2, s2);
        c1.push([x, y1]); c2.push([x, y2]); mix.push([x, y1 + y2]);
      }
      plot(fig, {
        x: [-4, 4], y: [0, 0.42], xt: [-3, -1, 1, 3], yt: [0, 0.2, 0.4],
        xl: '1D GMM fit across E-step / M-step iterations',
        series: [
          { pts: makeHist(data, -4, 4, 14), bars: true, c: 'var(--soft)', op: 0.25 },
          { pts: c1, c: 'var(--ind)', w: 2, dash: true },
          { pts: c2, c: 'var(--org)', w: 2, dash: true },
          { pts: mix, c: 'var(--ok)', w: 2.6 },
        ],
      });
      verdict.textContent = `At iteration ${K}, log-likelihood = ${ll.toFixed(2)}. Every EM iteration guarantees ℓ(θ^(t+1)) ≥ ℓ(θ^(t)).`;
    }
    sStep.inp.addEventListener('input', draw);
    draw();
  }

  /* 19. Ridge vs LASSO Constraint & Soft Thresholding (Stats 102B Mod 4) */
  function mountRidgeLasso(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sLam = slider('rlLam', 'Regularization budget t (smaller = stronger λ)', 0.4, 2.2, 0.05, 1.15, (v) => Number(v).toFixed(2));
    const sZ = slider('rlZ', 'Unpenalized OLS β̂₁ (for soft-threshold)', -2.5, 2.5, 0.1, 1.4, (v) => Number(v).toFixed(1));
    const verdict = el('div', { class: 'verdict' });
    left.append(sLam.wrap, sZ.wrap, verdict);

    const { box, out } = statCards([
      ['l1', 'LASSO β̂_L1(z)', 'var(--org)'],
      ['l2', 'Ridge β̂_L2(z)', 'var(--ind)'],
      ['gap', 'Soft-threshold cut', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--org)">Orange diamond: L₁ LASSO ball</span><span style="color:var(--ind)">Indigo circle: L₂ Ridge ball</span>'));
    root.append(left, right);

    function draw() {
      const t = parseFloat(sLam.inp.value), z = parseFloat(sZ.inp.value);
      sLam.out.textContent = t.toFixed(2); sZ.out.textContent = z.toFixed(1);
      const lam = Math.max(0.1, 2.2 - t);
      const bL1 = Math.sign(z) * Math.max(0, Math.abs(z) - lam);
      const bL2 = z / (1 + lam);

      out.l1.textContent = bL1.toFixed(2);
      out.l2.textContent = bL2.toFixed(2);
      out.gap.textContent = `|z| ≤ ${lam.toFixed(2)} → 0`;

      const circle = [], diamond = [[0, t], [t, 0], [0, -t], [-t, 0], [0, t]], ell = [];
      for (let i = 0; i <= 48; i++) {
        const th = (i / 48) * 2 * Math.PI;
        circle.push([t * Math.cos(th), t * Math.sin(th)]);
        // Tilted OLS contour centered at (0.7, 2.1)
        const u = 1.2 * Math.cos(th), v = 0.55 * Math.sin(th);
        const ca = Math.cos(0.45), sa = Math.sin(0.45);
        ell.push([0.75 + u * ca - v * sa, 2.05 + u * sa + v * ca]);
      }
      plot(fig, {
        x: [-2.6, 2.6], y: [-2.6, 3.2], xt: [-2, -1, 0, 1, 2], yt: [-2, 0, 2],
        xl: 'Constraint geometry in (β₁, β₂)',
        series: [
          { hline: 0, c: 'var(--soft)' },
          { vline: 0, c: 'var(--soft)' },
          { pts: circle, c: 'var(--ind)', w: 2.3 },
          { pts: diamond, c: 'var(--org)', w: 2.5 },
          { pts: ell, c: 'var(--ok)', w: 2, dash: true },
          { pts: [[0.75, 2.05, 5, 'var(--ok)']], dots: true, line: false, c: 'var(--ok)' },
        ],
      });
      verdict.textContent = Math.abs(z) <= lam
        ? `At z = ${z.toFixed(1)}, LASSO soft-thresholding sets β̂₁ exactly to 0, whereas Ridge shrinks smoothly to ${bL2.toFixed(2)}.`
        : `L₁ corners sit on the coordinate axes, making sparse intersections (β₁ = 0) far more likely than on the smooth L₂ circle.`;
    }
    [sLam.inp, sZ.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 20. KNN Bias-Variance Tradeoff (Stats 101C Mod 1) */
  function mountKnnBiasVar(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sK = slider('knnK', 'Neighborhood size k (smaller = more flexible)', 1, 25, 1, 5, (v) => v);
    const btn = el('button', { type: 'button' }, 'Resample train & test sets');
    const btns = el('div', { class: 'btns' }); btns.appendChild(btn);
    const verdict = el('div', { class: 'verdict' });
    left.append(sK.wrap, btns, verdict);

    const { box, out } = statCards([
      ['k', 'k (flexibility 1/k)', 'var(--ind)'],
      ['tr', 'Train MSE', 'var(--ok)'],
      ['te', 'Test MSE', 'var(--org)'],
    ]);
    const fig1 = el('div', { class: 'fig short' }, '<svg></svg>');
    const fig2 = el('div', { class: 'fig short', style: 'margin-top:10px' }, '<svg></svg>');
    right.append(box, fig1, fig2, el('div', { class: 'key' }, '<span style="color:var(--ok)">Green: Train MSE</span><span style="color:var(--org)">Orange: Test MSE (U-curve)</span>'));
    root.append(left, right);

    const fTrue = (x) => 1.6 * Math.sin(1.4 * x) + 0.15 * x;
    let tr = [], te = [];
    function genData() {
      tr = Array.from({ length: 35 }, (_, i) => {
        const x = (i / 34) * 5;
        return [x, fTrue(x) + rn() * 0.55];
      });
      te = Array.from({ length: 35 }, (_, i) => {
        const x = 0.07 + (i / 34) * 4.86;
        return [x, fTrue(x) + rn() * 0.55];
      });
    }
    genData();

    function knnPred(xq, k) {
      const dists = tr.map(([x, y]) => [Math.abs(x - xq), y]).sort((a, b) => a[0] - b[0]);
      let s = 0;
      for (let i = 0; i < k; i++) s += dists[i][1];
      return s / k;
    }

    function draw() {
      const k = parseInt(sK.inp.value, 10);
      sK.out.textContent = String(k);
      const mse = (arr, kk) => mean(arr.map(([x, y]) => (y - knnPred(x, kk)) ** 2));
      const trM = mse(tr, k), teM = mse(te, k);
      out.k.textContent = `${k} (${(1 / k).toFixed(2)})`;
      out.tr.textContent = trM.toFixed(3);
      out.te.textContent = teM.toFixed(3);

      const fitCurve = [], trueCurve = [];
      for (let i = 0; i <= 70; i++) {
        const x = (i / 70) * 5;
        fitCurve.push([x, knnPred(x, k)]);
        trueCurve.push([x, fTrue(x)]);
      }
      plot(fig1, {
        x: [0, 5], y: [-3.2, 3.6], xt: [0, 1, 2, 3, 4, 5], yt: [-2, 0, 2],
        xl: `KNN regression fit (k = ${k}) vs. true signal`,
        series: [
          { pts: trueCurve, c: 'var(--soft)', dash: true, w: 1.8 },
          { pts: fitCurve, c: 'var(--ind)', w: 2.5 },
          { pts: tr, dots: true, line: false, c: 'var(--ok)', r: 3.3 },
        ],
      });

      const trCurve = [], teCurve = [];
      for (let kk = 1; kk <= 25; kk++) {
        trCurve.push([kk, mse(tr, kk)]);
        teCurve.push([kk, mse(te, kk)]);
      }
      const ymax = Math.max(0.8, ...teCurve.map((p) => p[1])) * 1.1;
      plot(fig2, {
        x: [1, 25], y: [0, ymax], xt: [1, 5, 10, 15, 20, 25], yt: [0, +(ymax / 2).toFixed(2), +ymax.toFixed(2)],
        xl: 'Neighborhood size k (left = high variance, right = high bias)',
        series: [
          { pts: trCurve, c: 'var(--ok)', w: 2.2 },
          { pts: teCurve, c: 'var(--org)', w: 2.5 },
          { vline: k, c: 'var(--ind)', solid: true },
        ],
      });
      verdict.textContent = k <= 2
        ? `Low k = ${k} memorizes training noise (low bias, high variance): Train MSE is tiny (${trM.toFixed(2)}), Test MSE climbs (${teM.toFixed(2)}).`
        : k >= 18
          ? `Large k = ${k} oversmooths peaks and valleys (high bias, low variance).`
          : `Moderate k = ${k} balances bias and variance near the bottom of the test-error U-curve.`;
    }
    sK.inp.addEventListener('input', draw);
    btn.addEventListener('click', () => { genData(); draw(); });
    draw();
  }

  /* 21. Decision Tree Impurity & Split Threshold (Stats 101C Mod 4) */
  function mountTreeSplits(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sCut = slider('trCut', 'Candidate split threshold x ≤ t', 0.5, 9.5, 0.25, 5.0, (v) => Number(v).toFixed(2));
    const verdict = el('div', { class: 'verdict' });
    left.append(sCut.wrap, verdict);

    const { box, out } = statCards([
      ['giniL', 'Left Gini', 'var(--ind)'],
      ['giniR', 'Right Gini', 'var(--org)'],
      ['wgini', 'Weighted Gini', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--ok)">Green dots: Class 1</span><span style="color:var(--org)">Orange dots: Class 0</span>'));
    root.append(left, right);

    const pts = [
      [1.0, 0], [1.4, 0], [1.9, 0], [2.2, 0], [2.8, 1], [3.1, 0], [3.6, 0], [4.1, 0], [4.5, 0],
      [5.2, 1], [5.7, 1], [6.1, 1], [6.4, 0], [6.9, 1], [7.4, 1], [7.9, 1], [8.5, 1], [9.1, 1],
    ];
    const gini = (arr) => {
      if (!arr.length) return 0;
      const p = mean(arr.map((a) => a[1]));
      return 2 * p * (1 - p);
    };

    function draw() {
      const t = parseFloat(sCut.inp.value);
      sCut.out.textContent = t.toFixed(2);
      const wg = (cut) => {
        const L = pts.filter((p) => p[0] <= cut), R = pts.filter((p) => p[0] > cut);
        return (L.length * gini(L) + R.length * gini(R)) / pts.length;
      };
      const L = pts.filter((p) => p[0] <= t), R = pts.filter((p) => p[0] > t);
      const gL = gini(L), gR = gini(R), wG = wg(t);
      out.giniL.textContent = gL.toFixed(3);
      out.giniR.textContent = gR.toFixed(3);
      out.wgini.textContent = wG.toFixed(3);

      const curve = [];
      let bestT = 0.5, bestG = 99;
      for (let c = 0.5; c <= 9.5; c += 0.25) {
        const val = wg(c);
        curve.push([c, val]);
        if (val < bestG) { bestG = val; bestT = c; }
      }
      plot(fig, {
        x: [0, 10], y: [-0.08, 0.56], xt: [0, 2.5, 5, 7.5, 10], yt: [0, 0.25, 0.5],
        xl: 'Split threshold t vs. weighted Gini impurity',
        series: [
          { pts: curve, c: 'var(--ind)', w: 2.5 },
          { vline: t, c: 'var(--org)', solid: true },
          { pts: pts.map(([x, y]) => [x, y === 1 ? 0.51 : -0.04, 4.5, y ? 'var(--ok)' : 'var(--org)']), dots: true, line: false, c: 'var(--ink)' },
        ],
      });
      verdict.className = `verdict ${Math.abs(t - bestT) <= 0.3 ? 'good' : ''}`;
      verdict.textContent = `Weighted Gini = ${wG.toFixed(3)} at t = ${t.toFixed(2)} (lowest impurity near t = ${bestT.toFixed(2)} with Gini = ${bestG.toFixed(3)}).`;
    }
    sCut.inp.addEventListener('input', draw);
    draw();
  }

  /* 22. PCA Variance Maximization & Eigenvector Direction (Stats 102B Mod 4) */
  function mountPCA(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sTh = slider('pcaTh', 'Projection direction θ (degrees)', 0, 180, 2, 20, (v) => `${v}°`);
    const sRho = slider('pcaRho', 'Predictor correlation ρ', -0.9, 0.9, 0.05, 0.8, (v) => Number(v).toFixed(2));
    const verdict = el('div', { class: 'verdict' });
    left.append(sTh.wrap, sRho.wrap, verdict);

    const { box, out } = statCards([
      ['pvar', 'Projected Var uᵀSu', 'var(--ind)'],
      ['lam1', 'Max λ₁ (PC1)', 'var(--ok)'],
      ['pct', '% Variance Kept', 'var(--org)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--ind)">Indigo line: unit vector u(θ)</span><span style="color:var(--org)">Orange dashed: optimal PC1 eigenvector u₁</span>'));
    root.append(left, right);

    const base = Array.from({ length: 40 }, () => [rn(), rn()]);
    function draw() {
      const th = (parseFloat(sTh.inp.value) * Math.PI) / 180;
      const rho = parseFloat(sRho.inp.value);
      sTh.out.textContent = `${sTh.inp.value}°`; sRho.out.textContent = rho.toFixed(2);
      const pts = base.map(([z1, z2]) => [1.3 * z1, 0.9 * (rho * z1 + Math.sqrt(Math.max(0.01, 1 - rho * rho)) * z2)]);
      const mx = mean(pts.map((p) => p[0])), my = mean(pts.map((p) => p[1]));
      const cpts = pts.map(([x, y]) => [x - mx, y - my]);
      const n = cpts.length - 1;
      const s11 = cpts.reduce((a, p) => a + p[0] * p[0], 0) / n;
      const s22 = cpts.reduce((a, p) => a + p[1] * p[1], 0) / n;
      const s12 = cpts.reduce((a, p) => a + p[0] * p[1], 0) / n;
      const tr = s11 + s22, det = s11 * s22 - s12 * s12;
      const disc = Math.sqrt(Math.max(0, 0.25 * tr * tr - det));
      const lam1 = 0.5 * tr + disc;
      const th1 = Math.atan2(lam1 - s11, s12);
      const ux = Math.cos(th), uy = Math.sin(th);
      const pvar = ux * ux * s11 + 2 * ux * uy * s12 + uy * uy * s22;
      out.pvar.textContent = pvar.toFixed(3);
      out.lam1.textContent = lam1.toFixed(3);
      out.pct.textContent = `${((100 * pvar) / tr).toFixed(1)}%`;

      const segs = cpts.slice(0, 20).map(([x, y]) => {
        const pr = x * ux + y * uy;
        return [x, y, pr * ux, pr * uy];
      });
      plot(fig, {
        x: [-4, 4], y: [-4, 4], xt: [-3, 0, 3], yt: [-3, 0, 3],
        xl: 'Maximize uᵀSu subject to ‖u‖² = 1 → Su = λ₁u',
        series: [
          { segs, c: 'var(--soft)', w: 1, dash: true, op: 0.45 },
          { segs: [[-4 * Math.cos(th1), -4 * Math.sin(th1), 4 * Math.cos(th1), 4 * Math.sin(th1)]], c: 'var(--org)', w: 2, dash: true },
          { segs: [[-4 * ux, -4 * uy, 4 * ux, 4 * uy]], c: 'var(--ind)', w: 2.8 },
          { pts: cpts.map(([x, y]) => [x, y, 3.6, 'var(--ink)']), dots: true, line: false, c: 'var(--ink)' },
        ],
      });
      const deg1 = ((th1 * 180) / Math.PI + 180) % 180;
      verdict.className = `verdict ${Math.abs(((parseFloat(sTh.inp.value) - deg1 + 270) % 180) - 90) > 80 ? 'good' : ''}`;
      verdict.textContent = `uᵀSu = ${pvar.toFixed(3)} out of total variance ${tr.toFixed(3)}; PC1 eigenvector points near ${deg1.toFixed(0)}° (λ₁ = ${lam1.toFixed(3)}).`;
    }
    [sTh.inp, sRho.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 23. Omitted Variable Bias vs. Variance Tradeoff (Christou 100C Mod 4) */
  function mountOVB(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sRho = slider('ovbRho', 'Corr(x₁, z) between kept & omitted', -0.9, 0.9, 0.05, 0.7, (v) => Number(v).toFixed(2));
    const sB2 = slider('ovbB2', 'Omitted true coefficient β₂', -2.5, 2.5, 0.25, 1.5, (v) => Number(v).toFixed(2));
    const verdict = el('div', { class: 'verdict' });
    left.append(sRho.wrap, sB2.wrap, verdict);

    const { box, out } = statCards([
      ['bias', 'OVB Bias (ρ·β₂)', 'var(--org)'],
      ['sdFull', 'SE(β̂₁ full)', 'var(--ind)'],
      ['sdRed', 'SE(β̂₁ reduced)', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--ind)">Indigo: Unbiased full-model β̂₁</span><span style="color:var(--org)">Orange: Reduced-model β̂₁ (narrower, shifted by OVB)</span>'));
    root.append(left, right);

    function draw() {
      const rho = parseFloat(sRho.inp.value), b2 = parseFloat(sB2.inp.value);
      sRho.out.textContent = rho.toFixed(2); sB2.out.textContent = b2.toFixed(2);
      const b1True = 2.0, n = 40, sig = 1.6;
      const bias = rho * b2;
      const seRed = sig / Math.sqrt(n);
      const seFull = sig / Math.sqrt(n * Math.max(0.05, 1 - rho * rho));
      out.bias.textContent = (bias >= 0 ? '+' : '') + bias.toFixed(2);
      out.sdFull.textContent = seFull.toFixed(3);
      out.sdRed.textContent = seRed.toFixed(3);

      const cFull = [], cRed = [];
      for (let i = 0; i <= 140; i++) {
        const x = -1.5 + (i / 140) * 7.0;
        cFull.push([x, normPDF((x - b1True) / seFull) / seFull]);
        cRed.push([x, normPDF((x - (b1True + bias)) / seRed) / seRed]);
      }
      const ym = Math.max(2.0, ...cFull.map((p) => p[1]), ...cRed.map((p) => p[1])) * 1.12;
      plot(fig, {
        x: [-1.5, 5.5], y: [0, ym], xt: [-1, 0, 2, 4], yt: [0, 1, 2],
        xl: 'Sampling distribution of β̂₁ around true β₁ = 2.0',
        series: [
          { pts: cFull, area: true, c: 'var(--ind)', op: 0.18 },
          { pts: cRed, area: true, c: 'var(--org)', op: 0.18 },
          { pts: cFull, c: 'var(--ind)', w: 2.5 },
          { pts: cRed, c: 'var(--org)', w: 2.5 },
          { vline: b1True, c: 'var(--ok)', solid: true },
        ],
      });
      verdict.className = `verdict ${Math.abs(bias) > 0.25 ? 'bad' : 'good'}`;
      verdict.textContent = `E[β̂_red] = ${(b1True + bias).toFixed(2)} (true β₁ = 2.00). Variance drops (${(seRed ** 2).toFixed(3)} vs ${(seFull ** 2).toFixed(3)}), at the cost of ${Math.abs(bias).toFixed(2)} bias!`;
    }
    [sRho.inp, sB2.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 24. OLS vs. Weighted Least Squares / GLS (Christou 100C Mod 5) */
  function mountWLS(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sPow = slider('wlsPow', 'Heteroskedasticity Var(εᵢ) ∝ xᵢ^γ', 0, 3, 0.5, 2.0, (v) => `x^${Number(v).toFixed(1)}`);
    const btn = el('button', { type: 'button' }, 'Resample data');
    const verdict = el('div', { class: 'verdict' });
    left.append(sPow.wrap, btn, verdict);

    const { box, out } = statCards([
      ['bOls', 'OLS slope b₁', 'var(--org)'],
      ['bWls', 'WLS slope b̂₁', 'var(--ind)'],
      ['seRatio', 'SE(WLS)/SE(OLS)', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--ind)">Indigo: WLS/GLS (weights 1/σᵢ²)</span><span style="color:var(--org)">Orange dashed: unweighted OLS</span>'));
    root.append(left, right);

    const xs = Array.from({ length: 28 }, (_, i) => 0.8 + i * 0.32);
    let zs = xs.map(() => rn());
    function draw() {
      const gam = parseFloat(sPow.inp.value);
      sPow.out.textContent = `x^${gam.toFixed(1)}`;
      const vars = xs.map((x) => Math.pow(x, gam));
      const ws = vars.map((v) => 1 / v);
      const ys = xs.map((x, i) => 2.0 + 1.2 * x + 0.55 * Math.sqrt(vars[i]) * zs[i]);

      // OLS
      const mx = mean(xs), my = mean(ys);
      const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
      const b1Ols = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / sxx;
      const b0Ols = my - b1Ols * mx;
      // WLS
      const sw = ws.reduce((a, w) => a + w, 0);
      const mwx = ws.reduce((a, w, i) => a + w * xs[i], 0) / sw;
      const mwy = ws.reduce((a, w, i) => a + w * ys[i], 0) / sw;
      const wsxx = ws.reduce((a, w, i) => a + w * (xs[i] - mwx) ** 2, 0);
      const b1Wls = ws.reduce((a, w, i) => a + w * (xs[i] - mwx) * (ys[i] - mwy), 0) / wsxx;
      const b0Wls = mwy - b1Wls * mwx;

      // Exact theoretical Var(b1_OLS) / Var(b1_WLS) ratio
      const varOls = xs.reduce((a, x, i) => a + ((x - mx) ** 2) * vars[i], 0) / (sxx * sxx);
      const varWls = 1 / wsxx;
      out.bOls.textContent = b1Ols.toFixed(3);
      out.bWls.textContent = b1Wls.toFixed(3);
      out.seRatio.textContent = Math.sqrt(varWls / varOls).toFixed(2);

      const x0 = 0.5, x1 = 10.0;
      plot(fig, {
        x: [0, 10.5], y: [-5, 22], xt: [0, 3, 6, 9], yt: [-5, 5, 15],
        xl: 'x (noise fans out as x^(γ/2); true slope = 1.20)',
        series: [
          { pts: xs.map((x, i) => [x, ys[i], 4, 'var(--ink)']), dots: true, line: false, c: 'var(--ink)' },
          { pts: [[x0, b0Ols + b1Ols * x0], [x1, b0Ols + b1Ols * x1]], c: 'var(--org)', w: 2.2, dash: true },
          { pts: [[x0, b0Wls + b1Wls * x0], [x1, b0Wls + b1Wls * x1]], c: 'var(--ind)', w: 2.8 },
        ],
      });
      verdict.className = 'verdict good';
      verdict.textContent = gam === 0
        ? 'When γ = 0 (homoskedastic), V = I so OLS and GLS are identical.'
        : `Under Cov(ε) = σ²V, GLS weights points by 1/x^${gam.toFixed(1)}, reducing slope SD by ${((1 - Math.sqrt(varWls / varOls)) * 100).toFixed(0)}%.`;
    }
    sPow.inp.addEventListener('input', draw);
    btn.addEventListener('click', () => { zs = xs.map(() => rn()); draw(); });
    draw();
  }

  /* 25. Classification Threshold, TPR/FPR & F1 Explorer (Stats 101C Week 4 / Mod 5) */
  function mountConfMetrics(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sTau = slider('cmTau', 'Decision threshold τ (predict + if score ≥ τ)', -1.5, 2.5, 0.1, 0.5, (v) => Number(v).toFixed(1));
    const sSep = slider('cmSep', 'Class separation (mean shift μ₊)', 0.5, 3.0, 0.2, 1.6, (v) => Number(v).toFixed(1));
    const verdict = el('div', { class: 'verdict' });
    left.append(sTau.wrap, sSep.wrap, verdict);

    const { box, out } = statCards([
      ['tpr', 'Recall / TPR', 'var(--ind)'],
      ['prec', 'Precision', 'var(--ok)'],
      ['f1', 'F₁ Score', 'var(--org)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig, el('div', { class: 'key' }, '<span style="color:var(--soft)">Gray: Class 0 score N(0,1)</span><span style="color:var(--ind)">Indigo: Class 1 score N(μ₊, 1)</span>'));
    root.append(left, right);

    function draw() {
      const tau = parseFloat(sTau.inp.value), sep = parseFloat(sSep.inp.value);
      sTau.out.textContent = tau.toFixed(1); sSep.out.textContent = sep.toFixed(1);
      const prev = 0.3;
      const tpr = 1 - normCDF(tau - sep);
      const fpr = 1 - normCDF(tau);
      const tp = prev * tpr, fn = prev * (1 - tpr), fp = (1 - prev) * fpr;
      const prec = tp / Math.max(1e-9, tp + fp);
      const f1 = (2 * prec * tpr) / Math.max(1e-9, prec + tpr);
      out.tpr.textContent = tpr.toFixed(3);
      out.prec.textContent = prec.toFixed(3);
      out.f1.textContent = f1.toFixed(3);

      const c0 = [], c1 = [], shTp = [];
      for (let i = 0; i <= 140; i++) {
        const x = -3.0 + (i / 140) * 7.5;
        const y0 = normPDF(x), y1 = normPDF(x - sep);
        c0.push([x, y0]); c1.push([x, y1]);
        if (x >= tau) shTp.push([x, y1]);
      }
      plot(fig, {
        x: [-3, 4.5], y: [0, 0.45], xt: [-2, 0, 2, 4], yt: [0, 0.2, 0.4],
        xl: 'Model score vs. classification cutoff τ (30% positive base rate)',
        series: [
          { pts: shTp, area: true, c: 'var(--ind)', op: 0.25 },
          { pts: c0, c: 'var(--soft)', w: 2, dash: true },
          { pts: c1, c: 'var(--ind)', w: 2.5 },
          { vline: tau, c: 'var(--org)', solid: true },
        ],
      });
      verdict.className = 'verdict good';
      verdict.textContent = `At τ = ${tau.toFixed(1)}: Specificity = ${(1 - fpr).toFixed(3)}, FPR = ${fpr.toFixed(3)}, Harmonic F₁ = ${f1.toFixed(3)}.`;
    }
    [sTau.inp, sSep.inp].forEach((i) => i.addEventListener('input', draw));
    draw();
  }

  /* 26. Monopoly Board Simulation & Stateful Markov Visits (Stats 102A Mod 6) */
  function mountMonopolySim(root) {
    root.innerHTML = '';
    const left = el('div', { class: 'card' });
    const right = el('div', { class: 'card' });
    const sTurns = slider('mnTurns', 'Simulated turns', 500, 10000, 500, 3000, (v) => v);
    let jailRule = true;
    const btnJail = el('button', { type: 'button', class: 'active' }, 'Jail Rule: ON (space 31 → 11)');
    const btnRun = el('button', { type: 'button' }, 'Re-simulate Monopoly');
    const btns = el('div', { class: 'btns' }, '');
    btns.append(btnJail, btnRun);
    const verdict = el('div', { class: 'verdict' });
    left.append(sTurns.wrap, btns, verdict);

    const { box, out } = statCards([
      ['jail', 'Jail (#11) %', 'var(--bad)'],
      ['ill', 'Illinois Ave (#25) %', 'var(--ind)'],
      ['go', 'Go (#1) %', 'var(--ok)'],
    ]);
    const fig = el('div', { class: 'fig' }, '<svg></svg>');
    right.append(box, fig);
    root.append(left, right);

    function draw() {
      const N = parseInt(sTurns.inp.value, 10);
      sTurns.out.textContent = String(N);
      const cnt = new Array(40).fill(0);
      let pos = 0, dblStreak = 0; // 0-indexed: 0=Go, 10=Jail, 24=Illinois, 30=GoToJail, 39=Boardwalk
      const chancePos = new Set([7, 22, 36]);
      for (let t = 0; t < N; t++) {
        const d1 = 1 + Math.floor(Math.random() * 6);
        const d2 = 1 + Math.floor(Math.random() * 6);
        dblStreak = (d1 === d2) ? dblStreak + 1 : 0;
        if (jailRule && dblStreak === 3) {
          pos = 10; dblStreak = 0;
        } else {
          pos = (pos + d1 + d2) % 40;
          if (jailRule && pos === 30) pos = 10;
          else if (jailRule && chancePos.has(pos)) {
            const c = Math.floor(Math.random() * 15);
            if (c === 0) pos = 0; // Go
            else if (c === 1) pos = 24; // Illinois
            else if (c === 2) pos = 11; // St Charles
            else if (c === 3) pos = 39; // Boardwalk
            else if (c === 4) pos = 5; // Reading RR
            else if (c === 5) pos = 10; // Jail
          }
        }
        cnt[pos]++;
      }
      const pct = cnt.map((c) => (100 * c) / N);
      out.jail.textContent = `${pct[10].toFixed(2)}%`;
      out.ill.textContent = `${pct[24].toFixed(2)}%`;
      out.go.textContent = `${pct[0].toFixed(2)}%`;
      const bars = pct.map((v, i) => [i + 1, v]);
      const ym = Math.max(4.5, ...pct) * 1.12;
      plot(fig, {
        x: [0.5, 40.5], y: [0, ym], xt: [1, 11, 21, 25, 31, 40], yt: [0, 2, 4, 6],
        xl: 'Monopoly space (1 = Go, 11 = Jail, 25 = Illinois, 31 = Go to Jail, 40 = Boardwalk)',
        series: [
          { pts: bars, bars: true, c: 'var(--ind)', op: 0.65 },
          { hline: 2.5, c: 'var(--org)' },
        ],
      });
      verdict.className = 'verdict good';
      verdict.textContent = jailRule
        ? `Notice Jail (#11) absorbs ${pct[10].toFixed(2)}% of landings (well above the uniform 2.50% orange line) via Go to Jail (#31), 3 doubles, and Chance.`
        : 'With Go to Jail & Chance routing disabled, every space approaches the uniform 2.50% stationary probability.';
    }
    btnJail.addEventListener('click', () => {
      jailRule = !jailRule;
      btnJail.classList.toggle('active', jailRule);
      btnJail.textContent = jailRule ? 'Jail Rule: ON (space 31 → 11)' : 'Jail Rule: OFF (pure cycle)';
      draw();
    });
    sTurns.inp.addEventListener('input', draw);
    btnRun.addEventListener('click', draw);
    draw();
  }

  const REGISTRY = {
    'skew-center': mountSkewCenter,
    'ols-residuals': (r) => mountOls(r, 'ci-pi'),
    'leverage-cooks': (r) => mountOls(r, 'leverage'),
    'bayes-test': mountBayes,
    'clt-sampling': mountCLT,
    'ci-htest': mountCIHtest,
    'group-mosaic': mountGroupMosaic,
    'perm-boot': mountPermBoot,
    'boxcox-transform': mountBoxCox,
    'vif-collinearity': mountVIF,
    'logistic-glm': mountLogistic,
    'colspace-proj': mountColspace,
    'ftest-linear': mountFTest,
    'r-vectorize': mountRVectorize,
    'regex-lab': mountRegex,
    'minifloat': mountMiniFloat,
    'root-finding': mountRootFinding,
    'optim-contour': mountOptim,
    'em-gmm': mountEM,
    'ridge-lasso': mountRidgeLasso,
    'knn-biasvar': mountKnnBiasVar,
    'tree-splits': mountTreeSplits,
    'pca-proj': mountPCA,
    'ovb-bias': mountOVB,
    'gls-wls': mountWLS,
    'conf-metrics': mountConfMetrics,
    'monopoly-sim': mountMonopolySim,
  };

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.bench[data-lab]').forEach((node) => {
      const fn = REGISTRY[node.dataset.lab];
      if (fn) fn(node);
    });
  });
})();
