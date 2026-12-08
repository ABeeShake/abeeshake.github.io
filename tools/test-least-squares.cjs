// Run with: node tools/test-least-squares.cjs
const assert = require('node:assert/strict');
const { mean, constantFit, lineFit, bestLine } = require('../teaching/assets/least-squares.js');
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

// The lesson's numerical examples, including the flat-response counterexample.
near(constantFit([2, 1], 1).rss, 1);
near(constantFit([2, 1], 1.5).rss, 0.5);
near(constantFit([2, 1], 2).rss, 1);
const x = [-1, 0, 1], y = [1, 2, 6];
const best = bestLine(x, y);
near(best.intercept, 3); near(best.slope, 2.5);
const fit = lineFit(x, y, best.intercept, best.slope);
assert.deepEqual(fit.fitted, [0.5, 3, 5.5]);
assert.deepEqual(fit.residuals, [0.5, -1, 0.5]);
near(fit.rss, 1.5); near(fit.total, 0); near(fit.weighted, 0);
near(constantFit(y, 3).rss, 14);
const flat = bestLine(x, [3, 3, 3]);
near(flat.intercept, 3); near(flat.slope, 0);
near(lineFit(x, [3, 3, 3], flat.intercept, flat.slope).rss, 0);

// Verify the general decomposition used in Question 1, including n = 1.
for (const data of [[7], [2, 1], [-3, 0, 2, 8], [0, 0, 0], [2.7, -1.8, 4.1]]) {
  const m = mean(data), minimum = constantFit(data, m);
  near(minimum.total, 0);
  assert.deepEqual(constantFit(minimum.fitted, m).fitted, minimum.fitted);
  near(constantFit(minimum.fitted, m).rss, 0);
  for (const c of [-5, -0.25, 0, 1.5, 8]) {
    near(constantFit(data, c).rss, minimum.rss + data.length * (c - m) ** 2);
  }
}

// Q2's completed-square identity proves a global minimum, not just stationarity.
for (const a of [1, 2.15, 3, 5]) for (const b of [-1, 0, 1.35, 2.5, 4]) {
  near(lineFit(x, y, a, b).rss, 1.5 + 3 * (a - 3) ** 2 + 2 * (b - 2.5) ** 2);
}
// General normal equations and nested-fit inequality on asymmetric predictors.
for (const data of [[-2, 1, 4, 8], [3, 3, 3, 3], [1.1, -4.5, 6, 0.2]]) {
  const predictor = [-3, -1, 2, 5], model = bestLine(predictor, data);
  const fitted = lineFit(predictor, data, model.intercept, model.slope);
  near(fitted.total, 0); near(fitted.weighted, 0);
  assert.ok(fitted.rss <= constantFit(data, mean(data)).rss + 1e-9);
}
assert.throws(() => bestLine([1, 1], [2, 3]), /varying predictor/);

// Q3: all locked slider states describe the same fit, with a nonzero null vector.
for (let tick = -40; tick <= 90; tick++) {
  const b1 = tick / 20, b2 = 2.5 - b1;
  const duplicate = lineFit(x, y, 3, b1 + b2);
  duplicate.fitted.forEach((value, i) => near(value, fit.fitted[i])); near(duplicate.rss, fit.rss);
}
const design = x.map(xi => [1, xi, xi]), nullVector = [0, 1, -1];
assert.deepEqual(design.map(row => row.reduce((s, v, i) => s + v * nullVector[i], 0)), [0, 0, 0]);
console.log('Passed: lesson values, global-minimum identities, normal equations, nested fits, repeated fits, and redundant coefficients.');
