/* Optional authoring command: node tools/build-stats100c.cjs
 * Deployment serves the generated HTML directly; it has no build step.
 * Original R examples are retained from each page's rcard block.
 */
const fs = require('node:fs');
const path = require('node:path');
const { lessons } = require('./stats100c-content.cjs');
const { widgetHTML } = require('../teaching/assets/stats100c.js');
const root = path.resolve(__dirname,'..');
const esc = text => String(text).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const names = {christou:'Nicolas Christou',leong:'Oscar Leong'};
const recaps = {
 c1:['Fixed varying predictors; zero-mean, uncorrelated errors with a common variance.','OLS weights minimize variance within the linear unbiased class.','BLUE does not compare biased estimators or require Gaussian errors.'],
 c2:['Moment conditions for covariance; Gaussian errors and positive residual degrees of freedom for exact inference.','Fitting creates residual dependence; the slope t² and ANOVA F agree.','Residual covariance can be positive or negative; high R² alone does not guarantee precision.'],
 c3:['Full column rank for the inverse formula; Gaussian errors and a removed mean for a central chi-square law.','Centering and regression residualization are distinct projections.','Symmetric idempotence alone does not make a quadratic form centrally chi-square.'],
 c4:['A stated full mean model, fixed full-rank design, and common error variance.','The exact reduced-model bias is the projected omitted mean contribution.','Zero omitted coefficients or orthogonal blocks are sufficient conditions; cancellations can also remove bias.'],
 c5:['Independent restriction rows; a correct known positive-definite covariance shape for GLS.','Restrictions change allowed coefficients; GLS changes the residual metric.','A false restriction introduces bias. Coefficient scale invariance does not imply uncertainty invariance.'],
 l1:['Matrix dimensions must match; positive semidefiniteness must hold in every direction.','The kernel identifies invisible coefficient changes.','A nonnegative determinant alone does not establish positive semidefiniteness.'],
 l2:['Finite second moments for covariance algebra; joint normality for Gaussian independence and conditioning.','Affine transformations propagate covariance; conditioning removes explained variation.','Normal marginals alone do not imply a joint normal distribution.'],
 l3:['Full column rank for the inverse; spherical Gaussian errors for the likelihood equivalence.','OLS is an orthogonal projection and the Gaussian mean MLE.','A zero minimum RSS gives an unbounded positive-variance likelihood, rather than an interior variance MLE.'],
 l4:['Zero-mean spherical error covariance for BLUE; Gaussian errors for exact chi-square and t laws.','OLS has the smallest covariance in its comparison class.','Optimal coefficients can still be imprecise under near collinearity.'],
 l5:['Nested fits on the same observations; independent restrictions and Gaussian errors for an exact null F law.','The extra RSS and coefficient-restriction calculations agree.','Nonzero restrictions define an affine set, and cross-model orthogonality is directional.']
};
function checker(question) {
  if(!question.checks)return '';
  return `<form class="lesson-check module-check" hidden data-answers="${esc(JSON.stringify(question.checks))}">${question.checks.map(a=>`<label>${a.label}<input name="${a.name}" type="number" step="any" required></label>`).join('')}<button type="submit">Check numerical values</button><p class="check-feedback" role="status"></p></form>`;
}
function renderLesson(key,l,rcard) {
  if(key==='c2')rcard=rcard.replace('Checking Cov(e) and F = R²/(1−R²)*(n−2) in R','Checking F = R²/(1−R²)*(n−2) in R');
  l={...l,questions:l.questions.map(q=>({...q,solution:q.solution.replaceAll('<h3>','<h4>').replaceAll('</h3>','</h4>')}))};
  const siblings=Object.values(lessons).filter(v=>v.branch===l.branch).sort((a,b)=>a.number-b.number);
  const previous=siblings[l.number-2],next=siblings[l.number];
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(l.title)} · Stats 100C (${names[l.branch]})</title>
<meta name="description" content="${esc(l.lead)}">
<link rel="stylesheet" href="../../assets/study-guide.css"><link rel="stylesheet" href="../../assets/least-squares.css"><link rel="stylesheet" href="../../assets/stats100c.css">
<script src="../../assets/study-guide.js"></script><script src="../../assets/labs.js"></script><script src="../../assets/stats100c.js" defer></script>
</head><body class="ls-lesson module-lesson" data-voice="madder">
<a class="ls-skip" href="#lesson-content">Skip to lesson</a>
<nav class="topbar" aria-label="Course"><div class="topbar-links"><a class="brand-link" href="../../../index.html">Abhishek</a><a href="../../../teaching.html">Teaching</a><a href="../index.html">${names[l.branch]} guide</a><a href="../../stats100c-core/least-squares.html">Shared core</a></div><div class="topbar-meta"><button type="button" id="themeBtn">Toggle theme</button></div></nav>
<main id="lesson-content">
<header class="band lesson-hero"><div class="wrap"><h1>${l.title}</h1><p class="lede">${l.lead}</p><p class="lesson-meta">Stats 100C · ${names[l.branch]} · Module ${l.number} of 5</p><nav class="lesson-nav" aria-label="In this module"><a href="#notation">Notation</a><a href="#example">Worked example</a><a href="#ideas">Derivation</a><a href="#explore">Explore</a><a href="#practice">Practice</a><a href="#reference">R and further exploration</a></nav><div class="prerequisites"><strong>Before you begin</strong><p>${l.prerequisites}</p></div><noscript><p class="lesson-note">The explanations, static diagrams, and worked solutions are available without JavaScript. Enable JavaScript to move the example controls, run additional simulations, and check numerical answers.</p></noscript></div></header>
<section class="band reading-section" id="notation"><div class="wrap"><h2>Notation and assumptions</h2><dl class="lesson-definition">${l.notation.map(([term,definition])=>`<dt>${term}</dt><dd>${definition}</dd>`).join('')}</dl></div></section>
<section class="band reading-section" id="example"><div class="wrap"><h2>A concrete starting point</h2>${l.story}</div></section>
<section class="band reading-section" id="ideas"><div class="wrap"><h2>Build the argument</h2>${l.theory}</div></section>
<section class="band" id="explore"><div class="wrap"><h2>Predict, then test the example</h2>${widgetHTML(key)}<p>After moving a control, explain which equation accounts for the change. A numerical example can test your intuition; the derivation establishes the general claim.</p></div></section>
<section class="band" id="practice"><div class="wrap"><h2>Practice: develop the argument</h2><p>Each question pursues one theme through manageable parts. Try the explanation as well as the calculation before opening the hint or worked reasoning. Numerical checks accept answers rounded to three decimal places.</p>${l.questions.map((q,i)=>`<article class="lesson-practice" id="question-${i+1}"><h3>Question ${i+1}. ${q.title}</h3><p class="goal"><strong>Goal:</strong> ${q.goal}</p><p>${q.setup}</p><ol class="lesson-parts">${q.parts.map(s=>`<li>${s}</li>`).join('')}</ol>${checker(q)}<details><summary>Strategy hint</summary><div class="answer-body"><p>${q.hint}</p></div></details><details><summary>Worked reasoning for all parts</summary><div class="answer-body">${q.solution}</div></details></article>`).join('')}</div></section>
<section class="band" id="reference"><div class="wrap"><h2>R and further exploration</h2><p class="reference-note">The R example connects the calculations to a fitted model. The lesson’s mathematical arguments do not depend on running R.</p>${rcard}${l.legacy.length?`<details class="extension-lab"><summary>Open additional simulation${l.legacy.length>1?'s':''}</summary><div><p>${l.legacyIntro}</p>${l.legacy.map(id=>`<div class="bench" data-lab="${id}"></div>`).join('')}</div></details>`:''}</div></section>
</main><nav class="pager" aria-label="Module navigation"><a href="${previous?previous.file:'../../stats100c-core/least-squares.html'}">← ${previous?'Previous: '+previous.title:'Shared least-squares core'}</a><a href="${next?next.file:'../index.html'}">${next?'Next: '+next.title:'Back to the course guide'} →</a></nav>
</body></html>
`;
}
for(const [key,l] of Object.entries(lessons)) {
  const target=path.join(root,'teaching','stats100c-'+l.branch,'modules',l.file);
  const original=fs.readFileSync(target,'utf8');
  const rcard=original.match(/<details class="rcard"[\s\S]*?<\/details>/)?.[0];
  if(!rcard)throw new Error('Missing original R example: '+target);
  fs.writeFileSync(target,renderLesson(key,l,rcard));
}
for(const branch of ['christou','leong']) {
  const target=path.join(root,'teaching','stats100c-'+branch,'index.html');
  let html=fs.readFileSync(target,'utf8');
  html=html.replace(/<aside class="shared-core-link"[\s\S]*?<\/aside>/,`<aside class="shared-core-link" aria-label="Start the Stats 100C sequence"><a href="../stats100c-core/least-squares.html">Start with shared least squares →</a><p>Then follow Modules 1–5 in order. Each module states its prerequisites, defines its notation, and develops two larger practice questions with hints and worked reasoning.</p></aside>`);
  for(const l of Object.values(lessons).filter(v=>v.branch===branch)) {
    const marker=`<a class="mod-card" href="modules/${l.file}">`,start=html.indexOf(marker),end=html.indexOf('</a>',start);
    if(start<0||end<0)throw new Error('Missing module card: '+l.file);
    let card=html.slice(start,end).replace(/<h3>[\s\S]*?<\/h3>/,`<h3>${l.title}</h3>`).replace(/<p>[\s\S]*?<\/p>/,`<p>${l.lead}</p>`);
    const metadata=card.match(/<div class="mnum">[\s\S]*?<\/div>/)?.[0];
    if(metadata) {
      card=card.replace(/\s*<div class="mnum">[\s\S]*?<\/div>\s*/g,'\n');
      card=card.replace('</p>','</p>\n'+metadata);
      card=card.replace(/(<div class="mnum">[\s\S]*?<\/div>)\s*/g,'$1\n');
    }
    html=html.slice(0,start)+card+html.slice(end);
  }
  const rows=Object.entries(lessons).filter(([,l])=>l.branch===branch).map(([key,l])=>`<tr><th scope="row"><a href="modules/${l.file}#ideas">${l.title}</a></th>${recaps[key].map((t,i)=>`<td data-label="${['Required conditions','Main conclusion','Boundary to remember'][i]}">${t}</td>`).join('')}</tr>`).join('');
  html=html.replace(/<section class="band(?: course-recap)?">\s*<div class="wrap">\s*<h2>(?:Quick Comparison:|After the modules: check the assumptions)[\s\S]*?<\/section>/,`<section class="band course-recap"><div class="wrap"><h2>After the modules: check the assumptions</h2><p class="lede">Use this recap after working through the sequence. In these modules, p counts all design columns, including an intercept when present, so residual degrees of freedom are n−p.</p><div class="card" style="margin-top:16px;overflow-x:auto"><table class="tbl"><thead><tr><th>Module</th><th>Required conditions</th><th>Main conclusion</th><th>Boundary to remember</th></tr></thead><tbody>${rows}</tbody></table></div></div></section>`);
  // The revised summaries use static HTML math and no longer need the old renderer.
  if(!html.includes('../assets/stats100c.css'))html=html.replace('<link rel="stylesheet" href="../assets/least-squares.css">','<link rel="stylesheet" href="../assets/least-squares.css">\n  <link rel="stylesheet" href="../assets/stats100c.css">');
  html=html.replace(/^.*cdn\.jsdelivr\.net\/npm\/katex.*\n/gm,'');
  fs.writeFileSync(target,html);
}
const { versionAssets } = require('./version-assets.cjs');
versionAssets(root);
console.log('Generated 10 Stats 100C modules and updated both course indexes. Original R examples retained; local CSS/JS asset versions refreshed.');
