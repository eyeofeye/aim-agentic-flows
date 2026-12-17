const C=CFG, $=s=>document.querySelector(s), stage=$('#stage');
const COL={ot:'var(--ot)',edge:'var(--edge)',data:'var(--data)',agent0:'var(--ai)',loop:'var(--loop)',orch:'var(--ai)',agent:'var(--ai)',
 guard:'var(--pe)',llm:'var(--llm)',pe:'var(--pe)',ie:'var(--ie)',owner:'var(--app)',app:'var(--app)',wb:'var(--edge)',machine:'var(--red)'};
const P=C.pal;
const HEX=P.hex;
const TC=P.tier;
const N={}; C.nodes.forEach(n=>N[n.id]=n);
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
// header
$('#kicker').textContent=`${C.no} · ${C.pillar.toUpperCase()}`;
$('#title').innerHTML=esc(C.name)+`<span id="clock"></span>`;
$('#one').textContent=C.one;
// zones
C.zones.forEach(([a,b,x,w,k])=>{const f=document.createElement('div');f.className='zoneframe';Object.assign(f.style,{left:(x-8)+'px',width:(w+16)+'px'});stage.appendChild(f);
 const z=document.createElement('div');z.className='zone';z.style.left=x+'px';z.style.color=HEX[k]||HEX.agent;z.innerHTML=esc(a)+`<span>${esc(b)}</span>`;stage.appendChild(z)});
// nodes
C.nodes.forEach(n=>{const d=document.createElement('div');d.className='node '+n.kind;d.id='n_'+n.id;
 Object.assign(d.style,{left:n.x+'px',top:n.y+'px',width:n.w+'px',height:n.h+'px'});d.style.setProperty('--c',COL[n.kind]);
 let b='';if(n.tier)b+=`<span class="bd" style="--b:${TC[n.tier]}">T${n.tier} ${n.tl}</span>`;
 if(n.gate==='PE')b+=`<span class="bd" style="--b:${HEX.pe}">PE</span>`;if(n.gate==='IE')b+=`<span class="bd" style="--b:${HEX.ie}">IE</span>`;
 d.innerHTML=`<div class="pulse"></div><div class="badges">${b}</div><div class="t">${esc(n.t)}</div><div class="d">${esc(n.d)}</div><div class="status"></div>`;
 stage.appendChild(d)});
// wires
const NS='http://www.w3.org/2000/svg', svg=document.getElementById('wires');svg.setAttribute('width',C.W);svg.setAttribute('height',C.H);
const gW=document.createElementNS(NS,'g'), gP=document.createElementNS(NS,'g');svg.appendChild(gW);svg.appendChild(gP);
function pathFor(a,b){const A=N[a],B=N[b];
 if(Math.abs(A.x-B.x)<5){if(A.x>1200){const x=A.x,y1=A.y+A.h/2,y2=B.y+B.h/2,k=40+Math.abs(y2-y1)*0.12;return `M${x},${y1} C${x-k},${y1} ${x-k},${y2} ${x},${y2}`}const x=A.x+A.w, y1=A.y+A.h/2, y2=B.y+B.h/2, k=48+Math.abs(y2-y1)*0.12;return `M${x},${y1} C${x+k},${y1} ${x+k},${y2} ${x},${y2}`}
 if(B.x>A.x){const x1=A.x+A.w,y1=A.y+A.h/2,x2=B.x,y2=B.y+B.h/2,m=(x1+x2)/2;return `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`}
 const x1=A.x+A.w/2,y1=A.y+A.h,x2=B.x+B.w/2,y2=B.y+B.h,low=Math.max(y1,y2)+60;
 if(y1<C.H-260&&y2<C.H-260){const x1b=A.x,y1b=A.y+A.h/2,x2b=B.x+B.w,y2b=B.y+B.h/2,m=(x1b+x2b)/2;return `M${x1b},${y1b} C${m},${y1b} ${m},${y2b} ${x2b},${y2b}`}
 return `M${x1},${y1} C${x1},${low} ${x2},${low} ${x2},${y2}`}
const wires={};
C.steps.forEach(st=>st.flows.forEach(([a,b])=>{const k=a+'>'+b;if(wires[k])return;const p=document.createElementNS(NS,'path');
 p.setAttribute('d',pathFor(a,b));p.setAttribute('fill','none');p.setAttribute('stroke',HEX[N[a].kind]);p.setAttribute('stroke-width','1.4');
 p.setAttribute('stroke-opacity','.16');p.setAttribute('stroke-dasharray','4 5');gW.appendChild(p);wires[k]=p}));
// particles
let parts=[];
function spawn(k,color){const p=wires[k];const c=document.createElementNS(NS,'circle');c.setAttribute('r','4.2');c.setAttribute('fill',color);
 c.setAttribute('filter','url(#glow)');gP.appendChild(c);parts.push({c,p,L:p.getTotalLength(),t0:performance.now(),d:1150/speed})}
function tick(now){parts=parts.filter(o=>{const u=(now-o.t0)/o.d;if(u>=1){o.c.remove();return false}
 const e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;const pt=o.p.getPointAtLength(e*o.L);o.c.setAttribute('cx',pt.x);o.c.setAttribute('cy',pt.y);o.c.setAttribute('opacity',u>.9?(1-u)*10:1);return true});
 requestAnimationFrame(tick)}
requestAnimationFrame(tick);
// dots
const dots=$('#dots');C.steps.forEach((s,i)=>{const d=document.createElement('div');d.className='dot';d.title=s.title;d.onclick=()=>go(i);dots.appendChild(d)});
// KPIs
const seen=new Set(), seenAgents=new Set(); let decisions=0, mwrites=0;
function kpis(){const src=[...seen].filter(i=>/^s\d/.test(i)).length;
 $('#k1').textContent=src+' / '+C.nodes.filter(n=>n.kind==='ot').length;$('#k2').textContent=seenAgents.size;
 $('#k3').textContent=decisions;$('#k4').textContent=mwrites;}
// run
let cur=-1, timer=null, playing=true, speed=1, emitT=null, typeT=[];
const LOGMAX=7; const logEl=$('#log');
function addLog(ts,who,msg,delay){typeT.push(setTimeout(()=>{[...logEl.children].forEach(c=>c.classList.add('old'));
 const ln=document.createElement('div');ln.className='ln';const color=whoColor(who);
 ln.innerHTML=`<span class="ts">[${esc(ts)}]</span> <span class="who" style="color:${color}">${esc(who)}</span> <span class="m"></span><span class="cursor"></span>`;
 logEl.appendChild(ln);while(logEl.children.length>LOGMAX)logEl.firstChild.remove();
 const m=ln.querySelector('.m');let i=0;const iv=setInterval(()=>{i+=3;m.textContent=msg.slice(0,i);if(i>=msg.length){clearInterval(iv);ln.querySelector('.cursor').remove()}},14/speed);typeT.push(iv)},delay/speed))}
function whoColor(w){w=w.toLowerCase();if(w.includes('limits'))return HEX.pe;if(w.includes('llm'))return HEX.llm;if(w.includes('ie expert'))return HEX.ie;
 if(w.includes('orchestrator')||w.includes('agent')||w.includes('copilot')||w.includes('solver'))return HEX.agent;if(w.includes('registry'))return HEX.loop;
 if(w.includes('edge')||w.includes('connector')||w.includes('sensor')||w.includes('intake')||w.includes('drop'))return HEX.edge;
 if(w.includes('hold bin'))return HEX.machine;if(w.includes('audit')||w.includes('export'))return HEX.data;return HEX.app}
function clearStep(){clearTimeout(timer);clearInterval(emitT);typeT.forEach(t=>{clearTimeout(t);clearInterval(t)});typeT=[];
 document.querySelectorAll('.node.on').forEach(n=>{n.classList.remove('on');n.classList.add('seen')});
 Object.values(wires).forEach(p=>{p.setAttribute('stroke-opacity','.16');p.setAttribute('stroke-width','1.4');p.setAttribute('stroke-dasharray','4 5')});
 $('#gate').classList.remove('show')}
function resetAll(){seen.clear();seenAgents.clear();decisions=0;mwrites=0;logEl.innerHTML='';
 document.querySelectorAll('.node').forEach(n=>{n.classList.remove('on','seen');n.querySelector('.status').textContent=''});kpis()}
function go(i){clearStep();if(i<=cur&&i===0||i<cur){resetAll();for(let j=0;j<i;j++)apply(j,true)}cur=i;apply(i,false)}
function apply(i,silent){const st=C.steps[i];const on=new Set(st.act);st.flows.forEach(([a,b])=>{on.add(a);on.add(b)});
 on.forEach(id=>{const el=document.getElementById('n_'+id);seen.add(id);const k=N[id].kind;
  if(k==='agent'||k==='agent0'||k==='orch')seenAgents.add(id);
  if(!silent){el.classList.add('on')}else el.classList.add('seen');
  const s=el.querySelector('.status');if(k==='agent'||k==='agent0'||k==='orch')s.textContent=silent?'✓ done':'● working';
  if(k==='machine'){s.textContent='reject sent';} });
 if(st.gate)decisions++; if(st.flows.some(([a,b])=>N[b].kind==='machine'))mwrites++;
 kpis();
 if(silent){st.log.forEach(([w,m])=>{const ln=document.createElement('div');ln.className='ln old';ln.innerHTML=`<span class="ts">[${esc(st.clock)}]</span> <span class="who" style="color:${whoColor(w)}">${esc(w)}</span> ${esc(m)}`;logEl.appendChild(ln)});
  while(logEl.children.length>LOGMAX)logEl.firstChild.remove();return}
 document.querySelectorAll('.dot').forEach((d,j)=>{d.className='dot'+(j<i?' done':j===i?' cur':'')});
 $('#stepno').textContent=`STEP ${i+1} / ${C.steps.length} · ${C.run.toUpperCase()}`;$('#steptitle').textContent=st.title;$('#stepcap').textContent=st.cap;
 $('#clock').textContent=st.clock;
 const keys=st.flows.map(([a,b])=>a+'>'+b);
 keys.forEach(k=>{const p=wires[k];p.setAttribute('stroke-opacity','.75');p.setAttribute('stroke-width','2.2');p.setAttribute('stroke-dasharray','none')});
 const emit=()=>keys.forEach((k,j)=>setTimeout(()=>spawn(k,HEX[N[k.split('>')[0]].kind]),j*120/speed));
 emit();emitT=setInterval(emit,520/speed);
 st.log.forEach(([w,m],j)=>addLog(st.clock,w,m,250+j*1050));
 if(st.gate)showGate(st);
 const ag=[...on].filter(id=>/^(a\d|dq|orch)$/.test(id));
 typeT.push(setTimeout(()=>ag.forEach(id=>{document.getElementById('n_'+id).querySelector('.status').textContent='✓ done'}),(st.dur-700)/speed));
 report(i);
 if(playing)timer=setTimeout(next,st.dur/speed)}
function showGate(st){const g=$('#gate'),o=N.owner;g.style.left=(o.x-370)+'px';g.style.top=Math.max(140,o.y-20)+'px';
 const G=st.gate;g.innerHTML=`<div class="k">HUMAN GATE · ${esc(G.who.toUpperCase())}</div><div class="q">${esc(G.ask)}</div><div class="n">${esc(G.note)}</div>
 <div class="opts">${G.opts.map((x,j)=>`<div class="opt" data-j="${j}">${esc(x)}</div>`).join('')}</div><div class="stamp">✓ ${esc(past(G.opts[G.pick]))} by ${esc(G.who)} · ${esc(st.clock)} · logged</div>`;
 typeT.push(setTimeout(()=>g.classList.add('show'),300/speed));
 typeT.push(setTimeout(()=>{g.querySelector(`.opt[data-j="${G.pick}"]`).classList.add('pick');g.querySelector('.stamp').classList.add('show');
  addLog(st.clock,G.who,`Decision: ${past(G.opts[G.pick])} · ${G.ask}`,0)},2600/speed))}
function past(o){return o.endsWith('e')?o+'d':o+'ed'}
const EMBED=new URLSearchParams(location.search).has('embed');
function report(i){if(!EMBED||!parent)return;const st=C.steps[i];parent.postMessage({aim:1,id:C.id,step:i,n:C.steps.length,clock:st.clock,title:st.title,cap:st.cap,
 log:st.log,gate:st.gate,k:[$('#k1').textContent,$('#k2').textContent,$('#k3').textContent,$('#k4').textContent]},'*')}
function next(){if(EMBED&&cur+1>=C.steps.length){parent.postMessage({aim:1,id:C.id,done:1},'*');return}go(cur+1>=C.steps.length?0:cur+1)}
function prev(){go(Math.max(0,cur-1))}
$('#bPlay').onclick=()=>{playing=!playing;$('#bPlay').textContent=playing?'❚❚ Pause':'▶ Play';if(playing)timer=setTimeout(next,600);else clearTimeout(timer)};
$('#bNext').onclick=()=>next();$('#bPrev').onclick=()=>prev();
$('#bSpd').onclick=()=>{speed=speed===1?2:speed===2?0.5:1;$('#bSpd').textContent=speed+'×'};
document.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();$('#bPlay').click()}if(e.key==='ArrowRight')next();if(e.key==='ArrowLeft')prev()});
// rules panel
$('#rules').innerHTML=`<em>Write-back:</em> ${esc(C.writeback)}<br><em>Cadence:</em> ${esc(C.cadence)}`;
if(EMBED)document.body.classList.add('embed');
const FH=EMBED?620:C.H;
function fit(){const s=Math.min(innerWidth/C.W,innerHeight/FH);stage.style.transform=`scale(${s})`}
addEventListener('resize',fit);fit();
const q=new URLSearchParams(location.search);
if(q.has('step')){playing=false;$('#bPlay').textContent='▶ Play';const n=+q.get('step');for(let j=0;j<n;j++)apply(j,true);cur=n;apply(n,false)}else{kpis();go(0)}
