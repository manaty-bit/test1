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
 const heading=()=>tr('認定証','Certificate of Achievement','成就证书');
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
  dialog.replaceChildren();dialog.scrollTop=0;dialog.setAttribute('aria-label',name);
  button(dialog,tr('閉じる','Close','关闭'),()=>dialog.close());
  el('h2',name,dialog);if(!dialog.open)dialog.showModal();
 }
 dialog.onclose=()=>dialog.replaceChildren();
 async function historyView(){
  
  open(tr('認定証の再発行','Reissue certificates','重新签发证书'));
  const list=el('div','',dialog,'award-list');
  const rows=(await store.list()).filter(r=>r.appId==='log-lab'&&Object.hasOwn(plans,r.challengeId)&&r.ruleVersion==='log-1'&&r.scores.problems===plans[r.challengeId].length&&api.selectTier(rules(r.scores.problems),r.scores)===r.tier);
  if(!rows.length)el('p',tr('まだ認定証はありません。','No certificates yet.','暂无证书。'),list);
  for(const r of rows)button(list,grade(r)+' · '+title(r.challengeId)+' · '+api.formatJst(r.achievedAt),()=>preview(r));
 }
 
 
 // MANATY LAB certificate v1. Render only from the captured record and the optional display name.
 function paintCertificate(c,logo,r){
 const id=r.challengeId,isGold=r.tier==='GOLD',english=document.documentElement.lang==='en';
 const g=c.getContext('2d'),app='LOG LAB',N='#563312',G=isGold?'#90601d':'#435d76',P=isGold?'#fcf6e9':'#f6f9fc';
 const S=document.documentElement.lang==='zh-CN'?'"Noto Serif CJK SC","Songti SC",serif':'"Noto Serif CJK JP","Yu Mincho",serif',E='"Cormorant Garamond","Times New Roman",serif',J=document.documentElement.lang==='zh-CN'?'"Noto Sans CJK SC","PingFang SC",sans-serif':'"Noto Sans CJK JP","Hiragino Sans",sans-serif',T=2*Math.PI;
 function gradient(x,y,u,v,...cs){let b=g.createLinearGradient(x,y,u,v);cs.forEach((s,i)=>b.addColorStop(i/(cs.length-1),s));return b}
const gold=gradient(0,0,2400,650,(isGold?'#ad7e35':'#778596'),(isGold?'#ffe4a1':'#d7e5f6'),(isGold?'#b88430':'#7d8b9c'),(isGold?'#ffdfa1':'#d4e2f3'),(isGold?'#b57c28':'#778596'))
function rect(x,y,w,h,f){g.fillStyle=f;g.fillRect(x,y,w,h)}
function path(ps,f,w=0){g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(w){g.strokeStyle=f;g.lineWidth=w;g.stroke()}else{g.fillStyle=f;g.fill()}}
function line(x,y,u,v,f,w=2){path([[x,y],[u,v]],f,w)}
function circ(x,y,r,f,w=0){g.beginPath();g.arc(x,y,r,0,T);if(w){g.strokeStyle=f;g.lineWidth=w;g.stroke()}else{g.fillStyle=f;g.fill()}}
function txt(s,x,y,z,f=N,font=S,space=0,weight=700,max=1960){
 g.textAlign='center';g.fillStyle=f;
 const tracking='letterSpacing' in g;
 if(tracking)g.letterSpacing=space+'px';
 for(let size=z;size>=Math.min(z,22);size--){
  g.font=weight+' '+size+'px '+font;
  if(g.measureText(s).width<=max){
   g.fillText(s,x+(tracking?space/2:0),y);
   if(tracking)g.letterSpacing='0px';
   return;
  }
 }
 throw Error('width');
}
function star(x,y,r,f,n=4,k=.32){path(Array.from({length:n*2},(_,i)=>[x+Math.sin(i*Math.PI/n)*r*(i%2?k:1),y-Math.cos(i*Math.PI/n)*r*(i%2?k:1)]),f)}
rect(0,0,2400,1600,N)
for(let i=0;i<2;i++){g.save();if(i){g.translate(2400,1600);g.rotate(Math.PI)}
for(let j=0;j<22;j++){let a=Array.from({length:1201},(_,m)=>[2*m,56+23*Math.sin(m/12+j*.21)+9*Math.sin(m/6-j*.13)]);path(a,(isGold?'#d4ad624d':'#a3b1c24d'),1);path(a.map(([x,y])=>[y,x]),(isGold?'#d4ad624d':'#a3b1c24d'),1)}
g.restore()}
for(let d of [22,91,100]){g.strokeStyle=gold;g.lineWidth=d===91?6:2;g.strokeRect(d,d,2400-2*d,1600-2*d)}
rect(105,105,2190,1390,P)
g.save();g.beginPath();g.rect(105,105,2190,1389);g.clip()
for(let side of [0,1]){g.save();if(side){g.translate(2400,0);g.scale(-1,1)}
for(let i=0;i<25;i++){let a=[];for(let x=105;x<546;x+=3)a.push([x,1290-118*Math.sin((x-100)/175)-i*7]);path(a,gradient(105,0,550,0,N+'66',N+'44',N+'00'),1.6)}
g.restore()}
g.restore()
rect(105,1280,2190,215,N);rect(105,1276,2190,6,gold)
for(let i=0;i<4;i++){g.save();g.translate(i%2?2400:0,i>1?1600:0);g.scale(i%2?-1:1,i>1?-1:1)
path([[23,23],[226,23],[23,226]],N);path([[24,225],[225,24]],gold,4);star(83,83,47,gold);star(83,83,27,N);star(83,83,14,gold);g.restore()}
g.drawImage(logo,201,154,148,148)
txt('MANATY LAB',570,249,49,N,E,4,700,408)
txt(app,1960,249,app.length>12?44:51,N,E,3,700,530)
for(let side of [-1,1]){g.save();g.translate(1200,0);g.scale(side,1);
line(222,233,332,233,(isGold?'#bb954b':'#8b99aa'));star(347,233,11,G)
path([[8,230],[104,185],[182,395],[112,378],[77,433]],N);line(104,219,166,390,(isGold?'#dab260':'#a8b6c7'),4);line(41,284,82,419,(isGold?'#dab260':'#a8b6c7'),4)
g.restore()}
const foil=gradient(1055,85,1330,321,(isGold?'#8c5921':'#556374'),(isGold?'#f6ce70':'#c3d1e2'),(isGold?'#fff1b2':'#e1efff'),(isGold?'#c1882d':'#8290a1'),(isGold?'#f9d581':'#c9d7e8'),(isGold?'#84501a':'#4c5a6b'))
g.save();g.shadowColor=(isGold?'#41250044':'#1c2a3b44');g.shadowBlur=18;g.shadowOffsetY=10;star(1200,225,168,foil,56,.954);g.restore()
circ(1200,225,151,foil);circ(1200,225,143,(isGold?'#976222':'#5e6c7d'),3);circ(1200,225,126,N);circ(1200,225,116,(isGold?'#e5bf73':'#b5c3d4'),2)
for(let i=0;i<80;i++)circ(1200+134*Math.sin(i*T/80),225+134*Math.cos(i*T/80),2.5,(isGold?'#986521':'#5f6d7e'))
if(isGold)star(1200,170,34,foil,5,.46);else path([[1200,138],[1230,170],[1200,202],[1170,170]],foil);for(let d of [-1,1])star(1200+d*58,185,12,foil)
txt(isGold?'GOLD':'SILVER',1200,254,54,(isGold?'#ffe1a0':'#d6e4f5'),E,2,700,199);txt(grade(r),1200,302,33,(isGold?'#ffdd95':'#d2e0f1'),S,0,700,150)
txt(heading(id),1200,555,english?82:128,N,english?E:S,english?1:32,700,1300)
txt(english?app+'   ·   '+(id==='final'?'COMPREHENSIVE':'TOPIC'):'CERTIFICATE OF ACHIEVEMENT',1200,641,38,G,E,7,700,1020)
for(let d of [-1,1]){g.save();g.translate(1200,0);g.scale(d,1)
line(40,880,519,880,(isGold?'#ba904b':'#8896a7'),2)
for(let i=0;i<3;i++)star(552+i*86,429-i*36,i===1?18:9,(isGold?'#c19440':'#8b99aa'))
g.restore()}
function emblem(side){
g.save();g.translate(1200+side*760,726);g.lineJoin='round';g.lineCap='round'
const L=(x,y,u,v,col=N,w=7)=>line(x,y,u,v,col,w),dot=(x,y,r=11)=>{circ(x,y,r+4,P);circ(x,y,r,G)},arc=(x,y,r,a,b,col,w)=>{g.beginPath();g.arc(x,y,r,a,b);g.strokeStyle=col;g.lineWidth=w;g.stroke()},curve=(a,b,f,col=N,w=8)=>path(Array.from({length:201},(_,i)=>{let t=a+(b-a)*i/200;return f(t)}),col,w)
circ(0,0,225,N+'0a');circ(0,0,226,G,2);circ(0,0,215,N+'60',2)
for(let i=0;i<72;i++){let t=i*T/72;L(226*Math.cos(t),226*Math.sin(t),(i%3?232:241)*Math.cos(t),(i%3?232:241)*Math.sin(t),G,2)}
for(let d of [-1,1]){star(0,d*228,18,G);star(d*228,0,13,G)}
const grid=(cx,cy)=>{for(let m=-160;m<=160;m+=40){let y=Math.sqrt(177**2-m*m);L(m,-y,m,y,N+'20',2);L(-y,m,y,m,N+'20',2)}
let v=Math.sqrt(185**2-cy*cy),u=Math.sqrt(185**2-cx*cx);L(-v,cy,v,cy,N+'96',3);L(cx,-u,cx,u,N+'96',3);path([[v+6,cy],[v-13,cy-8],[v-13,cy+8]],N);path([[cx,-u-6],[cx-8,-u+13],[cx+8,-u+13]],N)}
 if(side<0){grid(-80,0);curve(-3.65,2.4,t=>[-80+40*2**t,-40*t]);dot(-40,0);dot(0,-40);dot(80,-80)}
 else{txt('2³ = 8',0,-40,74,N,S);L(-119,4,119,4,G,3);txt('log',-85,85,56,G,E,0,700,86);txt('2',-28,104,32,G,E);txt('8 = 3',62,85,51,G,E,0,700,132)}
g.restore()}

emblem(-1);emblem(1)
star(1200,880,19,G)

  const n=r.scores.problems, clock=api.formatTime(r.elapsedMs), stamp=api.formatJst(r.achievedAt);
 const scope=id==='final'?tr('総合','Comprehensive','综合'):tr('単元','Topic','单元');
 const topic=id==='final'?tr('対数の計算','Logarithm calculations','对数计算'):title(id);
 txt(scope+tr('｜',' · ','｜')+topic,1200,984,57,G,S,2,700,1080);
 const praise=isGold?tr('全'+n+'問に、ヒントなしで初回から正解しました。','You solved all '+n+' problems on your first try without hints.','全部'+n+'题均首次独立答对，未使用提示。'):tr('全'+n+'問を、答えを見ずに解き切りました。','You solved all '+n+' problems without revealing the answers.','未查看答案，完成并答对了全部'+n+'题。');
 const skill=({
   values:tr('底と真数の条件を見分け、対数の値を求めました。','You identified valid bases and arguments and evaluated logarithms.','你判断了底数和真数的条件，并求出了对数的值。'),
   rules:tr('対数の和・差や係数を含む計算をやり遂げました。','You evaluated sums, differences and multiples of logarithms.','你完成了对数的和、差与倍数运算。'),
   final:tr('対数の値から底の変換、複合計算まで見事に解き切りました。','You mastered this set of values, base changes and combined rules.','从对数求值到换底与综合计算，你都顺利完成了。')
 })[id];
 txt(skill,1200,1084,43,N,S,0,700,1330);
 txt(praise,1200,1165,44,N,S,0,700,1390);
 const fields=[
  [465,tr('正解数','Correct','答对题数'),n+' / '+n],
  [950,tr('初回自力正解','Unaided first try','首次独立答对'),r.scores.selfCorrect+' / '+n],
  [1450,tr('所要時間','Time','用时'),clock.minutes+':'+clock.seconds],
  [1940,tr('達成日（JST）','Date (JST)','达成日期（JST）'),stamp.slice(0,10)]
 ];
 for(const [x,k,v] of fields){
  txt(k,x,1353,33,isGold?'#f1ce8c':'#e3efff',J,2,700,420);
  txt(v,x,1430,62,'#fffaf2',E,2,700,425);
 }
 for(const x of [710,1200,1690])line(x,1334,x,1440,G,3);
 rect(180,1502,2040,72,N);
 txt(tr('認定番号','Certificate ID','证书编号')+'  '+r.number+'   ◆   '+tr('照合コード','Verification code','核对码')+'  '+r.code+'   ◆   '+stamp.slice(11)+'  ·  '+r.ruleVersion,1200,1548,26,'#fffaf2',J,0,400,1990);
 return function updateName(name){
 rect(700,660,1000,204,P);
 // Keep all name-dependent pixels in a fixed band, including on reissue.
 if(name){
  g.save();try{g.beginPath();g.rect(700,660,1000,204);g.clip();
  g.font='700 60px '+S;
  if(g.measureText(name).width>946){
   const chars=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(name),x=>x.segment):Array.from(name);
   const mid=Math.ceil(chars.length/2);
   txt(chars.slice(0,mid).join(''),1200,745,78,N,S,0,700,940);
   txt(chars.slice(mid).join(''),1200,834,78,N,S,0,700,940);
  }else txt(name,1200,810,116,N,S,5,700,940);
  }finally{g.restore()}
 }else{
  for(const d of [-1,1])line(1200+d*50,764,1200+d*224,764,G,2);
  star(1200,764,24,G);
 }

 };
 }
 function preview(r){
  
  const id=r.challengeId;
  open(grade(r)+' · '+heading(id));
  const label=el('label',tr('画像に載せる名前（任意・保存や送信なし）','Optional name for this image only. Not stored or sent.','图片上的姓名（可选，不保存或发送）'),dialog);
  const input=el('input','',label);input.id='awardName';input.autocomplete='off';input.maxLength=40;input.spellcheck=false;
  const status=el('p','',dialog);status.setAttribute('role','status');
  const img=el('img','',dialog);img.alt=heading(id)+' · '+grade(r)+' · '+title(id);img.hidden=true;
  const link=el('a',tr('PNGを保存','Save PNG','保存 PNG'),dialog,'primary');
  link.hidden=true;link.download='log-'+id+'-'+r.number+'.png';
  el('p',tr('スマホでは画像の長押しでも保存できます。照合コードは同じ達成記録の確認用です。本人確認には使えません。','On mobile, press and hold the image to save it. The code identifies a record, not a person.','手机可长按图片保存。核对码仅用于识别记录，不能验证身份。'),dialog,'small');
  button(dialog,tr('同じ範囲でもう一度','Try this set again','再次挑战本范围'),()=>start(id),'awardAgain');
  button(dialog,tr('別の範囲を選ぶ','Choose another topic','选择其他范围'),()=>entry.onclick(),'awardChoose');
  button(dialog,tr('ホームへ','Home','返回首页'),()=>{dialog.close();document.querySelector('[data-page="p0"]').click()},'awardHome');
  const c=document.createElement('canvas');c.width=2400;c.height=1600;
  const logo=new Image();logo.src=document.querySelector('link[rel="icon"]').href;
  const ready=Promise.all([document.fonts.ready,logo.decode()]);
  let version=0,updateName;
  async function draw(){
   const current=++version;link.hidden=img.hidden=true;link.removeAttribute('href');img.removeAttribute('src');status.textContent='';
   try{
    await ready;
    if(!dialog.open||!input.isConnected||version!==current)return;
    const name=input.value.trim().replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'');
    if(!updateName)updateName=paintCertificate(c,logo,r);
    updateName(name);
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
  el('p',tr('総合12問は値4・公式4・底の変換2・複合2。グラフ確認は認定対象外です。','Comprehensive set of 12: 4 values, 4 rules, 2 base changes and 2 mixed. Graph check is ungraded.','综合12题含求值4题、公式4题、换底2题、综合运算2题。图像自测不计入认证。'),dialog);
  button(dialog,title('graph'),()=>start('graph'),'graphCheck');
  button(dialog,tr('認定証の再発行','Reissue certificates','重新签发证书'),historyView,'history');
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
