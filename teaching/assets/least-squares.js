/* A finite-data lesson: no sampling assumptions, external libraries, or animation. */
(function () {
  'use strict';
  const sum = values => values.reduce((total, value) => total + value, 0);
  const mean = values => sum(values) / values.length;
  function lineFit(x, y, intercept, slope) {
    const fitted = x.map(value => intercept + slope * value);
    const residuals = y.map((value, i) => value - fitted[i]);
    return { fitted, residuals, rss: sum(residuals.map(value => value * value)),
      total: sum(residuals), weighted: sum(residuals.map((value, i) => value * x[i])) };
  }
  function constantFit(y, prediction) { return lineFit(y.map(() => 0), y, prediction, 0); }
  function bestLine(x, y) {
    const xMean = mean(x), yMean = mean(y);
    const centered = x.map(value => value - xMean);
    const denominator = sum(centered.map(value => value * value));
    if (denominator === 0) throw new Error('A distinct slope needs varying predictor values.');
    const slope = sum(centered.map((value, i) => value * (y[i] - yMean))) / denominator;
    return { intercept: yMean - slope * xMean, slope };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { mean, lineFit, constantFit, bestLine };
  if (typeof document === 'undefined') return;

  function init() {
    if (!document.querySelector('.ls-lesson')) return;
    const get = id => document.getElementById(id);
    const value = id => Number(get(id).value);
    const number = n => (Math.abs(n) < 0.00001 ? 0 : n).toFixed(2);
    const write = (id, text) => { get(id).textContent = text; };
    const close = n => Math.abs(n) < 0.000001;
    const circle = (x, y, color = 'var(--lesson-data)', radius = 5) => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}"/>`;
    const segment = (x1, y1, x2, y2, className) => `<path class="${className}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
    function chart(xDomain, yDomain, xTicks, yTicks, xLabel, yLabel) {
      const X = n => 54 + (n - xDomain[0]) / (xDomain[1] - xDomain[0]) * 336;
      const Y = n => 248 - (n - yDomain[0]) / (yDomain[1] - yDomain[0]) * 222;
      let svg = '';
      for (const tick of yTicks) {
        svg += segment(54, Y(tick), 390, Y(tick), 'grid');
        svg += `<text x="46" y="${Y(tick) + 4}" text-anchor="end">${tick}</text>`;
      }
      svg += '<path class="axis" d="M54 26V248H390" fill="none"/>';
      for (const tick of xTicks) svg += `<text x="${X(tick)}" y="268" text-anchor="middle">${tick}</text>`;
      svg += `<text x="222" y="294" text-anchor="middle">${xLabel}</text><text x="14" y="137" text-anchor="middle" transform="rotate(-90 14 137)">${yLabel}</text>`;
      return { X, Y, svg };
    }

    // One common prediction: candidate-model space and a table of actual residuals.
    let showMinimum = false;
    function renderConstant(repeated = false) {
      const c = value('constant-c'), fit = constantFit([2, 1], c), optimal = close(c - 1.5);
      write('constant-c-value', number(c)); write('constant-rss', number(fit.rss));
      get('constant-again').disabled = !optimal;
      get('constant-rows').innerHTML = [2, 1].map((y, i) => `<tr><th scope="row">${y}</th><td>${number(c)}</td><td>${number(fit.residuals[i])}</td><td>${number(fit.residuals[i] ** 2)}</td></tr>`).join('');
      write('constant-message', repeated
        ? 'The vector of fitted values (1.5, 1.5) already has mean 1.5. Fitting it again returns (1.5, 1.5), with zero error relative to that fitted vector. The original-data error in the table stays 0.50.'
        : optimal ? 'The residuals are 0.5 and −0.5. They balance at zero, while their squared errors add to 0.50: the unique minimum.'
          : `The residual total is ${number(fit.total)}. ${c < 1.5 ? 'Raising' : 'Lowering'} the common prediction toward 1.5 reduces the squared error.`);
      const p = chart([0, 3], [0, 6], [0, 1, 1.5, 2, 3], [0, 2, 4, 6], 'Common prediction c', 'Total squared error');
      const curve = Array.from({ length: 101 }, (_, i) => {
        const t = i * 3 / 100;
        return `${i ? 'L' : 'M'}${p.X(t)} ${p.Y(constantFit([2, 1], t).rss)}`;
      }).join('');
      let svg = p.svg + `<path class="fit-line" d="${curve}"/>`;
      if (showMinimum) svg += circle(p.X(1.5), p.Y(0.5), 'var(--lesson-fit)', 7);
      svg += circle(p.X(c), p.Y(fit.rss));
      get('constant-chart').innerHTML = svg;
      get('constant-chart').setAttribute('aria-label', `Squared error as a function of the common prediction. Current prediction ${number(c)}, total squared error ${number(fit.rss)}. Minimum at prediction 1.5, error 0.5.`);
    }
    get('constant-c').addEventListener('input', () => renderConstant());
    get('constant-best').addEventListener('click', () => { showMinimum = true; get('constant-c').value = 1.5; renderConstant(); });
    get('constant-again').addEventListener('click', () => renderConstant(true));
    get('constant-reset').addEventListener('click', () => { showMinimum = false; get('constant-c').value = 1; renderConstant(); });

    // Two independent prediction directions: check both residual balance conditions.
    const x = [-1, 0, 1], originalY = [1, 2, 6];
    const responses = () => get('line-flat').checked ? [3, 3, 3] : originalY;
    function renderLine() {
      const a = value('line-a'), b = value('line-b'), y = responses(), fit = lineFit(x, y, a, b);
      write('line-a-value', number(a)); write('line-b-value', number(b));
      write('line-rss', number(fit.rss)); write('line-sum', number(fit.total)); write('line-weighted', number(fit.weighted));
      write('line-message', close(fit.total) && close(fit.weighted)
        ? get('line-flat').checked ? 'Both balance conditions hold. A constant already fits these flat responses perfectly; allowing a slope cannot reduce zero error.' : 'Both balance conditions hold. Neither the common-level direction nor the slope direction can reduce the remaining error: this is the best line.'
        : close(fit.total) ? 'The residual total is zero, so the common level is balanced. The predictor-weighted total is not zero: changing the slope can still help.'
          : 'The residual total is not zero. Try balancing the common level, then check whether the predictor-weighted total also vanishes.');
      get('line-rows').innerHTML = x.map((xi, i) => `<tr><th scope="row">${xi}</th><td>${y[i]}</td><td>${number(fit.fitted[i])}</td><td>${number(fit.residuals[i])}</td></tr>`).join('');
      const p = chart([-1.25, 1.25], [-4, 10], [-1, 0, 1], [-3, 0, 3, 6, 9], 'Predictor x', 'Response / prediction');
      let svg = p.svg + segment(p.X(-1), p.Y(a - b), p.X(1), p.Y(a + b), 'fit-line');
      x.forEach((xi, i) => {
        svg += segment(p.X(xi), p.Y(y[i]), p.X(xi), p.Y(fit.fitted[i]), 'residual-line');
        svg += circle(p.X(xi), p.Y(fit.fitted[i]), 'var(--lesson-fit)', 3);
        svg += circle(p.X(xi), p.Y(y[i]));
      });
      get('line-chart').innerHTML = svg;
      get('line-chart').setAttribute('aria-label', `Responses ${y.join(', ')} at x minus one, zero, and one. Line intercept ${number(a)}, slope ${number(b)}. Residuals ${fit.residuals.map(number).join(', ')}; total squared error ${number(fit.rss)}. The table gives each value.`);
    }
    ['line-a', 'line-b'].forEach(id => get(id).addEventListener('input', renderLine));
    function setLine(a, b) { get('line-a').value = a; get('line-b').value = b; renderLine(); }
    get('line-constant').addEventListener('click', () => setLine(mean(responses()), 0));
    get('line-best').addEventListener('click', () => { const best = bestLine(x, responses()); setLine(best.intercept, best.slope); });
    get('line-flat').addEventListener('change', () => setLine(3, 0));

    // Redundant columns: coefficient space can move while the prediction stays still.
    function renderRedundant() {
      const locked = get('redundant-lock').checked, b1 = value('redundant-b1');
      if (locked) get('redundant-b2').value = 2.5 - b1;
      get('redundant-b2').disabled = locked;
      const b2 = value('redundant-b2'), total = b1 + b2, fit = lineFit(x, originalY, 3, total);
      write('redundant-b1-value', number(b1)); write('redundant-b2-value', number(b2));
      write('redundant-total', number(total)); write('redundant-rss', number(fit.rss));
      write('redundant-fitted', `(${fit.fitted.map(number).join(', ')})`);
      write('redundant-message', close(total - 2.5)
        ? `The pair (${number(b1)}, ${number(b2)}) has combined slope 2.50. Its fitted values and error match every other pair on the diagonal, although the individual coefficients differ.`
        : `The combined slope is now ${number(total)}, so the fitted values change. Moving back to the diagonal restores combined slope 2.50 and the minimum error 1.50.`);
      const p = chart([-2.5, 5], [-2.5, 5], [-2, 0, 2.5, 4.5], [-2, 0, 2.5, 4.5], 'First slope b₁', 'Second slope b₂');
      get('redundant-chart').innerHTML = p.svg + segment(p.X(-2), p.Y(4.5), p.X(4.5), p.Y(-2), 'fit-line') + circle(p.X(b1), p.Y(b2));
      get('redundant-chart').setAttribute('aria-label', `Coefficient space. First slope ${number(b1)}, second slope ${number(b2)}. ${close(total - 2.5) ? 'The point lies on' : 'The point is off'} the line where the slopes sum to 2.5. Total squared error ${number(fit.rss)}.`);
    }
    ['redundant-b1', 'redundant-b2'].forEach(id => get(id).addEventListener('input', renderRedundant));
    get('redundant-lock').addEventListener('change', renderRedundant);
    function setPair(b1) { get('redundant-lock').checked = true; get('redundant-b1').value = b1; renderRedundant(); }
    get('redundant-pair').addEventListener('click', () => setPair(1));
    get('redundant-reset').addEventListener('click', () => setPair(2.5));

    // Check numerical subparts only; the proof and explanation parts stay open-ended.
    const answers = {
      constant: [
        ['mean', 1.5, 'The common prediction needs to balance the two residuals. Compare the midpoint of 2 and 1.'],
        ['rss', 0.5, 'Check the squared error: square each residual separately, then add. The signed residual total is a different quantity.']
      ],
      line: [
        ['intercept', 3, 'Check the intercept using the zero residual-total condition. Here the predictor values add to zero.'],
        ['slope', 2.5, 'Check the slope using the predictor-weighted residual total: (−1)(1 − a + b) + (6 − a − b) = 0.'],
        ['rss', 1.5, 'Use your best line to find all three residuals, then add their squares. Check the middle observation as well as the two endpoints.']
      ]
    };
    document.querySelectorAll('.lesson-check').forEach(form => {
      form.hidden = false;
      form.addEventListener('submit', event => {
        event.preventDefault();
        const feedback = form.querySelector('.check-feedback');
        const failed = answers[form.dataset.check].find(([name, expected]) => {
          const input = form.elements.namedItem(name);
          return !Number.isFinite(input.valueAsNumber) || Math.abs(input.valueAsNumber - expected) > 0.000001;
        });
        feedback.dataset.correct = String(!failed);
        feedback.textContent = failed ? failed[2] : 'Those numerical values agree. Now explain why the minimum is unique and connect the calculation to the allowed prediction directions.';
      });
    });
    document.querySelectorAll('[data-controls]').forEach(fieldset => { fieldset.disabled = false; });
    renderConstant(); renderLine(); renderRedundant();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
