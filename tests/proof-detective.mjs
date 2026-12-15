import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch();
try {
 for(const [width,height] of [[320,568],[390,844],[844,390],[1366,768]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('../shomei-tanteidan/index.html', import.meta.url).href);
  const result=await page.evaluate(()=>{
   document.getElementById('join-name').value='テスト';
   enterClub();
   const testCase=cases[state.index];
   document.getElementById('hint-btn').click();
   document.getElementById('hint-btn').click();
   answer(testCase.options.findIndex(option=>option[2]!==1));
   const correct=testCase.options.findIndex(option=>option[2]===1);
   answer(correct);answer(correct);
   return {score:state.score,solved:Object.keys(state.solved).length,miss:state.miss,hints:state.hints,proofVisible:!!testCase.proof===!document.getElementById('proof-panel').classList.contains('hidden')};
  });
  assert.deepEqual(result,{score:65,solved:1,miss:1,hints:1,proofVisible:true});
  await page.reload();
  assert.equal(await page.evaluate(()=>state.score),65);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height);
  await page.close();
 }
}finally{await browser.close();}
