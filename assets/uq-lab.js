/* Anytime-valid prediction interval lab. Needs uq-core.js loaded first.
 * Markup: <div class="uq-lab"></div>
 */
(() => {
  'use strict';
  const U = window.UQCore;
  const M = U.METHODS;
  const NAMES = { conformal: 'Conformal', aci: 'ACI', pac: 'Time-uniform PAC' };
  const DESC = {
    conformal: 'Split conformal on all past errors. Valid at any fixed time when the data are exchangeable.',
    aci: 'Adaptive conformal inference. Nudges its level after every hit or miss, so it covers 90% on average over time, even under shifts.',
    pac: 'Exact binomial order statistic with error budget spent over time. With 95% probability every interval holds at least 90% content at once, so any stopping rule is safe when data are i.i.d.',
  };
  const RULE_ORDER = ['average', 'fixed', 'bigError', 'afterMiss', 'narrow'];
  const BATCH = 1000;

  const el = (tag, attrs = {}, html) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) k === 'class' ? (e.className = v) : e.setAttribute(k, v);
    if (html != null) e.innerHTML = html;
    return e;
  };
  const pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`;

  class Lab {
    constructor(root) {
      this.root = root;
      this.scenario = 'ar1';
      this.rule = 'bigError';
      this.seed = 11;
      this.build();
      this.newPath();
      this.restartMC();
    }

    colors() {
      const cs = getComputedStyle(this.root), v = (n) => cs.getPropertyValue(n).trim();
      return {
        m: { conformal: v('--uq-c1'), aci: v('--uq-c2'), pac: v('--uq-c3') },
        ink: v('--uq-ink'), soft: v('--uq-soft'), muted: v('--uq-muted'), grid: v('--uq-grid'),
        dot: v('--uq-dot'), surface: v('--uq-surface'), target: v('--uq-target'), hl: v('--uq-hl'),
      };
    }

    build() {
      const r = this.root;
      r.innerHTML = '';
      // Controls
      const ctl = el('div', { class: 'uq-controls' });
      const scen = el('fieldset', { class: 'uq-field' });
      scen.appendChild(el('legend', {}, '1. Pick the data'));
      const sg = el('div', { class: 'uq-chips' });
      this.scenBtns = Object.entries(U.SCENARIOS).map(([k, s]) => {
        const b = el('button', { type: 'button', 'aria-pressed': String(k === this.scenario), title: s.blurb }, s.label);
        b.addEventListener('click', () => { this.scenario = k; this.scenBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); this.newPath(); this.restartMC(); });
        sg.appendChild(b);
        return b;
      });
      scen.appendChild(sg);
      this.scenBlurb = el('p', { class: 'uq-blurb' });
      scen.appendChild(this.scenBlurb);

      const rules = el('fieldset', { class: 'uq-field' });
      rules.appendChild(el('legend', {}, '2. Pick when to stop'));
      const rg = el('div', { class: 'uq-chips' });
      this.ruleBtns = RULE_ORDER.filter((k) => k !== 'average').map((k) => {
        const b = el('button', { type: 'button', 'aria-pressed': String(k === this.rule), title: U.RULES[k].blurb }, U.RULES[k].label);
        b.addEventListener('click', () => { this.rule = k; this.ruleBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); this.renderAll(); });
        rg.appendChild(b);
        return b;
      });
      rules.appendChild(rg);
      this.ruleBlurb = el('p', { class: 'uq-blurb' });
      rules.appendChild(this.ruleBlurb);
      ctl.append(scen, rules);
      r.appendChild(ctl);

      // One path
      const p1 = el('section', { class: 'uq-panel' });
      const h1 = el('div', { class: 'uq-panel-head' });
      h1.appendChild(el('h3', {}, 'One stream of forecast errors'));
      const newBtn = el('button', { type: 'button' }, 'New stream');
      newBtn.addEventListener('click', () => { this.seed = Math.floor(Math.random() * 1e9); this.newPath(); });
      h1.appendChild(newBtn);
      p1.appendChild(h1);
      this.legend = el('div', { class: 'uq-legend' });
      p1.appendChild(this.legend);
      this.pathCv = el('canvas', { class: 'uq-path', role: 'img', 'aria-label': 'Forecast errors with each method’s interval and stopping points' });
      p1.appendChild(this.pathCv);
      this.pathNote = el('p', { class: 'uq-note', 'aria-live': 'polite' });
      p1.appendChild(this.pathNote);
      r.appendChild(p1);

      // Many paths
      const p2 = el('section', { class: 'uq-panel' });
      const h2 = el('div', { class: 'uq-panel-head' });
      h2.appendChild(el('h3', {}, 'Coverage at the stopping time, over many streams'));
      this.moreBtn = el('button', { type: 'button' }, `Run ${BATCH.toLocaleString()} more`);
      this.moreBtn.addEventListener('click', () => this.runMC(BATCH));
      h2.appendChild(this.moreBtn);
      p2.appendChild(h2);
      this.mcStatus = el('p', { class: 'uq-note uq-mc-status', 'aria-live': 'polite' });
      p2.appendChild(this.mcStatus);
      this.dotCv = el('canvas', { class: 'uq-dots', role: 'img', 'aria-label': 'Coverage by stopping rule and method; the same numbers are in the table below' });
      p2.appendChild(this.dotCv);
      this.takeaway = el('p', { class: 'uq-takeaway' });
      p2.appendChild(this.takeaway);
      const det = el('details', { class: 'uq-table-wrap' });
      det.appendChild(el('summary', {}, 'Show the numbers'));
      this.table = el('table', { class: 'uq-table' });
      det.appendChild(this.table);
      p2.appendChild(det);
      r.appendChild(p2);

      this.tip = el('div', { class: 'uq-tip', hidden: '' });
      r.appendChild(this.tip);

      for (const cv of [this.pathCv, this.dotCv]) {
        new ResizeObserver(() => this.renderAll()).observe(cv);
        cv.addEventListener('pointermove', (e) => this.hoverAt(e, cv));
        cv.addEventListener('pointerleave', () => { this.hover = null; this.tip.hidden = true; this.renderAll(); });
      }
    }

    newPath() {
      this.path = U.runPath(this.scenario, this.seed);
      this.stops = Object.fromEntries(M.map((m) => [m, U.stopTimes(this.path, m)]));
      this.renderAll();
    }

    restartMC() {
      this.tally = U.newTally();
      this.mcSeed = 100000;
      this.runMC(BATCH);
    }

    runMC(n) {
      const token = (this.mcToken = {});
      let left = n;
      this.moreBtn.disabled = true;
      const chunk = () => {
        if (token !== this.mcToken) return; // superseded by a new scenario
        const t0 = performance.now();
        while (left > 0 && performance.now() - t0 < 24) {
          U.addPath(this.tally, U.runPath(this.scenario, this.mcSeed++));
          left--;
        }
        this.renderMC();
        if (left > 0) requestAnimationFrame(chunk);
        else this.moreBtn.disabled = false;
      };
      requestAnimationFrame(chunk);
    }

    fit(cv) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      return dpr;
    }

    renderAll() {
      this.scenBlurb.textContent = U.SCENARIOS[this.scenario].blurb;
      this.ruleBlurb.textContent = U.RULES[this.rule].blurb;
      const C = this.colors();
      this.legend.innerHTML = M.map((m) => `<span><i style="background:${C.m[m]}"></i>${NAMES[m]}</span>`).join('') + '<span><i class="uq-lg-dot"></i>Forecast error</span>';
      this.drawPath();
      this.renderMC();
    }

    /* ---------- One path ---------- */

    drawPath() {
      const cv = this.pathCv, x = cv.getContext('2d'), dpr = this.fit(cv), C = this.colors();
      const P = this.path, T = P.T;
      const A = { l: 34 * dpr, r: cv.width - 10 * dpr, t: 10 * dpr, b: cv.height - 22 * dpr };
      let ymax = 4;
      for (let t = 1; t <= T; t++) ymax = Math.max(ymax, Math.min(9, Math.abs(P.e[t]) * 1.05));
      for (const m of M) for (let t = P.warmup + 1; t <= T; t++) if (isFinite(P.R[m][t])) ymax = Math.max(ymax, Math.min(9, P.R[m][t] * 1.05));
      const X = (t) => A.l + (t - 1) / (T - 1) * (A.r - A.l);
      const Y = (v) => (A.t + A.b) / 2 - Math.max(-ymax, Math.min(ymax, v)) / ymax * (A.b - A.t) / 2;
      this.pathScale = { X, A, T };
      x.clearRect(0, 0, cv.width, cv.height);
      // warm-up shading and axes
      x.fillStyle = C.grid; x.globalAlpha = 0.45; x.fillRect(A.l, A.t, X(P.warmup) - A.l, A.b - A.t); x.globalAlpha = 1;
      x.font = `${11 * dpr}px Inter, system-ui, sans-serif`; x.fillStyle = C.muted;
      x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText('warm-up', A.l + 4 * dpr, A.t + 3 * dpr);
      x.strokeStyle = C.grid; x.lineWidth = 1;
      x.textAlign = 'right'; x.textBaseline = 'middle';
      for (const v of [-4, -2, 0, 2, 4].filter((v) => Math.abs(v) < ymax)) {
        const yy = Math.round(Y(v)) + 0.5;
        x.beginPath(); x.moveTo(A.l, yy); x.lineTo(A.r, yy); x.stroke();
        x.fillText(String(v).replace('-', '−'), A.l - 6 * dpr, yy);
      }
      x.textAlign = 'center'; x.textBaseline = 'top';
      for (const t of [1, 250, 500, 750, 1000]) { x.textAlign = t === 1000 ? 'right' : 'center'; x.fillText(String(t === 1 ? 0 : t), X(t), A.b + 6 * dpr); }
      if (['shift', 'vjump'].includes(this.scenario)) {
        x.setLineDash([4 * dpr, 4 * dpr]); x.strokeStyle = C.soft;
        x.beginPath(); x.moveTo(X(500), A.t); x.lineTo(X(500), A.b); x.stroke(); x.setLineDash([]);
        x.fillStyle = C.soft; x.textAlign = 'left'; x.fillText(this.scenario === 'shift' ? 'shift' : 'jump', X(500) + 4 * dpr, A.t + 3 * dpr);
      }
      // errors
      x.fillStyle = C.dot;
      const s = Math.max(1.5 * dpr, 1);
      for (let t = 1; t <= T; t++) x.fillRect(X(t) - s / 2, Y(P.e[t]) - s / 2, s, s);
      // radii (gaps where vacuous)
      for (const m of M) {
        x.strokeStyle = C.m[m]; x.lineWidth = 1.5 * dpr;
        for (const sign of [1, -1]) {
          x.beginPath();
          let pen = false;
          for (let t = P.warmup + 1; t <= T; t++) {
            const r = P.R[m][t];
            if (!isFinite(r)) { pen = false; continue; }
            const px = X(t), py = Y(sign * r);
            pen ? x.lineTo(px, py) : x.moveTo(px, py); pen = true;
          }
          x.stroke();
        }
      }
      // stopping points for the chosen rule
      if (this.rule !== 'average') {
        M.forEach((m, i) => {
          const t = this.stops[m][this.rule];
          const px = X(t), py = Y(P.e[t]);
          x.strokeStyle = C.m[m]; x.lineWidth = 1 * dpr; x.globalAlpha = 0.6;
          x.beginPath(); x.moveTo(px, A.t); x.lineTo(px, A.b); x.stroke(); x.globalAlpha = 1;
          x.beginPath(); x.arc(px, py, (6 + i * 3) * dpr, 0, Math.PI * 2);
          x.strokeStyle = C.m[m]; x.lineWidth = 2 * dpr; x.stroke();
        });
      }
      if (this.hover && this.hover.cv === this.pathCv) {
        const px = X(this.hover.t);
        x.strokeStyle = C.soft; x.setLineDash([3 * dpr, 3 * dpr]); x.lineWidth = 1 * dpr;
        x.beginPath(); x.moveTo(px, A.t); x.lineTo(px, A.b); x.stroke(); x.setLineDash([]);
      }
      // note
      if (this.rule === 'average') {
        const cov = M.map((m) => { let h = 0; for (let t = P.warmup + 1; t <= T; t++) h += Math.abs(P.e[t]) <= P.R[m][t]; return `${NAMES[m]} ${pct(h / (T - P.warmup))}`; });
        this.pathNote.textContent = `Share of steps covered on this stream: ${cov.join(', ')}.`;
      } else {
        const parts = M.map((m) => {
          const t = this.stops[m][this.rule];
          const ok = Math.abs(P.e[t]) <= P.R[m][t];
          return `${NAMES[m]} stopped at step ${t} and ${ok ? 'covered' : '<b>missed</b>'}`;
        });
        this.pathNote.innerHTML = `On this stream: ${parts.join('; ')}. Circles mark the error each method was judged on.`;
      }
    }

    /* ---------- Many paths ---------- */

    renderMC() {
      const T = this.tally;
      if (!T) return;
      this.mcStatus.textContent = `${T.reps.toLocaleString()} simulated streams of 1,000 steps. Bars show 95% intervals for the true coverage.`;
      this.drawDots();
      // table
      const C = this.colors();
      let html = `<thead><tr><th scope="col">When you stop</th>${M.map((m) => `<th scope="col" class="num"><i style="background:${C.m[m]}"></i>${NAMES[m]}</th>`).join('')}</tr></thead><tbody>`;
      for (const rule of RULE_ORDER) {
        html += `<tr${rule === this.rule ? ' class="uq-sel"' : ''}><th scope="row">${U.RULES[rule].label}</th>`;
        for (const m of M) { const c = T[m][rule]; html += `<td class="num">${c.n ? pct(c.hit / c.n) : '—'}</td>`; }
        html += '</tr>';
      }
      html += `<tr class="uq-sub"><th scope="row">Average interval width</th>${M.map((m) => `<td class="num">${T[m].widthN ? (T[m].widthSum / T[m].widthN).toFixed(2) : '—'}</td>`).join('')}</tr>`;
      html += `<tr class="uq-sub"><th scope="row">Steps with an infinite interval</th>${M.map((m) => `<td class="num">${T[m].steps ? pct(T[m].vacuous / T[m].steps) : '—'}</td>`).join('')}</tr>`;
      this.table.innerHTML = html + '</tbody>';
      this.renderTakeaway();
    }

    renderTakeaway() {
      const T = this.tally;
      if (!T.reps) { this.takeaway.textContent = ''; return; }
      const cov = (m, r) => T[m][r].hit / Math.max(1, T[m][r].n);
      const ruleName = U.RULES[this.rule].label.toLowerCase();
      if (this.rule === 'average') { this.takeaway.innerHTML = 'Averaged over every step, ACI lands on 90% in every scenario. That is its guarantee. Pick a stopping rule to see what happens at the moment someone acts.'; return; }
      const failing = M.filter((m) => cov(m, this.rule) < 0.88);
      const w = (m) => T[m].widthSum / Math.max(1, T[m].widthN);
      const extra = ((w('pac') / w('conformal') - 1) * 100).toFixed(0);
      if (!failing.length) {
        this.takeaway.innerHTML = `Stopping ${ruleName}, every method stays near or above 90% here. Time-uniform PAC is the most comfortable, but its intervals are ${extra}% wider than conformal on average.`;
      } else if (failing.length === M.length) {
        this.takeaway.innerHTML = `Stopping ${ruleName}, <b>every method falls below 90%</b>, even though ACI still averages ${pct(cov('aci', 'average'), 0)} over all steps. None of these guarantees covers this kind of data and this kind of stopping rule together. That gap is what my research is about.`;
      } else {
        const names = failing.map((m) => NAMES[m]).join(' and ');
        this.takeaway.innerHTML = `Stopping ${ruleName}, <b>${names} fall${failing.length === 1 ? 's' : ''} below 90%</b>. ${failing.includes('aci') ? `ACI still averages ${pct(cov('aci', 'average'), 0)} over all steps: a long-run promise says nothing about the moment you stop. ` : ''}${!failing.includes('pac') ? `Time-uniform PAC holds, at the cost of intervals ${extra}% wider than conformal.` : ''}`;
      }
    }

    drawDots() {
      const cv = this.dotCv, x = cv.getContext('2d'), dpr = this.fit(cv), C = this.colors(), T = this.tally;
      const labelW = Math.min(210 * dpr, cv.width * (cv.clientWidth < 500 ? 0.4 : 0.38));
      const A = { l: labelW, r: cv.width - 14 * dpr, t: 22 * dpr, b: cv.height - 24 * dpr };
      const lo = 0, hi = 1;
      const X = (p) => A.l + (p - lo) / (hi - lo) * (A.r - A.l);
      const rowH = (A.b - A.t) / RULE_ORDER.length;
      this.dotScale = { X, A, rowH };
      x.clearRect(0, 0, cv.width, cv.height);
      // grid
      x.font = `${11 * dpr}px Inter, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'top';
      x.strokeStyle = C.grid; x.lineWidth = 1; x.fillStyle = C.muted;
      for (const p of [0, 0.25, 0.5, 0.75, 1]) {
        const xx = Math.round(X(p)) + 0.5;
        x.beginPath(); x.moveTo(xx, A.t); x.lineTo(xx, A.b); x.stroke();
        x.fillText(pct(p, 0), xx, A.b + 6 * dpr);
      }
      // target line
      const tx = Math.round(X(0.9)) + 0.5;
      x.strokeStyle = C.target; x.lineWidth = 2 * dpr; x.setLineDash([5 * dpr, 4 * dpr]);
      x.beginPath(); x.moveTo(tx, A.t - 4 * dpr); x.lineTo(tx, A.b); x.stroke(); x.setLineDash([]);
      x.fillStyle = C.ink; x.textBaseline = 'bottom'; x.font = `600 ${11 * dpr}px Inter, system-ui, sans-serif`;
      x.textAlign = 'center'; x.fillText('90% target', Math.min(tx, A.r - 34 * dpr), A.t - 6 * dpr);
      RULE_ORDER.forEach((rule, i) => {
        const y0 = A.t + i * rowH;
        if (rule === this.rule) { x.fillStyle = C.hl; x.fillRect(0, y0, cv.width, rowH); }
        x.fillStyle = rule === this.rule ? C.ink : C.soft;
        x.font = `${rule === this.rule ? 700 : 400} ${13 * dpr}px Inter, system-ui, sans-serif`;
        x.textAlign = 'left'; x.textBaseline = 'middle';
        // Wrap the label onto two lines when it does not fit.
        const maxW = labelW - 14 * dpr, label = U.RULES[rule].label;
        if (x.measureText(label).width <= maxW) x.fillText(label, 6 * dpr, y0 + rowH / 2);
        else {
          const words = label.split(' ');
          let line1 = '';
          while (words.length && x.measureText(`${line1} ${words[0]}`.trim()).width <= maxW) line1 = `${line1} ${words.shift()}`.trim();
          const lh = 15 * dpr;
          x.fillText(line1, 6 * dpr, y0 + rowH / 2 - lh / 2, maxW);
          x.fillText(words.join(' '), 6 * dpr, y0 + rowH / 2 + lh / 2, maxW);
        }
        M.forEach((m, j) => {
          const c = T[m][rule];
          if (!c.n) return;
          const p = c.hit / c.n;
          const [a, b] = rule === 'average' ? [p, p] : U.wilson(c.hit, c.n);
          const yy = y0 + rowH * (0.28 + 0.22 * j);
          x.strokeStyle = C.m[m]; x.lineWidth = 2 * dpr;
          x.beginPath(); x.moveTo(X(a), yy); x.lineTo(X(b), yy); x.stroke();
          x.beginPath(); x.arc(X(p), yy, 4.5 * dpr, 0, Math.PI * 2);
          x.fillStyle = C.m[m]; x.fill(); x.lineWidth = 2 * dpr; x.strokeStyle = C.surface; x.stroke();
        });
      });
    }

    /* ---------- Hover ---------- */

    hoverAt(e, cv) {
      const rect = cv.getBoundingClientRect(), dpr = cv.width / rect.width;
      const px = (e.clientX - rect.left) * dpr, py = (e.clientY - rect.top) * dpr;
      const C = this.colors();
      let html = '';
      if (cv === this.pathCv && this.pathScale) {
        const { A, T } = this.pathScale;
        if (px < A.l || px > A.r) { this.hover = null; this.tip.hidden = true; this.renderAll(); return; }
        const t = Math.max(1, Math.min(T, Math.round(1 + (px - A.l) / (A.r - A.l) * (T - 1))));
        this.hover = { cv, t };
        const P = this.path;
        html = `<strong>Step ${t}</strong><div>Error ${P.e[t].toFixed(2)}</div>`;
        if (t > P.warmup) {
          for (const m of M) {
            const r = P.R[m][t];
            const ok = Math.abs(P.e[t]) <= r;
            html += `<div><i style="background:${C.m[m]}"></i>${NAMES[m]} ±${isFinite(r) ? r.toFixed(2) : '∞'} · ${ok ? 'covered' : '<b>missed</b>'}</div>`;
          }
        } else html += '<div>Warm-up: no intervals yet</div>';
      } else if (cv === this.dotCv && this.dotScale) {
        const { A, rowH } = this.dotScale;
        const i = Math.floor((py - A.t) / rowH);
        if (i < 0 || i >= RULE_ORDER.length) { this.hover = null; this.tip.hidden = true; return; }
        const rule = RULE_ORDER[i];
        this.hover = { cv, rule };
        html = `<strong>${U.RULES[rule].label}</strong><div class="uq-tip-sub">${U.RULES[rule].blurb}</div>`;
        for (const m of M) {
          const c = this.tally[m][rule];
          if (!c.n) continue;
          const [a, b] = U.wilson(c.hit, c.n);
          html += `<div><i style="background:${C.m[m]}"></i>${NAMES[m]} <b>${pct(c.hit / c.n)}</b>${rule === 'average' ? '' : ` <span class="uq-tip-sub">(${pct(a, 0)}–${pct(b, 0)})</span>`}</div>`;
        }
      }
      this.tip.innerHTML = html;
      this.tip.hidden = false;
      const host = this.root.getBoundingClientRect();
      const left = e.clientX - host.left, top = e.clientY - host.top;
      const tw = this.tip.offsetWidth;
      this.tip.style.left = `${left + 16 + tw > host.width ? left - tw - 16 : left + 16}px`;
      this.tip.style.top = `${top + 14}px`;
      if (cv === this.pathCv) this.drawPath();
    }
  }

  function init() {
    document.querySelectorAll('.uq-lab').forEach((root) => {
      if (!root.dataset.ready) { root.dataset.ready = '1'; new Lab(root); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
