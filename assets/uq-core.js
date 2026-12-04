/* Simulation core for the anytime-valid prediction interval lab.
 * Works in the browser (window.UQCore) and in Node (module.exports) for testing.
 *
 * A black-box forecaster's errors e_t arrive one at a time. Before each e_t is revealed, every
 * method states a radius r_t from past errors only, giving the interval [-r_t, r_t].
 *   conformal: split conformal on all past |e|, order statistic ceil((n+1)(1-alpha)).
 *   aci:       adaptive conformal inference (Gibbs & Candès), alpha_{t+1} = alpha_t + gamma(alpha - miss_t).
 *   pac:       time-uniform PAC order statistic: smallest k with P(Bin(n, 1-alpha) >= k) <= delta_n,
 *              delta_n = 6 delta / (pi^2 n^2), so all intervals hold content >= 1-alpha simultaneously
 *              with probability >= 1-delta when the scores are i.i.d.
 */
(function (root) {
  'use strict';

  const DEFAULTS = { T: 1000, warmup: 100, alpha: 0.1, delta: 0.05, gamma: 0.01 };
  const METHODS = ['conformal', 'aci', 'pac'];

  function rng(seed) {
    let a = seed >>> 0;
    const u = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    let spare = null;
    u.normal = () => {
      if (spare !== null) { const s = spare; spare = null; return s; }
      let x, y, s;
      do { x = 2 * u() - 1; y = 2 * u() - 1; s = x * x + y * y; } while (s >= 1 || s === 0);
      const m = Math.sqrt(-2 * Math.log(s) / s);
      spare = y * m;
      return x * m;
    };
    u.chi2 = (k) => { let s = 0; for (let i = 0; i < k; i++) { const z = u.normal(); s += z * z; } return s; };
    return u;
  }

  // Error streams, matching the scenarios in the workbook's simulation study.
  const SCENARIOS = {
    iid: { label: 'Stable (i.i.d. normal)', blurb: 'Independent N(0, 1) errors.' },
    ar1: { label: 'Autocorrelated', blurb: 'AR(1) errors with φ = 0.8: misses come in streaks.' },
    heavy: { label: 'Heavy tails', blurb: 'Student-t errors with 3 degrees of freedom, scaled to unit variance: rare, very large misses.' },
    shift: { label: 'Mean shift', blurb: 'The forecaster becomes biased by 2.5 at step 500.' },
    vjump: { label: 'Variance jump', blurb: 'The error spread grows from 1 to 2.3 at step 500.' },
    trend: { label: 'Drift', blurb: 'Forecast bias grows steadily from 0 to 3.' },
  };

  function errors(scenario, T, r) {
    const e = new Float64Array(T + 1); // 1-indexed
    const half = Math.floor(T / 2);
    let ar = r.normal();
    for (let t = 1; t <= T; t++) {
      switch (scenario) {
        case 'ar1': ar = 0.8 * ar + Math.sqrt(1 - 0.64) * r.normal(); e[t] = ar; break;
        case 'heavy': e[t] = r.normal() / Math.sqrt(r.chi2(3) / 3) / Math.sqrt(3); break; // unit variance
        case 'shift': e[t] = r.normal() + (t > half ? 2.5 : 0); break;
        case 'vjump': e[t] = r.normal() * (t > half ? 2.3 : 1); break;
        case 'trend': e[t] = r.normal() + 3 * t / T; break;
        default: e[t] = r.normal();
      }
    }
    return e;
  }

  // k_pac[n]: order statistic index for the time-uniform PAC radius with n calibration scores (0 = vacuous).
  const pacCache = new Map();
  function pacTable(T, alpha, delta) {
    const key = `${T}|${alpha}|${delta}`;
    if (pacCache.has(key)) return pacCache.get(key);
    const lf = new Float64Array(T + 2);
    for (let i = 1; i <= T + 1; i++) lf[i] = lf[i - 1] + Math.log(i);
    const p = 1 - alpha, lp = Math.log(p), lq = Math.log(alpha);
    const k = new Int32Array(T + 1);
    for (let n = 1; n <= T; n++) {
      const dn = delta * 6 / (Math.PI * Math.PI * n * n);
      // Walk the upper tail P(Bin >= j) from j = n downward; keep the smallest j whose tail <= dn.
      let tail = 0, best = 0;
      for (let j = n; j >= 1; j--) {
        tail += Math.exp(lf[n] - lf[j] - lf[n - j] + j * lp + (n - j) * lq);
        if (tail <= dn) best = j; else break;
      }
      k[n] = best;
    }
    pacCache.set(key, k);
    return k;
  }

  // Insert v into the sorted prefix s[0..n-1].
  function insert(s, n, v) {
    let lo = 0, hi = n;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (s[mid] < v) lo = mid + 1; else hi = mid; }
    s.copyWithin(lo + 1, lo, n);
    s[lo] = v;
  }

  /* Run one path. Returns radii for each method (Infinity = vacuous) and errors, 1-indexed. */
  function runPath(scenario, seed, opts = {}) {
    const o = { ...DEFAULTS, ...opts };
    const { T, warmup, alpha, gamma } = o;
    const r = rng(seed);
    const e = errors(scenario, T, r);
    const kp = pacTable(T, alpha, o.delta);
    const sorted = new Float64Array(T);
    let n = 0;
    const R = { conformal: new Float64Array(T + 1), aci: new Float64Array(T + 1), pac: new Float64Array(T + 1) };
    const alphaT = new Float64Array(T + 1);
    let at = alpha;
    for (let t = 1; t <= T; t++) {
      if (t > warmup) {
        // Radii from the n past scores, stated before e_t is seen.
        const kc = Math.ceil((n + 1) * (1 - alpha));
        R.conformal[t] = kc > n ? Infinity : sorted[kc - 1];
        alphaT[t] = at;
        if (at <= 0) R.aci[t] = Infinity;
        else if (at >= 1) R.aci[t] = 0;
        else { const ka = Math.ceil((n + 1) * (1 - at)); R.aci[t] = ka > n ? Infinity : ka < 1 ? 0 : sorted[ka - 1]; }
        R.pac[t] = kp[n] === 0 ? Infinity : sorted[kp[n] - 1];
        const miss = Math.abs(e[t]) > R.aci[t] ? 1 : 0;
        at += gamma * (alpha - miss);
      }
      insert(sorted, n, Math.abs(e[t]));
      n++;
    }
    return { e, R, alphaT, T, warmup };
  }

  /* Stopping rules. Each looks only at information available before e_t is revealed
   * (past errors, past misses, and the interval about to be stated) and returns the stopping step.
   * If a rule never fires, monitoring stops at the last step. */
  const RULES = {
    average: { label: 'Average over every step', blurb: 'No stopping: the share of all steps covered, the long-run guarantee ACI targets.' },
    fixed: { label: 'A fixed step (t = 750)', blurb: 'Decided before seeing any data. Every method is designed for this.' },
    bigError: { label: 'Right after a large error', blurb: 'Stop the first time the previous error exceeded 2.5 in size.' },
    afterMiss: { label: 'Right after a miss', blurb: 'Stop the step after the method last missed.' },
    narrow: { label: 'When the interval looks narrow', blurb: 'Stop the first time the interval is 10% narrower than its average so far (after step 150).' },
  };

  function stopTimes(path, method) {
    const { e, R, T, warmup } = path;
    const r = R[method];
    const out = { fixed: Math.min(T, 750), bigError: T, afterMiss: T, narrow: T };
    let foundBig = false, foundMiss = false, foundNarrow = false;
    let sum = 0, cnt = 0;
    for (let t = warmup + 1; t <= T; t++) {
      if (!foundBig && t > warmup + 1 && Math.abs(e[t - 1]) > 2.5) { out.bigError = t; foundBig = true; }
      if (!foundMiss && t > warmup + 1 && Math.abs(e[t - 1]) > r[t - 1]) { out.afterMiss = t; foundMiss = true; }
      if (!foundNarrow && t > 150 && cnt > 0 && isFinite(r[t]) && r[t] < 0.9 * sum / cnt) { out.narrow = t; foundNarrow = true; }
      if (isFinite(r[t])) { sum += r[t]; cnt++; }
      if (foundBig && foundMiss && foundNarrow) break;
    }
    return out;
  }

  const covered = (path, method, t) => Math.abs(path.e[t]) <= path.R[method][t];

  /* Monte Carlo: tally coverage at each rule's stopping time, plus average coverage and width. */
  function newTally() {
    const z = () => ({ hit: 0, n: 0 });
    const tally = { reps: 0 };
    for (const m of METHODS) {
      tally[m] = { average: z(), fixed: z(), bigError: z(), afterMiss: z(), narrow: z(), widthSum: 0, widthN: 0, vacuous: 0, steps: 0 };
    }
    return tally;
  }

  function addPath(tally, path) {
    tally.reps++;
    for (const m of METHODS) {
      const s = tally[m];
      let hits = 0, steps = 0;
      for (let t = path.warmup + 1; t <= path.T; t++) {
        const r = path.R[m][t];
        steps++;
        if (Math.abs(path.e[t]) <= r) hits++;
        if (isFinite(r)) { s.widthSum += 2 * r; s.widthN++; } else s.vacuous++;
      }
      s.steps += steps;
      s.average.hit += hits / steps; s.average.n++;
      const st = stopTimes(path, m);
      for (const rule of ['fixed', 'bigError', 'afterMiss', 'narrow']) {
        s[rule].n++;
        if (covered(path, m, st[rule])) s[rule].hit++;
      }
    }
  }

  // Wilson score interval for a binomial proportion.
  function wilson(hit, n, z = 1.96) {
    if (n === 0) return [0, 1];
    const p = hit / n, d = 1 + z * z / n;
    const c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
    return [Math.max(0, c - h), Math.min(1, c + h)];
  }

  const api = { DEFAULTS, METHODS, SCENARIOS, RULES, rng, runPath, stopTimes, newTally, addPath, wilson, pacTable };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.UQCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
