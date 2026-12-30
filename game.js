{
const $=i=>document.getElementById(i),cv=$('cv'),c=cv.getContext('2d'),TAU=Math.PI*2;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL=['#ff5d47','#ffd25a','#43d3b4','#f58ac0','#6fb7ff','#ff9a3d','#b7e35f','#c79bff'];
const RJ=.2,RD=.415,GAME=60;
const ang=j=>-Math.PI/2+j*TAU/4, P=(a,r)=>[.5+Math.cos(a)*r,.5+Math.sin(a)*r];
const dA=d=>-Math.PI/2+(d-.5)*TAU/8, B=[...Array(8)].map((_,d)=>P(dA(d),RD)),D=B.map(p=>[...p]);   // B: home places, stalls 0,1 belong to junction 0, and so on. D: where the stalls stand right now
const rnd=n=>Math.floor(Math.random()*n), shuf=a=>{for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
let S=0,g=null,units=[],phase='idle',pt=0,last=0,watch=2.4,ans=2.6,picks=[],pops=[],bits=[],need=0,idle=0,spd=.3,special='',shake=0,bag=[],swapAt=0,moves=null,bait=-1,forced='';
const solo=(()=>{try{return JSON.parse(localStorage.getItem('last-call-solo'))||{}}catch{return{}}})();solo.done??=[];solo.best??=0;
const keep=()=>{try{localStorage.setItem('last-call-solo',JSON.stringify(solo))}catch{}};

/* English and Chinese */
const ZH={'Last Call':'Last Call','Sound on':'声音开','Sound off':'声音关','Score':'分数','Bonus':'加倍','Time':'时间','Stop the snack thieves':'抓住偷吃的浣熊','Tap the stall a raccoon is running to. Call it early for big points, or wait and risk the blackout.':'浣熊跑去哪个摊位，就按哪个。越早按，分数越高。','Play':'开始','How to play':'怎么玩','Pick one':'选一个加强','Time is up':'时间到','Play again':'再玩一次','Initials':'名字缩写','Save':'保存','Skip':'跳过',
'Raccoons are thieves. Cats are customers.':'浣熊是小偷，猫是客人。','You can tap at any time. The earlier the call, the more it pays.':'随时都可以按，越早按分数越高。','The lights go out after the last turn. If you waited, use your memory.':'最后会停电。还没按的话，就靠记忆按。','From the third round, watch for tricks: swaps, a raccoon that turns back, or stalls that move in the dark.':'后面会有花招：互换位置、突然回头、摊位在黑暗中移动。','Eight in a row gives you night vision.':'连续抓对 8 只，黑暗中也看得见。','Three times a night you pick a card.':'一局可以选三次加强卡。','No lives. A miss resets your streak.':'没有命数，按错只会断掉连续。','Keyboard: 1 to 8.':'电脑可以按键盘 1 到 8。','Market jobs':'任务',"Today's best":'今天最高分','Open the score screen':'打开分数画面','No scores yet today. Set the first one.':'今天还没有分数，来拿第一个。',
'Slow Motion':'慢动作','Runners take 20% longer.':'大家跑慢 20%。','Owl Eyes':'猫头鹰眼','You still see them for a moment after the blackout.':'停电后还能看见一下子。','Cat Bells':'猫铃铛','Stalls that cats run to get a paw mark.':'猫去的摊位会有脚印。','Second Chance':'多一次机会','One miss will not break your streak.':'按错一次不会断掉连续。','Overtime':'加时','Every perfect round adds 1 second.':'每次全部抓对，多 1 秒。','Busy Night':'生意兴隆','One more thief each round. All points +40%.':'每次多一只小偷，分数多 40%。','Early Bird':'先下手','Early calls pay 60% more.':'提早按的奖励多 60%。','Short Fuse':'快要停电','The lights go out sooner. All points +50%.':'更快停电，分数多 50%。','Gold Rush':'黄金潮','Gold raccoons show up far more often.':'金色浣熊更常出现。',
'Stop 10 raccoons in one night':'一局抓 10 只浣熊','Make 3 early calls in one night':'一局提早按对 3 次','Reach a streak of 10':'连续抓对 10 只','Catch 2 gold raccoons in one night':'一局抓 2 只金色浣熊','Catch a raccoon dressed as a cat':'抓到一只扮成猫的浣熊','Finish with Silver':'拿到银奖','Make 12 early calls in one night':'一局提早按对 12 次','Reach a streak of 25':'连续抓对 25 只','Finish with Gold':'拿到金奖','Finish with Legend':'拿到传说','See through 3 tricks in one night':'一局看穿 3 次花招','See through 6 tricks in one night':'一局看穿 6 次花招',
'Bronze':'铜奖','Silver':'银奖','Gold':'金奖','Legend':'传说','Legend!':'传说！','Last!':'最后！','Play for Bronze':'目标：铜奖','Keep practising':'再练一下','New personal best':'新的个人最高分','Nobody left to beat':'没有对手了','your best':'自己的最高分',
'Gold raccoon! x3':'金色浣熊！x3','One is in disguise!':'有一只扮成猫！','Loose wire!':'灯会闪！','Rush hour!':'好多客人！','Watch for a swap!':'注意，会互换！','One turns back!':'有一只会回头！','Stalls on the move!':'摊位会移动！','Swap!':'换！','Night vision! x2':'夜视！x2','Ah Ah Wrong Tail! haha':'哈哈，抓错尾巴了！','It turned back! haha':'哈哈，它回头了！','Empty!':'没有人！','Second chance used':'用掉一次机会','Too slow!':'太慢了！','Last call! x2':'最后一次！x2',
'Follow the stall!':'看着摊位！','Where was it going?':'它跑去哪里？','thieves':'只小偷','thief':'只小偷','Heads up!':'注意看！','Remember and tap':'记得就按','You can tap now':'现在就可以按',
'Raccoons steal snacks':'浣熊来偷吃','Tap the stall he runs to':'他跑去哪个摊位，就按哪个','Tap here!':'按这里！','Cats are customers':'猫是客人','Leave the cat. Stop the raccoon':'不要按猫的，按浣熊的','Now the lights go out':'现在会停电','Remember where he runs':'记住他跑去哪里','Where did he go?':'他去了哪里？','Tap that stall':'按那个摊位','Thief':'小偷','Customer':'客人','Got him!':'抓到了！','That is a cat':'那是猫，是客人','Nobody there':'那里没有人','Practice 1 of 3':'练习 1 / 3','Practice 2 of 3':'练习 2 / 3','Practice 3 of 3':'练习 3 / 3','Now you play! 60 seconds':'换你了！60 秒'};
const ZHR=[[/^Early! /,'提早！'],[/^Tap (\d+)$/,'按 $1 个'],[/^(\d+) to (\w+)$/,(m,a,b)=>`还差 ${a} 到${ZH[b]||b}`],[/^(\w+) night$/,(m,a)=>`${ZH[a]||a}！`],[/^(\d+) more for beating (.+)$/,'再多 $1 分就赢 $2'],[/^(\d+) more for (.+)$/,(m,a,b)=>`再多 ${a} 分就到${ZH[b]||b}`],[/^(\d+) stopped, (\d+) early, longest streak (\d+)\.$/,'抓到 $1 只，提早 $2 次，最长连续 $3']];
let zh=(solo.lang||(/^zh/i.test(navigator.language||'')?'zh':'en'))==='zh';
const missed=new Set(),tr=s=>{s=String(s);if(!zh||!/[a-z]{2}/i.test(s))return s;if(ZH[s])return ZH[s];for(const[a,b]of ZHR)if(a.test(s))return s.replace(a,b);missed.add(s);return s};
const say=(e,t)=>{e.dataset.t=t;e.textContent=tr(t)};
const words=()=>{document.documentElement.lang=zh?'zh':'en';document.body.classList.toggle('zh',zh);$('lang').textContent=zh?'English':'中文';for(const e of document.querySelectorAll('[data-t]'))e.textContent=tr(e.dataset.t);jobs();table()};

/* ranks, cards and jobs: change the numbers here */
const RANKS=[['Bronze',3000],['Silver',10000],['Gold',30000],['Legend',80000]];
const CARDS={
  slow:['Slow Motion','Runners take 20% longer.'],
  owl:['Owl Eyes','You still see them for a moment after the blackout.'],
  bell:['Cat Bells','Stalls that cats run to get a paw mark.'],
  shield:['Second Chance','One miss will not break your streak.'],
  clock:['Overtime','Every perfect round adds 1 second.'],
  greed:['Busy Night','One more thief each round. All points +40%.'],
  early:['Early Bird','Early calls pay 60% more.'],
  dark:['Short Fuse','The lights go out sooner. All points +50%.'],
  rush:['Gold Rush','Gold raccoons show up far more often.']};
const JOBS=[ // text, test on the finished night, card it unlocks
  ['Stop 10 raccoons in one night',r=>r.caught>=10,'greed'],
  ['Make 3 early calls in one night',r=>r.early>=3,'early'],
  ['Reach a streak of 10',r=>r.best>=10,'dark'],
  ['Catch 2 gold raccoons in one night',r=>r.gold>=2,'rush'],
  ['Catch a raccoon dressed as a cat',r=>r.fake>=1],
  ['Finish with Silver',r=>r.score>=RANKS[1][1]],
  ['Make 12 early calls in one night',r=>r.early>=12],
  ['Reach a streak of 25',r=>r.best>=25],
  ['Finish with Gold',r=>r.score>=RANKS[2][1]],
  ['Finish with Legend',r=>r.score>=RANKS[3][1]],
  ['See through 3 tricks in one night',r=>r.trick>=3],
  ['See through 6 tricks in one night',r=>r.trick>=6]];
const SP={gold:'Gold raccoon! x3',fake:'One is in disguise!',flicker:'Loose wire!',crowd:'Rush hour!',swap:'Watch for a swap!',turn:'One turns back!',move:'Stalls on the move!'};
const TRICKS=['fake','swap','turn','move'];
const has=k=>g?g.cards.filter(x=>x===k).length:0, fever=()=>!!g&&g.fever>0;

/* paths */
function route(d,h,far){const e=d>>1,dir=Math.random()<.5?1:-1,s=e-dir*h,p=[[.5,.5]];
  for(let k=0;k<=h*12;k++)p.push(P(ang(s)+dir*k/12*TAU/4,RJ));p.push(B[d]);return walk(p,far)}
/* a feint: run most of the way to stall x, then turn round and head for d */
function feint(x,d,far){const e=x>>1,f=d>>1,J=P(ang(e),RJ),h=((f-e+6)%4)-2,p=[[.5,.5],J,[J[0]+(B[x][0]-J[0])*.6,J[1]+(B[x][1]-J[1])*.6],J];
  for(let k=1;k<=Math.abs(h)*12;k++)p.push(P(ang(e)+Math.sign(h)*k/12*TAU/4,RJ));p.push(B[d]);return walk(p,far)}
function walk(p,far){const L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  const n=L.length;return{p,L,len:L[n-1],cut:L[n-2]+(L[n-1]-L[n-2])*far}}
function at(u,s){s=Math.max(0,Math.min(u.len,s));let i=1;while(i<u.L.length-1&&u.L[i]<s)i++;const f=(s-u.L[i-1])/(u.L[i]-u.L[i-1]||1),a=u.p[i-1],b=u.p[i];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,b[0]-a[0]]}
function round(){const l=g?g.lv:3;special='';
  if(g){g.n++;const final=!g.t;if(has('rush')&&g.n%2===0)special='gold';else if(g.n>(g.first?5:2)&&(g.n%3===0||g.n>8&&g.n%2===0)){ // every special once before any comes back; the first one is an easy one
      if(!bag.length)bag=shuf(Object.keys(SP));if(g.n===(g.first?6:3)){const i=bag.findIndex(k=>k==='gold'||k==='fake'||k==='swap');bag.push(...bag.splice(i,1))}special=bag.pop()}if(forced){special=forced;forced=''}
    if(special)pops.push({x:.5,y:.3,t:SP[special],col:'#ffd25a',a:-.3})}
  let r=l<2?1:l<5?2:l<12?3:4,k=l<1?0:l<5?1:2;r=Math.min(4,r+has('greed'));if(special==='crowd'){r=1+has('greed');k=5}if(special==='fake'||special==='swap')k=Math.max(1,k);if(special==='swap'||special==='turn'||special==='move')r=Math.min(3,r);if(r+k>7)k=7-r;
  units=shuf([...Array(8).keys()]).slice(0,r+k).map((d,i)=>({d,bad:i<r,kind:i>=r?'cat':i===0&&(special==='gold'||special==='fake')?special:'thief',...route(d,l<2?rnd(2):rnd(3),l<2?.66:l<5?.54:.42)}));need=r;picks=[];D.forEach((p,d)=>{p[0]=B[d][0];p[1]=B[d][1]});moves=null;bait=-1;const far=l<2?.66:l<5?.54:.42;
  if(special==='turn'){const free=shuf([...Array(8).keys()].filter(d=>!units.some(u=>u.d===d)));bait=free[0];Object.assign(units[0],feint(bait,units[0].d,far))}
  if(special==='swap'){const a=units[0],b=units[r],h=1+rnd(2);for(const u of[a,b])Object.assign(u,route(u.d,h,far));a.with=b;b.with=a;[a.kind,b.kind]=[b.kind,a.kind];[a.bad,b.bad]=[b.bad,a.bad]}
  const maxCut=Math.max(...units.map(u=>u.cut)),minTail=Math.min(...units.map(u=>u.cut-u.L[u.L.length-2])),baseWatch=Math.max(1.5,2.5-l*.08)*(special==='swap'||special==='turn'?1.25:1)*1.2**has('slow')*.8**has('dark');
  watch=Math.max(baseWatch,.2*maxCut/minTail);if(special==='swap')watch=Math.max(watch,1.27*maxCut/Math.min(units[0].cut,units[r].cut));ans=Math.max(1.7,3-l*.09);spd=maxCut/watch;units.forEach(u=>u.t0=watch-u.cut/spd);
  if(special==='swap'){const s=Math.max(units[0].t0,units[r].t0,0);swapAt=Math.max(s+.3,Math.min(s+(watch-s)*.42,watch-.97))}
  if(special==='move'){ans+=.9;const n=l<8?2:3;let pairs;do{const o=shuf([...Array(8).keys()]);pairs=[];for(let i=0;i<n;i++)pairs.push([o[2*i],o[2*i+1]])}while(!validMoves(pairs));moves=pairs.flatMap(([a,b])=>[[a,b],[b,a]])}set('watch')}
/* the stalls change places just after the lights go out */
const SLIDE=.75;
function slidePoint(a,b,e){const k=Math.sin(e*Math.PI)*.07,dx=B[b][0]-B[a][0],dy=B[b][1]-B[a][1],n=Math.hypot(dx,dy);return[B[a][0]+dx*e-dy/n*k,B[a][1]+dy*e+dx/n*k]}
function validMoves(pairs){const paths=new Map();for(const[a,b]of pairs){paths.set(a,[a,b]);paths.set(b,[b,a])}
  for(let i=0;i<=64;i++){const e=i/64,pos=B.map((p,d)=>paths.has(d)?slidePoint(...paths.get(d),e):p);
    for(const[x,y]of pos)if(x<.0761||x>.9239||y<.0636||y>.9364)return false;
    for(let a=0;a<8;a++)for(let b=a+1;b<8;b++)if(Math.hypot(pos[a][0]-pos[b][0],pos[a][1]-pos[b][1])<.122)return false}
  return true}
function slide(dt){if(!moves||phase!=='dark'&&!moves.t)return;moves.t=(moves.t||0)+dt;const f=Math.min(1,Math.max(0,(moves.t-.12)/SLIDE)),e=f*f*(3-2*f);
  for(const[a,b]of moves)[D[a][0],D[a][1]]=slidePoint(a,b,e)}
/* where a runner is; after a move it stays beside its own stall */
const spot=(u,s)=>{const[x,y,dx]=at(u,s);return phase==='watch'?[x,y,dx]:[x+D[u.d][0]-B[u.d][0],y+D[u.d][1]-B[u.d][1],dx]};
function set(p){if(p==='show')units.forEach(u=>{const path=u.seenPath||(u.with&&phase==='watch'&&pt<swapAt?u.with:u);u.revealPath=path;u.s0=Math.max(0,phase==='watch'?(pt-path.t0)*spd:path.cut);const q=u.seenX===undefined?at(path,u.s0):[u.seenX,u.seenY];u.showX=q[0];u.showY=q[1];u.showKind=u.seenKind??(path===u.with?u.with.kind:u.kind)});phase=p;pt=0}

/* sound: the tune stops dead when the power goes, and a heartbeat takes over */
let ac=null,on=true,tick=0,beat=0;
function beep(f,t=.12,type='square',v=.05,to=f){if(!on||!ac)return;const o=ac.createOscillator(),q=ac.createGain(),n=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+t);q.gain.setValueAtTime(v,n);q.gain.exponentialRampToValueAtTime(.0001,n+t);o.connect(q).connect(ac.destination);o.start();o.stop(n+t)}
const TUNE=[110,0,165,110,0,196,165,0,110,0,165,220,0,196,147,0];
function music(dt){if((tick-=dt)>0||phase==='cards')return;const m=mult();if(phase==='dark'){tick=.42;beep(62,.14,'sine',.16,38);return}
  tick=fever()?.115:.17-.008*m;const f=TUNE[beat++%16];if(f)beep(f*(fever()?2:1),.13,'triangle',.05);if(beat%4===1)beep(90,.09,'sine',.11,40);if(m>2&&beat%2)beep(5200,.025,'square',.006)}

/* first time: three practice runs. Nothing is timed and a wrong tap costs nothing */
const TIP=[0,['Raccoons steal snacks','Tap the stall he runs to'],['Cats are customers','Leave the cat. Stop the raccoon'],['Now the lights go out','Remember where he runs'],['Where did he go?','Tap that stall']];
const tip=k=>{say($('tip1'),TIP[k][0]);say($('tip2'),TIP[k][1])};
const mode=on=>{$('tip').hidden=!on;for(const q of['.hud','#bar','.line'])document.querySelector(q).hidden=on};
const wake=()=>{try{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}};
function learn(k=1){if(k===1){wake();g={score:0,streak:0,best:0,caught:0,early:0,gold:0,fake:0,trick:0,lv:0,n:0,t:GAME,cards:[],ci:0,shield:0,fever:0};pops=[];bits=[];$('intro').hidden=$('end').hidden=$('pick').hidden=true;mode(true);cv.focus({preventScroll:true})}
  g.les=k;g.hang=0;special='';picks=[];moves=null;bait=-1;need=1;D.forEach((p,d)=>{p[0]=B[d][0];p[1]=B[d][1]});say($('tip0'),`Practice ${k} of 3`);tip(k);
  const d=[2,3,7][k-1],x=[0,6,4][k-1];units=[{d,bad:true,kind:'thief',...route(d,1,.42)}];if(k>1)units.push({d:x,bad:false,kind:'cat',...route(x,1,.42)});
  watch=k===1?2.6:3;ans=9;spd=Math.max(...units.map(u=>u.cut))/watch;units.forEach(u=>u.t0=watch-u.cut/spd);set('watch')}
const held=()=>phase==='watch'&&g.les<3&&pt>=watch-.02||phase==='dark';
function lesson(dt){music(dt);if(held())g.hang+=dt;
  if(phase==='watch'){if(g.les<3)pt=Math.min(pt,watch-.01);else if(pt>=watch){set('dark');tick=.1;tip(4);beep(420,.45,'sawtooth',.06,40)}}
  else if(phase==='dark')pt=Math.min(pt,1);
  else if(phase==='show'&&pt>=1.3){if(g.les<3)learn(g.les+1);else begin()}}
function lessonTap(d){if(phase!=='dark'&&!(phase==='watch'&&pt>.4))return;const u=units.find(u=>u.d===d);
  if(u&&u.bad){picks.push({d,ok:true});pop(d,'Got him!','#7ff0d4');burst(d,COL[d]);beep(580,.14,'triangle',.09,960);set('show')}else{pop(d,u?'That is a cat':'Nobody there','#ff8d7c');beep(180,.2,'sawtooth',.05,90);g.hang=9}}
function begin(){const fresh=!solo.taught;solo.taught=1;keep();start();g.first=fresh;pops.push({x:.5,y:.62,t:'Now you play! 60 seconds',col:'#7ff0d4',a:-1})}
/* the pointing hand */
function hand(x,y,t){y+=.012+Math.abs(Math.sin(t*4))*.02;c.save();c.translate(x,y);c.rotate(-.25);c.scale(.00072,.00072);
  const f=(q,d)=>{c.fillStyle=q;c.beginPath();c.roundRect(-17-d,-8-d,34+d*2,120+d*2,17+d);c.fill();c.beginPath();c.roundRect(-17-d,62-d,104+d*2,84+d*2,30+d);c.fill()};f('#180b20',9);f('#fff',0);c.restore()}

/* game */
function start(){mode(false);try{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
  g={score:0,streak:0,best:0,caught:0,early:0,gold:0,fake:0,trick:0,lv:0,n:0,t:GAME,cards:[],ci:0,shield:0,fever:0};bag=[];pops=[];bits=[];$('intro').hidden=$('end').hidden=$('pick').hidden=true;say($('held'),'');cv.focus({preventScroll:true});beep(330,.25,'triangle',.08,660);round();hud()}
const go=()=>solo.taught||solo.best?start():learn();
const mult=()=>g?Math.min(5,1+Math.floor(g.streak/3)):1;
function pick(d){if(!g||picks.some(p=>p.d===d))return;if(g.les)return lessonTap(d);const wasDark=phase==='dark';if(!wasDark&&!(phase==='watch'&&pt>.4))return;
  const u=units.find(u=>u.d===d),ok=!!u&&u.bad;picks.push({d,ok});
  if(ok){const e=wasDark?0:(watch-pt)/watch,v=Math.round((100*(1+2*e*1.6**has('early'))+(wasDark?50*Math.max(0,1-pt/ans):50))*mult()*1.4**has('greed')*1.5**has('dark')*(u.kind==='gold'?3:1)*(fever()?2:1)*(g.t?1:2));
    g.score+=v;g.streak++;g.caught++;if(!wasDark)g.early++;if(u.kind==='gold')g.gold++;if(u.kind==='fake')g.fake++;g.best=Math.max(g.best,g.streak);
    pop(d,(wasDark?'':'Early! ')+'+'+v,wasDark?'#ffd25a':'#7ff0d4');burst(d,COL[d]);beep(520+60*Math.min(9,g.streak),.13,'triangle',.09,900+60*Math.min(9,g.streak));
    if(g.streak%8===0){g.fever=8;pops.push({x:.5,y:.62,t:'Night vision! x2',col:'#7ff0d4',a:-.4});beep(300,.6,'sawtooth',.05,1200)}
    if(picks.filter(p=>p.ok).length===need){g.lv++;if(TRICKS.includes(special))g.trick++;if(has('clock'))g.t=g.t?Math.min(GAME,g.t+has('clock')):0;set('show')}}
  else miss(u?'Ah Ah Wrong Tail! haha':d===bait?'It turned back! haha':'Empty!',d);hud()}
function miss(t,d){if(g.shield>0){g.shield--;t='Second chance used'}else{g.streak=0;g.fever=0;g.lv=Math.max(0,g.lv-1)}if(!calm)shake=.35;d===undefined?pops.push({x:.5,y:.3,t,col:'#ff8d7c',a:0}):pop(d,t,'#ff8d7c');beep(180,.3,'sawtooth',.06,70);set('show')}
function pop(d,t,col){pops.push({x:D[d][0],y:D[d][1]-.07,t,col,a:0})}
function burst(d,col){if(!calm)for(let i=0;i<16;i++){const a=Math.random()*TAU,v=.1+Math.random()*.25;bits.push({x:D[d][0],y:D[d][1],vx:Math.cos(a)*v,vy:Math.sin(a)*v-.1,a:0,col:i%3?col:'#fff3dc'})}}
function deal(){const open=Object.keys(CARDS).filter(k=>{const j=JOBS.findIndex(x=>x[2]===k);return(j<0||solo.done.includes(j))&&has(k)<(k==='bell'||k==='owl'||k==='rush'?1:2)});g.hand=shuf(open).slice(0,3);
  $('hand').replaceChildren(...g.hand.map((k,i)=>{const b=document.createElement('button'),n=document.createElement('strong'),t=document.createElement('span');b.type='button';n.textContent=tr(CARDS[k][0]);t.textContent=tr(CARDS[k][1]);b.append(n,t);b.onclick=()=>take(i);return b}));$('pick').hidden=false;set('cards');beep(660,.2,'triangle',.07,880)}
function take(i){if(phase!=='cards'||!g.hand[i])return;const k=g.hand[i];g.cards.push(k);g.ci++;if(k==='shield')g.shield++;$('pick').hidden=true;$('held').textContent=g.cards.map(k=>tr(CARDS[k][0])).join(', ');cv.focus({preventScroll:true});beep(880,.15,'triangle',.08,1320);round();hud()}
function finish(){const r=g,s=r.score;$('fs').textContent=s;const L=load(),hi=s>0&&(L.length<8||s>L[L.length-1].s),i=RANKS.filter(x=>s>=x[1]).length,rank=i?RANKS[i-1][0]+' night':'Keep practising',old=solo.best;
  const newJobs=JOBS.map((j,n)=>n).filter(n=>!solo.done.includes(n)&&JOBS[n][1](r));solo.done.push(...newJobs);solo.best=Math.max(old,s);keep();
  say($('msg'),s>old&&old?'New personal best':rank);
  const rival=[...L].reverse().find(x=>x.s>=s),gaps=[];if(i<4)gaps.push([RANKS[i][1]-s,RANKS[i][0]]);if(rival)gaps.push([rival.s-s+1,'beating '+rival.n]);if(s<old)gaps.push([old-s+1,'your best']);gaps.sort((a,b)=>a[0]-b[0]);
  say($('gap'),gaps[0]?`${gaps[0][0]} more for ${gaps[0][1]}`:'Nobody left to beat');
  const j=JOBS[newJobs[0]];if(j){delete $('det').dataset.t;$('det').textContent=zh?`完成任务：${tr(j[0])}。`+(j[2]?`新卡：${tr(CARDS[j[2]][0])}。`:''):`Job done: ${j[0]}.`+(j[2]?` New card: ${CARDS[j[2]][0]}.`:'')}else say($('det'),`${r.caught} stopped, ${r.early} early, longest streak ${r.best}.`);
  $('nf').hidden=!hi;$('end').dataset.s=s;$('end').hidden=false;$('pick').hidden=true;jobs();
  g=null;idle=0;units=[];set('idle');beep(440,.5,'triangle',.08,160);$('again').focus({preventScroll:true})}
function hud(){if(!g)return;$('sc').textContent=g.score;$('st').textContent='x'+mult()*(fever()?2:1);say($('tm'),g.t?Math.ceil(g.t):'Last!');document.querySelector('#bar i').style.transform=`scaleX(${g.t/GAME})`;
  const n=RANKS.find(r=>g.score<r[1]);say($('goal'),n?`${n[1]-g.score} to ${n[0]}`:'Legend!')}
function jobs(){$('jobs').replaceChildren(...JOBS.map((j,i)=>{const e=document.createElement('li'),ok=solo.done.includes(i);e.className=ok?'ok':'';e.textContent=tr(j[0])+(zh?ok?'（完成）':j[2]?`，解锁「${tr(CARDS[j[2]][0])}」`:'':ok?' (done)':j[2]?`. Unlocks ${CARDS[j[2]][0]}.`:'');return e}))}
const KEY='last-call-top',day=(t=new Date())=>`${t.getFullYear()}-${t.getMonth()+1}-${t.getDate()}`;
function all(){try{const a=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(a))return a}catch{}return all.m||[]}
const load=()=>all().filter(r=>r.d===day()).sort((a,b)=>b.s-a.s);
/* keep today's top eight and the best score ever */
function save(L){const best=[...all(),...L].sort((a,b)=>b.s-a.s)[0],a=L.includes(best)||!best||L.some(r=>r.n===best.n&&r.s===best.s&&r.d===best.d)?L:[...L,best];all.m=a;try{localStorage.setItem(KEY,JSON.stringify(a))}catch{}}
function table(){const L=load(),o=$('top');o.textContent='';if(!L.length)o.textContent=tr('No scores yet today. Set the first one.');
  L.forEach((r,i)=>{const e=document.createElement('li');for(const[t,x]of[['span',i+1],['em',r.n],['b',r.s]]){const q=document.createElement(t);q.textContent=x;q.style.fontStyle='normal';e.append(q)}o.append(e)})}

/* drawing: unit square scaled by S. Text is set at 1000x and scaled down, as browsers draw sub-pixel fonts badly */
const face=(t,z)=>/[^\x00-\xff]/.test(t)?`900 ${z}px "Lilita One","PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC",sans-serif`:`${z}px "Lilita One",Impact,sans-serif`;
function txt(t,x,y,z,f,line){t=tr(t);c.save();c.translate(x,y);c.scale(.001,.001);c.font=face(t,z*1000);c.textAlign='center';c.textBaseline='middle';if(line){c.lineWidth=12;c.lineJoin='round';c.strokeStyle='#180b20';c.strokeText(t,0,0)}c.fillStyle=f;c.fillText(t,0,0);c.restore()}
const rr=(x,y,w,h,r,f)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=f;c.fill()};
const ci=(x,y,r,f)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=f;c.fill()};
function paths(w,col){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();for(let j=0;j<4;j++){c.moveTo(.5,.5);c.lineTo(...P(ang(j),RJ));for(const d of[2*j,2*j+1]){c.moveTo(...P(ang(j),RJ));c.lineTo(...B[d])}}c.moveTo(.5+RJ,.5);c.arc(.5,.5,RJ,0,TAU);c.stroke()}
const ROOF=[[.5,.055],[.5,.945],[.055,.5],[.945,.5],[.415,.415],[.585,.415],[.415,.585],[.585,.585]];
function ground(dark){c.fillStyle='#3a1c47';c.fillRect(0,0,1,1);
  for(let i=0;i<70;i++){const x=(i*.618)%1,y=(i*.377+.1)%1;ci(x,y,.004+.004*(i%3),i%2?'#4a2659':'#31163d')}
  paths(.098,'#241030');paths(.082,'#d9835a');paths(.06,'#eb9d6c');
  for(const[x,y]of ROOF){rr(x-.034,y-.034,.068,.068,.014,'#5c2f6b');rr(x-.026,y-.026,.052,.022,.006,'#7a4289')}
  ci(.5,.5,.056,'#241030');ci(.5,.5,.046,'#8f5a78');c.strokeStyle='#241030';c.lineWidth=.006;for(const k of[-.02,0,.02]){c.beginPath();c.moveTo(.47,.5+k);c.lineTo(.53,.5+k);c.stroke()}
  if(dark>0){c.fillStyle=`rgba(14,5,22,${.88*dark})`;c.fillRect(0,0,1,1)}
  for(let i=0;i<24;i++){const a=i/24*TAU,r=.3+.012*Math.sin(i*2.4),x=.5+Math.cos(a)*r,y=.5+Math.sin(a)*r;if(dark<.5){c.globalAlpha=.22;ci(x,y,.017,'#ffe39a');c.globalAlpha=1}ci(x,y,.0065,dark>=.5?'#5a4660':COL[i%8])}}
function snack(d,x,y){c.lineWidth=.007;c.lineCap='round';const k=d%4;
  if(k===0){for(const q of[-.02,0,.02]){c.strokeStyle='#8a5530';c.beginPath();c.moveTo(x+q,y+.016);c.lineTo(x+q,y-.016);c.stroke();ci(x+q,y-.008,.008,'#b34a22');ci(x+q,y+.004,.008,'#d2692f')}}
  if(k===1){ci(x,y,.016,'#9bbf3b');for(let i=0;i<8;i++)ci(x+Math.cos(i)*.015,y+Math.sin(i)*.013,.005,'#6d8f22')}
  if(k===2){c.beginPath();c.arc(x,y-.005,.022,0,Math.PI);c.fillStyle='#fff3dc';c.fill();ci(x-.008,y-.007,.007,'#ffd25a');ci(x+.007,y-.007,.007,'#ff5d47')}
  if(k===3){rr(x-.012,y-.016,.024,.032,.006,'#bfe9ff');rr(x-.012,y-.002,.024,.018,.006,'#a5673f');c.strokeStyle='#ff5d47';c.beginPath();c.moveTo(x+.004,y-.016);c.lineTo(x+.01,y-.028);c.stroke()}}
function stall(d,glow){const[x,y]=D[d],w=.15,h=.125,l=x-w/2,t=y-h/2,k=picks.find(p=>p.d===d);
  if(glow){c.globalAlpha=.3;ci(x,y,.105,COL[d]);c.globalAlpha=1}
  if(k){c.beginPath();c.roundRect(l-.012,t-.012,w+.024,h+.024,.03);c.fillStyle=k.ok?'#fff3dc':'#ff5d47';c.fill()}
  rr(l,t,w,h,.018,'#241030');rr(l+.007,t+.04,w-.014,h-.047,.01,'#6b3a2c');rr(l+.007,t+.088,w-.014,h-.095,.008,'#a5673f');snack(d,x+.028,y+.008);
  const n=5,q=w/n;for(let i=0;i<n;i++){c.beginPath();c.roundRect(l+i*q,t,q,.043,[0,0,q/2,q/2]);c.fillStyle=i%2?'#fff3dc':COL[d];c.fill()}
  ci(x-.04,y+.012,.021,'#fff3dc');txt(d+1,x-.04,y+.0135,.034,'#24122e')}
/* kinds: thief, gold, fake (a thief dressed as a cat: look for the striped tail and the sack), cat */
function animal(x,y,kind,flip,t){const bad=kind!=='cat',cat=kind==='cat'||kind==='fake';c.save();c.translate(x,y+(calm?0:Math.sin(t*18)*.004));if(flip)c.scale(-1,1);c.globalAlpha=.35;c.beginPath();c.ellipse(0,.034,.03,.009,0,0,TAU);c.fillStyle='#24122e';c.fill();c.globalAlpha=1;
  const f=cat?'#ff9d3c':kind==='gold'?'#ffd23f':'#a7a9bd',k=kind==='gold'?'#8a5200':bad?'#262233':'#c4631b';if(kind==='gold'){c.globalAlpha=.35;ci(0,0,.05,'#fff0a8');c.globalAlpha=1}
  for(let i=0;i<5;i++)ci(-.026-i*.007,.014-i*(bad?.005:.009),bad?.0115:.0065,bad&&i%2?k:f);
  c.beginPath();c.ellipse(-.004,.013,.025,.018,0,0,TAU);c.fillStyle=f;c.fill();
  if(bad){ci(-.016,-.006,.017,'#fff3dc');txt('$',-.016,-.005,.02,'#24122e')}
  if(!cat){ci(.001,-.022,.009,k);ci(.027,-.022,.009,k)}else{c.fillStyle=f;c.beginPath();c.moveTo(-.007,-.012);c.lineTo(-.003,-.037);c.lineTo(.012,-.024);c.moveTo(.035,-.012);c.lineTo(.031,-.037);c.lineTo(.016,-.024);c.fill()}
  ci(.014,-.007,.021,f);if(!cat){c.beginPath();c.ellipse(.014,-.009,.02,.0085,0,0,TAU);c.fillStyle=k;c.fill()}else{c.beginPath();c.ellipse(.014,.002,.012,.008,0,0,TAU);c.fillStyle='#fff3dc';c.fill()}
  ci(.007,-.009,.0045,cat?'#24122e':'#fff');ci(.022,-.009,.0045,cat?'#24122e':'#fff');ci(.0155,.0005,.003,'#24122e');c.restore()}
/* one dip just before the cut, never a strobe; the lights fade back up afterwards */
function darkness(){if(!g||g.les&&g.les<3)return 0;if(wire())return .9;if(phase==='dark')return Math.min(1,.5+pt/.16);if(phase==='show')return Math.max(0,1-pt/.22);const left=watch-pt;return phase==='watch'&&!calm&&left<.34&&left>.2?.4:0}
const wire=()=>phase==='watch'&&special==='flicker'&&pt>watch*.4&&pt<watch*.4+.38;
/* a torch beam from the market centre to each stall you pick */
function beam(p){const[x,y]=D[p.d],a=Math.atan2(y-.5,x-.5),f=c.createRadialGradient(.5,.5,.05,.5,.5,.5),k=p.ok?'255,226,140':'255,93,71';f.addColorStop(0,`rgba(${k},.75)`);f.addColorStop(1,`rgba(${k},.28)`);
  c.fillStyle=f;c.beginPath();c.moveTo(.5+Math.cos(a+1.57)*.03,.5+Math.sin(a+1.57)*.03);c.lineTo(x+Math.cos(a+1.57)*.1,y+Math.sin(a+1.57)*.1);c.lineTo(x-Math.cos(a+1.57)*.1,y-Math.sin(a+1.57)*.1);c.lineTo(.5-Math.cos(a+1.57)*.03,.5-Math.sin(a+1.57)*.03);c.fill();
  if(p.ok&&phase==='dark')animal(.5+Math.cos(a)*(RD-.11),.5+Math.sin(a)*(RD-.11),(units.find(u=>u.d===p.d)||{}).kind||'thief',Math.cos(a)<0,0)}
function draw(t){c.setTransform(S,0,0,S,0,0);c.save();if(shake>0)c.translate(Math.sin(t*90)*.012*shake,Math.cos(t*77)*.012*shake);const dk=darkness();ground(dk);
  if(fever()){c.fillStyle='rgba(67,211,180,.16)';c.fillRect(0,0,1,1)}
  if(g&&phase==='dark')picks.forEach(beam);for(let d=0;d<8;d++)stall(d,phase==='dark'?dk:0);
  if(phase==='dark'&&has('bell'))for(const u of units)if(!u.bad){const[x,y]=D[u.d];ci(x+.055,y-.05,.02,'#fff3dc');ci(x+.055,y-.046,.008,'#c4631b');for(const q of[-.01,0,.01])ci(x+.055+q,y-.058,.0042,'#c4631b')}
  if((phase==='watch'||phase==='show')&&!wire())for(const u of units){const path=phase==='show'?(u.revealPath||u):u,s=phase==='watch'?(pt-u.t0)*spd:u.s0+(path.len-u.s0-.05)*Math.min(1,pt/.45);if(s<0)continue;let[x,y,dx]=spot(path,s),kind=phase==='show'?(u.showKind??u.kind):u.kind,target=u;
    if(u.with&&phase==='watch'){const f=(pt-swapAt)/.42;if(f<0){kind=u.with.kind;target=u.with}else if(f<1){const[X,Y]=at(u.with,(pt-u.with.t0)*spd);dx=x-X;x=X+(x-X)*f;y=Y+(y-Y)*f-Math.sin(f*Math.PI)*.09}}
    if(phase==='show'&&pt<.45){const f=pt/.45;x=u.showX+(x-u.showX)*f;y=u.showY+(y-u.showY)*f}
    if(phase==='watch'){u.seenPath=target;u.seenKind=kind}u.seenX=x;u.seenY=y;animal(x,y,kind,dx<0,t+u.d);
    if(phase==='show'&&pt>.35&&path.bad){const ok=picks.some(p=>p.ok&&p.d===path.d);c.lineWidth=.009;c.strokeStyle=ok?'#43d3b4':'#ff5d47';c.beginPath();c.arc(x,y,.048,0,TAU);c.stroke()}}
  if(phase==='dark'&&g&&(fever()||has('owl')&&pt<.7))for(const u of units){const[x,y,dx]=spot(u,u.cut);u.seenX=x;u.seenY=y;c.globalAlpha=1;c.beginPath();c.arc(x,y,.036,0,TAU);c.fillStyle=u.bad?'rgba(127,240,212,.55)':'rgba(255,157,60,.35)';c.fill();animal(x,y,u.kind,dx<0,0)}
  if(phase==='dark'&&g&&!g.les&&!(moves&&moves.t>=.12&&moves.t<.12+SLIDE)){const n=need-picks.length;txt(`Tap ${n}`,.5,.465,.056,'#ffd25a',true);txt(moves?'Follow the stall!':g.n<3?'Where was it going?':n>1?'thieves':'thief',.5,.515,.036,'#ffd25a',true);rr(.42,.545,.16,.013,.006,'#4a2659');rr(.42,.545,.16*Math.max(0,1-pt/ans),.013,.006,'#ffd25a')}
  if(g&&!g.les&&g.n<=3&&(phase==='watch'||phase==='dark'&&!(moves&&moves.t>=.12&&moves.t<.12+SLIDE)))txt(phase==='watch'?g.first&&pt>.6?'You can tap now':'Heads up!':'Remember and tap',.5,.34,.032,'#ffd25a',true);
  if(g&&g.les){if(phase==='watch')for(const u of units)if(u.seenX!==undefined&&pt>u.t0)txt(u.bad?'Thief':'Customer',u.seenX,u.seenY-.062,.034,u.bad?'#ff8d7c':'#7ff0d4',true);
    if(held()&&g.hang>[0,.2,1.2,3.5][g.les]){const[x,y]=D[units[0].d],u=units[0];
      c.fillStyle='rgba(14,5,22,.68)';c.beginPath();c.rect(-1,-1,3,3);c.moveTo(x+.092,y);c.arc(x,y,.092,0,TAU);c.fill('evenodd');if(phase==='watch'){animal(u.seenX,u.seenY,'thief',u.seenX>x,t);txt('Thief',u.seenX,u.seenY-.062,.034,'#ff8d7c',true)}
      txt('Tap here!',x<.35?x+.02:x>.65?x-.02:x,y<.2?y+.13:y-.125,.042,'#ffd25a',true);c.lineWidth=.009;c.strokeStyle=`rgba(255,243,220,${.6+.4*Math.sin(t*7)})`;c.beginPath();c.arc(x,y,.092,0,TAU);c.stroke();hand(x+.012,y+.02,t)}}
  for(const b of bits){c.globalAlpha=1-b.a;ci(b.x,b.y,.008*(1-b.a*.5),b.col)}c.globalAlpha=1;
  for(const p of pops){c.globalAlpha=Math.max(0,Math.min(1,1-p.a));c.font=face(tr(p.t),46);const m=Math.min(.49,c.measureText(tr(p.t)).width/2000+.02),x=Math.max(m,Math.min(1-m,p.x)),y=Math.max(.04,p.y-Math.max(0,p.a)*.04);txt(p.t,x,y,.046,p.col,true);c.globalAlpha=1}c.restore()}
function step(dt){const was=pt;pt+=dt;slide(dt);if(g&&special==='swap'&&phase==='watch'&&was<swapAt&&pt>=swapAt){beep(500,.3,'triangle',.08,1100);pops.push({x:.5,y:.3,t:'Swap!',col:'#7ff0d4',a:.2})}shake=Math.max(0,shake-dt);pops=pops.filter(p=>(p.a+=dt*1.1)<1);bits=bits.filter(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=.5*dt;return(b.a+=dt*1.8)<1});
  if(g&&g.les)lesson(dt);else if(g){music(dt);
    if(phase==='cards'){if(pt>15)take(0);return} // the clock waits while you choose
    if(g.fever>0&&(g.fever-=dt)<=0){g.fever=0;hud()}
    // the clock never cuts a round short: at zero the current round becomes the last call, worth double
    if(g.t>0){const a=Math.ceil(g.t);g.t=Math.max(0,g.t-dt);if(Math.ceil(g.t)!==a){hud();if(g.t>0&&g.t<5)beep(700,.06)}
      if(!g.t&&phase!=='show'){pops.push({x:.5,y:.3,t:'Last call! x2',col:'#ffd25a',a:-.5});beep(880,.35,'triangle',.09,440)}}
    if(phase==='watch'&&pt>watch){set('dark');tick=.1;if(moves)beep(160,.7,'triangle',.09,320);beep(420,.45,'sawtooth',.06,40);beep(60,.3,'square',.05,30)}
    else if(phase==='dark'&&pt>=ans){miss('Too slow!');hud()}
    else if(phase==='show'&&pt>=.8){if(!g.t)return finish();g.ci<3&&g.t<=45-15*g.ci?deal():round()}}
  else{ // quiet demo behind the title card
    if(phase==='idle')round();else if(phase==='watch'&&pt>=watch)set('show');else if(phase==='show'&&pt>1.2)round();
    if(!$('end').hidden&&document.activeElement!==$('ini')&&(idle+=dt)>25){$('end').hidden=true;$('intro').hidden=false;$('howto').hidden=!(solo.taught||solo.best);table()}}}
function frame(n){let dt=Math.min(.25,Math.max(0,(n-last)/1000||0));last=n;while(dt>0){if(phase==='watch'&&pt<watch&&pt+dt>=watch){const s=watch-pt;step(s);dt-=s;draw(n/1000);continue}const s=Math.min(.05,dt);step(s);dt-=s}draw(n/1000);requestAnimationFrame(frame)}
const ro=new ResizeObserver(()=>{S=Math.max(1,Math.round(cv.clientWidth*Math.min(3,devicePixelRatio||1)));cv.width=cv.height=S});ro.observe(cv);
cv.addEventListener('pointerdown',e=>{const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;let m=-1,q=.12;D.forEach((p,i)=>{const h=Math.hypot(p[0]-x,p[1]-y);if(h<q){q=h;m=i}});if(m>=0)pick(m)});
addEventListener('keydown',e=>{if(e.target===$('ini'))return;if(e.key>='1'&&e.key<='8')phase==='cards'?take(e.key-1):pick(e.key-1)});
$('go').onclick=$('again').onclick=go;$('howto').onclick=()=>learn();$('skip').onclick=begin;$('howto').hidden=!(solo.taught||solo.best);
$('lang').onclick=()=>{zh=!zh;solo.lang=zh?'zh':'en';keep();words();if(phase==='cards'&&g)[...$('hand').children].forEach((b,i)=>{b.children[0].textContent=tr(CARDS[g.hand[i]][0]);b.children[1].textContent=tr(CARDS[g.hand[i]][1])});if(g)$('held').textContent=g.cards.map(k=>tr(CARDS[k][0])).join(', ')};
$('snd').onclick=e=>{on=!on;say(e.target,on?'Sound on':'Sound off');e.target.setAttribute('aria-pressed',on)};
$('nf').onsubmit=e=>{e.preventDefault();const n=($('ini').value.trim().toUpperCase()||'YOU').slice(0,3),L=load();L.push({n,s:+$('end').dataset.s,d:day(),t:Date.now()});L.sort((a,b)=>b.s-a.s);save(L.slice(0,8));$('nf').hidden=true;$('ini').value='';table();$('again').focus({preventScroll:true})};
addEventListener('storage',table);
document.addEventListener('visibilitychange',()=>{last=performance.now()});
window.lastCall={missed,learn,peek:()=>({les:g?g.les||0:0,phase,pt,g:g&&{...g},need,watch,special,swapAt,moves,where:D.map(p=>[...p]),kinds:units.map(u=>u.kind),bad:units.filter(u=>u.bad).map(u=>u.d),all:units.map(u=>u.d),picks:[...picks]}),skip:s=>{if(g)g.t=s},trick:k=>{if(g){g.n=2;g.lv=Math.max(4,g.lv);bag=[];forced=k;round()}},end:()=>{if(g)finish()},step,pick,take,start};
words();requestAnimationFrame(frame);
}
