(function(){
  const saved = localStorage.getItem('study_guide_theme');
  if (saved) document.documentElement.setAttribute('data-theme', saved);

  window.$ = id => document.getElementById(id);
  window.el = (tag, attrs = {}, html) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else e.setAttribute(k, v);
    }
    if (html != null) e.innerHTML = html;
    return e;
  };

  window.katexOpts = {
    delimiters: [
      {left: '$$', right: '$$', display: true},
      {left: '\\[', right: '\\]', display: true},
      {left: '$', right: '$', display: false},
      {left: '\\(', right: '\\)', display: false}
    ],
    ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option', 'svg'],
    throwOnError: false
  };

  window.typeset = function(node = document.body) {
    if (node && window.renderMathInElement) window.renderMathInElement(node, window.katexOpts);
  };
  window.__katexReady = () => window.typeset(document.body);

  document.addEventListener('DOMContentLoaded', () => {
    window.typeset(document.body);
    const btn = document.getElementById('themeBtn');
    if (btn) btn.onclick = () => {
      const sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const cur = document.documentElement.getAttribute('data-theme') || (sysDark ? 'dark' : 'light');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('study_guide_theme', next);
      window.dispatchEvent(new Event('studythemechange'));
    };
    document.querySelectorAll('.copybtn').forEach(b => {
      b.addEventListener('click', () => {
        const code = b.nextElementSibling ? b.nextElementSibling.textContent : '';
        if (navigator.clipboard) navigator.clipboard.writeText(code);
        b.textContent = 'Copied.';
        setTimeout(() => { b.textContent = 'Copy R'; }, 1200);
      });
    });
  });

  window.rn = () => {
    const u = Math.max(1e-12, 1 - Math.random()), v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  window.erf = x => {
    const s = x < 0 ? -1 : 1; x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - 0.284496736)*t + 0.254829592)*t * Math.exp(-x*x);
    return s * y;
  };
  window.normCDF = x => 0.5 * (1 + window.erf(x / Math.SQRT2));
  window.normPDF = x => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  window.mean = a => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
  window.median = a => {
    if (!a.length) return 0;
    const s = [...a].sort((x, y) => x - y);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : 0.5 * (s[m - 1] + s[m]);
  };
  window.quantile = (a, q) => {
    if (!a.length) return 0;
    const s = [...a].sort((x, y) => x - y);
    const idx = (s.length - 1) * q;
    const lo = Math.floor(idx), hi = Math.ceil(idx);
    return lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (idx - lo);
  };
  window.variance = a => {
    const m = window.mean(a);
    return a.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, a.length - 1);
  };
  window.sd = a => Math.sqrt(window.variance(a));

  const figs = new Map();
  window.plot = function(fig, o) {
    if (!figs.has(fig)) ro.observe(fig);
    figs.set(fig, o);
    drawFig(fig);
  };
  function drawFig(fig) {
    const o = figs.get(fig); if (!o) return;
    const s = fig.querySelector('svg'), W = fig.clientWidth, H = fig.clientHeight;
    if (!W || !H || !s) return;
    const narrow = W < 520, L = narrow ? 46 : 58, R = 14, T = 14, B = o.xl ? 46 : 28;
    const ty = v => o.logy ? Math.log10(Math.max(1e-16, v)) : v;
    const denomX = (o.x[1] - o.x[0]) || 1, denomY = (ty(o.y[1]) - ty(o.y[0])) || 1;
    const X = x => L + (W - L - R) * (x - o.x[0]) / denomX;
    const Y = y => T + (H - T - B) * (1 - (ty(y) - ty(o.y[0])) / denomY);
    let h = '';
    for (const t of o.yt) {
      h += `<line x1="${L}" x2="${W-R}" y1="${Y(t)}" y2="${Y(t)}" style="stroke:var(--grid);stroke-width:1"/>`;
      h += `<text x="${L-7}" y="${Y(t)+4}" text-anchor="end" style="fill:var(--soft);font:11px 'JetBrains Mono',monospace">${o.fy ? o.fy(t) : t}</text>`;
    }
    for (const t of o.xt.filter((_, i) => !narrow || i % 2 === 0)) {
      h += `<text x="${X(t)}" y="${H-B+17}" text-anchor="middle" style="fill:var(--soft);font:11px 'JetBrains Mono',monospace">${o.fx ? o.fx(t) : t}</text>`;
    }
    if (o.xl) h += `<text x="${(L+W-R)/2}" y="${H-6}" text-anchor="middle" style="fill:var(--soft);font:12.5px 'Source Sans 3',Arial,sans-serif">${o.xl}</text>`;
    for (const sr of o.series) {
      if (sr.bars) {
        const bw = sr.bw || (W - L - R) / Math.max(1, sr.pts.length);
        for (const [x, y] of sr.pts) {
          const y0 = Y(o.y[0]), yy = Y(Math.min(o.y[1], Math.max(o.y[0], y)));
          h += `<rect x="${X(x)-bw/2+1}" width="${Math.max(1, bw-2)}" y="${yy}" height="${Math.max(0, y0-yy)}" style="fill:${sr.c};opacity:${sr.op??0.45}"/>`;
        }
        continue;
      }
      if (sr.area && sr.pts.length) {
        const y0 = Y(o.y[0]);
        const d = `M${X(sr.pts[0][0]).toFixed(1)} ${y0.toFixed(1)} ` + sr.pts.map(p => `L${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(' ') + ` L${X(sr.pts[sr.pts.length-1][0]).toFixed(1)} ${y0.toFixed(1)} Z`;
        h += `<path d="${d}" style="fill:${sr.c};opacity:${sr.op??0.22}"/>`;
      }
      if (sr.band && sr.pts.length) {
        const top = sr.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(Math.min(o.y[1], Math.max(o.y[0], p[2]))).toFixed(1)).join('');
        const bot = [...sr.pts].reverse().map(p => 'L' + X(p[0]).toFixed(1) + ' ' + Y(Math.min(o.y[1], Math.max(o.y[0], p[1]))).toFixed(1)).join('');
        h += `<path d="${top} ${bot} Z" style="fill:${sr.c};opacity:${sr.op??0.18}"/>`;
        continue;
      }
      if (sr.segs) {
        for (const [x1, y1, x2, y2] of sr.segs) {
          h += `<line x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}" style="stroke:${sr.c};stroke-width:${sr.w||1.5};${sr.dash?'stroke-dasharray:5 4':''};opacity:${sr.op??0.85}"/>`;
        }
        continue;
      }
      if (sr.vline !== undefined) {
        h += `<line x1="${X(sr.vline)}" x2="${X(sr.vline)}" y1="${T}" y2="${H-B}" style="stroke:${sr.c};stroke-width:${sr.w||2};${sr.solid?'':'stroke-dasharray:5 4'}"/>`;
        continue;
      }
      if (sr.hline !== undefined) {
        h += `<line x1="${L}" x2="${W-R}" y1="${Y(sr.hline)}" y2="${Y(sr.hline)}" style="stroke:${sr.c};stroke-width:1.8;stroke-dasharray:5 4"/>`;
        continue;
      }
      if (sr.line !== false && sr.pts.length) {
        const d = sr.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(Math.min(o.y[1], Math.max(o.y[0], p[1]))).toFixed(1)).join('');
        h += `<path d="${d}" style="fill:none;stroke:${sr.c};stroke-width:${sr.w||2.4};${sr.dash?'stroke-dasharray:6 5':''}"/>`;
      }
      if (sr.dots) {
        for (const p of sr.pts) h += `<circle cx="${X(p[0])}" cy="${Y(Math.min(o.y[1], Math.max(o.y[0], p[1])))}" r="${p[2]||sr.r||3.5}" style="fill:${p[3]||sr.c};opacity:${sr.op??0.88}"/>`;
      }
    }
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    s.innerHTML = h;
  }
  const ro = new ResizeObserver(es => es.forEach(e => drawFig(e.target)));
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.fig').forEach(f => ro.observe(f));
  });
})();
