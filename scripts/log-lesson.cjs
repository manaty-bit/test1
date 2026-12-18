const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
async function test(engine){
 const b=await engine.launch();
 try{
  const c=await b.newContext({hasTouch:true,viewport:{width:390,height:844}}),errors=[];
  c.setDefaultTimeout(10000);
  c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  await c.route('https://cdn.jsdelivr.net/**',r=>r.abort());
  await c.addInitScript(()=>{
   if(location.search!=='?teacher=1')return;
   window.touched=[];
   for(const name of ['localStorage','sessionStorage'])Object.defineProperty(window,name,{get(){touched.push(name);throw Error(name)}});
  });
  // Keep the exercise state private in production. Expose test adapters only in this fixture.
  await c.route('**/log-lab/**',async r=>{
   if(r.request().resourceType()!=='document')return r.continue();
   const response=await r.fetch(),html=await response.text();
   const hook='Object.assign(window,{speed,practiceRuns,combos,finishSpeed,startSpeed,resetPractice,frac,formulaBank,problems,chinese});Object.defineProperties(window,{practice:{get:()=>practice},locale:{get:()=>locale}});';
   await r.fulfill({response,body:html.replace('setupLogLesson();',()=>hook+'setupLogLesson();')});
  });
  const p=await c.newPage();
  await p.goto('http://127.0.0.1:8767/log-lab/');
  await p.evaluate(()=>localStorage.setItem('loglab_v3_best','37'));
  await p.reload();await p.tap('[data-lang=en]');
  await p.tap('button[data-tone=dark]');await p.tap('[data-lang=zh]');
  await p.reload();
  assert.equal(await p.getAttribute('html','lang'),'zh-CN');
  assert.equal(await p.getAttribute('html','data-tone'),'dark');
  const checks=await p.evaluate(()=>{
   const misses=new Set();
   for(const q of [...formulaBank,...problems])for(const raw of [q.hint,q.why,...(q.steps||[]),q.q]){
    if(raw&&/[ぁ-んァ-ヶ]/.test(chinese(raw)))misses.add(chinese(raw))
   }
   return [formulaBank.length,problems.length,[...misses].slice(0,20)]
  });
  console.log('bank audit',JSON.stringify(checks));
  assert.deepEqual(checks[2],[]);
  for(const width of [320,1366]){
   await p.setViewportSize({width,height:768});
   for(const id of ['p0','p1','p2','p3','p4','library','graph','g2f','f2g']){
    await p.tap('[data-page='+id+']');
    const issues=await p.evaluate(()=>[document.documentElement.scrollWidth>innerWidth+1,document.body.innerText.split('\\n').filter(x=>/[ぁ-んァ-ヶ]/.test(x)).slice(0,5)]);
    assert.deepEqual(issues,[false,[]],JSON.stringify([width,id,issues]));
    if(engine===chromium)await p.screenshot({path:'log-zh-'+width+'-'+id+'.png',fullPage:true});
   }
  }
  await p.tap('[data-page=p4]');await p.tap('#start4');
  await p.evaluate(()=>{window.endTime=speed.timeEnd;window.item=speed.q});
  await p.tap('[data-lang=en]');await p.tap('button[data-tone=light]');
  assert.ok(await p.evaluate(()=>speed.playing&&item===speed.q&&speed.timeEnd===endTime));
  await p.evaluate(()=>finishSpeed());await p.tap('[data-lang=zh]');
  assert.equal(await p.textContent('#qtag4'),'TIME UP!');
  await p.tap('[data-page=p3]');
  await p.evaluate(()=>{window.original=practice.q;document.querySelector('#hint3').click()});
  await p.tap('[data-lang=en]');await p.tap('button[data-tone=dark]');
  assert.ok((await p.textContent('#msg3')).includes('💡'));
  const snapshot=()=>p.evaluate(()=>[speed.best,locale,original===practice.q,JSON.stringify(localStorage),practiceRuns['3'].session.snapshot().hintsUsed]);
  const before=await snapshot();assert.equal(before[0],37);assert.equal(before[4],1);
  const [t]=await Promise.all([c.waitForEvent('page'),p.tap('#logOpen')]);
  t.on('dialog',d=>d.accept());
  await t.waitForSelector('#logEnd');
  const initial=()=>t.evaluate(()=>[locale,speed.best,speed.good,document.querySelector('.page.active').id,practiceRuns['3'].session.snapshot().problems,combos['3'].current,touched]);
  assert.deepEqual(await initial(),['ja',0,0,'p0',0,0,[]]);
  assert.equal(await t.getAttribute('html','data-tone'),'light');
  await t.tap('[data-lang=zh]');await t.tap('button[data-tone=dark]');
  assert.equal(await t.textContent('#logEnd'),'结束授课');
  for(const width of [320,390,1366]){
   await t.setViewportSize({width,height:768});
   for(const lang of ['ja','en']){
    await t.tap('[data-lang='+lang+']');
    assert.equal(await t.textContent('#logEnd'),lang==='ja'?'授業を終了':'End lesson');
    assert.ok(await t.locator('#logLesson button').evaluateAll(ns=>ns.length===2&&ns.every(n=>n.offsetHeight>=44&&n.getBoundingClientRect().right<=innerWidth+1)));
    if(width===320||width===1366)await t.screenshot({path:'log-'+engine.name()+width+lang+'.png'});
   }
  }
  await t.tap('[data-page=p3]');
  assert.deepEqual(await t.evaluate(()=>{
   resetPractice();
   const tmp=document.createElement('div');tmp.innerHTML=frac(practice.q.ans);
   const choices=Array.from(document.querySelectorAll('#opts3 button'));
   const correct=choices.find(n=>n.innerHTML===tmp.innerHTML);
   choices.find(n=>n!==correct).click();correct.click();
   const s=practiceRuns['3'].session.snapshot();
   return [s.problems,s.retryCorrect,s.combo]
  }),[1,1,0]);
  await t.tap('[data-page=p4]');
  const play=page=>page.evaluate(()=>{
   startSpeed();
   const tmp=document.createElement('div');tmp.innerHTML=frac(speed.q.ans);
   Array.from(document.querySelectorAll('#opts4 button')).find(n=>n.innerHTML===tmp.innerHTML).click();
   finishSpeed();return [speed.good,speed.best];
  });
  assert.deepEqual(await play(t),[1,1]);
  assert.deepEqual(await t.evaluate(()=>touched),[]);
  assert.deepEqual(await snapshot(),before);
  await Promise.all([t.waitForEvent('load'),t.tap('#logRestart')]);await t.waitForSelector('#logEnd');
  assert.deepEqual(await initial(),['ja',0,0,'p0',0,0,[]]);
  await Promise.all([t.waitForEvent('close'),t.tap('#logEnd').catch(e=>{if(!t.isClosed()||!e.message.includes('closed'))throw e})]);
  assert.deepEqual(await snapshot(),before);
  await p.evaluate(()=>localStorage.removeItem('loglab_v3_best'));await p.reload();
  await p.tap('[data-page=p4]');assert.deepEqual(await play(p),[1,1]);await p.reload();
  assert.equal(await p.evaluate(()=>speed.best),1);assert.deepEqual(errors,[]);
  console.log('PASS',engine.name());
 }finally{await b.close()}
}
test(chromium).then(()=>test(webkit)).catch(e=>{console.error(e);process.exitCode=1});
