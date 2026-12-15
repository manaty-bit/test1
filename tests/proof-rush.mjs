import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch();
try {
 for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('../mole-mvp/index.html', import.meta.url).href);
  await page.evaluate(()=>{
   localStorage.setItem('proof-rush-answer-format-v1','choice');
   localStorage.setItem('mole-proof-rush-stage-v4','["first"]');
  });
  await page.reload();
  const result=await page.evaluate(()=>{
   const game=window.__moleRush2;
   game.startStage(0);
   const original=game.state.remaining;
   game.hint();
   const extra=game.state.remaining-original;
   game.hint();
   const hints=game.state.hints, paused=game.state.phase;
   document.getElementById('closeHint').click();
   const beforeWrong=game.state.remaining;
   const good=game.options.findIndex(value=>game.spec.correct.includes(value));
   const bad=game.options.findIndex(value=>!game.spec.correct.includes(value));
   game.answer(bad);
   const penalty=beforeWrong-game.state.remaining;
   game.answer(good);
   const right=game.state.correctAnswers;
   game.answer(good);
   return {mode:game.state.mode,stages:game.stages.map(s=>s.tasks.length),extra,hints,paused,penalty,right,repeated:game.state.correctAnswers,misses:game.state.wrong};
  });
  assert.deepEqual(result,{mode:'rush',stages:[3,3,3,3,3],extra:3,hints:1,paused:'paused',penalty:2,right:1,repeated:1,misses:1});
  assert(await page.evaluate(()=>localStorage.getItem('mole-proof-rush-stage-v4')==='["first"]'));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height);
  await page.close();
 }
}finally{await browser.close();}
