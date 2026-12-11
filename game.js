'use strict';
(()=>{
const N=7,KEY='cubemerge2048.v1',$=s=>document.querySelector(s),cv=$('#cv'),g=cv.getContext('2d');
const COL={2:['#7fd8ff','#2a9fe0'],4:['#5b8cff','#2a4fd6'],8:['#b07cff','#6a35d6'],16:['#ff7cc8','#e0338f'],32:['#ff6b6b','#d92b3a'],64:['#ffa04a','#e8670f'],128:['#ffe04a','#d9a800'],256:['#6fe27a','#1fae3a'],512:['#4ff0e0','#0ea8b8'],1024:['#4a6bff','#1a2fb0'],2048:['#ffe27a','#d99a00'],4096:['#ff4fe0','#b0119a'],8192:['#c06bff','#7a1ae0'],16384:['#7bff5a','#18c01a']};
const col=v=>COL[v]||(h=>['hsl('+h+' 95% 68%)','hsl('+h+' 85% 42%)'])(Math.log2(v)*47%360);
const MSG=['NICE MERGE!','GREAT COMBO!','SUPER MERGE!','MEGA MERGE!','ULTRA MERGE!'],LC=['#7fd8ff','#ffe04a','#ff9f43','#ff5fa8','#c06bff'];
let D={best:0,games:0,merges:0,high:0,snd:1,mus:0,mode:'classic',save:null};
try{Object.assign(D,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}};
let G,W=300,path=[],drag=0,busy=0,hint=null,hov=null,parts=[],texts=[],bn=null,shake=0,mo=0,pend=null,AC,lastM='',mi=0,pt=0;

/* ---------- audio (synthesised; starts only after a user gesture) ---------- */
function audio(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume()}
function tn(f,d,ty,v,w,m){if(!AC||!(m?D.mus:D.snd))return;const o=AC.createOscillator(),a=AC.createGain(),s=AC.currentTime+(w||0);o.type=ty||'sine';o.frequency.setValueAtTime(f,s);a.gain.setValueAtTime(v||.15,s);a.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(a);a.connect(AC.destination);o.start(s);o.stop(s+d)}
const snd=(k,i=0)=>({
 sel:()=>tn(300+Math.min(i,12)*45,.09,'triangle',.14),
 click:()=>tn(520,.05,'square',.04),
 merge:()=>[523,659,784].forEach((f,j)=>tn(f*(1+Math.min(i,10)*.04),.16,'sine',.16,j*.06)),
 combo:()=>[784,988,1175,1568].forEach((f,j)=>tn(f,.14,'triangle',.14,j*.05)),
 mega:()=>{for(let j=0;j<8;j++)tn(200+j*110,.2,'sawtooth',.07,j*.045)},
 over:()=>[400,330,260,180].forEach((f,j)=>tn(f,.3,'sawtooth',.09,j*.18))
})[k]();
const NOTES=[262,330,392,523,392,330,294,349,440,587,440,349];
setInterval(()=>{if(D.mus&&AC&&!document.hidden){const n=NOTES[mi%12];tn(n,.5,'sine',.05,0,1);if(mi%4===0)tn(n/2,1,'triangle',.06,0,1);mi++}},300);

/* ---------- board logic ---------- */
const rv=()=>{const r=Math.random();return r<.4?2:r<.7?4:r<.88?8:r<.96?16:32};
const mk=(v,r,c,y)=>({v,x:c,y:y==null?r:y,a:1});
const at=(r,c)=>G.grid[r][c];
const nb=(r,c)=>{const o=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const y=r+i,x=c+j;if((i||j)&&y>=0&&x>=0&&y<N&&x<N)o.push([y,x])}return o};
function flood(r,c){const v=at(r,c).v,seen={[r*N+c]:1},q=[[r,c]];for(let i=0;i<q.length;i++)for(const[y,x]of nb(q[i][0],q[i][1])){const b=at(y,x);if(b&&b.v===v&&!seen[y*N+x]){seen[y*N+x]=1;q.push([y,x])}}return q}
function comps(){const seen={},o=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(at(r,c)&&!seen[r*N+c]){const f=flood(r,c);f.forEach(([y,x])=>seen[y*N+x]=1);o.push(f)}return o}
const hasMove=()=>comps().some(f=>f.length>2);
const hi=()=>Math.max(2,...[].concat(...G.grid).map(b=>b?b.v:0));
function findHint(){const f=comps().filter(f=>f.length>2).sort((a,b)=>b.length-a.length)[0];if(!f)return null;
 const v=at(f[0][0],f[0][1]).v,dg=([r,c])=>nb(r,c).filter(([y,x])=>at(y,x)&&at(y,x).v===v).length;
 const s=f.reduce((a,b)=>dg(b)<dg(a)?b:a),p=[s],u={[s[0]*N+s[1]]:1};
 for(;;){const l=p[p.length-1],n=nb(l[0],l[1]).filter(([y,x])=>!u[y*N+x]&&at(y,x)&&at(y,x).v===v).sort((a,b)=>dg(a)-dg(b))[0];if(!n)return p;p.push(n);u[n[0]*N+n[1]]=1}}
function drop(){for(let c=0;c<N;c++){const k=[];for(let r=N-1;r>=0;r--)if(at(r,c))k.push(at(r,c));const e=N-k.length;for(let r=N-1,i=0;r>=0;r--,i++)G.grid[r][c]=i<k.length?k[i]:mk(rv(),r,c,r-e)}}
function fill(){do{G.grid=Array.from({length:N},(_,r)=>Array.from({length:N},(_,c)=>mk(rv(),r,c,r-N-c*.3)))}while(!hasMove())}
const vals=()=>G.grid.map(r=>r.map(b=>b&&b.v));
const snap=()=>({grid:vals(),score:G.score,merges:G.merges,target:G.target});
const say=(t,c,d=1.2)=>{bn={t,c:c||'#ffd54a',l:d,d}};
const ftxt=(x,y,t,c)=>texts.push({x,y,t,c,l:1.2});
const burst=(x,y,c,n)=>{for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*9,vy:(Math.random()-.8)*8,l:1,c,r:.03+Math.random()*.05})};
function reward(){const k=['undo','shuffle','hint'][Math.random()*3|0];G.pu[k]++;ftxt(N/2,N-.5,'+1 '+k.toUpperCase(),'#7bff5a')}

function merge(p,auto){
 const n=p.length,v=at(p[0][0],p[0][1]).v,nv=v*2,lr=p[n-1][0],lc=p[n-1][1],cl=col(v)[0];
 if(!auto)G.hist=snap();
 p.forEach(([r,k])=>{burst(k+.5,r+.5,cl,6);G.grid[r][k]=null});
 const nc=mk(nv,lr,lc);nc.a=0;G.grid[lr][lc]=nc;
 const now=performance.now();G.combo=G.combo>0&&now-G.last<5000?G.combo+1:1;G.last=now;
 const pts=Math.round(nv*n*(1+(G.combo-1)*.25)),lv=Math.min(4,Math.max(G.combo-1,n>=9?4:n>=7?3:n>=5?2:n>=4?1:0));
 G.score+=pts;G.merges++;D.merges++;D.high=Math.max(D.high,nv);
 ftxt(lc+.5,lr+.3,'+'+pts,'#fff');
 say(auto?'CHAIN REACTION!':MSG[lv],LC[lv]);
 burst(lc+.5,lr+.5,col(nv)[0],10+lv*8);
 if(nv>=2048){say('★ '+nv+' ★','#ffd54a',1.6);burst(lc+.5,lr+.5,'#ffd54a',40)}
 if(lv>=3||nv>=2048){shake=1;snd('mega')}else if(G.combo>1)snd('combo');else snd('merge',n);
 if(G.mode==='target')while(nv>=G.target){G.score+=G.target;say('TARGET '+G.target+' REACHED!','#ffd54a',1.8);G.target*=2;reward()}
 if(D.merges%10===0||n>=7)reward();
 D.best=Math.max(D.best,G.score);
 drop();ui();after(nc)}

function after(nc){let pos=null;for(let r=0;r<N;r++)for(let k=0;k<N;k++)if(at(r,k)===nc)pos=[r,k];
 const f=pos?flood(pos[0],pos[1]):[],gg=G;
 if(f.length>2){const i=f.findIndex(q=>q[0]===pos[0]&&q[1]===pos[1]);f.push(f.splice(i,1)[0]);busy=1;setTimeout(()=>{if(G!==gg||G.over)return;busy=0;merge(f,true)},380)}else settle()}

function settle(){if(G.over)return;
 if(!hasMove()){if(G.pu.shuffle>0){G.pu.shuffle--;say('NO MOVES - SHUFFLE!');doShuffle();ui()}else return end()}
 save()}

function doShuffle(){const cs=[].concat(...G.grid);let k=0;
 do{for(let i=cs.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[cs[i],cs[j]]=[cs[j],cs[i]]}cs.forEach((b,i)=>G.grid[i/N|0][i%N]=b)}while(!hasMove()&&++k<40);
 while(!hasMove())cs.forEach(b=>b.v=rv());
 G.hist=null;hint=null;snd('mega')}
function manualShuffle(){if(busy||G.over)return;if(!G.pu.shuffle)return say('NO SHUFFLES LEFT','#ff6b6b');G.pu.shuffle--;doShuffle();ui();save()}
function doHint(){if(busy||G.over)return;if(!G.pu.hint)return say('NO HINTS LEFT','#ff6b6b');const h=findHint();if(!h)return;G.pu.hint--;hint={p:h,t:3.5};ui()}
function undo(){if(busy||G.over)return;if(!G.hist)return say('NOTHING TO UNDO','#ff6b6b');if(!G.pu.undo)return say('NO UNDOS LEFT','#ff6b6b');
 const h=G.hist;G.pu.undo--;G.grid=h.grid.map((r,y)=>r.map((v,x)=>{const b=mk(v,y,x);b.a=.2;return b}));
 Object.assign(G,{score:h.score,merges:h.merges,target:h.target,combo:0,hist:null});hint=null;snd('combo');ui();save()}

/* ---------- game lifecycle / persistence ---------- */
function newGame(m){D.mode=m||D.mode;D.games++;G={mode:D.mode,score:0,combo:0,last:0,merges:0,pu:{undo:3,shuffle:3,hint:5},time:120,target:512,started:0,over:false,hist:null};fill();hint=null;path=[];drag=0;busy=0;pv();ui();save()}
function load(s){G=Object.assign({},s,{over:false,hist:null,combo:0,last:0});G.grid=s.grid.map((r,y)=>r.map((v,x)=>mk(v,y,x,y-N)));D.mode=G.mode;if(!hasMove())throw 0}
function save(){D.save=G.over?null:Object.assign({},G,{grid:vals(),hist:null});D.best=Math.max(D.best,G.score);store()}
function end(t){if(G.over)return;G.over=true;hint=null;drag=0;path=[];D.save=null;D.best=Math.max(D.best,G.score);store();snd('over');
 modal('<h2>'+(t||'GAME OVER')+'</h2><p>Final score<br><b class="big">'+G.score.toLocaleString()+'</b></p><p>Best score: <b>'+D.best.toLocaleString()+'</b></p><p>Highest cube: <b>'+hi()+'</b></p><p>Total merges: <b>'+G.merges+'</b></p><button data-a="again">Play Again</button><button data-a="menu">Change Mode</button>')}

/* ---------- UI ---------- */
function ui(){$('#best').textContent=D.best.toLocaleString();$('#score').textContent=G.score.toLocaleString();
 document.querySelectorAll('footer i').forEach((e,i)=>e.textContent=G.pu[['undo','shuffle','hint'][i]]);
 $('#bSnd').textContent=D.snd?'🔊':'🔇';$('#combo').textContent=G.combo>1?'COMBO x'+G.combo:''}
function pv(){const n=path.length;$('#prev').textContent=!n?'Connect 3+ matching cubes':n<3?n+(n>1?' cubes':' cube')+' · need 3+':n+' cubes → '+at(path[0][0],path[0][1]).v*2}
const modal=h=>{$('#box').innerHTML=h;$('#modal').hidden=false;mo=1;drag=0;path=[]};
const close=()=>{$('#modal').hidden=true;mo=0};
const ask=(t,y)=>{pend=y;modal('<h2>'+t+'</h2><p>Your current progress will be lost.</p><button data-a="yes">Yes</button><button data-a="close">Cancel</button>')};
const reset=m=>G.score>0&&!G.over?ask(m===G.mode?'Restart game?':'Start new game?',()=>newGame(m)):(close(),newGame(m));
function menu(){const M={classic:'Classic',time:'Time 120s',target:'Target'};
 modal('<h2>SETTINGS</h2><p>Game mode</p><div>'+Object.keys(M).map(k=>'<button data-m="'+k+'"'+(k===G.mode?' class="on"':'')+'>'+M[k]+'</button>').join('')+'</div><p><button data-a="snd">Sound: '+(D.snd?'ON':'OFF')+'</button><button data-a="mus">Music: '+(D.mus?'ON':'OFF')+'</button></p><p class="sm">Best '+D.best+' · Games '+D.games+'<br>Merges '+D.merges+' · Top cube '+D.high+'</p><button data-a="close">Close</button>')}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;audio();snd('click');const a=b.dataset.a,m=b.dataset.m;
 if(b.id==='bSet')return menu();
 if(b.id==='bSnd'){D.snd^=1;store();return ui()}
 if(m)return m===G.mode?close():reset(m);
 if(a==='undo')undo();else if(a==='shuffle')manualShuffle();else if(a==='hint')doHint();else if(a==='restart')reset(G.mode);
 else if(a==='again'){close();newGame(G.mode)}else if(a==='menu')menu();
 else if(a==='snd'){D.snd^=1;store();menu()}else if(a==='mus'){D.mus^=1;store();menu()}
 else if(a==='yes'){close();if(pend)pend();pend=null}else if(a==='close')close()});

/* ---------- input (mouse + touch via pointer events) ---------- */
function cell(e,strict){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*N,y=(e.clientY-r.top)/r.height*N,c=Math.floor(x),w=Math.floor(y);
 if(c<0||w<0||c>=N||w>=N||strict&&Math.hypot(x-c-.5,y-w-.5)>.45)return null;return[w,c]}
function step(e){const q=cell(e,true);if(!q)return;const L=path[path.length-1],P=path[path.length-2];if(q[0]===L[0]&&q[1]===L[1])return;
 if(P&&q[0]===P[0]&&q[1]===P[1]){path.pop();snd('sel',path.length);return pv()}
 const b=at(q[0],q[1]),f=at(path[0][0],path[0][1]);
 if(b&&b.v===f.v&&Math.max(Math.abs(q[0]-L[0]),Math.abs(q[1]-L[1]))===1&&!path.some(z=>z[0]===q[0]&&z[1]===q[1])){path.push(q);snd('sel',path.length);pv()}}
cv.addEventListener('pointerdown',e=>{audio();if(busy||G.over||mo||e.button>0)return;const p=cell(e,false);if(!p||!at(p[0],p[1]))return;e.preventDefault();
 try{cv.setPointerCapture(e.pointerId)}catch(x){}drag=1;hint=null;G.started=1;path=[p];snd('sel',0);pv()});
cv.addEventListener('pointermove',e=>{if(!drag){hov=cell(e,false);return}const ev=e.getCoalescedEvents?e.getCoalescedEvents():[];(ev.length?ev:[e]).forEach(step)});
cv.addEventListener('pointerleave',()=>{hov=null});
const up=()=>{if(!drag)return;drag=0;const p=path;path=[];pv();if(p.length>2)merge(p,false);else if(p.length>1)snd('click')};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
document.addEventListener('touchmove',e=>{if(e.target===cv)e.preventDefault()},{passive:false});
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});addEventListener('pagehide',save);

/* ---------- rendering ---------- */
const eob=a=>{a=Math.min(1,Math.max(0,a));return 1+2.70158*Math.pow(a-1,3)+1.70158*Math.pow(a-1,2)};
function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function cube(x,y,s,v,gl,t){const c=W/N,w=c*.88,d=c*.09,r=c*.22,[a,b]=col(v),big=v>=2048;
 g.save();g.translate(x*c+c/2,y*c+c/2);g.scale(s,s);g.translate(-w/2,-w/2);
 g.shadowColor=gl||big?a:'rgba(0,0,0,.5)';g.shadowBlur=gl?c*.45:big?c*(.3+.12*Math.sin(t*4)):c*.14;g.shadowOffsetY=gl||big?0:c*.06;
 g.fillStyle=b;rr(0,d,w,w-d,r);g.fill();g.shadowBlur=0;g.shadowOffsetY=0;g.fillStyle='rgba(0,0,0,.4)';g.fill();
 const f=g.createLinearGradient(0,0,0,w);f.addColorStop(0,a);f.addColorStop(1,b);g.fillStyle=f;rr(0,0,w,w-d,r);g.fill();
 const h=g.createLinearGradient(0,0,0,w*.5);h.addColorStop(0,'rgba(255,255,255,.55)');h.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=h;rr(w*.07,w*.05,w*.86,(w-d)*.45,r*.8);g.fill();
 g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=c*.02;rr(0,0,w,w-d,r);g.stroke();
 const n=String(v).length,fs=(w-d)*(n<3?.52:n<4?.44:n<5?.36:n<6?.29:.24);
 g.font='900 '+fs+'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=c*.05;g.shadowOffsetY=c*.025;g.fillStyle='#fff';g.fillText(v,w/2,(w-d)/2+fs*.04);g.restore()}
function line(p,cl){if(p.length<2)return;const c=W/N;g.save();g.lineCap=g.lineJoin='round';g.beginPath();p.forEach(([r,k],i)=>g[i?'lineTo':'moveTo']((k+.5)*c,(r+.5)*c));
 g.globalAlpha=.8;g.strokeStyle=cl;g.shadowColor=cl;g.shadowBlur=c*.4;g.lineWidth=c*.13;g.stroke();g.shadowBlur=0;g.strokeStyle='#fff';g.lineWidth=c*.045;g.stroke();g.restore()}
function draw(t){const c=W/N;g.clearRect(0,0,W,W);g.save();
 if(shake>0)g.translate((Math.random()-.5)*shake*c*.5,(Math.random()-.5)*shake*c*.5);
 g.fillStyle='rgba(255,255,255,.05)';for(let r=0;r<N;r++)for(let k=0;k<N;k++){rr(k*c+c*.05,r*c+c*.05,c*.9,c*.9,c*.22);g.fill()}
 const sel={},hs={},pulse=1+.07*Math.sin(t*12);path.forEach(([r,k])=>sel[r*N+k]=1);if(hint)hint.p.forEach(([r,k])=>hs[r*N+k]=1);
 for(let r=0;r<N;r++)for(let k=0;k<N;k++){const b=at(r,k);if(b&&!sel[r*N+k]){const hv=hov&&!drag&&hov[0]===r&&hov[1]===k;cube(b.x,b.y,eob(b.a)*(hs[r*N+k]?pulse:hv?1.06:1),b.v,hs[r*N+k]||hv?1:0,t)}}
 if(hint)line(hint.p,'#7bff5a');
 if(path.length){const v=at(path[0][0],path[0][1]).v;path.forEach(([r,k])=>{const b=at(r,k);if(b)cube(b.x,b.y,1.1*eob(b.a),b.v,1,t)});line(path,col(v)[0]);
  if(path.length>2){const q=path[path.length-1];g.globalAlpha=.9;cube(q[1],q[0],1.22+.04*Math.sin(t*10),v*2,1,t);g.globalAlpha=1}}
 parts.forEach(p=>{g.globalAlpha=Math.max(0,p.l);g.fillStyle=p.c;g.beginPath();g.arc(p.x*c,p.y*c,p.r*c,0,7);g.fill()});g.globalAlpha=1;
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 texts.forEach(q=>{g.globalAlpha=Math.min(1,q.l*1.5);g.font='900 '+c*.34+'px system-ui,sans-serif';g.lineWidth=c*.07;g.strokeStyle='rgba(20,5,50,.85)';g.strokeText(q.t,q.x*c,q.y*c);g.fillStyle=q.c;g.fillText(q.t,q.x*c,q.y*c)});g.globalAlpha=1;
 if(bn){const s=bn.t,fs=Math.min(W*.095,W*.92/(s.length*.66)),z=eob((bn.d-bn.l)*5);g.save();g.globalAlpha=Math.min(1,bn.l*3);g.translate(W/2,W*.42);g.scale(z,z);
  g.font='900 '+fs+'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';g.lineWidth=fs*.16;g.strokeStyle='rgba(20,5,50,.9)';g.strokeText(s,0,0);g.fillStyle=bn.c;g.shadowColor=bn.c;g.shadowBlur=fs*.5;g.fillText(s,0,0);g.restore()}
 g.restore()}
function update(dt){const f=Math.min(1,dt*14);
 for(let r=0;r<N;r++)for(let k=0;k<N;k++){const b=at(r,k);if(b){b.y+=(r-b.y)*f;b.x+=(k-b.x)*f;b.a=Math.min(1,b.a+dt*4)}}
 parts=parts.filter(p=>(p.l-=dt*1.4)>0);parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=15*dt});
 texts=texts.filter(q=>(q.l-=dt*.8)>0);texts.forEach(q=>q.y-=dt*1.2);
 if(bn&&(bn.l-=dt)<=0)bn=null;shake=Math.max(0,shake-dt*2.2);if(hint&&(hint.t-=dt)<=0)hint=null;
 if(G.combo&&performance.now()-G.last>5000){G.combo=0;ui()}
 if(G.mode==='time'&&G.started&&!G.over&&!mo&&(G.time-=dt)<=0){G.time=0;end("TIME'S UP!")}
 const m=G.mode==='time'?'⏱ '+(s=>(s/60|0)+':'+String(s%60).padStart(2,'0'))(Math.ceil(G.time)):G.mode==='target'?'🎯 TARGET '+G.target:'♾ CLASSIC';
 if(m!==lastM)$('#mode').textContent=lastM=m}
function frame(t){const dt=Math.min(.05,(t-pt)/1000||0);pt=t;if(G){update(dt);draw(t/1000)}requestAnimationFrame(frame)}
function fit(){const m=cv.parentElement,s=Math.max(200,Math.floor(Math.min(m.clientWidth,m.clientHeight))),d=Math.min(window.devicePixelRatio||1,2);
 W=s;cv.style.width=cv.style.height=s+'px';cv.width=cv.height=Math.round(s*d);g.setTransform(d,0,0,d,0,0)}

/* ---------- init ---------- */
fit();addEventListener('resize',fit);
try{const s=D.save;if(s&&s.grid&&s.grid.length===N&&s.grid.every(r=>r.length===N&&r.every(v=>v>1)))load(s);else newGame()}catch(e){newGame()}
pv();ui();requestAnimationFrame(frame);
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(()=>{}));
window.__cm={get G(){return G},D,load,merge,findHint,hasMove,settle,undo,doShuffle};
})();
