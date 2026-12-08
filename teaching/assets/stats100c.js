/* Finite, reproducible examples for the two Stats 100C paths. Also usable in Node. */
(function () {
  'use strict';
  const sum = a => a.reduce((s, v) => s + v, 0);
  const dot = (a, b) => sum(a.map((v, i) => v * b[i]));
  const mean = a => sum(a) / a.length;
  const fmt = n => Math.abs(n) < 5e-7 ? '0.000' : Number(n).toFixed(3);
  function slr(x, y) {
    const mx = mean(x), my = mean(y), xc = x.map(v => v - mx), sxx = dot(xc, xc);
    if (sxx <= 0) throw new Error('A slope requires distinct predictor values.');
    const b = dot(xc, y) / sxx, a = my - b * mx;
    const fitted = x.map(v => a + b * v), residual = y.map((v, i) => v - fitted[i]);
    return { a, b, fitted, residual, rss: dot(residual, residual), sxx };
  }
  function residualCovariance(x) {
    const xc = x.map(v => v - mean(x)), sxx = dot(xc, xc), n = x.length;
    return x.map((_, i) => x.map((__, j) => (i === j ? 1 : 0) - 1 / n - xc[i] * xc[j] / sxx));
  }
  function logGamma(z) {
    const p = [676.5203681218851,-1259.1392167224028,771.3234287776531,-176.6150291621406,12.5073432786869,-0.13857109526572,9.984369578019572e-6,1.505632735149312e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
    let x = 0.9999999999998099; z -= 1;
    p.forEach((c, i) => { x += c / (z + i + 1); });
    const t = z + 7.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function betaFraction(a, b, x) {
    const tiny = 1e-300, qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < tiny) d = tiny;
    d = 1 / d; let h = d;
    for (let m = 1; m <= 250; m++) {
      let aa = m * (b - m) * x / ((qam + 2 * m) * (a + 2 * m));
      d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + 2 * m) * (qap + 2 * m));
      d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d; const change = d * c; h *= change;
      if (Math.abs(change - 1) < 3e-14) return h;
    }
    throw new Error('Incomplete beta calculation did not converge.');
  }
  function regularizedBeta(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log1p(-x));
    return x < (a + 1) / (a + b + 2) ? bt * betaFraction(a, b, x) / a : 1 - bt * betaFraction(b, a, 1 - x) / b;
  }
  function fTail(f, d1, d2) {
    if (d1 <= 0 || d2 <= 0 || f < 0) throw new Error('F needs positive degrees of freedom and a nonnegative statistic.');
    return regularizedBeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
  }
  function tCritical(df, coverage = 0.95) {
    let lo = 0, hi = 1;
    while (fTail(hi * hi, 1, df) > 1 - coverage) hi *= 2;
    for (let i = 0; i < 70; i++) { const mid = (lo + hi) / 2; if (fTail(mid * mid, 1, df) > 1 - coverage) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  const sequence = (lo, hi, fn) => Array.from({ length: 101 }, (_, i) => { const x = lo + (hi - lo) * i / 100; return [x, fn(x)]; });
  const vector = a => '(' + a.map(fmt).join(', ') + ')';
  const curve = (label, points, color = 'indigo', dots = false) => ({ label, points, color, dots });
  const param = (key, label, min, max, step, value) => ({ key, label, min, max, step, value });
  const models = {
    c1: {
      title: 'Perturb unbiased slope weights', prompt: 'Predict what will happen to the constraints and variance when t changes.',
      params: [param('t','Perturbation t',-1,1,0.05,0.25)], presets: [{label:'Use optimal weights',values:{t:0}}],
      evaluate({t}) {
        const x=[-1,0,1], k=[-0.5,0,0.5], r=[1,-2,1], a=k.map((v,i)=>v+t*r[i]);
        return {stats:{'Sum of weights':sum(a),'Predictor-weighted sum':dot(a,x),'Variance / σ²':dot(a,a)},
          table:{heads:['xᵢ','Optimal kᵢ','Perturbed aᵢ'],rows:x.map((v,i)=>[v,k[i],a[i]])},
          message:'Both unbiasedness constraints stay fixed. The added direction is perpendicular to the optimal weights, so its squared length adds 6t² to the variance ratio.',
          graph:{x:[-1,1],y:[0,7],xt:[-1,0,1],yt:[0,2,4,6],xl:'Perturbation t',yl:'Variance / σ²',series:[curve('Variance',sequence(-1,1,v=>0.5+6*v*v)),curve('Current weights',[[t,dot(a,a)]],'ink',true)]}};
      }
    },
    c2: {
      title:'Inspect residual covariances',prompt:'The first two predictor values are −1 and 0. Will moving the third make every residual covariance negative?',
      params:[param('last','Third predictor x₃',0.25,4,0.25,1)],presets:[{label:'Restore x = (−1, 0, 1)',values:{last:1}}],
      evaluate({last}) {
        const covariance=residualCovariance([-1,0,last]), row=covariance[0];
        return {stats:{'Var(e₁) / σ²':row[0],'Cov(e₁,e₂) / σ²':row[1],'Cov(e₁,e₃) / σ²':row[2]},
          table:{heads:['Covariance / σ²','e₁','e₂','e₃'],rows:covariance.map((r,i)=>['e'+(i+1),...r])},
          message:'The off-diagonal entries include a negative value and a positive value. Fitting creates dependence; it does not force every pair of residuals to be negatively correlated.',
          graph:{x:[-0.4,2.4],y:[-1,1],xt:[[0,'Var(e₁)'],[1,'Cov₁₂'],[2,'Cov₁₃']],yt:[-1,-0.5,0,0.5,1],xl:'Entries in covariance row 1',yl:'Covariance / σ²',series:[curve('Row 1 entries',row.map((v,i)=>[i,v]),'madder',true)]}};
      }
    },
    c3: {
      title:'Shift the responses before centering and fitting',prompt:'Add the same number to all responses. Predict which vectors and sums of squares will change.',
      params:[param('shift','Common response shift d',-3,3,0.25,0)],presets:[{label:'Reset responses',values:{shift:0}}],
      evaluate({shift}) {
        const x=[-1,0,1],y=[1,2,6].map(v=>v+shift),m=mean(y),centered=y.map(v=>v-m),fit=slr(x,y);
        return {stats:{'Response mean':m,'Centered sum of squares':dot(centered,centered),'Regression RSS':fit.rss},
          table:{heads:['yᵢ','(Cy)ᵢ','(Hy)ᵢ','((I−H)y)ᵢ'],rows:y.map((v,i)=>[v,centered[i],fit.fitted[i],fit.residual[i]])},
          message:'The mean and fitted values move by d. The centered responses and regression residuals do not change, so neither sum of squares changes.',
          graph:{x:[-1.25,1.25],y:[-3,10],xt:[-1,0,1],yt:[-3,0,3,6,9],xl:'Predictor x',yl:'Response / fitted value',series:[curve('Observed',x.map((v,i)=>[v,y[i]]),'ink',true),curve('Fitted',x.map((v,i)=>[v,fit.fitted[i]]))]}};
      }
    },
    c4: {
      title:'Compare bias, variance, and mean squared error',prompt:'Here x and z are centered, each has squared length 10, σ² = 1, and the retained slope is 2. Predict when omitting z helps or hurts MSE.',
      params:[param('rho','Predictor correlation ρ',-0.95,0.95,0.05,0.6),param('gamma','Omitted coefficient γ',-2,2,0.1,1)],presets:[{label:'No omitted contribution',values:{gamma:0}},{label:'Orthogonal predictors',values:{rho:0}}],
      evaluate({rho,gamma}) {
        const bias=rho*gamma,vr=0.1,vf=0.1/(1-rho*rho),mr=vr+bias*bias;
        return {stats:{'Reduced slope expectation':2+bias,'Reduced slope bias':bias,'Reduced variance':vr,'Full variance':vf,'Reduced MSE':mr,'Full MSE':vf},
          message:'These are fixed-design theoretical quantities for the stated moments, not fitted standard errors. The reduced estimator targets the original slope only when ργ = 0 in this one-omitted-predictor example.',
          graph:{x:[-0.95,0.95],y:[0,4.5],xt:[-0.9,0,0.9],yt:[0,1,2,3,4],xl:'Predictor correlation ρ',yl:'Slope mean squared error',series:[curve('Reduced MSE',sequence(-0.95,0.95,r=>0.1+(r*gamma)**2),'madder'),curve('Full MSE',sequence(-0.95,0.95,r=>0.1/(1-r*r))),curve('Current reduced MSE',[[rho,mr]],'madder',true),curve('Current full MSE',[[rho,vf]],'indigo',true)]}};
      }
    },
    c5: {
      title:'Weight two measurements of a common mean',prompt:'The observed values are 0 and 4. Their relative variances are 1 and v. Predict how the estimate moves as the second measurement becomes noisier.',
      params:[param('v','Second relative variance v',0.25,9,0.25,4)],presets:[{label:'Equal variances',values:{v:1}},{label:'Restore v = 4',values:{v:4}}],
      evaluate({v}) {
        const best=4/(1+v),cost=c=>c*c+(4-c)**2/v,variance=v/(1+v);
        return {stats:{'Weighted estimate':best,'OLS estimate':2,'GLS variance / σ²':variance,'OLS variance / σ²':(1+v)/4,'Minimum weighted error':cost(best),'Cost with restriction c = 2':cost(2)},
          table:{heads:['Observation','Relative variance','Normalized weight'],rows:[[0,1,v/(1+v)],[4,v,1/(1+v)]]},
          message:'Inverse-variance weights favor the more precise measurement. Restricting the estimate to c = 2 cannot improve this same weighted objective; it agrees with the optimum only when v = 1.',
          graph:{x:[0,4],y:[0,1.1*Math.max(16,16/v)],xt:[0,1,2,3,4],yt:[0,Math.max(16,16/v)/2,Math.max(16,16/v)],xl:'Candidate common mean c',yl:'Weighted squared error',series:[curve('Weighted objective',sequence(0,4,cost)),curve('Unrestricted optimum',[[best,cost(best)]],'indigo',true),curve('Restricted c = 2',[[2,cost(2)]],'madder',true)]}};
      }
    },
    l1: {
      title:'Distinguish exact dependence from near dependence',prompt:'Use Aδ with columns (1, 0) and (1, δ), and coefficients β = (1+t, 1−t). Predict whether changing t can leave Aδβ unchanged.',
      params:[param('delta','Column separation δ',-1,1,0.1,0),param('t','Coefficient perturbation t',-1,2,0.1,0)],presets:[{label:'Duplicate the columns',values:{delta:0}},{label:'Separate the columns',values:{delta:1}}],
      evaluate({delta,t}) {
        const output=[2,delta*(1-t)],rank=Math.abs(delta)<1e-12?1:2;
        return {stats:{'Determinant':delta,'Rank':rank,'First output entry':output[0],'Second output entry':output[1]},
          table:{heads:['Quantity','First entry','Second entry'],rows:[['β',1+t,1-t],['Aδβ',...output]]},
          message:rank===1?'At δ = 0 the columns coincide. The nonzero vector (1, −1) is in the kernel, so changing t changes coefficients but leaves predictions fixed.':'For nonzero δ the matrix is invertible. Changing t changes the second output entry; a small nonzero δ gives near dependence, not an exact kernel direction.',
          graph:{x:[0,2.4],y:[-2.5,2.5],xt:[0,1,2],yt:[-2,0,2],xl:'First output coordinate',yl:'Second output coordinate',series:[curve('First column',[[0,0],[1,0]]),curve('Second column',[[0,0],[1,delta]],'madder'),curve('Aδβ',[output],'ink',true)]}};
      }
    },
    l2: {
      title:'Condition a bivariate normal distribution',prompt:'Let (X₁,X₂) be jointly normal with zero means, unit variances, and correlation ρ. Observe X₂ = s. Predict the conditional mean and variance of X₁.',
      params:[param('rho','Correlation ρ',-0.95,0.95,0.05,0.6),param('given','Observed X₂ = s',-2,2,0.25,1)],presets:[{label:'Make the variables independent',values:{rho:0}},{label:'Restore ρ = 0.6, s = 1',values:{rho:0.6,given:1}}],
      evaluate({rho,given}) {
        const m=rho*given,v=1-rho*rho,pdf=(z,mu,varr)=>Math.exp(-((z-mu)**2)/(2*varr))/Math.sqrt(2*Math.PI*varr);
        return {stats:{'Conditional mean':m,'Conditional variance':v,'Var(X₁+X₂)':2+2*rho,'Var(X₁−X₂)':2-2*rho,'Cov(X₁+X₂, X₁−X₂)':0},
          message:'Changing the observed value s moves the conditional mean but not the conditional variance. Zero covariance of the sum and difference implies their independence here because the pair is jointly Gaussian.',
          graph:{x:[-4,4],y:[0,1.4],xt:[-4,-2,0,2,4],yt:[0,0.4,0.8,1.2],xl:'Value of X₁',yl:'Probability density',series:[curve('Marginal X₁',sequence(-4,4,z=>pdf(z,0,1)),'ink'),curve('X₁ given X₂ = s',sequence(-4,4,z=>pdf(z,m,v)))]}};
      }
    },
    l3: {
      title:'Compare likelihood across candidate slopes',prompt:'For x = (1, 2), y = (1, 3), and a model through the origin, change the candidate slope and assumed Gaussian variance. Predict whether the maximizing slope changes.',
      params:[param('b','Candidate slope b',0,2.8,0.02,1),param('variance','Assumed variance σ²',0.25,3,0.25,1)],presets:[{label:'Use the OLS slope',values:{b:1.4}}],
      evaluate({b,variance}) {
        const rss=t=>(1-t)**2+(3-2*t)**2,nll=t=>Math.log(2*Math.PI*variance)+rss(t)/(2*variance);
        return {stats:{'Residual sum of squares':rss(b),'Negative log-likelihood':nll(b),'OLS slope':1.4,'Minimum RSS':0.2},
          table:{heads:['xᵢ','yᵢ','b xᵢ','Residual'],rows:[[1,1,b,1-b],[2,3,2*b,3-2*b]]},
          message:'At every positive assumed variance, the negative log-likelihood is a constant plus a positive multiple of RSS. Its minimizing slope remains 1.4; changing σ² changes the height and curvature.',
          graph:{x:[0,2.8],y:[0,22],xt:[0,0.7,1.4,2.1,2.8],yt:[0,5,10,15,20],xl:'Candidate slope b',yl:'Negative log-likelihood',series:[curve('Negative log-likelihood',sequence(0,2.8,nll)),curve('Current candidate',[[b,nll(b)]],'ink',true)]}};
      }
    },
    l4: {
      title:'Compare linear unbiased estimators',prompt:'In the no-intercept model with x = (1, 2), start from optimal weights (0.2, 0.4) and add t(2, −1). Predict why unbiasedness survives but variance increases.',
      params:[param('t','Extra unbiased direction t',-1,1,0.05,0.3)],presets:[{label:'Use OLS weights',values:{t:0}}],
      evaluate({t}) {
        const a=[0.2+2*t,0.4-t],variance=dot(a,a);
        return {stats:{'aᵀx':a[0]+2*a[1],'Variance / σ²':variance,'Excess variance / σ²':5*t*t},
          table:{heads:['Observation','OLS weight','Alternative weight'],rows:[[1,0.2,a[0]],[2,0.4,a[1]]]},
          message:'The extra weights have zero dot product with x and with the OLS weights. They preserve aᵀx = 1, while their squared length adds 5t² to the variance ratio. No normality assumption is used.',
          graph:{x:[-1,1],y:[0,5.5],xt:[-1,0,1],yt:[0,1,2,3,4,5],xl:'Extra direction t',yl:'Variance / σ²',series:[curve('Variance',sequence(-1,1,v=>0.2+5*v*v)),curve('Alternative estimator',[[t,variance]],'ink',true)]}};
      }
    },
    l5: {
      title:'Build a partial F-statistic from orthogonal components',prompt:'Keep x = (−1, 0, 1) and r = (1, −2, 1). Write the observed response as y = 3·1 + b x + c r. Compare the constant model to the intercept-and-slope model.',
      params:[param('b','Observed slope component b',-3,3,0.25,2.5),param('c','Observed residual component c',0.1,2,0.1,0.5)],presets:[{label:'Remove the observed slope component',values:{b:0}},{label:'Restore shared-lesson responses',values:{b:2.5,c:0.5}}],
      evaluate({b,c}) {
        const x=[-1,0,1],r=[1,-2,1],y=x.map((v,i)=>3+b*v+c*r[i]),full=x.map(v=>3+b*v),rss=6*c*c,gap=2*b*b,F=gap/rss;
        return {stats:{'Reduced RSS':rss+gap,'Full RSS':rss,'Extra sum of squares':gap,'F (df₁=1, df₂=1)':F,'Upper-tail p-value':fTail(F,1,1),'Full-model R²':gap/(gap+rss)},
          table:{heads:['xᵢ','yᵢ','Reduced fit','Full fit'],rows:x.map((v,i)=>[v,y[i],3,full[i]])},
          message:'The numerator measures the squared length of the extra slope component. The denominator estimates variance from one residual degree of freedom. The p-value uses an F(1,1) null reference under the Gaussian model; these controls specify observed components, not population coefficients.',
          graph:{x:[-1.25,1.25],y:[-2,10],xt:[-1,0,1],yt:[-2,0,3,6,9],xl:'Predictor x',yl:'Observed / fitted response',series:[curve('Observed',x.map((v,i)=>[v,y[i]]),'ink',true),curve('Reduced fit',[[-1,3],[1,3]],'madder'),curve('Full fit',x.map((v,i)=>[v,full[i]]))]}};
      }
    }
  };
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  function graphHTML(g) {
    const X=v=>56+(v-g.x[0])/(g.x[1]-g.x[0])*330,Y=v=>244-(v-g.y[0])/(g.y[1]-g.y[0])*216;
    let h='';
    for(const tick of g.yt) h+=`<path class="grid" d="M56 ${Y(tick)}H386"/><text x="48" y="${Y(tick)+4}" text-anchor="end">${escape(Number(tick.toPrecision(3)))}</text>`;
    h+='<path class="axis" d="M56 28V244H386" fill="none"/>';
    for(const tick of g.xt){const [v,label]=Array.isArray(tick)?tick:[tick,tick];h+=`<text x="${X(v)}" y="265" text-anchor="middle">${escape(label)}</text>`;}
    h+=`<text x="220" y="294" text-anchor="middle">${escape(g.xl)}</text><text x="14" y="136" text-anchor="middle" transform="rotate(-90 14 136)">${escape(g.yl)}</text>`;
    for(const s of g.series) {
      const color=`var(--${s.color})`;
      if(!s.dots) h+=`<path d="${s.points.map(([x,y],i)=>(i?'L':'M')+X(x)+' '+Y(y)).join('')}" fill="none" stroke="${color}" stroke-width="2.5"/>`;
      else for(const [x,y] of s.points) h+=`<circle cx="${X(x)}" cy="${Y(y)}" r="4.5" fill="${color}"/>`;
    }
    return `<svg class="lesson-chart" viewBox="0 0 420 304" role="img" aria-label="${escape(g.xl+' against '+g.yl+'. '+g.series.map(s=>s.label).join('; ')+'. Numerical values appear beside the chart.')}">${h}</svg><div class="lab-key">${g.series.map(s=>`<span><i style="--key-color:var(--${s.color})"></i>${escape(s.label)}</span>`).join('')}</div>`;
  }
  function resultHTML(state) {
    const stats=`<dl class="module-readouts">${Object.entries(state.stats).map(([label,value])=>`<div><dt>${escape(label)}</dt><dd><output data-value="${escape(label)}">${fmt(value)}</output></dd></div>`).join('')}</dl>`;
    const table=state.table?`<div class="lesson-table-wrap"><table class="lesson-table"><caption class="sr-only">Values for this example</caption><thead><tr>${state.table.heads.map(s=>`<th scope="col">${escape(s)}</th>`).join('')}</tr></thead><tbody>${state.table.rows.map(row=>`<tr>${row.map((v,i)=>`<${i?'td':'th scope="row"'}>${typeof v==='number'?fmt(v):escape(v)}</${i?'td':'th'}>`).join('')}</tr>`).join('')}</tbody></table></div>`:'';
    return {stats,table,graph:graphHTML(state.graph),message:state.message};
  }
  function widgetHTML(key) {
    const m=models[key],values=Object.fromEntries(m.params.map(p=>[p.key,p.value])),out=resultHTML(m.evaluate(values));
    return `<div class="lesson-lab module-widget" data-stats100c="${key}"><h3>${m.title}</h3><p>${m.prompt}</p><div class="lab-layout"><div><fieldset class="lab-controls" disabled><legend>Explore the stated finite example.</legend>${m.params.map(p=>`<label class="lab-field" for="${key}-${p.key}"><span class="field-label"><span>${escape(p.label)}</span><output for="${key}-${p.key}">${fmt(p.value)}</output></span><input id="${key}-${p.key}" data-param="${p.key}" type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}"></label>`).join('')}<div class="lab-buttons">${m.presets.map((p,i)=>`<button class="ls-button" type="button" data-preset="${i}">${p.label}</button>`).join('')}</div></fieldset><div data-stats>${out.stats}</div><p class="lab-explanation" data-message aria-live="polite">${out.message}</p></div><div><div data-graph>${out.graph}</div><div data-table>${out.table}</div></div></div></div>`;
  }
  const api={sum,dot,mean,slr,residualCovariance,logGamma,regularizedBeta,fTail,tCritical,models,widgetHTML};
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
  if(typeof document==='undefined') return;
  window.Stats100C=api;
  function init() {
    document.querySelectorAll('[data-stats100c]').forEach(root=>{
      const m=models[root.dataset.stats100c]; if(!m)return;
      function draw(){
        const values=Object.fromEntries([...root.querySelectorAll('[data-param]')].map(input=>[input.dataset.param,Number(input.value)]));
        root.querySelectorAll('[data-param]').forEach(input=>{input.previousElementSibling.querySelector('output').textContent=fmt(Number(input.value));});
        const out=resultHTML(m.evaluate(values));
        root.querySelector('[data-stats]').innerHTML=out.stats;root.querySelector('[data-table]').innerHTML=out.table;root.querySelector('[data-graph]').innerHTML=out.graph;root.querySelector('[data-message]').textContent=out.message;
      }
      root.querySelector('fieldset').disabled=false;
      root.querySelectorAll('[data-param]').forEach(input=>input.addEventListener('input',draw));
      root.querySelectorAll('[data-preset]').forEach(button=>button.addEventListener('click',()=>{for(const [key,v] of Object.entries(m.presets[Number(button.dataset.preset)].values))root.querySelector(`[data-param="${key}"]`).value=v;draw();}));
      draw();
    });
    document.querySelectorAll('.module-check').forEach(form=>{
      form.hidden=false;
      form.addEventListener('submit',event=>{
        event.preventDefault();const answers=JSON.parse(form.dataset.answers),feedback=form.querySelector('[role="status"]');
        const failed=answers.find(a=>{const n=form.elements.namedItem(a.name).valueAsNumber;return !Number.isFinite(n)||Math.abs(n-a.value)>a.tolerance;});
        feedback.dataset.correct=String(!failed);feedback.textContent=failed?failed.hint:'These values agree. Use the worked reasoning to check the argument and its assumptions as well.';
      });
    });
    // In this course p always counts all design columns, including the intercept.
    if(document.querySelector('.module-lesson')) {
      document.querySelectorAll('label[for="ftD2"] > span').forEach(span=>{span.textContent='Denominator degrees of freedom ν';});
      document.querySelectorAll('label[for="ftD1"] > span').forEach(span=>{span.textContent='Numerator degrees of freedom';});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
