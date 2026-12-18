'use strict';
window.installLogAwards=function({problems,shuffle,frac,eq,distractors,practiceWrong,chinese,syncPracticeClocks}){
 const api=window.ManatyAchievementV1, key='manaty.log.awards.v1';
 const tr=(ja,en,zh)=>({en,'zh-CN':zh}[document.documentElement.lang]||ja);

 const plans={values:['base','argument',0,0,0,0],rules:[1,1,1,1,2,2,2,2],final:[0,0,0,0,1,1,2,2,3,3,4,4]};
 const title=id=>({
 values:tr('対数の値と条件','Log values and conditions','对数的值与条件'),
 rules:tr('対数の公式','Logarithm rules','对数公式'),
 final:tr('対数の総合計算','Logarithm calculations','对数综合计算'),
 graph:tr('グラフの確認','Graph check','图像自测')
 })[id];
 const getLocal=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const putLocal=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
 const heading=id=>id==='final'?tr('卒業証明書','Graduation certificate','毕业证书'):tr('認定証','Certificate of achievement','认证证书');
 const grade=r=>r.tier==='GOLD'?tr('★ 金','★ Gold','★ 金奖'):tr('◆ 銀','◆ Silver','◆ 银奖');
 const rules=n=>{
  const silver={minProblems:n,minFinalRate:1,maxReveals:0,maxSkips:0};
  return {enabled:true,version:'log-1',SILVER:silver,GOLD:{...silver,minSelfRate:1,maxHints:0,maxWrongAttempts:0}};
 };
 let run=null, memory=null;
 const temporary=new Set();
 const store=api.createRecordStore({key,storage:{
  getItem:k=>memory??getLocal(k),
  setItem:(k,v)=>{
   const rows=JSON.parse(v);
   const saved=putLocal(k,JSON.stringify(rows.filter(r=>!temporary.has(r?.id))));
   if(!saved)temporary.add(rows[0].id);
   memory=temporary.size?v:null;
  },
  removeItem:k=>{memory=null;temporary.clear();localStorage.removeItem(k)}
 }});
 const el=(tag,text,parent,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n};
 const button=(parent,name,fn,cls='quiet')=>{const b=el('button',name,parent,cls);b.type='button';b.onclick=fn;return b};
 const note=()=>tr('氏名は画像用の任意入力です。端末に保存・送信しません。認定記録はこのブラウザに最新20件まで保存します。','Names are optional and appear only on the image. Up to 20 awards stay in this browser.','姓名可选，仅用于图片，不保存或发送。浏览器最多保存20条认证记录。');
 const temp=()=>tr('保存できないため、このタブを閉じるか再読み込みする前に画像を保存してください。','Save the image before closing or reloading this tab. Records are temporary.','记录为临时保存，请在关闭或刷新前保存图片。');
 const dialog=document.createElement('dialog');dialog.className='log-awards';dialog.id='awardDialog';
 function open(name){
  dialog.replaceChildren();dialog.setAttribute('aria-label',name);
  button(dialog,tr('閉じる','Close','关闭'),()=>dialog.close());
  el('h2',name,dialog);if(!dialog.open)dialog.showModal();
 }
 dialog.onclose=()=>dialog.replaceChildren();
 async function historyView(){
  
  open(tr('賞状の再発行','Reissue certificates','重新签发证书'));
  const list=el('div','',dialog,'award-list');
  const rows=(await store.list()).filter(r=>r.appId==='log-lab'&&Object.hasOwn(plans,r.challengeId)&&r.ruleVersion==='log-1'&&r.scores.problems===plans[r.challengeId].length&&api.selectTier(rules(r.scores.problems),r.scores)===r.tier);
  if(!rows.length)el('p',tr('まだ賞状はありません。','No certificates yet.','暂无证书。'),list);
  for(const r of rows)button(list,grade(r)+' · '+title(r.challengeId)+' · '+api.formatJst(r.achievedAt),()=>preview(r));
 }
 function preview(r){
  
  const id=r.challengeId;
  open(grade(r)+' · '+heading(id));
  const label=el('label',tr('画像に載せる名前（任意・保存や送信なし）','Optional name for this image only. Not stored or sent.','图片上的姓名（可选，不保存或发送）'),dialog);
  const input=el('input','',label);input.id='awardName';input.autocomplete='off';input.maxLength=40;input.spellcheck=false;
  const status=el('p','',dialog);status.setAttribute('role','status');
  const img=el('img','',dialog);img.alt=heading(id);img.hidden=true;
  const link=el('a',tr('PNGを保存','Save PNG','保存 PNG'),dialog,'primary');
  link.hidden=true;link.download='log-'+id+'-'+r.number+'.png';
  el('p',tr('スマホでは画像の長押しでも保存できます。照合コードは同じ達成記録の確認用です。本人確認には使えません。','On mobile, press and hold the image to save it. The code identifies a record, not a person.','手机可长按图片保存。核对码仅用于识别记录，不能验证身份。'),dialog,'small');
  let version=0;
  async function draw(){
   const current=++version;link.hidden=img.hidden=true;link.removeAttribute('href');img.removeAttribute('src');status.textContent='';
   try{
    const logo=new Image();logo.src=document.querySelector('link[rel="icon"]').href;
    await Promise.all([document.fonts.ready,logo.decode()]);
    if(!dialog.open||!input.isConnected||version!==current)return;
    const c=document.createElement('canvas');c.width=2400;c.height=1600;
    const ctx=c.getContext('2d'),ink='#132f41',gold=r.tier==='GOLD',accent=gold?'#825511':'#3d586c';
    const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
    function line(str,y,size,color=ink,x=1200,max=2020){
     ctx.textAlign='center';ctx.fillStyle=color;
     for(let f=size;f>=Math.max(30,size*.56);f-=2){
      ctx.font='bold '+f+'px sans-serif';
      if(ctx.measureText(str).width<=max){ctx.fillText(str,x,y);return}
     }
     throw Error('width');
    }
    box(0,0,2400,1600,ink);box(32,32,2336,1536,'#fffcf3');
    ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.strokeRect(62,62,2276,1476);
    ctx.drawImage(logo,130,108,150,103);
    line('MANATY LAB    /    LOG LAB',175,51);
    line(grade(r),180,60,accent,2075,430);
    line(heading(id),370,130,accent);line(title(id),500,72);
    const name=input.value.trim().replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'');
    line(name||'LOG LAB',675,94,ink,1200,1750);
    box(305,712,1790,4,accent);
    const n=r.scores.problems,t=api.formatTime(r.elapsedMs);
    line(gold?tr('全問を初回にヒントなしで正解しました。','Every question was answered correctly on the first try without hints.','全部题目均首次独立答对，未使用提示。'):tr('解答を見ずにすべての問題を正解しました。','Every question was solved without revealing the answer.','未查看答案，全部答对。'),817,52);
    line(tr('正解','Correct','正确')+'  '+n+' / '+n+'     ·     '+tr('初回自力','Unaided first try','首次独立答对')+'  '+r.scores.selfCorrect+' / '+n+'     ·     '+tr('所要時間','Time','用时')+'  '+t.minutes+':'+t.seconds,958,60);
    line(tr('達成日時','Achieved','达成时间')+'    '+api.formatJst(r.achievedAt),1072,48);
    box(152,1164,2096,293,'#e8eff0');
    line(tr('認定番号','Certificate ID','证书编号')+'    '+r.number,1265,46);
    line(tr('照合コード','Verification code','核对码')+'    '+r.code+'     ·     '+r.ruleVersion,1380,44);
    img.src=link.href=c.toDataURL('image/png');img.hidden=link.hidden=false;
   }catch(err){status.textContent=err.message==='width'?tr('名前を短くしてください。','Please shorten the name.','请缩短姓名。'):tr('画像を作成できませんでした。','Could not create image.','无法生成图片。')}
  }
  input.oninput=draw;draw();
 }

 document.body.append(dialog);
 const entry=document.querySelector('#awardStart');
 const label=()=>entry.textContent=tr('認定に挑戦','Certificates','认证挑战');
 label();new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 function stop(){run?.timer.setRunning(false);run=null}
 dialog.onclose=()=>{stop();dialog.replaceChildren();syncPracticeClocks()};
 document.addEventListener('visibilitychange',()=>run?.timer.setRunning(!document.hidden&&dialog.open));
 entry.onclick=()=>{
  open(labelText());syncPracticeClocks();
  el('p',tr('金は全問を初回に自力正解。銀はヒントや再挑戦を使って全問正解。時間制限なし。途中で閉じると終了します。','Gold requires all correct on the first try without hints. Silver allows hints and retries. No time limit. Closing ends the attempt.','全部首次独立答对获金奖。使用提示或重试后全部答对获银奖。不限时，关闭即结束。'),dialog);
  for(const [id,plan] of Object.entries(plans))button(dialog,heading(id)+' · '+title(id)+' ('+plan.length+')',()=>start(id),'plan '+id);
  el('p',tr('総合12問は値4・公式4・底の変換2・複合2。グラフ確認は認定対象外です。','Final set of 12: 4 values, 4 rules, 2 base changes and 2 mixed. Graph check is ungraded.','综合12题含求值4题、公式4题、换底2题、综合运算2题。图像自测不计入认证。'),dialog);
  button(dialog,title('graph'),()=>start('graph'),'graphCheck');
  button(dialog,tr('賞状の再発行','Reissue certificates','重新签发证书'),historyView,'history');
  el('p',note(),dialog);
 };
 function labelText(){return entry.textContent}
 function item(stage){
  if(stage==='base')return [tr('対数の底にできる数は？','Which is a valid logarithm base?','哪个数可以作为对数的底数？'),['1/2','1','0','−2'],tr('底は正で、1以外。','The base is positive and differs from 1.','底数为正且不等于1。')];
  if(stage==='argument')return [tr('対数の真数にできる数は？','Which is a valid logarithm argument?','哪个数可以作为对数的真数？'),['1','0','−1','−3'],tr('真数は正の数。','The argument must be positive.','真数必须为正。')];
  return [tr('x が増えると log<sub>1/2</sub> x はどう変わる？','As x increases, what happens to log<sub>1/2</sub> x?','当 x 增大时，log<sub>1/2</sub> x 如何变化？'),[tr('減少','Decreases','减小'),tr('増加','Increases','增大'),tr('一定','Constant','不变')],tr('x が 1, 2, 4 のとき、値は 0, −1, −2。','At x = 1, 2, 4 the values are 0, −1, −2.','当 x 为 1、2、4 时，函数值为 0、−1、−2。')];
 }
 function start(id){
  const plan=plans[id]||['graph'],seen=new Set();
  const questions=plan.map(stage=>{
   if(typeof stage==='string'){
    const [html,choices,hint]=item(stage);
    return {html,hint,opts:shuffle(choices.map((v,i)=>({v,right:i===0})))};
   }
   const q=shuffle(problems.filter(x=>x.tier===stage&&!seen.has(x.html)))[0];
   seen.add(q.html);
   const opts=distractors(q.ans,practiceWrong(q)).map(x=>({v:frac(x),right:eq(x,q.ans)}));
   return {html:q.html,hint:tr(q.hint,q.hintEn,chinese(q.hint)),opts};
  });
  const session=ManatyPracticeV1.createSession(),timer=ManatyPracticeV1.createVisibleTimer(()=>performance.now(),ms=>session.addVisibleTime(ms),!document.hidden);
  const current=run={timer};
  function show(i){
   const q=questions[i],key=String(i+1);
   session.begin(key,plan[i]);open(title(id)+' · '+key+' / '+plan.length);
   el('div','',dialog,'awardQ').innerHTML=q.html;
   const grid=el('div','',dialog,'awardOpts');
   const feedback=el('p','',dialog);feedback.setAttribute('role','status');
   const hint=button(dialog,tr('ヒント','Hint','提示'),()=>{session.hint(key);feedback.innerHTML=q.hint},'awardHint');
   for(const opt of q.opts){
    const b=button(grid,'',()=>{
     if(b.disabled||run!==current)return;
     session.answer(key,opt.right);b.disabled=true;
     if(!opt.right){b.classList.add('bad');feedback.textContent=tr('もう一度考えよう。','Try again.','再试一次。');return}
     b.classList.add('good');for(const n of grid.children)n.disabled=true;hint.disabled=true;
     feedback.textContent=tr('正解！','Correct!','答对了！');
     if(i+1<plan.length)button(dialog,tr('次の問題','Next question','下一题'),()=>show(i+1),'awardNext').focus();
     else if(id==='graph'){feedback.textContent+=' '+q.hint;stop()}
     else finish();
    },'choice');b.innerHTML=opt.v;
   }
   dialog.scrollTop=0;
  }
  async function finish(){
   timer.setRunning(false);const scores=session.end();
   const stages=[...new Set(plan.map(v=>'log-'+v))];
   let r;
   try{r=await store.capture({appId:'log-lab',appVersion:'6',mode:'practice',challengeId:id,stages,presentedStages:stages,sessionId:crypto.randomUUID()},rules(plan.length),scores,stages)}catch{}
   if(run!==current||!dialog.open)return;
   stop();
   if(!r){el('p',tr('記録を作成できませんでした。','Could not create a record.','无法生成记录。'),dialog);return}
   preview(r);if(temporary.has(r.id))el('p',temp(),dialog);
  }
  show(0);
 }
};
