'use strict';
// Serve the repository on port 8767. Set KATEX_DIST to a local KaTeX 0.16.22 dist directory
// to exercise the typeset path without depending on the CDN.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const url=(process.env.QA_PORTAL_ORIGIN||'http://127.0.0.1:8767')+'/log-lab/';
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}});
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const dist=process.env.KATEX_DIST;
  await page.route('https://cdn.jsdelivr.net/**',route=>{
   const name=route.request().url().split('/dist/')[1];
   if(!dist||!name||!/^([\w.-]+\/)?[\w.-]+$/.test(name)||name.includes('..'))return route.abort();
   return route.fulfill({path:path.join(dist,name)});
  });
  await page.route('**/log-lab/**',async route=>{
   if(route.request().resourceType()!=='document')return route.continue();
   const r=await route.fetch();
   const expose='window.qa={card,practiceRuns,speed,formulaBank,problems,explorerValue, nextFormula,nextPractice,get practice(){return practice},get formula(){return formula}};';
   await route.fulfill({response:r,body:(await r.text()).replace('setupLogLesson();',expose+'setupLogLesson();')});
  });
  const tap=s=>page.locator(s).tap();
  const ready=()=>page.evaluate(async()=>{
   await document.fonts.ready;
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  const visit=async (unit,id)=>{
   await page.goto(url+(unit?'?unit='+unit:''));
   await page.locator('#'+id+'.active').waitFor();
   await ready();
  };
  await visit('values','p1');
  if(dist)assert.ok(await page.locator('#q1 .katex').count());
  await page.selectOption('#diff1','fraction');
  await ready();
  const answerState=()=>page.evaluate(()=>JSON.stringify([qa.card[1].q,qa.card[1].count,qa.card[1].correct,qa.card[1].locked,document.querySelector('#opts1').textContent]));
  const initial=await answerState();
  await tap('#llToggle-p1');
  assert.ok(await page.locator('#opts1').isHidden());
  await tap('#focusHeader');
  await tap('#focusMenu');
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#focusDrawer').isHidden());
  await tap('#focusHeader');await tap('#llToggle-p1');
  assert.equal(await answerState(),initial);
  await page.evaluate(()=>document.querySelectorAll('#opts1 button').forEach(b=>b.click()));
  await page.locator('#next1').waitFor();
  assert.ok(await page.locator('#flip1.turned').isVisible());
  await tap('#next1');
  assert.equal(await page.evaluate(()=>qa.card[1].count),2);
  await visit('graph','graph');
  const pairs=await page.evaluate(()=>{
   const collision=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
   let count=0;
   for(const bt of document.querySelectorAll('[data-base]'))for(let i=-3;i<=3;i++)for(const mirror of [true,false]){
    const t=i/2,a=Number(bt.dataset.base);
    document.querySelector('#mirror').checked=mirror;
    document.querySelector('#grapht').value=t;
    bt.click();
    const labels=[...document.querySelectorAll('#explorerSvg text')].filter(n=>['P','Q'].includes(n.textContent));
    if(labels.length!==2||collision(...labels.map(l=>l.getBBox())))throw Error('point labels '+[a,t,mirror]);
    const div=document.createElement('div');div.innerHTML=qa.explorerValue(a,t);
    const parts=[...div.querySelectorAll('.frac > span')].map(n=>n.textContent);
    const parse=n=>{const [c,r]=n.split('√');return Number(c||1)*(r?Math.sqrt(Number(r)):1)};
    const exact=parts.length?parse(parts[0])/parse(parts[1]):parse(div.textContent);
    if(Math.abs(exact-Math.pow(a,t))>1e-9)throw Error('point value '+[a,t,exact]);
    count++;
   }
   return count;
  });
  assert.equal(pairs,70);
  await tap('#llToggle-graph');assert.ok(await page.locator('#grapht').isHidden());
  await tap('#llToggle-graph');assert.equal(await page.locator('#grapht').inputValue(),'1.5');
  for(const [u,id] of [['rules','p2'],['graph-to-formula','g2f'],['formula-to-graph','f2g'],['practice','p3']]){
   await visit(u,id);
   await tap('#llToggle-'+id);assert.ok(await page.locator('.page.active .workright button').first().isHidden());
   await tap('#llToggle-'+id);
  }
  await tap('#hint3');
  const practice=()=>page.evaluate(()=>JSON.stringify([qa.practice.q.html,qa.practice.seen,qa.practiceRuns[3].session.snapshot().hintsUsed]));
  const hinted=await practice();
  await page.setViewportSize({width:1366,height:768});
  await tap('#focusMenu');await tap('#focusHeader');await tap('#llToggle-p3');await tap('#llToggle-p3');await tap('#focusHeader');
  assert.equal(await practice(),hinted);
  assert.ok(await page.locator('#msg3').innerText().then(t=>t.includes('💡')));
  await visit('speed','p4');await tap('#start4');
  const deadline=await page.evaluate(()=>qa.speed.timeEnd);
  await tap('#focusHeader');await tap('#focusHeader');
  assert.equal(await page.evaluate(()=>qa.speed.timeEnd),deadline);
  await visit('','p0');
  for(const [width,height] of [[320,568],[375,667],[390,844],[667,375],[844,390],[768,1024],[1024,768],[1366,768]]){
   await page.setViewportSize({width,height});
   for(const id of ['p0','p1','p2','p3','p4','graph','g2f','f2g','library']){
    await page.evaluate(id=>document.querySelector('[data-page='+id+']').click(),id);
    if(id==='p4')await tap('#start4');
    await ready();
    const issues=await page.evaluate(()=>{
     const screen=document.querySelector('.page.active');
     const failures=[];
     if(document.documentElement.scrollWidth>innerWidth+1)failures.push('width');
     for(const el of screen.querySelectorAll('.options,.optionFormula,.plotoptions,.checkrow')){
      if(el.getBoundingClientRect().bottom+scrollY>innerHeight+1)failures.push(el.className+' below screen');
     }
     for(const el of screen.querySelectorAll('.math,.options button,.optionFormula button,.quizformula,.ll-curve')){
      if(el.scrollWidth>el.clientWidth+3)failures.push((el.id||el.className)+' overflow');
     }
     return failures;
    });
    assert.deepEqual(issues,[],width+' '+id+' '+issues.join(', '));
   }
   console.log('LOG workspace PASS',width,height);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
