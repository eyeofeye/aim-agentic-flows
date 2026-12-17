#!/usr/bin/env python3
"""Build self-contained agentic-flow animations (one HTML per AIM solution + index)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "..", "system-architecture", "src"))
import arch_data as D
from scenarios import SCEN

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..")
W, H = 1680, 960
TOP, BOT = 188, 744
TIER = {"1": "Analyse", "2": "Explain", "3": "Recommend"}

def column(nodes, x, w, top=TOP, bot=BOT, gap=10):
    n = len(nodes)
    h = min(86, (bot - top - gap * (n - 1)) / n)
    total = n * h + gap * (n - 1)
    y = top + (bot - top - total) / 2
    for nd in nodes:
        nd.update(x=x, y=round(y), w=w, h=round(h)); y += h + gap
    return nodes

def short(s, n=70):
    s = str(s)
    return s if len(s) <= n else s[:n - 1].rsplit(" ", 1)[0] + "…"

def build_config(s):
    sc = SCEN[s["id"]]
    src = [dict(id=f"s{i}", kind="ot", t=n, d=short(f"{d} · {p}", 78)) for i, (n, d, p, _) in enumerate(s["sources"])]
    edg = [dict(id=f"e{i}", kind="edge", t=n, d=short(d, 84)) for i, (n, d) in enumerate(s["edge"])]
    plat = [dict(id="ing", kind="data", t="Ingest API", d="mTLS from edge, idempotent upserts, raw landing"),
            dict(id="dq", kind="agent0", t="Data-quality agent", d="Completeness, duplicates, units; odd values to a person"),
            dict(id="ssot", kind="data", t="SSOT · " + s["ingest_extra"][0], d=short(s["ingest_extra"][1] + " · RLS per factory", 76)),
            dict(id="reg", kind="loop", t="Model registry + learning loop", d="Outcome on every row; retrain needs sign-off")]
    ag = [dict(id="orch", kind="orch", t="AIM orchestrator", d="Runs the job, calls agents in order, logs every step")]
    for i, (tier, n, m, g) in enumerate(s["ai"]):
        ag.append(dict(id=f"a{i}", kind="agent", tier=tier, tl=TIER[tier], gate=g, t=n, d=short(m, 74)))
    guard = [dict(id="lim", kind="guard", t="Limits guard", d=short("Signed by PE: " + s["limits"], 80)),
             dict(id="llm", kind="llm", t="LLM gateway", d="Masks confidential + personal fields; Bedrock or local Typhoon"),
             dict(id="pe", kind="pe", t="Process engineer", d="Signs the limits table"),
             dict(id="ie", kind="ie", t="IE expert", d="Validates models, losses and routines")]
    o, wb = sc["owner"], sc["wb"]
    act = [dict(id="owner", kind="owner", t=o[0], d=o[1])]
    act += [dict(id=f"p{i}", kind="app", t=n, d=d) for i, (n, d) in enumerate(s["apps"])]
    act.append(dict(id="wb", kind="machine" if s["machine_write"] else "wb", t=wb[0], d=wb[1]))
    column(src, 28, 236); column(edg, 290, 214); column(plat, 530, 214)
    column(ag, 770, 262, gap=8); column(guard, 1058, 214); column(act, 1298, 354, gap=8)
    nodes = src + edg + plat + ag + guard + act
    zones = [("FACTORY · SOURCES", "read-only", 28, 236, "ot"), ("FACTORY · CONNECT / EDGE", "outbound only", 290, 214, "edge"),
             ("CLOUD · INGEST + SSOT", "Supabase per factory", 530, 214, "data"), ("CLOUD · AI AGENTS", "FastAPI workers", 770, 262, "ai"),
             ("GUARDRAILS", "limits, LLM, experts", 1058, 214, "guard"), ("PEOPLE + ACTION", "human decides", 1298, 354, "app")]
    ids = {n["id"] for n in nodes}
    for st in sc["steps"]:
        for a, b in st["flows"]:
            assert a in ids and b in ids, (s["id"], a, b)
        for a in st["act"]:
            assert a in ids
    gates = [dict(k=k, v=v) for k, v in s["gates"]]
    return dict(id=s["id"], no=s["no"], name=s["name"], pillar=s["pillar"], one=s["one"], run=sc["run"],
                machine=s["machine_write"], writeback=s["writeback"], cadence=s["cadence"], data=s["data_class"],
                nodes=nodes, zones=zones, steps=sc["steps"], gates=gates, W=W, H=H)

CSS = r"""
:root{--bg:#0a1838;--panel:#0f2350;--panel2:#12295a;--line:#3f62a8;--fg:#fff;--muted:#b7c6e6;--dim:#7d8fb8;
--ot:#ffb454;--edge:#3ee0b8;--data:#4fc3ff;--ai:#b48cff;--app:#3ccf7f;--llm:#f6c945;--pe:#ff9f43;--ie:#ff7ac6;--red:#ff6b6b;--loop:#9fd0ff}
*{box-sizing:border-box}html,body{margin:0;height:100%;background:#060f26;color:var(--fg);font-family:"IBM Plex Sans","Segoe UI",system-ui,sans-serif;overflow:hidden}
#wrap{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
#stage{position:relative;width:1680px;height:960px;background:radial-gradient(1200px 700px at 60% 30%,#11285c 0%,#0a1838 60%,#081430 100%);transform-origin:center center;flex:none;border-radius:6px;overflow:hidden}
.mono{font-family:"IBM Plex Mono",Menlo,Consolas,monospace}
#hdr{position:absolute;left:28px;top:18px;right:28px;height:110px}
#kicker{font-size:13px;letter-spacing:2px;color:var(--edge);font-weight:700}
#title{font-size:34px;font-weight:700;margin-top:4px}
#one{font-size:14px;color:var(--muted);margin-top:4px;max-width:860px;line-height:1.4}
#ctl{position:absolute;right:0;top:0;display:flex;gap:8px;align-items:center}
#ctl button{background:#12295a;color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:6px 12px;font:600 13px inherit;cursor:pointer}
#ctl button:hover{border-color:var(--edge)}#ctl button.on{background:var(--edge);color:#0a1838;border-color:var(--edge)}
#dots{position:absolute;right:0;top:44px;display:flex;gap:6px}
.dot{width:26px;height:8px;border-radius:4px;background:#1d3670;cursor:pointer;transition:background .3s}
.dot.done{background:#3f62a8}.dot.cur{background:var(--edge)}
#stepbox{position:absolute;right:0;top:60px;width:740px;text-align:right}
#stepno{font-size:12px;color:var(--dim);letter-spacing:1.5px}
#steptitle{font-size:20px;font-weight:700;margin-top:2px}
#stepcap{font-size:13px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.zone{position:absolute;top:150px;font-size:11px;letter-spacing:1.5px;font-weight:700}
.zone span{display:block;font-weight:400;letter-spacing:0;color:var(--dim);font-size:11px;margin-top:1px}
.zoneframe{position:absolute;top:144px;height:606px;border:1px dashed #22407e;border-radius:12px;opacity:.55}
svg#wires{position:absolute;left:0;top:0;pointer-events:none}
.node{position:absolute;background:var(--panel);border:1.4px solid var(--c);border-radius:10px;padding:7px 10px 6px 13px;transition:box-shadow .35s,transform .35s,opacity .35s,background .35s;opacity:.55;overflow:hidden}
.node:before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:3px;border-radius:2px;background:var(--c)}
.node .t{font-size:13.2px;font-weight:600;line-height:1.2;padding-right:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.node .d{font-size:11px;color:var(--muted);line-height:1.3;margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.node.on{opacity:1;box-shadow:0 0 0 2px var(--c),0 0 26px -2px var(--c);transform:scale(1.025);background:#14306a;z-index:3}
.node.seen{opacity:.85}
.badges{position:absolute;right:7px;top:6px;display:flex;gap:4px}
.bd{font:700 9.5px "IBM Plex Mono",monospace;color:#0a1838;border-radius:8px;padding:2px 6px;background:var(--b)}
.node.agent .d{-webkit-line-clamp:1}
.node.agent .badges{top:auto;right:auto;left:13px;bottom:6px}
.status{position:absolute;right:8px;bottom:6px;font:600 10px "IBM Plex Mono",monospace;color:var(--c);opacity:0;transition:opacity .3s}
.node.on .status,.node.seen .status{opacity:1}
.node.machine{border-width:2px}
.node.machine .t:after{content:" ⚡ machine write";color:var(--red);font-size:11px}
.pulse{position:absolute;inset:-2px;border-radius:12px;border:2px solid var(--c);opacity:0;pointer-events:none}
.node.on .pulse{animation:pulse 1.6s ease-out infinite}
@keyframes pulse{0%{opacity:.8;transform:scale(1)}100%{opacity:0;transform:scale(1.12)}}
#console{position:absolute;left:28px;top:766px;width:1000px;height:172px;background:#071331;border:1px solid #22407e;border-radius:12px;padding:10px 14px;overflow:hidden}
#console h4,#side h4{margin:0 0 6px;font-size:11px;letter-spacing:1.5px;color:var(--dim);font-weight:700}
#log{font-size:12.6px;line-height:1.55}
#log .ln{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#log .ts{color:var(--dim)}#log .who{font-weight:700}
#log .ln.old{opacity:.45}
.cursor{display:inline-block;width:7px;height:13px;background:var(--edge);vertical-align:-2px;animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
#side{position:absolute;left:1046px;top:766px;width:606px;height:176px;background:#071331;border:1px solid #22407e;border-radius:12px;padding:10px 14px}
#kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.kpi{background:#0f2350;border-radius:9px;padding:8px 10px}
.kpi b{display:block;font-size:26px;font-weight:700;line-height:1.1}
.kpi span{font-size:11px;color:var(--muted)}
#rules{margin-top:10px;font-size:11.5px;color:var(--muted);line-height:1.5}
#rules em{font-style:normal;color:var(--fg);font-weight:600}
#gate{position:absolute;width:356px;background:#0c1f4a;border:2px solid var(--app);border-radius:14px;padding:14px 16px;box-shadow:0 18px 60px #000a,0 0 30px -6px var(--app);opacity:0;transform:translateY(10px) scale(.96);transition:all .35s;z-index:10;pointer-events:none}
#gate.show{opacity:1;transform:none}
#gate .k{font:700 11px "IBM Plex Mono",monospace;letter-spacing:1.5px;color:var(--app)}
#gate .q{font-size:17px;font-weight:700;margin:6px 0 4px}
#gate .n{font-size:12px;color:var(--muted)}
#gate .opts{display:flex;gap:8px;margin-top:12px}
#gate .opt{flex:1;text-align:center;padding:7px 0;border-radius:8px;border:1px solid var(--line);font-size:13px;font-weight:600;transition:all .25s}
#gate .opt.pick{background:var(--app);color:#0a1838;border-color:var(--app);transform:scale(1.05)}
#gate .stamp{margin-top:10px;font:700 12px "IBM Plex Mono",monospace;color:var(--app);opacity:0;transition:opacity .3s}
#gate .stamp.show{opacity:1}
#foot{position:absolute;left:28px;bottom:6px;font-size:10.5px;color:var(--dim)}
#clock{font:700 13px "IBM Plex Mono",monospace;color:var(--edge);margin-left:8px}
"""

JS = r"""
const C=CFG, $=s=>document.querySelector(s), stage=$('#stage');
const COL={ot:'var(--ot)',edge:'var(--edge)',data:'var(--data)',agent0:'var(--ai)',loop:'var(--loop)',orch:'var(--ai)',agent:'var(--ai)',
 guard:'var(--pe)',llm:'var(--llm)',pe:'var(--pe)',ie:'var(--ie)',owner:'var(--app)',app:'var(--app)',wb:'var(--edge)',machine:'var(--red)'};
const HEX={ot:'#ffb454',edge:'#3ee0b8',data:'#4fc3ff',agent0:'#b48cff',loop:'#9fd0ff',orch:'#b48cff',agent:'#b48cff',guard:'#ff9f43',
 llm:'#f6c945',pe:'#ff9f43',ie:'#ff7ac6',owner:'#3ccf7f',app:'#3ccf7f',wb:'#3ee0b8',machine:'#ff6b6b'};
const TC={'1':'#4fc3ff','2':'#f6c945','3':'#3ccf7f'};
const N={}; C.nodes.forEach(n=>N[n.id]=n);
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
// header
$('#kicker').textContent=`${C.no} · ${C.pillar.toUpperCase()} · AGENTIC FLOW`;
$('#title').innerHTML=esc(C.name)+`<span id="clock"></span>`;
$('#one').textContent=C.one;
// zones
C.zones.forEach(([a,b,x,w,k])=>{const f=document.createElement('div');f.className='zoneframe';Object.assign(f.style,{left:(x-8)+'px',width:(w+16)+'px'});stage.appendChild(f);
 const z=document.createElement('div');z.className='zone';z.style.left=x+'px';z.style.color=HEX[k]||({ai:'#b48cff'}[k]);z.innerHTML=esc(a)+`<span>${esc(b)}</span>`;stage.appendChild(z)});
// nodes
C.nodes.forEach(n=>{const d=document.createElement('div');d.className='node '+n.kind;d.id='n_'+n.id;
 Object.assign(d.style,{left:n.x+'px',top:n.y+'px',width:n.w+'px',height:n.h+'px'});d.style.setProperty('--c',COL[n.kind]);
 let b='';if(n.tier)b+=`<span class="bd" style="--b:${TC[n.tier]}">T${n.tier} ${n.tl}</span>`;
 if(n.gate==='PE')b+=`<span class="bd" style="--b:#ff9f43">PE</span>`;if(n.gate==='IE')b+=`<span class="bd" style="--b:#ff7ac6">IE</span>`;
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
function whoColor(w){w=w.toLowerCase();if(w.includes('limits'))return'#ff9f43';if(w.includes('llm'))return'#f6c945';if(w.includes('ie expert'))return'#ff7ac6';
 if(w.includes('orchestrator')||w.includes('agent')||w.includes('copilot')||w.includes('solver'))return'#b48cff';if(w.includes('registry'))return'#9fd0ff';
 if(w.includes('edge')||w.includes('connector')||w.includes('sensor')||w.includes('intake')||w.includes('drop'))return'#3ee0b8';
 if(w.includes('hold bin'))return'#ff6b6b';if(w.includes('audit')||w.includes('export'))return'#4fc3ff';return'#3ccf7f'}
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
 if(playing)timer=setTimeout(next,st.dur/speed)}
function showGate(st){const g=$('#gate'),o=N.owner;g.style.left=(o.x-370)+'px';g.style.top=Math.max(140,o.y-20)+'px';
 const G=st.gate;g.innerHTML=`<div class="k">HUMAN GATE · ${esc(G.who.toUpperCase())}</div><div class="q">${esc(G.ask)}</div><div class="n">${esc(G.note)}</div>
 <div class="opts">${G.opts.map((x,j)=>`<div class="opt" data-j="${j}">${esc(x)}</div>`).join('')}</div><div class="stamp">✓ ${esc(past(G.opts[G.pick]))} by ${esc(G.who)} · ${esc(st.clock)} · logged</div>`;
 typeT.push(setTimeout(()=>g.classList.add('show'),300/speed));
 typeT.push(setTimeout(()=>{g.querySelector(`.opt[data-j="${G.pick}"]`).classList.add('pick');g.querySelector('.stamp').classList.add('show');
  addLog(st.clock,G.who,`Decision: ${past(G.opts[G.pick])} · ${G.ask}`,0)},2600/speed))}
function past(o){return o.endsWith('e')?o+'d':o+'ed'}
function next(){go(cur+1>=C.steps.length?0:cur+1)}
function prev(){go(Math.max(0,cur-1))}
$('#bPlay').onclick=()=>{playing=!playing;$('#bPlay').textContent=playing?'❚❚ Pause':'▶ Play';if(playing)timer=setTimeout(next,600);else clearTimeout(timer)};
$('#bNext').onclick=()=>next();$('#bPrev').onclick=()=>prev();
$('#bSpd').onclick=()=>{speed=speed===1?2:speed===2?0.5:1;$('#bSpd').textContent=speed+'×'};
document.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();$('#bPlay').click()}if(e.key==='ArrowRight')next();if(e.key==='ArrowLeft')prev()});
// rules panel
$('#rules').innerHTML=`<em>Write-back:</em> ${esc(C.writeback)}<br><em>Cadence:</em> ${esc(C.cadence)}`;
function fit(){const s=Math.min(innerWidth/C.W,innerHeight/C.H);stage.style.transform=`scale(${s})`}
addEventListener('resize',fit);fit();
const q=new URLSearchParams(location.search);
if(q.has('step')){playing=false;$('#bPlay').textContent='▶ Play';const n=+q.get('step');for(let j=0;j<n;j++)apply(j,true);cur=n;apply(n,false)}else{kpis();go(0)}
"""

PAGE = """<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{name} · Agentic flow · IRIS AIM</title><style>{css}</style></head><body><div id="wrap"><div id="stage">
<svg id="wires"><defs><filter id="glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs></svg>
<div id="hdr"><div id="kicker"></div><div id="title"></div><div id="one"></div>
<div id="ctl"><button id="bPrev">◀</button><button id="bPlay">❚❚ Pause</button><button id="bNext">▶</button><button id="bSpd">1×</button><a href="index.html"><button>All solutions</button></a></div>
<div id="dots"></div><div id="stepbox"><div id="stepno"></div><div id="steptitle"></div><div id="stepcap"></div></div></div>
<div id="console"><h4>AGENT LOG</h4><div id="log" class="mono"></div></div>
<div id="side"><h4>THIS RUN</h4><div id="kpis">
<div class="kpi"><b id="k1">0</b><span>sources read</span></div><div class="kpi"><b id="k2" style="color:#b48cff">0</b><span>agents run</span></div>
<div class="kpi"><b id="k3" style="color:#3ccf7f">0</b><span>human decisions</span></div><div class="kpi"><b id="k4" style="color:{mcol}">0</b><span>machine writes{mnote}</span></div></div>
<div id="rules"></div></div>
<div id="gate"></div>
<div id="foot">IRIS AIM · Example values from the AIM demo, not measured results · Stack is an IRIS recommendation · Space = pause, arrows = step</div>
</div></div><script>const CFG={cfg};{js}</script></body></html>"""

INDEX = """<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>IRIS AIM · Agentic flows</title><style>
body{{margin:0;background:#0a1838;color:#fff;font-family:"IBM Plex Sans","Segoe UI",system-ui,sans-serif}}
main{{max-width:1240px;margin:0 auto;padding:40px 28px}}
.k{{font:700 13px "IBM Plex Mono",monospace;letter-spacing:2px;color:#3ee0b8}}h1{{font-size:34px;margin:6px 0}}
p.s{{color:#b7c6e6;max-width:860px;line-height:1.5}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:18px;margin-top:26px}}
a.card{{display:block;background:#0f2350;border:1px solid #3f62a8;border-radius:14px;overflow:hidden;color:#fff;text-decoration:none;transition:transform .2s,border-color .2s}}
a.card:hover{{transform:translateY(-3px);border-color:#3ee0b8}}a.card img{{width:100%;display:block;border-bottom:1px solid #22407e}}
.c{{padding:12px 16px 16px}}.c b{{font-size:19px}}.c .p{{font:700 11px "IBM Plex Mono",monospace;letter-spacing:1.5px;color:#3ee0b8}}.c div{{color:#b7c6e6;font-size:13px;margin-top:4px;line-height:1.45}}
.legend{{display:flex;flex-wrap:wrap;gap:14px;margin-top:18px;font-size:12.5px;color:#b7c6e6}}.legend i{{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px}}
</style></head><body><main><div class="k">IRIS AIM · AGENTIC FLOWS</div><h1>How the AI agents work in each solution</h1>
<p class="s">Each animation plays one realistic run: factory data comes in read-only, agents analyse and propose inside limits signed by the process engineer, the IE expert checks the models and routines, and the decision owner approves before anything changes. Only Yield Intelligence writes to a machine (a reject signal to a hold bin).</p>
<div class="legend"><span><i style="background:#ffb454"></i>Factory sources</span><span><i style="background:#3ee0b8"></i>Connect / edge</span><span><i style="background:#4fc3ff"></i>Ingest + SSOT</span><span><i style="background:#b48cff"></i>AI agents</span><span><i style="background:#ff9f43"></i>Limits + PE</span><span><i style="background:#ff7ac6"></i>IE expert</span><span><i style="background:#f6c945"></i>LLM gateway</span><span><i style="background:#3ccf7f"></i>People + apps</span><span><i style="background:#ff6b6b"></i>Machine write</span></div>
<div class="grid">{cards}</div></main></body></html>"""

def main():
    os.makedirs(OUT, exist_ok=True)
    cards = []
    for s in D.SOL:
        cfg = build_config(s)
        fn = f"AIM_Agentic_{s['no']}_{s['name'].replace(' ', '_')}.html"
        page = PAGE.format(name=s["name"], css=CSS, js=JS, cfg=json.dumps(cfg, ensure_ascii=False),
                           mcol="#ff6b6b" if s["machine_write"] else "#3ee0b8",
                           mnote=" · hold bin" if s["machine_write"] else "")
        open(os.path.join(OUT, fn), "w", encoding="utf-8").write(page)
        cards.append(f'<a class="card" href="{fn}"><img src="preview/{s["id"]}.png" alt=""><div class="c"><span class="p">{s["no"]} · {s["pillar"].upper()}</span><br><b>{s["name"]}</b><div>{s["one"]}</div><div style="margin-top:8px;color:#3ee0b8">▶ Open animation · recording in recordings/{s["id"]}.mp4</div></div></a>')
        print(fn, len(cfg["steps"]), "steps")
    open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(INDEX.format(cards="".join(cards)))

if __name__ == "__main__":
    main()
