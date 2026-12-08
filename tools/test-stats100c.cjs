const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const math=require('../teaching/assets/stats100c.js');
const {lessons}=require('./stats100c-content.cjs');
const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`);
const defaults=key=>Object.fromEntries(math.models[key].params.map(p=>[p.key,p.value]));
const stats=(key,values)=>math.models[key].evaluate({...defaults(key),...values}).stats;

// Verify every reachable finite example, including all slider endpoints and presets.
for(const [key,m] of Object.entries(math.models)){
 const states=[defaults(key),...m.presets.map(p=>({...defaults(key),...p.values}))];
 for(const p of m.params)for(const v of [p.min,p.max])states.push({...defaults(key),[p.key]:v});
 if(m.params.length===2)for(const a of [m.params[0].min,m.params[0].max])for(const b of [m.params[1].min,m.params[1].max])states.push({[m.params[0].key]:a,[m.params[1].key]:b});
 for(const values of states){
  const result=m.evaluate(values),g=result.graph;
  Object.values(result.stats).forEach(v=>assert.ok(Number.isFinite(v),key));
  for(const series of g.series)for(const [x,y] of series.points){assert.ok(x>=g.x[0]-1e-9&&x<=g.x[1]+1e-9,key+' x clipped');assert.ok(y>=g.y[0]-1e-9&&y<=g.y[1]+1e-9,key+' y clipped');}
 }
}
// Independent expected quantities from the examples and solutions.
for(const t of [-1,-0.35,0,0.2,1]){
 const s=stats('c1',{t});near(s['Sum of weights'],0);near(s['Predictor-weighted sum'],1);near(s['Variance / σ²'],0.5+6*t*t);
 const b=stats('l4',{t});near(b['aᵀx'],1);near(b['Variance / σ²'],0.2+5*t*t);
}
const covariance=math.residualCovariance([-1,0,1]);
near(covariance[0][1],-1/3);near(covariance[0][2],1/6);
for(const last of [0.25,1,4]){
 const x=[-1,0,last],c=math.residualCovariance(x);
 for(let i=0;i<3;i++){near(math.sum(c[i]),0);near(math.dot(c[i],x),0);for(let j=0;j<3;j++)near(c[i][j],c[j][i]);}
}
for(const shift of [-3,0,1.5,3]){const s=stats('c3',{shift});near(s['Centered sum of squares'],14);near(s['Regression RSS'],1.5);near(s['Response mean'],3+shift);}
near(stats('c4',{rho:0.6,gamma:1})['Reduced MSE'],0.46);
near(stats('c4',{rho:0.6,gamma:1})['Full MSE'],0.15625);
near(stats('c4',{rho:0.6,gamma:0.1})['Reduced MSE'],0.1036);
for(const v of [0.25,1,4,9]){
 const s=stats('c5',{v});near(s['Weighted estimate'],4/(1+v));
 assert.ok(s['Cost with restriction c = 2']>=s['Minimum weighted error']-1e-9);
 near(s['OLS variance / σ²']-s['GLS variance / σ²'],(v-1)**2/(4*(1+v)));
}
near(stats('l1',{delta:0,t:2})['Second output entry'],0);near(stats('l1',{delta:0.1,t:0})['Second output entry'],0.1);
near(stats('l2',{rho:0.6,given:1})['Conditional mean'],0.6);near(stats('l2',{rho:0.6,given:1})['Conditional variance'],0.64);
for(const variance of [0.25,1,3]){
 const opt=stats('l3',{b:1.4,variance});near(opt['Residual sum of squares'],0.2);
 for(const b of [0,1,2.8])assert.ok(stats('l3',{b,variance})['Negative log-likelihood']>opt['Negative log-likelihood']);
}
const nested=stats('l5',{});near(nested['Reduced RSS'],14);near(nested['Full RSS'],1.5);near(nested['F (df₁=1, df₂=1)'],25/3);
near(stats('l5',{b:0})['Upper-tail p-value'],1);
near(math.fTail(1,1,1),0.5);near(math.fTail(0,3,20),1);near(math.fTail(Infinity,3,20),0);

// R is an independent reference for the complete-tail integration and t quantiles.
const rows=execFileSync('Rscript',[path.join(__dirname,'test-stats100c.R'),'--references'],{encoding:'utf8'}).trim().split('\n');
for(const row of rows){const [kind,a,b,c,expected]=row.split(',');if(kind==='F')near(math.fTail(+a,+b,+c),+expected,2e-11);else near(math.tCritical(+a),+expected,2e-9);}

// Routes, prerequisites, source examples, and the agreed multipart format.
assert.equal(Object.keys(lessons).length,10);
for(const [key,l] of Object.entries(lessons)){
 assert.equal(l.questions.length,2);assert.ok(l.questions.every(q=>q.parts.length>=4&&q.hint&&q.solution.includes('Scratch work')&&q.solution.includes('Synthesis:')));
 const filename=path.join(__dirname,'../teaching/stats100c-'+l.branch+'/modules/'+l.file),html=fs.readFileSync(filename,'utf8');
 assert.ok(html.includes('data-stats100c="'+key+'"'));assert.ok(html.includes('<details class="rcard"'));
 for(const [,href]of html.matchAll(/href="([^"]+)"/g)){
  if(/^(https?:|mailto:)/.test(href)||href.startsWith('#'))continue;
  assert.ok(fs.existsSync(path.resolve(path.dirname(filename),href.split(/[?#]/)[0])),filename+' → '+href);
 }
 assert.ok(!html.includes('prediction list'));assert.ok(!html.includes('predictionss'));
}
console.log('Passed all ten example models, endpoint geometry, covariance and variance identities, MSE comparisons, likelihood minima, nested tests, R tail/quantile references, routes, and multipart content structure.');
