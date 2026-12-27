'use strict';
// Proof-dependency towers. Logic is DOM-free so Node tests can load this file
// in a vm. The view draws a studio-lit stack and plays DAG-truthful collapses.
const TOWER_FLAGSHIPS=[
 ['PhyslibQuantumMechanics.CHSH.bell_chsh','CHSH / Bell inequality'],
 ['PhyslibQuantumOptics.hom_visibility','Hong–Ou–Mandel visibility'],
 ['PhyslibColdAtoms.DiluteGas.dilute_gas_energy','Dilute gas energy'],
 ['PhyslibColdAtoms.HarmonicTrap.tendsto_condensedFraction','Condensed fraction'],
 ['PhysLibRelativity.SR.boost_mul_boost_ne_comm','Boosts do not commute'],
 ['PhyslibStatisticalMechanics.PhotonMode.minimum','Gibbs free-energy minimum'],
 ['PhyslibElectromagnetism.Interop.ChargedBox.cube','Charged box current'],
 ['PhyslibElectromagnetism.integral_laplacian_mul_coulombPotential','Coulomb Poisson equation']
];
const TOWER_LIB_COLORS=['#e0a21a','#2bb3c9','#e05a4f','#3d9a62','#c084d6','#4d86e0','#8b97a8'];
const TOWER_MAX=42,TOWER_MIN=15;

function towerCone(graph,bossId){
 const seen=new Set([bossId]),todo=[bossId];
 while(todo.length){
  const n=graph[todo.pop()];
  if(!n)continue;
  for(const d of n.out){
   const id=d.i??d;
   if(!seen.has(id)){seen.add(id);todo.push(id)}
  }
 }
 return seen
}
function towerDepends(graph,userId,usedId){
 if(userId===usedId)return true;
 const seen=new Set(),todo=[userId];
 while(todo.length){
  const n=graph[todo.pop()];
  if(!n)continue;
  for(const d of n.out){
   const id=d.i??d;
   if(id===usedId)return true;
   if(!seen.has(id)){seen.add(id);todo.push(id)}
  }
 }
 return false
}
function towerUsersIn(graph,id,cone){
 const seen=new Set(),todo=[id];
 while(todo.length){
  const n=graph[todo.pop()];
  if(!n)continue;
  for(const u of n.inc){
   const uid=u.i??u;
   if(cone.has(uid)&&uid!==id&&!seen.has(uid)){seen.add(uid);todo.push(uid)}
  }
 }
 return seen
}
function towerScore(graph,n,cone,bossId){
 if(n.i===bossId)return 1e9;
 const users=towerUsersIn(graph,n.i,cone).size;
 let s=users*4+Math.min(18,n.inc.length);
 if(n.kind==='theorem')s+=70;
 else if(n.kind==='def'||n.kind==='abbrev')s+=16;
 else if(n.kind==='structure'||n.kind==='class')s+=10;
 else if(['instance','constructor','projection','inductive'].includes(n.kind))s-=28;
 if(n.catalogue)s+=22;
 if(n.summary)s+=14;
 if(!n.ext)s+=12;
 if(n.depth===0)s+=6;
 return s
}
function towerGuestIds(graph,bossId,cone=towerCone(graph,bossId)){
 const boss=graph[bossId];
 if(!boss)return [];
 const seen=new Set(),out=[];
 const add=id=>{
  if(id==null||id===bossId||cone.has(id)||seen.has(id)||!graph[id])return;
  seen.add(id);out.push(id)
 };
 for(const u of boss.inc||[])add(u.i??u);
 const neighbors=[];
 for(const n of graph){
  if(!n||n.i===bossId||cone.has(n.i))continue;
  if(boss.module&&n.module===boss.module)neighbors.push(n)
 }
 neighbors.sort((a,b)=>(b.kind==='theorem')-(a.kind==='theorem')||(b.inc?.length||0)-(a.inc?.length||0)||a.i-b.i);
 for(const n of neighbors)add(n.i);
 return out
}
function towerIsGuest(graph,bossId,id){
 return id!==bossId&&!towerDepends(graph,bossId,id)
}
function towerSample(graph,bossId,limit=TOWER_MAX){
 const cone=towerCone(graph,bossId);
 const guests=towerGuestIds(graph,bossId,cone);
 const guestTake=Math.min(6,guests.length);
 let coneLimit=limit;
 if(limit===TOWER_MAX&&cone.size>TOWER_MAX)coneLimit=Math.max(TOWER_MIN,30-guestTake);
 else if(limit===TOWER_MAX)coneLimit=Math.max(cone.size,Math.min(limit,42-guestTake));
 const ids=[...cone];
 const keep=new Set([bossId]);
 if(ids.length<=coneLimit)for(const id of ids)keep.add(id);
 else{
  const ranked=ids.map(i=>graph[i]).filter(Boolean).sort((a,b)=>towerScore(graph,b,cone,bossId)-towerScore(graph,a,cone,bossId)||a.i-b.i);
  const take=n=>{if(keep.size<coneLimit)keep.add(n.i)};
  for(const n of ranked)if(n.kind==='theorem'&&!n.ext)take(n);
  for(const n of ranked)if(n.depth===0||n.out.length===0)take(n);
  for(const n of ranked)take(n);
  if(keep.size<Math.min(TOWER_MIN,cone.size)){
   for(const n of ranked){keep.add(n.i);if(keep.size>=Math.min(TOWER_MIN,cone.size))break}
  }
 }
 const guestCap=Math.min(42,keep.size+guestTake);
 for(const id of guests){
  if(keep.size>=guestCap)break;
  keep.add(id)
 }
 return [...keep].sort((a,b)=>a-b)
}
function towerSampledDepth(graph,ids){
 const keep=new Set(ids),memo=new Map();
 const depth=id=>{
  if(memo.has(id))return memo.get(id);
  memo.set(id,0);
  let m=0;
  for(const other of keep){
   if(other!==id&&towerDepends(graph,id,other))m=Math.max(m,depth(other)+1)
  }
  memo.set(id,m);return m
 };
 const out=new Map();
 for(const id of ids)out.set(id,depth(id));
 return out
}
function towerCollapse(graph,remaining,pulledId){
 const fallen=[];
 for(const id of remaining){
  if(id===pulledId||towerDepends(graph,id,pulledId))fallen.push(id)
 }
 return fallen
}
function towerSafe(graph,remaining,pulledId,bossId){
 if(pulledId===bossId)return false;
 return !towerDepends(graph,bossId,pulledId)
}
function towerMaxDamage(graph,remaining,bossId){
 let best=null,score=-1;
 for(const id of remaining){
  if(id===bossId||!towerDepends(graph,bossId,id))continue;
  const n=towerCollapse(graph,remaining,id).length;
  if(n>score||n===score&&id<best){best=id;score=n}
 }
 return {id:best,drops:best==null?0:score}
}
function towerImpactText(fallen,graph,bossId){
 const names=fallen.map(id=>graph[id]).filter(Boolean);
 const boss=names.find(n=>n.i===bossId);
 const count=fallen.length;
 if(boss&&count===1)return 'The boss theorem fell';
 if(boss)return 'Broke '+count+' theorems — including '+(boss.name.split('.').pop())+'!';
 if(count===1)return 'Pulled 1 block';
 return 'Drops '+count+' blocks'
}

const towerView={
 canvas:null,ctx:null,hud:null,ready:false,boss:-1,mode:'sandbox',
 remaining:[],fallen:[],history:[],blocks:[],cursor:0,hover:-1,focus:-1,
 yaw:.62,pitch:.42,zoom:1,drag:null,anim:null,raf:0,impact:'',impactUntil:0,
 pulledSafe:0,guess:null,revealed:false,chain:new Set(),popup:null
};
function isTower(){return typeof state!=='undefined'&&state.layout==='tower'}
function towerMotionOff(){
 if(typeof motion!=='undefined'&&motion.media?.matches)return true;
 const field=typeof el==='function'?el('motion'):null;
 return field?.value==='off'
}
function towerMotionScale(){
 const field=typeof el==='function'?el('motion'):null;
 return field?.value==='slow'?1.7:1
}
function towerRootName(){
 if(typeof state==='undefined')return '';
 return state.towerRoot||''
}
function towerSetRoot(name,push=false){
 towerStop();
 state.towerRoot=name||'';
 towerView.boss=name&&idx.has(name)?idx.get(name):-1;
 towerView.history=[];towerView.pulledSafe=0;towerView.guess=null;towerView.revealed=false;
 towerView.impact='';towerView.fallen=[];
 if(towerView.boss>=0)towerRebuild();
 else{towerView.remaining=[];towerView.blocks=[]}
 towerView.cursor=0;towerView.hover=-1;towerView.focus=-1;towerView.chain=new Set();
 if(typeof closeInspector==='function'&&state.sel>=0&&state.sel!==towerView.boss)closeInspector(false);
 if(isTower()){towerPaintChrome();towerView.resize();if(push)updateURL(true)}
}
function towerRebuild(){
 const graph=nodes,boss=towerView.boss;
 if(boss<0)return;
 const ids=towerSample(graph,boss);
 towerView.remaining=ids.slice();
 towerView.fallen=[];
 towerLayout();
}
function towerPlace(blocks,graph,id,boss,x,y,w,h,depth,layer){
 blocks.push({
  id,n:graph[id],boss:id===boss,layer,
  x,y:y+h/2,z:0,w,h,d:depth,
  ox:x,oy:y+h/2,oz:0,
  rx:0,ry:0,rz:0,
  vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,
  state:'stack',pull:0,alpha:1
 })
}
function towerLayout(){
 const graph=nodes,ids=towerView.remaining,boss=towerView.boss;
 const support=ids.filter(id=>id===boss||towerDepends(graph,boss,id));
 const guests=ids.filter(id=>!support.includes(id));
 const depths=towerSampledDepth(graph,support);
 const layers=new Map();
 for(const id of support){
  const d=depths.get(id)||0;
  if(!layers.has(d))layers.set(d,[]);
  layers.get(d).push(id)
 }
 const maxD=Math.max(0,...depths.values());
 const blocks=[];
 let y=0;
 for(let d=0;d<=maxD;d++){
  const row=(layers.get(d)||[]).slice().sort((a,b)=>short(graph[a]).localeCompare(short(graph[b])));
  const chunks=[],per=support.length>24?2:3;
  for(let i=0;i<row.length;i+=per)chunks.push(row.slice(i,i+per));
  chunks.forEach(chunk=>{
   const span=chunk.length;
   chunk.forEach((id,k)=>{
    const bossBlock=id===boss;
    const w=bossBlock?3.15:span===1?2.55:span===2?1.48:1.12;
    const h=bossBlock?.56:.44;
    const depth=bossBlock?1.18:.92;
    const x=(k-(span-1)/2)*(w+.06);
    towerPlace(blocks,graph,id,boss,x,y,w,h,depth,d)
   });
   y+=(chunk.some(id=>id===boss)?.56:.44)+.05
  })
 }
 guests.slice().sort((a,b)=>short(graph[a]).localeCompare(short(graph[b]))).forEach((id,k)=>{
  const col=k%2,row=Math.floor(k/2);
  towerPlace(blocks,graph,id,boss,2.55+col*1.28,row*.5,1.18,.42,.86,-1)
 });
 towerView.blocks=blocks;
 towerView.top=Math.max(y,Math.ceil(guests.length/2)*.5);
}
function towerBlock(id){return towerView.blocks.find(b=>b.id===id)}
function towerLive(){return towerView.blocks.filter(b=>b.state!=='gone')}
function towerChain(id){
 const set=new Set([id]);
 const walk=(start,rel)=>{
  const todo=[start];
  while(todo.length){
   const n=nodes[todo.pop()];
   for(const v of n[rel])if(towerView.remaining.includes(v.i)&&!set.has(v.i)){set.add(v.i);todo.push(v.i)}
  }
 };
 if(id>=0){walk(id,'out');walk(id,'inc')}
 return set
}

function towerEnsure(){
 if(towerView.ready||typeof document==='undefined')return;
 const canvas=el('towercanvas');
 if(!canvas)return;
 towerView.canvas=canvas;towerView.ctx=canvas.getContext('2d');towerView.hud=el('towerhud');
 canvas.tabIndex=0;
 canvas.addEventListener('pointerdown',towerPointerDown);
 canvas.addEventListener('pointermove',towerPointerMove);
 canvas.addEventListener('pointerup',towerPointerUp);
 canvas.addEventListener('pointerleave',()=>{if(!towerView.drag){towerView.hover=-1;towerPaint()}});
 canvas.addEventListener('wheel',e=>{
  if(!isTower())return;
  e.preventDefault();
  towerView.zoom=Math.max(.55,Math.min(2.1,towerView.zoom*Math.exp(-e.deltaY*.0015)));
  towerPaint()
 },{passive:false});
 canvas.addEventListener('keydown',towerKey);
 towerView.ready=true
}
function towerShow(){
 towerEnsure();
 const board=el('board'),stage=el('stage');
 board.classList.add('tower-mode');
 stage.style.height='';stage.classList.remove('depth-grid');
 el('graph').hidden=true;el('overlay').hidden=true;el('labels').hidden=true;el('tip').hidden=true;
 el('axis').hidden=true;el('jump').hidden=true;
 el('towercanvas').hidden=false;el('towerhud').hidden=false;el('towerpick').hidden=false;
 el('expand').hidden=false;
 el('less').disabled=false;el('more').disabled=false;
 el('zoom').title='Reset tower view (F)';
 const root=new URLSearchParams(location.hash.split('?')[1]||'').get('root');
 if(root&&idx.has(root)&&state.towerRoot!==root)towerSetRoot(root);
 else if(!state.towerRoot&&state.sel>=0)towerSetRoot(nodes[state.sel].name);
 else if(state.towerRoot&&towerView.boss<0)towerSetRoot(state.towerRoot);
 towerPaintChrome();
 towerView.resize()
}
function towerHide(){
 if(typeof document==='undefined')return;
 el('board')?.classList.remove('tower-mode');
 if(el('towercanvas'))el('towercanvas').hidden=true;
 if(el('towerhud'))el('towerhud').hidden=true;
 if(el('towerpick'))el('towerpick').hidden=true;
 if(el('graph'))el('graph').hidden=false;
 if(el('overlay'))el('overlay').hidden=false;
 if(el('labels'))el('labels').hidden=false;
 towerStop()
}
function towerPaintChrome(){
 if(!isTower())return;
 const boss=nodes[towerView.boss];
 const remaining=towerView.remaining.length,cone=boss?towerCone(nodes,boss.i).size:0;
 el('heading').innerHTML=boss
  ?`<span class="stats" aria-live="polite"><b>${esc(short(boss))}</b> · <b>${fmt(remaining)}</b> blocks standing · cone ${fmt(cone)}</span>`
  :`<span class="stats">Pick a boss theorem to raise a tower</span>`;
 el('key').innerHTML='<span class="towerkey">Whatever a proof uses sits underneath it. Pull a block to drop exactly the results that depend on it.</span>';
 el('loading').hidden=true;
 const hud=el('towerhud'),pick=el('towerpick');
  const flags=TOWER_FLAGSHIPS.filter(([name])=>idx.has(name)).map(([name,title])=>{
  const n=nodes[idx.get(name)];
  return `<button type="button" class="towerflag${state.towerRoot===name?' on':''}" data-tower-root="${esc(name)}" title="${esc(name)}">${dot(n.lib)}<span><b>${esc(title)}</b><small>${esc(short(n))}</small></span></button>`
 }).join('');
 const modes=[['sandbox','Sandbox'],['jenga','Keep the boss'],['max','One-pull max']].map(([k,label])=>
  `<button type="button" class="towermode" data-tower-mode="${k}" aria-pressed="${towerView.mode===k}">${label}</button>`).join('');
 const focus=nodes[towerView.focus]||nodes[towerView.hover];
 pick.innerHTML=`<div class="towerbar">
  <div class="towermodes" role="group" aria-label="Tower mode">${modes}</div>
  <div class="toweracts">
   <button type="button" data-tower-act="pull" ${towerView.focus<0&&towerView.hover<0?'disabled':''}>Pull block</button>
   <button type="button" data-tower-act="undo" ${towerView.history.length?'':'disabled'}>Undo</button>
   <button type="button" data-tower-act="reset" ${boss?'':'disabled'}>Reset</button>
   ${towerView.mode==='max'?`<button type="button" data-tower-act="reveal">Reveal</button>`:''}
  </div>
 </div>
 <div class="towerflags">${flags}</div>`;
 hud.innerHTML=`<aside class="towerlegend" aria-label="Library colours">${repos.slice(0,6).map((r,i)=>`<span><i style="background:${TOWER_LIB_COLORS[i]}"></i>${esc(r.name)}</span>`).join('')}<span><i class="boss"></i>Boss theorem</span><span><i class="guest"></i>Nearby, does not support the boss</span></aside>
 <div class="towerstatus" role="status">${towerStatus()}</div>
 ${focus?`<div class="towerpop"><div class="overline">${esc(repos[focus.lib].name)} · ${kindLabel(focus.kind)}</div><b>${esc(short(focus))}</b>${focus.summary?`<p>${esc(focus.summary)}</p>`:''}<small>${fmt(focus.out.length)} used · ${fmt(focus.inc.length)} users</small></div>`:''}
 <div class="towerimpact" ${towerView.impact?'':'hidden'}><b>${esc(towerView.impact)}</b></div>
 <p class="towerhelp">Drag to orbit · click to inspect · drag a block out or press P to pull · arrows move · U undo · R reset</p>`;
 pick.querySelectorAll('[data-tower-root]').forEach(b=>b.onclick=()=>towerSetRoot(b.dataset.towerRoot,true));
 pick.querySelectorAll('[data-tower-mode]').forEach(b=>b.onclick=()=>{towerView.mode=b.dataset.towerMode;towerView.guess=null;towerView.revealed=false;towerView.pulledSafe=0;towerPaintChrome();towerPaint()});
 pick.querySelectorAll('[data-tower-act]').forEach(b=>b.onclick=()=>towerAct(b.dataset.towerAct));
 el('zoom').textContent=Math.round(towerView.zoom*100)+'%'
}
function towerStatus(){
 if(towerView.boss<0)return 'Search for any result, or choose a flagship theorem.';
 if(towerView.mode==='sandbox')return 'Sandbox: pull any supporting block. Undo and Reset restore the stack.';
 if(towerView.mode==='jenga'){
  const bossGone=!towerView.remaining.includes(towerView.boss);
  if(bossGone)return 'The boss fell. Reset to try again.';
  const safe=towerView.remaining.filter(id=>towerSafe(nodes,towerView.remaining,id,towerView.boss));
  if(!safe.length)return 'Keep the boss: '+towerView.pulledSafe+' safe pull'+(towerView.pulledSafe===1?'':'s')+'. No safe pulls remain.';
  return 'Keep the boss: '+towerView.pulledSafe+' safe pull'+(towerView.pulledSafe===1?'':'s')+'. Nearby grey blocks do not support the boss. A pull that the boss depends on ends the run.'
 }
 if(towerView.revealed){
  const best=towerMaxDamage(nodes,towerSample(nodes,towerView.boss),towerView.boss);
  if(best.id==null)return 'This tower has no supporting lemma to rank.';
  return 'Most load-bearing: '+short(nodes[best.id])+' drops '+best.drops+' blocks.'
 }
 if(towerView.guess!=null)return 'Your pull dropped '+towerView.guess+' block'+(towerView.guess===1?'':'s')+'. Reveal the strongest lemma, or Reset.';
 return 'One-pull max: choose the single lemma that drops the most results, then pull it.'
}
function towerAct(act){
 if(act==='pull')towerPull(towerView.focus>=0?towerView.focus:towerView.hover);
 else if(act==='undo')towerUndo();
 else if(act==='reset')towerReset();
 else if(act==='reveal'){towerView.revealed=true;towerPaintChrome();towerPaint()}
}
function towerReset(){
 if(towerView.boss<0)return;
 towerStop();towerRebuild();towerView.history=[];towerView.pulledSafe=0;towerView.guess=null;towerView.revealed=false;towerView.impact='';
 towerPaintChrome();towerPaint()
}
function towerUndo(){
 const prev=towerView.history.pop();
 if(!prev)return;
 towerStop();
 towerView.remaining=prev.remaining;towerView.fallen=prev.fallen;towerView.pulledSafe=prev.pulledSafe;towerView.guess=prev.guess;
 towerView.focus=towerView.remaining.includes(towerView.boss)?towerView.boss:towerView.remaining[0]??-1;
 towerLayout();towerPaintChrome();towerPaint()
}
function towerPull(id){
 if(id<0||towerView.anim||!towerView.remaining.includes(id))return;
 if(towerView.mode==='max'&&towerView.guess!=null)return;
 const fallen=towerCollapse(nodes,towerView.remaining,id);
 towerView.history.push({remaining:towerView.remaining.slice(),fallen:towerView.fallen.slice(),pulledSafe:towerView.pulledSafe,guess:towerView.guess});
 const bossHit=fallen.includes(towerView.boss);
 if(towerView.mode==='jenga'&&!bossHit&&id!==towerView.boss)towerView.pulledSafe++;
 if(towerView.mode==='max')towerView.guess=fallen.length;
 towerView.impact=towerImpactText(fallen,nodes,towerView.boss);
 towerView.impactUntil=performance.now()+2800;
 towerPaintChrome();
 const block=towerBlock(id);
 if(towerMotionOff()||!block){
  towerFinishPull(fallen);return
 }
 const scale=towerMotionScale();
 block.state='pull';
 towerView.anim={kind:'pull',id,fallen,t:0,dur:320*scale,phase:'out'};
 towerLoop()
}
function towerFinishPull(fallen){
 const gone=new Set(fallen);
 towerView.fallen=towerView.fallen.concat(fallen);
 towerView.remaining=towerView.remaining.filter(id=>!gone.has(id));
 if(towerView.focus>=0&&gone.has(towerView.focus))towerView.focus=towerView.remaining[0]??-1;
 if(state.sel>=0&&gone.has(state.sel))closeInspector(false);
 towerLayout();
 towerView.anim=null;
 towerPaintChrome();towerPaint()
}
function towerStop(){
 if(towerView.raf)cancelAnimationFrame(towerView.raf);
 towerView.raf=0;towerView.anim=null
}
function towerLoop(){
 if(towerView.raf)return;
 let last=performance.now();
 const tick=now=>{
  const dt=Math.min(32,now-last)/1000;last=now;
  const busy=towerStep(dt,now);
  towerPaint();
  if(busy||now<towerView.impactUntil)towerView.raf=requestAnimationFrame(tick);
  else{towerView.raf=0;if(towerView.impact&&now>=towerView.impactUntil){towerView.impact='';towerPaintChrome()}}
 };
 towerView.raf=requestAnimationFrame(tick)
}
function towerStep(dt,now){
 const anim=towerView.anim;
 if(!anim)return false;
 anim.t+=dt*1000;
 if(anim.phase==='out'){
  const block=towerBlock(anim.id);
  const u=Math.min(1,anim.t/anim.dur);
  if(block){block.pull=u*1.35;block.x=block.ox+block.pull}
  if(u>=1){
   anim.phase='fall';anim.t=0;anim.dur=980*towerMotionScale();
   const fallen=new Set(anim.fallen);
   for(const b of towerView.blocks){
    if(!fallen.has(b.id))continue;
    b.state='fall';
    b.vx=(b.id===anim.id?1.8:.15*Math.sin(b.id))+ (Math.random()-.5)*.4;
    b.vy=.2+Math.random()*.3;
    b.vz=(Math.random()-.5)*.8;
    b.wx=(Math.random()-.5)*4;b.wy=(Math.random()-.5)*3;b.wz=(Math.random()-.5)*4
   }
  }
  return true
 }
 if(anim.phase==='fall'){
  let moving=false;
  for(const b of towerView.blocks){
   if(b.state!=='fall')continue;
   b.vy-=18*dt;
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
   b.rx+=b.wx*dt;b.ry+=b.wy*dt;b.rz+=b.wz*dt;
   if(b.y<b.h/2){
    b.y=b.h/2;b.vy*=-.28;b.vx*=.72;b.vz*=.72;b.wx*=.6;b.wy*=.6;b.wz*=.6;
    if(Math.abs(b.vy)<.35)b.vy=0
   }
   if(b.y>b.h/2+.02||Math.abs(b.vy)>.05||Math.abs(b.vx)>.05)moving=true
  }
  if(anim.t>anim.dur&&!moving||anim.t>anim.dur*1.8){
   towerFinishPull(anim.fallen);return false
  }
  return true
 }
 return false
}

towerView.resize=function(){
 towerEnsure();
 const stage=el('stage'),canvas=towerView.canvas;if(!stage||!canvas||canvas.hidden)return;
 stage.style.height='';
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 const scale=Math.min(2,window.devicePixelRatio||1);
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
 canvas.style.width=w+'px';canvas.style.height=h+'px';
 towerView.ctx.setTransform(scale,0,0,scale,0,0);
 towerView.w=w;towerView.h=h;towerPaint()
};
towerView.zoomBy=function(f){towerView.zoom=Math.max(.55,Math.min(2.1,towerView.zoom*f));towerPaintChrome();towerPaint()};
towerView.fit=function(){towerView.yaw=.62;towerView.pitch=.42;towerView.zoom=1;towerPaintChrome();towerPaint()};

function towerProject(x,y,z){
 const cy=Math.cos(towerView.yaw),sy=Math.sin(towerView.yaw);
 const cp=Math.cos(towerView.pitch),sp=Math.sin(towerView.pitch);
 const x1=x*cy-z*sy,z1=x*sy+z*cy;
 const y1=y*cp-z1*sp,z2=y*sp+z1*cp;
 const dist=11.5,f=dist/(dist+z2);
 const span=Math.max(3.2,(towerView.top||2)+.9);
 const scale=Math.min(towerView.w*.4,towerView.h*.56)/span*towerView.zoom*1.38;
 return {x:towerView.w*.5+x1*f*scale,y:towerView.h*.86-y1*f*scale,z:z2,f}
}
function towerCorners(b){
 const hw=b.w/2,hh=b.h/2,hd=b.d/2;
 const local=[[-hw,-hh,-hd],[hw,-hh,-hd],[hw,-hh,hd],[-hw,-hh,hd],[-hw,hh,-hd],[hw,hh,-hd],[hw,hh,hd],[-hw,hh,hd]];
 return local.map(([x,y,z])=>{
  let X=x,Y=y,Z=z;
  if(b.rx||b.ry||b.rz){
   let c=Math.cos(b.ry),s=Math.sin(b.ry);let x2=X*c+Z*s,z2=-X*s+Z*c;X=x2;Z=z2;
   c=Math.cos(b.rx);s=Math.sin(b.rx);let y2=Y*c-Z*s;Z=Y*s+Z*c;Y=y2;
   c=Math.cos(b.rz);s=Math.sin(b.rz);x2=X*c-Y*s;Y=X*s+Y*c;X=x2
  }
  return towerProject(b.x+X,b.y+Y,b.z+Z)
 })
}
function towerShade(hex,k){
 const n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;
 const m=v=>Math.max(0,Math.min(255,Math.round(v*k)));
 return 'rgb('+m(r)+','+m(g)+','+m(b)+')'
}
function towerFace(c,pts,fill,stroke){
 c.beginPath();c.moveTo(pts[0].x,pts[0].y);
 for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);
 c.closePath();c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}
}
function towerPaint(){
 const c=towerView.ctx;if(!c||!towerView.w)return;
 const w=towerView.w,h=towerView.h;
 const g=c.createLinearGradient(0,0,0,h);
 g.addColorStop(0,'#0b1c28');g.addColorStop(.55,'#102433');g.addColorStop(1,'#071018');
 c.fillStyle=g;c.fillRect(0,0,w,h);
 towerFloor(c);
 const live=towerLive().slice().sort((a,b)=>towerProject(a.x,a.y,a.z).z-towerProject(b.x,b.y,b.z).z);
 for(const b of live)towerDrawBlock(c,b,true);
 for(const b of live)towerDrawBlock(c,b,false);
 if(towerView.boss<0){
  c.fillStyle='rgba(236,242,248,.86)';c.font='600 22px Georgia, serif';c.textAlign='center';
  c.fillText('Raise a proof tower',w/2,h*.42);
  c.font='15px Georgia, serif';c.fillStyle='rgba(196,210,222,.9)';
  c.fillText('Choose a flagship theorem, or search for any result.',w/2,h*.42+28)
 }
}
function towerFloor(c){
 const y0=towerView.h*.78;
 const g=c.createLinearGradient(0,y0-40,0,towerView.h);
 g.addColorStop(0,'rgba(18,40,54,0)');g.addColorStop(.2,'#0c1a24');g.addColorStop(1,'#08141c');
 c.fillStyle=g;c.fillRect(0,y0-50,towerView.w,towerView.h-y0+50);
 c.save();c.globalAlpha=.18;c.strokeStyle='#7aa0b8';c.lineWidth=1;
 for(let i=-8;i<=8;i++){
  const a=towerProject(i*.7,0,-6),b=towerProject(i*.7,0,6);
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
  const d=towerProject(-6,0,i*.7),e=towerProject(6,0,i*.7);
  c.beginPath();c.moveTo(d.x,d.y);c.lineTo(e.x,e.y);c.stroke()
 }
 c.restore()
}
function towerDrawBlock(c,b,reflect){
 const corners=towerCorners(b);
 const faces=[
  {idx:[0,1,2,3],k:.42},
  {idx:[4,5,6,7],k:1.18},
  {idx:[0,1,5,4],k:.84},
  {idx:[3,2,6,7],k:.58},
  {idx:[0,3,7,4],k:.68},
  {idx:[1,2,6,5],k:.92}
 ];
  const guest=!b.boss&&towerView.boss>=0&&towerIsGuest(nodes,towerView.boss,b.id);
  const color=b.boss?'#f3efe4':guest?'#9aa7b5':TOWER_LIB_COLORS[b.n.lib]||'#8b97a8';
 const selected=b.id===towerView.focus||b.id===state.sel;
 const hover=b.id===towerView.hover;
 const chain=towerView.chain.has(b.id);
 c.save();
 if(reflect){
  c.globalAlpha=.16*b.alpha;
  c.translate(0,towerView.h*1.18);c.scale(1,-.28)
 }else c.globalAlpha=b.alpha;
 faces.sort((a,b2)=>{
  const za=a.idx.reduce((s,i)=>s+corners[i].z,0),zb=b2.idx.reduce((s,i)=>s+corners[i].z,0);
  return zb-za
 });
 for(const face of faces){
  const pts=face.idx.map(i=>corners[i]);
  let fill=towerShade(color,face.k);
  if(chain&&!reflect)fill=towerShade(color,Math.min(1.25,face.k+.18));
  towerFace(c,pts,fill,reflect?null:'rgba(8,12,16,.35)');
  if(!reflect&&face.idx[0]===4){
   c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=1.4;
   c.beginPath();c.moveTo(pts[0].x,pts[0].y);c.lineTo(pts[1].x,pts[1].y);c.stroke()
  }
 }
 if(!reflect){
  const front=towerFrontFace(corners);
  towerLabel(c,b,front);
  if(selected||hover){
   c.strokeStyle=selected?'#ffe08a':'#ffffff';c.lineWidth=selected?2.4:1.5;
   c.beginPath();c.moveTo(front[0].x,front[0].y);
   for(let i=1;i<front.length;i++)c.lineTo(front[i].x,front[i].y);
   c.closePath();c.stroke()
  }
  if(guest){
   c.strokeStyle='rgba(232,238,244,.7)';c.lineWidth=1.4;c.setLineDash([4,3]);
   c.beginPath();c.moveTo(front[0].x,front[0].y);
   for(let i=1;i<front.length;i++)c.lineTo(front[i].x,front[i].y);
   c.closePath();c.stroke();c.setLineDash([])
  }
  if(towerView.mode==='max'&&towerView.revealed){
   const best=towerMaxDamage(nodes,towerSample(nodes,towerView.boss),towerView.boss);
   if(best.id!=null&&b.id===best.id){
    c.strokeStyle='#ffd24a';c.lineWidth=3;c.stroke()
   }
  }
 }
 c.restore()
}
function towerFrontFace(corners){
 const faces=[[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]];
 let pick=faces[0],best=-1;
 for(const idx of faces){
  const pts=idx.map(i=>corners[i]);
  const area=Math.abs((pts[1].x-pts[0].x)*(pts[2].y-pts[0].y)-(pts[1].y-pts[0].y)*(pts[2].x-pts[0].x));
  if(area>best){best=area;pick=idx}
 }
 return pick.map(i=>corners[i])
}
function towerLabel(c,b,front){
 const cx=(front[0].x+front[1].x+front[2].x+front[3].x)/4;
 const cy=(front[0].y+front[1].y+front[2].y+front[3].y)/4;
 const width=Math.hypot(front[1].x-front[0].x,front[1].y-front[0].y);
 if(width<28)return;
 const name=short(b.n);
 const size=Math.max(11,Math.min(b.boss?20:16,width/Math.max(5,name.length)*1.05));
 c.save();
 c.beginPath();c.moveTo(front[0].x,front[0].y);
 for(let i=1;i<4;i++)c.lineTo(front[i].x,front[i].y);
 c.closePath();c.clip();
 c.font=(b.boss?'700 ':'700 ')+size+'px "Segoe UI", system-ui, sans-serif';
 c.textAlign='center';c.textBaseline='middle';
 const label=name.length>22?name.slice(0,10)+'…'+name.slice(-8):name;
 c.lineWidth=3;c.strokeStyle=b.boss?'rgba(255,255,255,.7)':'rgba(8,12,16,.55)';
 c.strokeText(label,cx,cy,width-8);
 c.fillStyle=b.boss?'#1a1408':'#f7fbff';
 c.fillText(label,cx,cy,width-8);
 c.restore()
}
function towerPick(px,py){
 let hit=-1,best=Infinity;
 for(const b of towerLive()){
  const p=towerProject(b.x,b.y,b.z);
  const corners=towerCorners(b);
  if(towerPointInBlock(px,py,corners)){
   if(p.z<best){best=p.z;hit=b.id}
  }
 }
 return hit
}
function towerPointInBlock(px,py,corners){
 const faces=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]];
 return faces.some(idx=>towerPointInPoly(px,py,idx.map(i=>corners[i])))
}
function towerPointInPoly(x,y,pts){
 let inside=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const xi=pts[i].x,yi=pts[i].y,xj=pts[j].x,yj=pts[j].y;
  if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi+1e-9)+xi))inside=!inside
 }
 return inside
}
function towerPointerDown(e){
 if(!isTower()||e.button!==0)return;
 towerView.canvas.setPointerCapture(e.pointerId);
 const p=towerView.point(e),id=towerPick(p.x,p.y);
 towerView.drag={id,x:p.x,y:p.y,ox:p.x,oy:p.y,moved:false,pulling:id>=0};
}
towerView.point=function(e){
 const r=towerView.canvas.getBoundingClientRect();
 return {x:e.clientX-r.left,y:e.clientY-r.top}
};
function towerPointerMove(e){
 if(!isTower())return;
 const p=towerView.point(e);
 if(towerView.drag){
  const d=towerView.drag;
  if(Math.hypot(p.x-d.ox,p.y-d.oy)>4)d.moved=true;
  if(d.pulling&&d.id>=0&&d.moved){
   const b=towerBlock(d.id);
   if(b&&b.state==='stack'){b.pull=Math.max(0,(p.x-d.ox)/80);b.x=b.ox+b.pull;towerPaint();return}
  }
  if(d.moved&&!d.pulling){
   towerView.yaw+=(p.x-d.x)*.008;towerView.pitch=Math.max(.12,Math.min(1.1,towerView.pitch+(p.y-d.y)*.006));
   d.x=p.x;d.y=p.y;towerPaint()
  }else if(d.moved&&d.pulling&&d.id<0){
   towerView.yaw+=(p.x-d.x)*.008;towerView.pitch=Math.max(.12,Math.min(1.1,towerView.pitch+(p.y-d.y)*.006));
   d.x=p.x;d.y=p.y;towerPaint()
  }
  return
 }
 const id=towerPick(p.x,p.y);
 if(id!==towerView.hover){
  towerView.hover=id;towerView.chain=id>=0?towerChain(id):new Set();
  towerView.canvas.style.cursor=id>=0?'pointer':'grab';
  towerPaintChrome();towerPaint()
 }
}
function towerPointerUp(e){
 const d=towerView.drag;towerView.drag=null;
 if(!d)return;
 const p=towerView.point(e);
 if(d.pulling&&d.id>=0){
  const b=towerBlock(d.id);
  if(b&&b.pull>.45){b.pull=0;b.x=b.ox;towerPull(d.id);return}
  if(b){b.pull=0;b.x=b.ox}
 }
 if(!d.moved){
  const id=d.id>=0?d.id:towerPick(p.x,p.y);
  if(id>=0){
   towerView.focus=id;towerView.cursor=Math.max(0,towerLive().findIndex(b=>b.id===id));
   towerView.chain=towerChain(id);inspect(id);towerPaintChrome();towerPaint()
  }else if(state.sel>=0)closeInspector()
 }else towerPaint()
}
function towerKey(e){
 if(!isTower())return;
 const live=towerLive();
 if(!live.length)return;
 if(e.key==='ArrowRight'||e.key==='ArrowDown'||e.key==='ArrowLeft'||e.key==='ArrowUp'){
  e.preventDefault();
  const dir=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
  towerView.cursor=(towerView.cursor+dir+live.length)%live.length;
  const b=live[towerView.cursor];
  towerView.focus=b.id;towerView.hover=b.id;towerView.chain=towerChain(b.id);
  towerPaintChrome();towerPaint();return
 }
 if(e.key==='Enter'&&towerView.focus>=0){e.preventDefault();inspect(towerView.focus);return}
 if(e.key==='p'||e.key==='P'||e.key===' '){
  e.preventDefault();towerPull(towerView.focus>=0?towerView.focus:live[towerView.cursor]?.id);return
 }
 if(e.key==='u'||e.key==='U'){e.preventDefault();towerUndo();return}
 if(e.key==='r'||e.key==='R'){e.preventDefault();towerReset()}
}
function towerLaunch(name,push=true){
 if(!idx.has(name))return;
 if(!isTower())showLayout('tower',-1,false);
 towerSetRoot(name,false);
 inspect(idx.get(name),false);
 if(push)updateURL(true)
}

if(typeof globalThis!=='undefined'){
 Object.assign(globalThis,{
  TOWER_FLAGSHIPS,towerCone,towerDepends,towerUsersIn,towerSample,towerSampledDepth,
  towerCollapse,towerSafe,towerMaxDamage,towerImpactText,towerGuestIds,towerIsGuest,isTower,towerView,towerShow,towerHide,
  towerSetRoot,towerLaunch,towerPull
 })
}
