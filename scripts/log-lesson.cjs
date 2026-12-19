async function tapPage(page,selector){if(!await page.locator(selector).isVisible())await page.locator('#focusMenu').click();await page.tap(selector)}
async function setting(p,fn){await p.locator('#logSettingsLabel').click();try{return await fn()}finally{await p.locator('#logSettingsLabel').click()}}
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
  await c.route('**/log-lab/awards.js',async route=>{
   const response=await route.fetch();
   await route.fulfill({response,body:(await response.text()).replace('b.innerHTML=opt.v;', 'b.innerHTML=opt.v;b.dataset.right=String(opt.right);')});
  });
  const p=await c.newPage();
  await p.goto('http://127.0.0.1:8767/log-lab/');
  await p.evaluate(()=>localStorage.setItem('loglab_v3_best','37'));
  await p.reload();await setting(p,()=>p.tap('[data-lang=en]'));
  await setting(p,()=>p.tap('button[data-tone=dark]'));await setting(p,()=>p.tap('[data-lang=zh]'));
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
    await tapPage(p,'[data-page='+id+']');
    const issues=await p.evaluate(()=>[document.documentElement.scrollWidth>innerWidth+1,document.body.innerText.split('\\n').filter(x=>/[ぁ-んァ-ヶ]/.test(x)).slice(0,5)]);
    assert.deepEqual(issues,[false,[]],JSON.stringify([width,id,issues]));
    if(engine===chromium)await p.screenshot({path:'log-zh-'+width+'-'+id+'.png',fullPage:true});
   }
  }
  await tapPage(p,'[data-page=p4]');await p.tap('#start4');
  await p.evaluate(()=>{window.endTime=speed.timeEnd;window.item=speed.q});
  await setting(p,()=>p.tap('[data-lang=en]'));await setting(p,()=>p.tap('button[data-tone=light]'));
  assert.ok(await p.evaluate(()=>speed.playing&&item===speed.q&&speed.timeEnd===endTime));
  await p.evaluate(()=>finishSpeed());await setting(p,()=>p.tap('[data-lang=zh]'));
  assert.equal(await p.textContent('#qtag4'),'TIME UP!');
  await tapPage(p,'[data-page=p3]');
  await p.evaluate(()=>{window.original=practice.q;document.querySelector('#hint3').click()});
  await setting(p,()=>p.tap('[data-lang=en]'));await setting(p,()=>p.tap('button[data-tone=dark]'));
  assert.ok((await p.textContent('#msg3')).includes('💡'));
  const snapshot=()=>p.evaluate(()=>[speed.best,locale,original===practice.q,JSON.stringify(localStorage),practiceRuns['3'].session.snapshot().hintsUsed]);
  const before=await snapshot();assert.equal(before[0],37);assert.equal(before[4],1);
  const [t]=await Promise.all([c.waitForEvent('page'),setting(p,()=>p.tap('#logOpen'))]);
  t.on('dialog',d=>d.accept());
  await t.waitForSelector('#logEnd');
  assert.equal(await t.locator('#awardStart,#awardDialog').count(),0);
  const initial=()=>t.evaluate(()=>[locale,speed.best,speed.good,document.querySelector('.page.active').id,practiceRuns['3'].session.snapshot().problems,combos['3'].current,touched]);
  assert.deepEqual(await initial(),['ja',0,0,'p0',0,0,[]]);
  assert.equal(await t.getAttribute('html','data-tone'),'light');
  await setting(t,()=>t.tap('[data-lang=zh]'));await setting(t,()=>t.tap('button[data-tone=dark]'));
  assert.equal(await t.textContent('#logEnd'),'结束授课');
  for(const width of [320,390,1366]){
   await t.setViewportSize({width,height:768});
   for(const lang of ['ja','en']){
    await setting(t,()=>t.tap('[data-lang='+lang+']'));
    assert.equal(await t.textContent('#logEnd'),lang==='ja'?'授業を終了':'End lesson');
    assert.ok(await t.locator('#logLesson button').evaluateAll(ns=>ns.length===2&&ns.every(n=>n.offsetHeight>=44&&n.getBoundingClientRect().right<=innerWidth+1)));
    if(width===320||width===1366)await t.screenshot({path:'log-'+engine.name()+width+lang+'.png'});
   }
  }
  await tapPage(t,'[data-page=p3]');
  assert.deepEqual(await t.evaluate(()=>{
   resetPractice();
   const tmp=document.createElement('div');tmp.innerHTML=frac(practice.q.ans);
   const choices=Array.from(document.querySelectorAll('#opts3 button'));
   const correct=choices.find(n=>n.innerHTML===tmp.innerHTML);
   choices.find(n=>n!==correct).click();correct.click();
   const s=practiceRuns['3'].session.snapshot();
   return [s.problems,s.retryCorrect,s.combo]
  }),[1,1,0]);
  await tapPage(t,'[data-page=p4]');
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
  await tapPage(p,'[data-page=p4]');assert.deepEqual(await play(p),[1,1]);await p.reload();
  assert.equal(await p.evaluate(()=>speed.best),1);assert.deepEqual(errors,[]);
  const rows=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('manaty.log.awards.v1')||'[]'));
  const close=async()=>{await p.keyboard.press('Escape');await p.waitForSelector('#awardDialog',{state:'hidden'})};
  await tapPage(p,'[data-page=p3]');await p.tap('#awardStart');await p.tap('.graphCheck');await p.tap('[data-right=true]');await close();
  await p.tap('#awardStart');await p.tap('.plan.values');await p.tap('[data-right=true]');await close();
  assert.deepEqual(await rows(),[]);
  for(const [id,n,lang,tier] of [['values',6,'ja','GOLD'],['rules',8,'en','SILVER'],['final',12,'ja','GOLD'],['values',6,'zh','SILVER'],['final',12,'zh','GOLD'],['values',6,'en','GOLD'],['final',12,'ja','SILVER'],['final',12,'en','SILVER']]){
   await p.setViewportSize({width:id==='values'?320:id==='rules'?390:1366,height:768});
   await setting(p,()=>p.tap('[data-lang='+lang+']'));await p.tap('#awardStart');await p.tap('.plan.'+id);
   if(id==='rules')await p.tap('.awardHint');
   if(id!=='rules'&&tier==='SILVER')await p.tap('[data-right=false]');
   if(engine===chromium)await p.screenshot({path:'log-award-'+id+lang+'.png'});
   await p.evaluate(count=>{
    for(let i=0;i<count;i++){
     const buttons=document.querySelectorAll('[data-right=true]');if(buttons.length!==1)throw Error('answer count');
     buttons[0].click();if(i+1<count)document.querySelector('.awardNext').click();
    }
   },n);
   await p.waitForSelector('#awardName');
   const r=(await rows())[0];assert.deepEqual([r.tier,r.challengeId,r.scores.problems],[tier,id,n]);
   const heading={ja:'認定証',zh:'成就证书',en:'Certificate of Achievement'}[lang];
   assert.ok((await p.textContent('#awardDialog h2')).includes(heading));
   await p.waitForSelector('#awardDialog img:not([hidden])');
   const outside=()=>p.locator('#awardDialog img').evaluate(async img=>{
    await img.decode();const c=document.createElement('canvas');c.width=2400;c.height=1600;
    const ctx=c.getContext('2d');ctx.drawImage(img,0,0);ctx.clearRect(700,660,1000,204);
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',ctx.getImageData(0,0,2400,1600).data)));
   });
   const beforeName=await outside();
   await p.fill('#awardName',lang==='ja'?'認定証の長い氏名と記号・折り返し確認テスト'.repeat(2).slice(0,40):'Example XYZ');await p.waitForSelector('#awardDialog img:not([hidden])');
   assert.deepEqual(await p.locator('#awardDialog img').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight,img.src===document.querySelector('#awardDialog a').href]}),[2400,1600,true]);
   assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes('Example XYZ'));
   assert.ok(await p.locator('#awardDialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().right<=innerWidth));
   assert.deepEqual(await outside(),beforeName);
   if(engine===chromium){
    await p.screenshot({path:'log-issued-'+id+lang+'.png'});
    require('fs').writeFileSync('log-card-'+lang+tier+'.png',Buffer.from((await p.getAttribute('#awardDialog img','src')).split(',')[1],'base64'));
   }
   await p.tap('.awardAgain');assert.equal(await p.locator('.awardOpts button').count(),4);
   assert.deepEqual((await rows())[0],r);
   await close();
  }
  const saved=await rows();await p.reload();await tapPage(p,'[data-page=p3]');await p.tap('#awardStart');await p.tap('.history');
  await p.locator('.award-list button').first().click();assert.equal(await p.inputValue('#awardName'),'');
  await p.fill('#awardName','New Name');await p.waitForSelector('#awardDialog img:not([hidden])');
  assert.deepEqual(await rows(),saved);await p.tap('.awardChoose');await p.waitForSelector('.plan.final');await close();
  await p.evaluate(()=>{const k='manaty.log.awards.v1',a=JSON.parse(localStorage[k]);a[0].elapsedMs++;localStorage[k]=JSON.stringify(a)});
  await p.tap('#awardStart');await p.tap('.history');await p.waitForSelector('.award-list button');
  assert.equal(await p.locator('.award-list button').count(),saved.length-1);await close();
  await p.setViewportSize({width:320,height:640});
  await p.evaluate(()=>{const put=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='manaty.log.awards.v1')throw Error('quota');return put.call(this,k,v)}});
  await p.tap('#awardStart');await p.tap('.plan.final');
  await p.evaluate(()=>{for(let i=0;i<12;i++){document.querySelector('[data-right=true]').click();if(i<11)document.querySelector('.awardNext').click()}});
  await p.waitForSelector('#awardDialog img:not([hidden])');assert.equal((await rows()).length,saved.length);
  assert.ok((await p.innerText('#awardDialog')).includes('temporary'));
  await p.locator('#awardDialog a').scrollIntoViewIfNeeded();assert.ok(await p.locator('#awardDialog a').evaluate(a=>a.getBoundingClientRect().right<=innerWidth));
  if(engine===chromium)await p.screenshot({path:'log-issued-offline.png'});
  assert.deepEqual(errors,[]);console.log('PASS',engine.name());
 }finally{await b.close()}
}
test(chromium).then(()=>test(webkit)).catch(e=>{console.error(e);process.exitCode=1});
