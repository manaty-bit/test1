async function clickPage(page,selector){if(!await page.locator(selector).isVisible())await page.locator('#focusMenu').click();await page.locator(selector).click()}
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const home=path.resolve(__dirname,'..');
const origin='https://log-lab.test/';
const source=fs.readFileSync(path.join(home,'index.html'),'utf8');
const marker='updateStatic();\n\n})();';
assert.ok(source.includes(marker));
const inspected=source.replace(marker,`updateStatic();
window.logQA={powers,formulaBank,problems,R,curveValue,practiceRuns,speed,practice,number};
})();`);
(async()=>{
 const browser=await chromium.launch();
 try{
 for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const url=route.request().url();
   if(url===origin)return route.fulfill({contentType:'text/html',body:inspected});
   if(url===origin+'practice-session-v1.js')return route.fulfill({contentType:'text/javascript',path:path.join(home,'practice-session-v1.js')});
   if(!url.startsWith(origin)){external.push(url);return route.abort();}
   await route.fulfill({status:404,body:''});
  });
  await page.goto(origin);
  const valid=await page.evaluate(()=>{
   const q=window.logQA;
   const powerRows=Object.values(q.powers).flat();
   const exact=powerRows.filter(([[a,b],[n,d],[v,w]])=>a>0&&b!==0&&d!==0&&w!==0&&Math.abs((a/b)**(n/d)-v/w)<1e-6).length;
   const negative=q.problems.find(x=>x.html.includes('log<sub>1/2</sub>8'));
   return {
    rows:powerRows.length,exact,negative:negative?.ans,
    baseChange:q.formulaBank.filter(x=>x.cat==='change'&&new Set(x.opts).size===4).length,
    domain:Number.isNaN(q.curveValue({kind:'log',a:.5,h:1,k:0},1)),
    decreasing:q.curveValue({kind:'log',a:.5,h:0,k:0},.25)>q.curveValue({kind:'log',a:.5,h:0,k:0},4)
   };
  });
  assert.ok(valid.rows>200);
  assert.equal(valid.exact,valid.rows);
  assert.deepEqual(valid.negative,[-3,1]);
  assert.ok(valid.baseChange>0&&valid.domain&&valid.decreasing);
  await clickPage(page,'[data-page=p3]');
  const state=()=>page.evaluate(()=>window.logQA.practiceRuns['3'].session.snapshot());
  const answer=async correct=>{
   const options=await page.locator('#opts3 button').evaluateAll(els=>els.map(el=>{
    const parts=[...el.querySelectorAll('.frac > span')].map(e=>Number(e.textContent.replaceAll('−','-')));
    return parts.length?parts[0]/parts[1]:Number(el.textContent.trim().replaceAll('−','-'));
   }));
   const expected=await page.evaluate(()=>window.logQA.number(window.logQA.practice.q.ans));
   const index=options.findIndex(value=>(value===expected)===correct);
   assert.ok(index>=0);
   await page.locator('#opts3 button').nth(index).click();
  };
  const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  await answer(true);assert.equal((await state()).combo,1);
  await page.locator('#next3').click();
  await page.locator('#hint3').click();assert.equal((await state()).combo,1);
  await answer(true);assert.equal((await state()).combo,1);
  await page.locator('#next3').click();
  await answer(false);assert.equal((await state()).combo,0);
  await answer(true);assert.equal((await state()).retryCorrect,1);
  await page.locator('#next3').click();
  await clickPage(page,'[data-page=library]');
  await clickPage(page,'[data-page=p3]');
  await answer(true);assert.equal((await state()).hintCorrect,2);
  assert.equal((await state()).selfCorrect,1);
  assert.equal((await state()).problems,4);
  assert.ok(await fit());
  await page.locator('[data-practice-end="3"]').click();
  assert.match(await page.locator('#practiceResultValues').textContent(),/100%.*25%/);
  await page.locator('#practiceResultStart').click();
  await page.waitForFunction(()=>window.logQA.practiceRuns["3"].session.snapshot().problems===0);
  assert.equal((await state()).problems,0);
  await page.locator('#logSettingsLabel').click();
  await page.locator('[data-lang=en]').click();
  await page.locator('#logSettingsLabel').click();
  assert.equal(await page.locator('[data-practice-end="3"]').textContent(),'Finish practice');
  await clickPage(page,'[data-page=graph]');
  assert.ok(await page.locator('#graph svg').count()>0);
  await page.clock.install();
  await clickPage(page,'[data-page=p4]');
  await page.locator('#start4').click();
  const originalEnd=await page.evaluate(()=>window.logQA.speed.timeEnd);
  const speedAnswer=async ok=>{
   const [n,d]=await page.evaluate(()=>window.logQA.speed.q.ans);
   const buttons=page.locator('#opts4 button');
   const values=await buttons.evaluateAll(els=>els.map(el=>{
    const a=[...el.querySelectorAll('.frac > span')].map(e=>Number(e.textContent.replace('−','-')));
    return a.length?a[0]/a[1]:Number(el.textContent.trim().replace('−','-'));
   }));
   await buttons.nth(values.findIndex(v=>(v===n/d)===ok)).click();
   await page.clock.fastForward(400);
  };
  for(let j=0;j<3;j++)await speedAnswer(true);
  assert.equal(await page.evaluate(()=>window.logQA.speed.timeEnd),originalEnd+1000);
  await speedAnswer(false);
  assert.equal(await page.evaluate(()=>window.logQA.speed.timeEnd),originalEnd-4000);
  await page.clock.fastForward(60000);
  assert.equal(await page.evaluate(()=>localStorage.getItem('loglab_v3_best')),'3');
  assert.deepEqual(errors,[]);
  assert.ok(external.every(url=>url.startsWith('https://cdn.jsdelivr.net/npm/katex@0.16.22/')));
  console.log('LOG PASS',width,height,valid.rows);
  await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
