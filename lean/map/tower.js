'use strict';
// Proof-dependency towers. Logic is DOM-free so Node tests can load this file
// in a vm. The view draws a light 2D stack and plays DAG-truthful collapses.
const TOWER_FLAGSHIPS=[
 ['PhyslibColdAtoms.DiluteGas.tendsto_trapGround','Gross–Pitaevskii energy'],
 ['PhyslibColdAtoms.HarmonicTrap.tendsto_condensedFraction','Condensed fraction'],
 ['PhyslibQuantumMechanics.ManyParticles.Fock.tendsto_g2_fermi','Fermion dip'],
 ['PhyslibQuantumOptics.chsh_bragg','Multi-pair CHSH'],
 ['PhysLibRelativity.GR.RayFate.absorbed_super','Light falls into the black hole'],
 ['PhyslibStatisticalMechanics.IsDiscrete.entropy_le','Maximum entropy'],
 ['PhyslibStatisticalMechanics.PhotonMode.minimum','Gibbs free-energy minimum'],
 ['PhyslibInterop.boosted_gap','Boosted mode spacing']
];
const TOWER_MAX=32,TOWER_MIN=24,TOWER_MIN_H=32,TOWER_GAP=4;
const TOWER_WOOD=['#d5e3f4','#e4d7f0','#d5eadc','#f3d7b8','#f3d5dc','#d2e8ea','#e6ddd0'];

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
function towerNodeDepth(n){
 if(!n)return 0;
 if(n.depth!=null)return n.depth;
 return n.depth=n.out.reduce((m,d)=>Math.max(m,towerNodeDepth(d)+1),0)
}
function towerScore(graph,n,cone,bossId,users){
 if(n.i===bossId)return 1e9;
 const used=users??towerUsersIn(graph,n.i,cone).size;
 let s=used*4+Math.min(18,n.inc.length);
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
function towerLongestChain(graph,bossId){
 const path=[bossId],seen=new Set([bossId]);
 let cur=bossId;
 while(true){
  const n=graph[cur];
  if(!n)break;
  let best=-1,bestD=-1;
  for(const d of n.out){
   const id=d.i??d;
   if(seen.has(id)||!graph[id])continue;
   const dep=towerNodeDepth(graph[id]);
   if(dep>bestD||(dep===bestD&&id<best)){bestD=dep;best=id}
  }
  if(best<0)break;
  path.push(best);seen.add(best);cur=best
 }
 return path
}
function towerDirectDeps(graph,bossId){
 const n=graph[bossId],cone=towerCone(graph,bossId);
 if(!n)return [];
 return n.out.map(d=>d.i??d).filter(id=>cone.has(id))
}
function towerPathCounts(graph,bossId,cone=towerCone(graph,bossId)){
 const down=new Map([...cone].map(id=>[id,0]));
 down.set(bossId,1);
 const order=[...cone].sort((a,b)=>towerNodeDepth(graph[b])-towerNodeDepth(graph[a])||a-b);
 for(const u of order){
  const n=graph[u];
  if(!n)continue;
  for(const d of n.out){
   const id=d.i??d;
   if(!cone.has(id))continue;
   down.set(id,Math.min(1e9,(down.get(id)||0)+(down.get(u)||0)))
  }
 }
 return down
}
function towerDiamondStats(graph,bossId){
 const cone=towerCone(graph,bossId);
 let edges=0,conv=0,branch=0;
 for(const id of cone){
  const n=graph[id];
  if(!n)continue;
  const outs=n.out.filter(d=>cone.has(d.i??d)).length;
  const ins=n.inc.filter(u=>cone.has(u.i??u)).length;
  edges+=outs;
  if(ins>=2)conv++;
  if(outs>=2)branch++
 }
 const paths=towerPathCounts(graph,bossId,cone);
 let multipath=0,keystones=0,maxPaths=0;
 for(const v of paths.values()){
  if(v>=2)multipath++;
  if(v>=3)keystones++;
  if(v>maxPaths)maxPaths=v
 }
 return {cone:cone.size,edges,cyclo:edges-cone.size+1,conv,branch,multipath,keystones,maxPaths,depth:towerNodeDepth(graph[bossId])}
}
function towerNontrivialDeps(graph,bossId){
 return towerDirectDeps(graph,bossId).filter(id=>towerCone(graph,id).size>2||graph[id]?.kind==='theorem')
}
function towerChainFrom(graph,start,avoid=new Set()){
 const path=[start],seen=new Set([start]);
 let cur=start;
 while(true){
  const n=graph[cur];
  if(!n)break;
  let best=-1,bestD=-1,fallback=-1,fallbackD=-1;
  for(const d of n.out){
   const id=d.i??d;
   if(seen.has(id)||!graph[id])continue;
   const dep=towerNodeDepth(graph[id]);
   if(dep>fallbackD||(dep===fallbackD&&id<fallback)){fallbackD=dep;fallback=id}
   if(avoid.has(id))continue;
   if(dep>bestD||(dep===bestD&&id<best)){bestD=dep;best=id}
  }
  const next=best>=0?best:fallback;
  if(next<0)break;
  path.push(next);seen.add(next);cur=next
 }
 return path
}
function towerAltChain(graph,bossId){
 const primary=new Set(towerLongestChain(graph,bossId));
 const branches=towerNontrivialDeps(graph,bossId).slice().sort((a,b)=>towerCone(graph,b).size-towerCone(graph,a).size||a-b);
 let best=[];
 for(const dep of branches){
  const chain=towerChainFrom(graph,dep,primary);
  if(chain.length>best.length)best=chain
 }
 return best
}
function towerKeystones(graph,bossId,limit=8){
 const cone=towerCone(graph,bossId);
 const paths=towerPathCounts(graph,bossId,cone);
 return [...cone].filter(id=>id!==bossId&&(paths.get(id)||0)>=2&&graph[id]&&graph[id].inc.filter(u=>cone.has(u.i??u)).length>=2)
  .sort((a,b)=>(paths.get(b)||0)-(paths.get(a)||0)||towerUsersIn(graph,b,cone).size-towerUsersIn(graph,a,cone).size||a-b)
  .slice(0,limit)
}
function towerPairIndex(name){
 if(typeof pairs==='undefined'||!pairs)return -1;
 return pairs.findIndex(p=>p.shared?.includes(name)||p.routes?.some(r=>r.uses?.includes(name)))
}
function towerSampleScore(graph,id,cone,paths,users){
 const n=graph[id];
 if(!n)return 0;
 let s=(users.get(id)||0)*6+Math.min(18,n.inc.length);
 if(n.kind==='theorem')s+=40;
 else if(n.kind==='def'||n.kind==='abbrev')s+=10;
 if((paths.get(id)||0)>=2)s+=28+(paths.get(id)||0);
 if(n.catalogue)s+=8;
 if(!n.out.length)s-=6;
 return s
}
function towerSampleReaches(graph,keep,user,used){
 if(user===used)return true;
 const todo=[user],seen=new Set([user]);
 while(todo.length){
  const n=graph[todo.pop()];
  if(!n)continue;
  for(const d of n.out){
   const id=d.i??d;
   if(!keep.has(id)||seen.has(id))continue;
   if(id===used)return true;
   seen.add(id);todo.push(id)
  }
 }
 return false
}
function towerPyramidTree(graph,bossId,allow,limit=TOWER_MAX){
 const cone=towerCone(graph,bossId);
 const pool=allow?new Set([...allow].filter(id=>id===bossId||cone.has(id))):cone;
 const paths=towerPathCounts(graph,bossId,cone);
 const users=new Map([...cone].map(id=>[id,towerUsersIn(graph,id,cone).size]));
 const coneOut=id=>(graph[id]?.out||[]).map(d=>d.i??d).filter(x=>cone.has(x)&&x!==bossId);
 const pickOut=id=>coneOut(id).filter(x=>pool.has(x));
 const score=id=>{
  const n=graph[id];
  if(!n)return 0;
  let s=coneOut(id).length*16+(users.get(id)||0)*2;
  if(n.kind==='theorem')s+=40;
  if((paths.get(id)||0)>=2)s+=20;
  if(!coneOut(id).length)s-=24;
  return s
 };
 const kids=new Map([[bossId,[]]]);
 const parent=new Map();
 const keep=[bossId];
 const queue=[bossId];
 const attach=(user,dep)=>{
  if(keep.length>=limit||parent.has(dep)||dep===bossId)return false;
  kids.get(user).push(dep);
  parent.set(dep,user);
  keep.push(dep);
  kids.set(dep,[]);
  queue.push(dep);
  return true
 };
 while(queue.length&&keep.length<limit){
  const user=queue.pop();
  const deps=pickOut(user).filter(id=>!parent.has(id)).sort((a,b)=>score(b)-score(a)||a-b);
  let taken=0;
  for(const dep of deps){
   if(taken>=2||keep.length>=limit)break;
   if(attach(user,dep))taken++
  }
 }
 let guard=0;
 while(keep.length<limit&&guard++<limit*4){
  let added=false;
  for(const user of keep.slice()){
   if(keep.length>=limit)break;
   const dep=pickOut(user).filter(id=>!parent.has(id)).sort((a,b)=>score(b)-score(a)||a-b)[0];
   if(dep!=null&&attach(user,dep))added=true
  }
  if(!added)break
 }
 return {keep,kids,parent}
}
function towerSample(graph,bossId,limit=TOWER_MAX){
 const cone=towerCone(graph,bossId);
 if(!graph[bossId])return [];
 const cap=cone.size<=limit?cone.size:limit;
 return towerPyramidTree(graph,bossId,null,Math.max(1,cap)).keep.slice().sort((a,b)=>a-b)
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
function towerImpactText(fallen,graph,bossId){
 const names=fallen.map(id=>graph[id]).filter(Boolean);
 const boss=names.find(n=>n.i===bossId);
 const count=fallen.length;
 if(boss&&count===1)return 'The boss theorem fell';
 if(boss)return 'Broke '+count+' theorems — including '+(boss.name.split('.').pop())+'!';
 if(count===1)return 'Pulled 1 block';
 return 'Drops '+count+' blocks'
}
function towerSampleLabel(shown,cone){
 if(!cone||shown>=cone)return '';
 return 'Showing '+shown+' of '+cone+' results'
}
function towerShort(n){
 if(!n)return '';
 if(typeof short==='function')return short(n);
 return String(n.name||'').split('.').pop()
}
function towerResolveRoot(name){
 if(!name)return '';
 if(typeof idx!=='undefined'&&idx.has(name))return name;
 if(typeof mapBookmark==='function'&&typeof idx!=='undefined'&&typeof nodes!=='undefined'){
  const mark=mapBookmark(name,idx,nodes);
  if(mark?.result!=null&&nodes[mark.result])return nodes[mark.result].name
 }
 return ''
}

const towerView={
 canvas:null,ctx:null,hud:null,ready:false,chrome:false,boss:-1,
 remaining:[],fallen:[],history:[],blocks:[],cursor:0,hover:-1,focus:-1,
 zoom:1,panX:0,panY:0,drag:null,anim:null,raf:0,impact:'',impactUntil:0,impactTimer:0,
 chain:new Set(),perRow:0,coneSize:0,sampleSize:0,missingRoot:'',top:0,w:0,h:0,
 supports:[],layoutW:0,userPan:false,userZoom:false,rows:0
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
function towerClearImpact(){
 towerView.impact='';towerView.impactUntil=0;
 if(towerView.impactTimer){clearTimeout(towerView.impactTimer);towerView.impactTimer=0}
}
function towerArmImpact(){
 if(towerView.impactTimer)clearTimeout(towerView.impactTimer);
 const wait=Math.max(0,towerView.impactUntil-(typeof performance!=='undefined'?performance.now():Date.now()));
 towerView.impactTimer=setTimeout(()=>{
  towerView.impactTimer=0;
  if(towerView.impact){towerView.impact='';towerPaintChrome();towerPaint()}
 },wait+20)
}
function towerSameRoot(name){
 return !!(name&&towerView.boss>=0&&typeof nodes!=='undefined'&&nodes[towerView.boss]?.name===name)
}
function towerSetRoot(name,push=false,force=false){
 const resolved=towerResolveRoot(name);
 if(!resolved){
  towerCommitAnim();
  if(typeof state!=='undefined')state.towerRoot='';
  towerView.boss=-1;towerView.remaining=[];towerView.blocks=[];towerView.history=[];
  towerView.fallen=[];towerClearImpact();towerView.missingRoot=name||towerView.missingRoot||'';
  towerView.cursor=0;towerView.hover=-1;towerView.focus=-1;towerView.chain=new Set();
  towerView.coneSize=0;towerView.sampleSize=0;towerView.perRow=0;
  if(isTower()){towerPaintChrome();towerView.resize();if(push&&typeof updateURL==='function')updateURL(true)}
  return
 }
 if(!force&&towerSameRoot(resolved)&&(towerView.remaining.length||towerView.fallen.length||towerView.history.length||towerView.blocks.length)){
  if(typeof state!=='undefined')state.towerRoot=resolved;
  towerView.missingRoot='';
  if(isTower()){towerPaintChrome();towerView.resize();if(push&&typeof updateURL==='function')updateURL(true)}
  return
 }
 towerCommitAnim();
 if(typeof state!=='undefined')state.towerRoot=resolved;
 towerView.boss=typeof idx!=='undefined'&&idx.has(resolved)?idx.get(resolved):-1;
 towerView.history=[];towerClearImpact();towerView.fallen=[];towerView.missingRoot='';
 if(towerView.boss>=0)towerRebuild();
 else{towerView.remaining=[];towerView.blocks=[]}
 towerView.hover=-1;towerView.focus=towerView.boss;towerView.chain=towerView.boss>=0?towerChain(towerView.boss):new Set();
 towerSyncCursor();
 if(typeof closeInspector==='function'&&typeof state!=='undefined'&&state.sel>=0&&state.sel!==towerView.boss)closeInspector(false);
 if(isTower()){towerPaintChrome();towerView.resize();if(push&&typeof updateURL==='function')updateURL(true)}
}
function towerRebuild(){
 const graph=nodes,boss=towerView.boss;
 if(boss<0)return;
 const ids=towerSample(graph,boss,towerSampleLimit());
 towerView.remaining=ids.slice();
 towerView.fallen=[];
 towerView.coneSize=towerCone(graph,boss).size;
 towerView.sampleSize=ids.length;
 towerView.perRow=towerPerRow(towerView.w);towerView.userPan=false;towerView.userZoom=false;towerView.matter=null;
 towerLayout();
}
function towerSampleLimit(){
 const w=typeof window!=='undefined'?window.innerWidth:1200;
 if(w<=520)return 12;
 if(w<=1080)return 24;
 return TOWER_MAX
}
function towerPerRow(width){
 const w=width||towerView.w||800;
 const minW=w<520?96:124;
 return Math.max(1,Math.floor((w-32+TOWER_GAP)/(minW+TOWER_GAP)))
}
function towerPlace(blocks,graph,id,boss,x,y,w,h){
 blocks.push({
  id,n:graph[id],boss:id===boss,
  x,y,w,h,ox:x,oy:y,
  rot:0,spin:0,vx:0,vy:0,
  state:'stack',pull:0,alpha:1
 })
}
function towerLabelWidth(graph,id,boss,mobile){
 const label=towerShort(graph[id]);
 const minW=mobile?84:88;
 let w=Math.max(minW,Math.min(mobile?132:156,Math.ceil(label.length*6.7)+18));
 if(id===boss)w=Math.max(w,mobile?120:140);
 return w
}
function towerContactCandidates(graph,keep,depths,supportsOf,user){
 const d=depths.get(user)||0;
 const hasse=(supportsOf.get(user)||[]).slice().sort((a,b)=>(depths.get(b)||0)-(depths.get(a)||0)||a-b);
 if(hasse.length)return hasse;
 return keep.filter(s=>s!==user&&towerDepends(graph,user,s)&&(depths.get(s)||0)<d)
  .sort((a,b)=>(depths.get(b)||0)-(depths.get(a)||0)||a-b)
}
function towerAssignContacts(graph,keep,depths,supportsOf){
 const contactSupports=new Map(keep.map(id=>[id,[]]));
 const contactUsers=new Map(keep.map(id=>[id,[]]));
 const claimed=new Map();
 const cand=u=>towerContactCandidates(graph,keep,depths,supportsOf,u);
 const users=keep.filter(id=>(depths.get(id)||0)>0)
  .sort((a,b)=>cand(a).length-cand(b).length||(depths.get(a)||0)-(depths.get(b)||0)||a-b);
 const claim=(u,s)=>{
  const d=depths.get(u)||0;
  if(claimed.has(s)&&claimed.get(s)!==d)return false;
  if(!contactSupports.get(u).includes(s))contactSupports.get(u).push(s);
  if(!contactUsers.get(s).includes(u))contactUsers.get(s).push(u);
  claimed.set(s,d);
  return true
 };
 for(const u of users){
  const d=depths.get(u)||0;
  const usable=cand(u).filter(s=>!claimed.has(s)||claimed.get(s)===d);
  for(const s of usable.slice(0,3))claim(u,s);
  if(!contactSupports.get(u).length){
   for(const s of cand(u)){
    const others=(contactUsers.get(s)||[]).slice();
    if(others.length&&!others.every(o=>(contactSupports.get(o)||[]).some(t=>t!==s)))continue;
    for(const o of others)contactSupports.set(o,contactSupports.get(o).filter(t=>t!==s));
    contactUsers.set(s,[]);
    claimed.delete(s);
    if(claim(u,s))break
   }
  }
  if(!contactSupports.get(u).length&&cand(u)[0]!=null)claim(u,cand(u)[0])||(contactSupports.get(u).push(cand(u)[0]),contactUsers.get(cand(u)[0]).push(u),claimed.set(cand(u)[0],d))
 }
 for(const u of users){
  if(contactSupports.get(u).length)continue;
  const d=depths.get(u)||0;
  const s=cand(u).find(x=>!claimed.has(x)||claimed.get(x)===d)??cand(u)[0];
  if(s==null)continue;
  contactSupports.get(u).push(s);
  if(!contactUsers.get(s).includes(u))contactUsers.get(s).push(u);
  claimed.set(s,d)
 }
 const primary=new Map();
 for(const u of users)primary.set(u,(contactSupports.get(u)||[])[0]);
 return {contactSupports,contactUsers,claimed,primary}
}
function towerGeomOverlap(a,b){
 return a.id!==b.id&&a.left<b.right-.4&&b.left<a.right-.4&&Math.abs(a.y-b.y)<(a.h+b.h)/2-.4
}
function towerGeomFlush(upper,lower){
 const overlap=upper.left<lower.right-.5&&lower.left<upper.right-.5;
 const seam=Math.abs((upper.y-upper.h/2)-(lower.y+lower.h/2))<.6;
 return overlap&&seam
}
function towerLayoutHealthy(graph,geom){
 const blocks=[...geom.values()];
 for(let i=0;i<blocks.length;i++)for(let j=i+1;j<blocks.length;j++)if(towerGeomOverlap(blocks[i],blocks[j]))return false;
 if(!blocks.length)return true;
 const ground=Math.min(...blocks.map(b=>b.y-b.h/2));
 for(const upper of blocks){
  let supported=Math.abs((upper.y-upper.h/2)-ground)<.6;
  for(const lower of blocks){
   if(upper.id===lower.id||!towerGeomFlush(upper,lower))continue;
   if(!towerDepends(graph,upper.id,lower.id))return false;
   supported=true
  }
  if(!supported)return false
 }
 return true
}
function towerHasseEdges(graph,ids){
 const keep=[...new Set(ids)];
 const edges=[];
 for(const user of keep){
  for(const used of keep){
   if(user===used||!towerDepends(graph,user,used))continue;
   let reduced=true;
   for(const mid of keep){
    if(mid===user||mid===used)continue;
    if(towerDepends(graph,user,mid)&&towerDepends(graph,mid,used)){reduced=false;break}
   }
   if(reduced)edges.push({user,used})
  }
 }
 return edges
}
function towerSupportMaps(edges){
 const supportsOf=new Map(),usersOf=new Map();
 for(const e of edges){
  if(!supportsOf.has(e.user))supportsOf.set(e.user,[]);
  if(!usersOf.has(e.used))usersOf.set(e.used,[]);
  supportsOf.get(e.user).push(e.used);
  usersOf.get(e.used).push(e.user)
 }
 return {supportsOf,usersOf}
}
function towerBarycenter(id,neighbors,x,fallback=0){
 const list=(neighbors.get(id)||[]).filter(n=>x.has(n));
 if(!list.length)return x.has(id)?x.get(id):fallback;
 return list.reduce((s,n)=>s+x.get(n),0)/list.length
}
function towerResolveLayer(row,desired,size,gapX,branchGap){
 const xs=[];
 let cursor=-Infinity;
 for(let i=0;i<row.length;i++){
  const w=size.get(row[i]).w;
  let cx=desired[i];
  const extra=i&&branchGap.has(row[i]+':'+row[i-1])?branchGap.get(row[i]+':'+row[i-1]):0;
  const minCx=cursor+(i?gapX+extra:0)+w/2;
  if(cx<minCx)cx=minCx;
  xs.push(cx);
  cursor=cx+w/2
 }
 if(!xs.length)return xs;
 const mid=(xs[0]+xs[xs.length-1])/2;
 return xs.map(v=>v-mid)
}
function towerPlacements(ids,widthScale=1){
 const graph=typeof nodes!=='undefined'?nodes:[];
 const boss=towerView.boss;
 const allow=[...new Set(ids)];
 const width=towerView.w||800;
 const mobile=width<520;
 const gap=Math.max(2,TOWER_GAP*widthScale);
 const blockH=TOWER_MIN_H;
 const roots=[];
 if(allow.includes(boss))roots.push(boss);
 else{
  for(const id of allow){
   const usedBy=allow.some(u=>u!==id&&towerDepends(graph,u,id));
   if(!usedBy)roots.push(id)
  }
  if(!roots.length&&allow.length)roots.push(allow[0])
 }
 const blocks=[];
 const contacts=[];
 const placedIds=new Set();
 let cursor=0,maxD=0,topY=blockH;
 const rootQueue=roots.slice();
 for(const id of allow)if(!rootQueue.includes(id))rootQueue.push(id);
 for(const root of rootQueue){
  if(placedIds.has(root))continue;
  const localAllow=allow.filter(id=>!placedIds.has(id));
  const tree=towerPyramidTree(graph,root,localAllow,localAllow.length);
  const depth=new Map();
  const walkD=(id,d)=>{depth.set(id,d);for(const c of tree.kids.get(id)||[])walkD(c,d+1)};
  walkD(root,0);
  const localMax=Math.max(0,...tree.keep.map(id=>depth.get(id)||0));
  maxD=Math.max(maxD,localMax);
  const label=new Map(tree.keep.map(id=>{
   const raw=towerLabelWidth(graph,id,boss,mobile);
   return [id,Math.max(mobile?64:78,Math.round(raw*widthScale))]
  }));
  const subtree=new Map();
  const subtreeW=id=>{
   if(subtree.has(id))return subtree.get(id);
   const ch=tree.kids.get(id)||[];
   let inner=0;
   ch.forEach((c,i)=>{inner+=subtreeW(c)+(i?gap:0)});
   const w=Math.max(label.get(id)||88,inner||0);
   subtree.set(id,w);
   return w
  };
  subtreeW(root);
  const place=(id,left)=>{
   const ch=tree.kids.get(id)||[];
   const w=subtree.get(id);
   let inner=0;
   ch.forEach((c,i)=>{inner+=subtree.get(c)+(i?gap:0)});
   let x=left+Math.max(0,(w-inner)/2);
   for(const c of ch){
    place(c,x);
    contacts.push({user:id,used:c});
    x+=subtree.get(c)+gap
   }
   const d=depth.get(id)||0;
   const yTop=(localMax-d+1)*blockH;
   const leaf=!ch.length;
   const yBot=leaf?0:yTop-blockH;
   const h=Math.max(blockH,yTop-yBot);
   if(!placedIds.has(id)){
    towerPlace(blocks,graph,id,boss,left+w/2,yBot+h/2,w,h);
    placedIds.add(id)
   }
   topY=Math.max(topY,yTop)
  };
  place(root,cursor);
  cursor+=subtree.get(root)+gap*3
 }
 let minX=0,maxX=0;
 if(blocks.length){
  minX=Math.min(...blocks.map(b=>b.x-b.w/2));
  maxX=Math.max(...blocks.map(b=>b.x+b.w/2));
  const mid=(minX+maxX)/2;
  for(const b of blocks){b.x-=mid;b.ox=b.x}
 }
 return {blocks,top:topY+70,supports:contacts,layoutW:Math.max(0,maxX-minX),rows:maxD+1}
}
function towerLayout(){
 const stageW=towerView.w||800;
 let scale=1;
 let placed=towerPlacements(towerView.remaining,scale);
 for(let i=0;i<8&&placed.layoutW+28>stageW&&scale>.28;i++){
  scale=Math.max(.28,scale*(stageW-28)/Math.max(1,placed.layoutW));
  placed=towerPlacements(towerView.remaining,scale)
 }
 towerView.blocks=placed.blocks;
 towerView.top=placed.top;
 towerView.supports=placed.supports||[];
 towerView.layoutW=placed.layoutW||0;
 towerView.rows=placed.rows||0;
 towerView.widthScale=scale
}
function towerBlock(id){return towerView.blocks.find(b=>b.id===id)}
function towerLive(){return towerView.blocks.filter(b=>b.state!=='gone')}
function towerStanding(){return towerView.blocks.filter(b=>b.state==='stack'||b.state==='settle'||b.state==='pull')}
function towerTarget(){
 const id=towerView.hover>=0?towerView.hover:towerView.focus;
 return id
}
function towerCanPull(id=towerTarget()){
 return id>=0&&towerView.remaining.includes(id)&&!towerView.anim
}
function towerChain(id){
 const set=new Set();
 if(id<0||typeof nodes==='undefined')return set;
 set.add(id);
 const remaining=new Set(towerView.remaining);
 const walk=(start,rel)=>{
  const todo=[start],seen=new Set([start]);
  while(todo.length){
   const n=nodes[todo.pop()];
   if(!n)continue;
   for(const v of n[rel]){
    const vid=v.i??v;
    if(seen.has(vid))continue;
    seen.add(vid);todo.push(vid);
    if(remaining.has(vid))set.add(vid)
   }
  }
 };
 walk(id,'out');walk(id,'inc');
 return set
}
function towerSyncCursor(){
 const live=towerStanding();
 const i=live.findIndex(b=>b.id===towerView.focus);
 towerView.cursor=i>=0?i:0
}
function towerSelect(id){
 if(id<0)return;
 towerView.focus=id;towerView.hover=id;towerView.chain=towerChain(id);towerSyncCursor();
 towerPaintChrome();towerPaint()
}

function towerEnsure(){
 if(towerView.ready||typeof document==='undefined')return;
 const canvas=typeof el==='function'?el('towercanvas'):null;
 if(!canvas)return;
 towerView.canvas=canvas;towerView.ctx=canvas.getContext('2d');towerView.hud=el('towerhud');
 canvas.tabIndex=0;
 canvas.addEventListener('pointerdown',towerPointerDown);
 canvas.addEventListener('pointermove',towerPointerMove);
 canvas.addEventListener('pointerup',towerPointerUp);
 canvas.addEventListener('pointercancel',towerPointerCancel);
 canvas.addEventListener('pointerleave',()=>{if(!towerView.drag){towerView.hover=-1;towerPaintChrome();towerPaint()}});
 canvas.addEventListener('wheel',e=>{
  if(!isTower())return;
  if(!e.shiftKey&&!(typeof document!=='undefined'&&document.body.classList.contains('expanded')))return;
  e.preventDefault();
  towerView.userZoom=true;
  towerView.zoom=Math.max(.45,Math.min(2.1,towerView.zoom*Math.exp(-e.deltaY*.0015)));
  towerPaintChrome();towerView.resize()
 },{passive:false});
 canvas.addEventListener('keydown',towerKey);
 towerView.ready=true
}
function towerShow(){
 towerEnsure();
 if(typeof document==='undefined')return;
 const board=el('board'),stage=el('stage');
 board.classList.add('tower-mode');
 stage.style.height='';stage.classList.remove('depth-grid');
 el('graph').hidden=true;el('overlay').hidden=true;el('labels').hidden=true;el('tip').hidden=true;
 el('axis').hidden=true;el('jump').hidden=true;
 el('towercanvas').hidden=false;el('towerhud').hidden=false;el('towerpick').hidden=false;
 if(el('towerdock'))el('towerdock').hidden=false;
 el('expand').hidden=false;
 el('less').disabled=false;el('more').disabled=false;
 el('zoom').title='Reset tower view (F)';
 const raw=new URLSearchParams(location.hash.split('?')[1]||'').get('root');
 const root=towerResolveRoot(raw);
 if(raw&&!root){
  towerView.missingRoot=raw;
  if(state.towerRoot)state.towerRoot='';
  towerSetRoot(raw,false,true)
 }else if(root&&!towerSameRoot(root))towerSetRoot(root);
 else if(!state.towerRoot&&state.sel>=0)towerSetRoot(nodes[state.sel].name);
 else if(state.towerRoot&&!towerSameRoot(state.towerRoot))towerSetRoot(state.towerRoot);
 towerPaintChrome();
 towerView.resize()
}
function towerCommitAnim(){
 const anim=towerView.anim;
 if(!anim){towerStop();return}
 if(anim.phase==='out'){
  towerStop();
  towerFinishPull(anim.fallen||[]);
  return
 }
 towerStop();
 towerView.blocks=towerView.blocks.filter(b=>b.state!=='gone'&&b.state!=='debris'&&b.state!=='wait'&&b.state!=='shard'&&b.state!=='dust');
 towerView.topTo=null;
 towerView.matter=null;
 if(typeof towerView.resize==='function')towerView.resize()
}
function towerHide(){
 if(typeof document==='undefined'){
  towerCommitAnim();
  return
 }
 towerCommitAnim();
 el('board')?.classList.remove('tower-mode');
 if(el('towercanvas'))el('towercanvas').hidden=true;
 if(el('towerhud'))el('towerhud').hidden=true;
 if(el('towercue'))el('towercue').hidden=true;
 if(el('towerpick'))el('towerpick').hidden=true;
 if(el('towerdock'))el('towerdock').hidden=true;
 if(el('towercue'))el('towercue').hidden=true;
 if(el('q'))el('q').placeholder='Search by topic or Lean name';
 if(el('graph'))el('graph').hidden=false;
 if(el('overlay'))el('overlay').hidden=false;
 if(el('labels'))el('labels').hidden=false;
 if(el('stage'))el('stage').style.height=''
}
function towerEnsureChrome(){
 if(towerView.chrome||typeof document==='undefined')return;
 const pick=el('towerpick'),hud=el('towerhud'),dock=el('towerdock');
 if(!pick||!hud||!dock)return;
 const flags=TOWER_FLAGSHIPS.filter(([name])=>typeof idx!=='undefined'&&idx.has(name)).map(([name,title])=>{
  const n=nodes[idx.get(name)];
  const stats=towerDiamondStats(nodes,n.i),pair=towerPairIndex(name);
  return `<button type="button" class="towerflag" data-tower-root="${esc(name)}" title="${esc(name)}">${dot(n.lib)}<span><b>${esc(title)}</b><small>${esc(towerShort(n))} · cone ${fmt(stats.cone)} · depth ${fmt(stats.depth)} · diamonds ${fmt(stats.cyclo)}${pair>=0?' · alt. proof':''}</small></span></button>`
 }).join('');
 pick.innerHTML=`<div class="towerbar">
  <button type="button" class="towersearch" data-tower-act="search">Search any theorem</button>
  <div class="toweracts">
   <button type="button" data-tower-act="inspect" disabled>Read statement</button>
   <button type="button" data-tower-act="raise" disabled>Raise this tower</button>
   <button type="button" data-tower-act="pull" disabled>Pull block</button>
   <button type="button" data-tower-act="undo" disabled>Undo</button>
   <button type="button" data-tower-act="reset" disabled>Reset</button>
  </div>
 </div>
 <div class="towerflags">${flags}</div>
 <div class="towermeta"><aside class="towerlegend" aria-label="Library colours">${(typeof repos!=='undefined'?repos:[]).slice(0,6).map((r,i)=>`<span><i style="background:${TOWER_WOOD[i]}"></i>${esc(r.name)}</span>`).join('')}<span><i class="boss"></i>Boss theorem</span></aside>
 <div class="towerstatus" role="status"></div></div>`;
 dock.innerHTML=`<div class="towerpreview" hidden></div>
 <div class="towerimpact" hidden><b></b></div>
 <p id="towercue" class="towercue" hidden>Scroll to see the full height of the stack</p>
 <p class="towerhelp">Click a block to pull it · tap once to select, then tap again or use Pull block · hover to preview · dimmed blocks stay if you pull the highlighted one · Read statement opens the details · arrows move · U undo · R reset</p>`;
 hud.innerHTML=`<div id="towerlive" class="towerlive" aria-live="polite"></div>`;
 pick.querySelectorAll('[data-tower-root]').forEach(b=>b.onclick=()=>towerSetRoot(b.dataset.towerRoot,true));
 pick.querySelectorAll('[data-tower-act]').forEach(b=>b.onclick=e=>{if(b.dataset.towerAct==='search')e.stopPropagation();towerAct(b.dataset.towerAct)});
 dock.querySelector('.towerpreview')?.addEventListener('click',e=>{
  const raise=e.target.closest('[data-tower-raise]');
  if(raise){towerSetRoot(nodes[+raise.dataset.towerRaise].name,true);return}
  const inspectBtn=e.target.closest('[data-tower-inspect]');
  if(inspectBtn&&typeof inspect==='function')inspect(+inspectBtn.dataset.towerInspect)
 });
 towerView.chrome=true
}
function towerPaintChrome(){
 if(!isTower()||typeof document==='undefined')return;
 towerEnsureChrome();
 const boss=nodes[towerView.boss];
 const remaining=towerView.remaining.length,cone=towerView.coneSize||(boss?towerCone(nodes,boss.i).size:0);
 const standing=remaining===1?'1 block standing':fmt(remaining)+' blocks standing';
 const started=towerView.history.length?' · started with '+fmt(towerView.sampleSize)+' of '+fmt(cone):'';
 const sample=towerView.history.length?'':towerSampleLabel(towerView.sampleSize,cone);
 el('heading').innerHTML=boss
  ?`<span class="stats"><b>${esc(towerShort(boss))}</b> · <b>${standing}</b>${started} · cone ${fmt(cone)}${sample?' · '+esc(sample):''}</span>`
  :`<span class="stats">${towerView.missingRoot?'That theorem is not in this snapshot':'Pick a boss theorem to raise a tower'}</span>`;
 el('key').innerHTML='<span class="towerkey">Whatever a proof uses sits underneath it. Pull a block to drop exactly the results that depend on it.</span>';
 el('loading').hidden=true;
 const pick=el('towerpick'),hud=el('towerhud');
 const target=towerTarget();
 const canInspect=target>=0;
 const canPull=towerCanPull(target);
 const canRaise=target>=0&&boss&&target!==boss.i;
 pick.querySelector('[data-tower-act="inspect"]').disabled=!canInspect;
 pick.querySelector('[data-tower-act="raise"]').disabled=!canRaise;
 pick.querySelector('[data-tower-act="pull"]').disabled=!canPull;
 pick.querySelector('[data-tower-act="undo"]').disabled=!towerView.history.length;
 pick.querySelector('[data-tower-act="reset"]').disabled=!boss;
 pick.querySelectorAll('[data-tower-root]').forEach(b=>b.classList.toggle('on',state.towerRoot===b.dataset.towerRoot));
 const status=pick.querySelector('.towerstatus');
 if(status)status.textContent=towerStatus();
 const preview=el('towerdock')?.querySelector('.towerpreview');
 const focus=nodes[target];
 if(preview){
  if(focus){
   const drops=towerView.remaining.includes(focus.i)?towerCollapse(nodes,towerView.remaining,focus.i).length:0;
   preview.hidden=false;
   preview.innerHTML=`<div class="overline">${esc(repos[focus.lib].name)} · ${kindLabel(focus.kind)}</div><b>${esc(towerShort(focus))}</b>${focus.summary?`<p>${esc(focus.summary)}</p>`:''}<small>${fmt(focus.out.length)} used · ${fmt(focus.inc.length)} users</small>${drops?`<p>Pulling this drops ${drops} block${drops===1?'':'s'}.</p>`:''}<p><button type="button" class="textlink" data-tower-inspect="${focus.i}">Read statement</button>${canRaise?` · <button type="button" class="textlink" data-tower-raise="${focus.i}">Raise this tower</button>`:''}</p>`
  }else{preview.hidden=true;preview.innerHTML=''}
 }
 const impact=el('towerdock')?.querySelector('.towerimpact');
 if(impact){
  impact.hidden=!towerView.impact;
  const label=impact.querySelector('b');
  if(label)label.textContent=towerView.impact
 }
 const live=el('towerlive');
 if(live)live.textContent=boss?`${towerShort(boss)} · ${standing}${towerView.impact?' · '+towerView.impact:''}`:towerStatus();
 if(el('zoom'))el('zoom').textContent=Math.round(towerView.zoom*100)+'%'
}
function towerStatus(){
 if(towerView.anim)return 'Dropping '+((towerView.anim.fallen||[]).length)+' blocks…';
 if(towerView.missingRoot)return 'No result named '+towerView.missingRoot+' is in this snapshot. Search any theorem, or choose a flagship tower.';
 if(towerView.boss<0)return 'Search any theorem, or choose a flagship tower.';
 if(!towerView.remaining.length)return 'The tower is empty. Undo or Reset to restore the stack.';
 const bossStanding=towerView.remaining.includes(towerView.boss);
 if(!bossStanding)return 'The boss theorem fell. Undo or Reset to restore the stack.';
 if(towerView.remaining.length===1)return 'This result has no other recorded dependencies in the index.';
 if(towerView.history.length)return towerView.remaining.length+' blocks standing · started with '+towerView.sampleSize+' of '+towerView.coneSize+'. Undo and Reset restore the stack.';
 if(towerView.coneSize>towerView.sampleSize)return towerSampleLabel(towerView.sampleSize,towerView.coneSize)+'. Pull any block. Undo and Reset restore the stack.';
 return 'Pull any block. Undo and Reset restore the stack.'
}
function towerSearchAny(){
 const q=typeof el==='function'?el('q'):null;
 if(!q)return;
 q.placeholder='Search any theorem to raise its tower';
 q.focus();
 if(typeof search==='function')search();
 (typeof el==='function'?el('lookup'):null)?.scrollIntoView({block:'nearest'});
}
function towerAct(act){
 if(act==='search')towerSearchAny();
 else if(act==='inspect'){const id=towerTarget();if(id>=0&&typeof inspect==='function')inspect(id)}
 else if(act==='raise'){const id=towerTarget();if(id>=0&&nodes[id])towerSetRoot(nodes[id].name,true)}
 else if(act==='pull'){if(towerCanPull())towerPull(towerTarget())}
 else if(act==='undo')towerUndo();
 else if(act==='reset')towerReset();
}
function towerReset(){
 if(towerView.boss<0)return;
 towerStop();towerView.matter=null;towerRebuild();towerView.history=[];towerClearImpact();
 if(typeof towerView.resize==='function')towerView.resize();
 towerView.focus=towerView.boss;towerView.hover=-1;towerView.chain=towerChain(towerView.boss);towerSyncCursor();
 if(typeof state!=='undefined'&&state.sel>=0&&towerView.boss>=0&&typeof inspect==='function')inspect(towerView.boss,false);
 towerPaintChrome();towerPaint()
}
function towerUndo(){
 const prev=towerView.history.pop();
 if(!prev)return;
 towerStop();towerClearImpact();
 towerView.matter=null;
 towerView.remaining=prev.remaining;towerView.fallen=prev.fallen;
 towerView.focus=towerView.remaining.includes(towerView.boss)?towerView.boss:towerView.remaining[0]??-1;towerView.hover=-1;
 towerView.chain=towerView.focus>=0?towerChain(towerView.focus):new Set();
 if(typeof state!=='undefined'&&state.sel>=0&&towerView.focus>=0&&typeof inspect==='function')inspect(towerView.focus,false);
 towerLayout();towerSyncCursor();
 if(typeof towerView.resize==='function')towerView.resize();
 towerPaintChrome();towerPaint()
}
function towerPull(id){
 if(id<0||towerView.anim||!towerView.remaining.includes(id))return;
 const fallen=towerCollapse(nodes,towerView.remaining,id);
 towerView.history.push({remaining:towerView.remaining.slice(),fallen:towerView.fallen.slice()});
 towerView.impact=towerImpactText(fallen,nodes,towerView.boss);
 towerView.impactUntil=(typeof performance!=='undefined'?performance.now():Date.now())+2800;
 towerPaintChrome();
 const block=towerBlock(id);
 if(towerMotionOff()||!block){
  towerFinishPull(fallen);towerArmImpact();return
 }
 const scale=towerMotionScale();
 block.state='pull';
 block.pullDir=towerPullDir(block);
 towerView.anim={kind:'pull',id,fallen,t:0,dur:280*scale,phase:'out'};
 towerPaintChrome();
 towerLoop()
}
function towerPullClearance(block,dir){
 let room=block.w*1.18;
 const left=block.ox-block.w/2,right=block.ox+block.w/2;
 for(const other of towerView.blocks){
  if(other.id===block.id||other.state==='gone')continue;
  if(Math.abs((other.oy??other.y)-(block.oy??block.y))>(block.h+other.h)/2-1)continue;
  const oLeft=(other.ox??other.x)-other.w/2,oRight=(other.ox??other.x)+other.w/2;
  if(dir<0&&oRight<=left+1)room=Math.min(room,left-oRight-2);
  if(dir>0&&oLeft>=right-1)room=Math.min(room,oLeft-right-2)
 }
 return Math.max(0,room)
}
function towerPullDir(block){
 const left=towerPullClearance(block,-1),right=towerPullClearance(block,1);
 if(right>left+8)return 1;
 if(left>right+8)return -1;
 return block.ox<0?-1:1
}
function towerDropFallen(fallen){
 const gone=new Set(fallen);
 towerView.fallen=towerView.fallen.concat(fallen.filter(id=>!towerView.fallen.includes(id)));
 towerView.remaining=towerView.remaining.filter(id=>!gone.has(id));
 towerView.blocks=towerView.blocks.filter(b=>!gone.has(b.id));
 if(towerView.focus>=0&&gone.has(towerView.focus))towerView.focus=-1;
 if(towerView.hover>=0&&gone.has(towerView.hover))towerView.hover=-1;
 towerView.chain=towerView.focus>=0?towerChain(towerView.focus):new Set();
 if(typeof state!=='undefined'&&state.sel>=0&&gone.has(state.sel)&&typeof closeInspector==='function')closeInspector(false)
}
function towerSupportsUnder(block,pool){
 const bottom=(block.oy??block.y)-block.h/2;
 return pool.filter(other=>{
  if(other.id===block.id)return false;
  const top=(other.oy??other.y)+other.h/2;
  const overlap=Math.abs((block.ox??block.x)-(other.ox??other.x))<(block.w+other.w)/2-1;
  return overlap&&Math.abs(bottom-top)<2.5
 })
}
function towerArmDebris(block,fallenIds,pulled){
 const pool=towerView.blocks;
 const under=towerSupportsUnder(block,pool);
 const lost=under.filter(s=>fallenIds.has(s.id));
 const kept=under.filter(s=>!fallenIds.has(s.id));
 const lostX=lost.length?lost.reduce((s,b)=>s+(b.ox??b.x),0)/lost.length:(block.ox??block.x);
 const arm=lostX-(block.ox??block.x);
 block.state='debris';
 block.alpha=1;
 block.vx=0;block.vy=0;block.spin=0;block.rot=0;
 block.rest=0;block.fade=0;block.born=towerView.anim?towerView.anim.t:0;
 if(!block.body)towerAddMatterBody(block,true);
 else towerReleaseMatter(block);
 const M=towerMatterLib();
 if(M&&block.body){
  const pullX=pulled?(pulled.ox??pulled.x):(block.ox??block.x);
  const dx=(block.ox??block.x)-pullX;
  const side=Math.abs(dx)<4?((block.id%2)?1:-1):Math.sign(dx);
  const jitter=((block.id*17)%7)-3;
  const vx=side*(1.15+Math.abs(jitter)*.16)+jitter*.07;
  const vy=-(6.9+(block.id%3)*.2);
  const spin=side*(.012+Math.min(.02,Math.abs(dx)/Math.max(90,block.w)*.015));
  M.Body.setVelocity(block.body,{x:pulled&&block.id===pulled.id?(block.pullDir||side)*1.6:vx,y:vy});
  M.Body.setAngularVelocity(block.body,pulled&&block.id===pulled.id?(block.pullDir||side)*.05:spin);
  block.popped=true
 }
}
function towerMatterLib(){
 if(typeof Matter!=='undefined')return Matter;
 if(typeof require==='function'){
  try{return require('./vendor/matter.min.js')}catch(err){return null}
 }
 return null
}
function towerWorldFromScreen(sx,sy){
 const z=towerView.zoom||1;
 const ground=(towerView.h||400)-28+(towerView.panY||0);
 return {x:(sx-(towerView.w||800)/2-(towerView.panX||0))/z,y:(ground-sy)/z}
}
function towerSyncMatterBlock(block){
 if(!block.body)return;
 const world=towerWorldFromScreen(block.body.position.x,block.body.position.y);
 block.x=world.x;block.y=world.y;block.rot=block.body.angle;
 block.vx=block.body.velocity.x;block.vy=block.body.velocity.y
}
function towerAddMatterBody(block,dynamic){
 const M=towerMatterLib();
 if(!M||!towerView.matter)return;
 const p=towerScreen(block);
 const body=M.Bodies.rectangle(p.x,p.y,Math.max(4,p.w-1),Math.max(4,p.h-1),{
  isStatic:!dynamic,
  friction:dynamic?.45:.55,
  restitution:dynamic?.18:.08,
  frictionAir:dynamic?.01:0,
  density:dynamic?.002:.001,
  angle:block.rot||0,
  collisionFilter:dynamic?{group:0,category:0x0002,mask:0x0002|0x0004}:{group:0,category:0x0001,mask:0}
 });
 block.body=body;
 body.towerBlock=block;
 if(dynamic&&block.startScreenY==null)block.startScreenY=p.y;
 M.Composite.add(towerView.matter.engine.world,body)
}
function towerStartMatter(){
 const M=towerMatterLib();
 if(!M)return;
 const engine=M.Engine.create({enableSleeping:false});
 engine.gravity.x=0;engine.gravity.y=1.8;engine.gravity.scale=.001;
 engine.positionIterations=10;engine.velocityIterations=8;
 const w=towerView.w||800,h=towerView.h||640;
 const floor=M.Bodies.rectangle(w/2,h-2,w+2400,28,{isStatic:true,friction:.62,restitution:.22,collisionFilter:{group:0,category:0x0004,mask:0x0002}});
 M.Composite.add(engine.world,floor);
 towerView.matter={engine,floor,acc:0,floorY:h-16};
 M.Events.on(engine,'collisionStart',towerOnCollision)
}
function towerOnCollision(ev){
 const now=towerView.anim?towerView.anim.t:0;
 const floor=towerView.matter&&towerView.matter.floor;
 const note=(body,other)=>{
  const block=body&&body.towerBlock;
  if(!block||block.shattered)return;
  const otherBlock=other&&other.towerBlock;
  const floorHit=other===floor;
  if(!floorHit){
   if(!otherBlock)return;
   if(block.parentKey&&block.parentKey===otherBlock.parentKey&&now<(block.graceUntil||0))return;
   const rel=Math.hypot(body.velocity.x-other.velocity.x,body.velocity.y-other.velocity.y);
   if(rel<1)return
  }
  if(block.state==='debris'&&!block.crackUntil){block.crackUntil=now+60;block.splitFloor=floorHit}
  else if(block.state==='debris'&&floorHit)block.splitFloor=true;
  if(block.state==='shard'&&now>=(block.graceUntil||0)){block.pendingSplit=true;block.splitFloor=floorHit||block.splitFloor}
 };
 for(const pair of ev.pairs){
  note(pair.bodyA,pair.bodyB);
  note(pair.bodyB,pair.bodyA)
 }
}
function towerReleaseMatter(block){
 const M=towerMatterLib();
 if(!M||!towerView.matter||!block.body)return;
 M.Body.setStatic(block.body,false);
 M.Body.set(block.body,{friction:.45,restitution:.12,frictionAir:.01,density:.002});
 if(block.startScreenY==null)block.startScreenY=block.body.position.y
}
function towerBeginSettle(fallen){
 const gone=new Set(fallen);
 const pulled=towerView.blocks.find(b=>b.state==='pull')||towerBlock(fallen[0]);
 const baseY=pulled?(pulled.oy??pulled.y):0;
 towerView.remaining=towerView.remaining.filter(id=>!gone.has(id));
 towerView.fallen=towerView.fallen.concat(fallen);
 if(towerView.focus>=0&&gone.has(towerView.focus))towerView.focus=-1;
 if(towerView.hover>=0&&gone.has(towerView.hover))towerView.hover=-1;
 towerView.chain=towerView.focus>=0?towerChain(towerView.focus):new Set();
 if(typeof state!=='undefined'&&state.sel>=0&&gone.has(state.sel)&&typeof closeInspector==='function')closeInspector(false);
 const scale=towerMotionScale();
 for(const b of towerView.blocks){
  if(!gone.has(b.id))continue;
  const layer=Math.max(0,Math.round(((b.oy??b.y)-baseY)/32));
  b.wakeAt=b===pulled||layer===0&&b.id===(pulled&&pulled.id)?0:Math.round((18+layer*28)*scale);
  b.state=b.wakeAt? 'wait':'debris';
  b.alpha=1
 }
 towerStartMatter();
 for(const b of towerView.blocks.slice()){
  if(gone.has(b.id)&&b.state==='debris')towerArmDebris(b,gone,pulled)
 }
 towerView.anim={kind:'settle',fallen,t:0,dur:8000*scale,phase:'settle'};
 towerSyncCursor();
 towerPaintChrome()
}
function towerFinishPull(fallen){
 towerDropFallen(fallen);
 towerView.anim=null;towerView.topTo=null;
 towerSyncCursor();
 towerPaintChrome();towerPaint()
}
function towerDrawnCorners(block){
 const p=towerScreen(block);
 const c=Math.cos(p.rot),s=Math.sin(p.rot),hw=p.w/2,hh=p.h/2;
 return [[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([lx,ly])=>({x:p.x+lx*c-ly*s,y:p.y+lx*s+ly*c}))
}
function towerFloorY(){
 return towerView.matter&&towerView.matter.floorY!=null?towerView.matter.floorY:(towerView.h||640)-16
}
function towerRng(seed){
 let s=(seed||1)>>>0;
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
function towerPolyCentroid(poly){
 let x=0,y=0;
 for(const p of poly){x+=p.x;y+=p.y}
 return {x:x/poly.length,y:y/poly.length}
}
function towerJaggedSeam(cut,start,end,span,rnd){
 const pts=[{x:start.x,y:start.y}];
 const n=1+(rnd()>.5?1:0);
 for(let i=1;i<=n;i++){
  const t=i/(n+1);
  const j=(rnd()-.5)*Math.min(7,span*.28);
  pts.push({x:start.x+(end.x-start.x)*t+(end.x===start.x?j:0),y:start.y+(end.y-start.y)*t+(end.y===start.y?j:0)})
 }
 pts.push({x:end.x,y:end.y});
 return pts
}
function towerSeamValue(seam,t,vertical){
 const along=vertical?'y':'x',coord=vertical?'x':'y';
 if(t<=seam[0][along])return seam[0][coord];
 if(t>=seam[seam.length-1][along])return seam[seam.length-1][coord];
 for(let i=0;i<seam.length-1;i++){
  const a=seam[i],b=seam[i+1];
  if(t>=Math.min(a[along],b[along])&&t<=Math.max(a[along],b[along])){
   const u=(t-a[along])/((b[along]-a[along])||1);
   return a[coord]+(b[coord]-a[coord])*u
  }
 }
 return seam[seam.length-1][coord]
}
function towerClipPolySeam(poly,seam,vertical,keepLow){
 const along=vertical?'y':'x',coord=vertical?'x':'y';
 const inside=p=>{
  const s=towerSeamValue(seam,p[along],vertical);
  return keepLow?p[coord]<=s+1e-6:p[coord]>=s-1e-6
 };
 const hit=(a,b)=>{
  let lo=0,hi=1;
  const aIn=inside(a);
  for(let i=0;i<22;i++){
   const m=(lo+hi)/2;
   const p={x:a.x+(b.x-a.x)*m,y:a.y+(b.y-a.y)*m};
   if(inside(p)===aIn)lo=m;else hi=m
  }
  const m=(lo+hi)/2;
  return {x:a.x+(b.x-a.x)*m,y:a.y+(b.y-a.y)*m}
 };
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  const aIn=inside(a),bIn=inside(b);
  if(aIn&&bIn)out.push({x:b.x,y:b.y});
  else if(aIn&&!bIn)out.push(hit(a,b));
  else if(!aIn&&bIn){out.push(hit(a,b));out.push({x:b.x,y:b.y})}
 }
 const onSeam=p=>Math.abs(p[coord]-towerSeamValue(seam,p[along],vertical))<.45;
 const jagged=[];
 for(let i=0;i<out.length;i++){
  const a=out[i],b=out[(i+1)%out.length];
  jagged.push(a);
  if(onSeam(a)&&onSeam(b)){
   const lo=Math.min(a[along],b[along]),hi=Math.max(a[along],b[along]);
   const mids=seam.filter(p=>p[along]>lo+.2&&p[along]<hi-.2).sort((p,q)=>(b[along]>a[along]?1:-1)*(p[along]-q[along]));
   for(const m of mids)jagged.push({x:m.x,y:m.y})
  }
 }
 return jagged
}
function towerSplitPoly(poly,vertical,seed){
 const xs=poly.map(p=>p.x),ys=poly.map(p=>p.y);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const rnd=towerRng(typeof seed==='number'?seed:1);
 const seam=vertical
  ?towerJaggedSeam(0,{x:(minX+maxX)/2,y:minY-1},{x:(minX+maxX)/2,y:maxY+1},maxX-minX,rnd)
  :towerJaggedSeam(0,{x:minX-1,y:(minY+maxY)/2},{x:maxX+1,y:(minY+maxY)/2},maxY-minY,rnd);
 return [true,false].map(keep=>towerClipPolySeam(poly,seam,vertical,keep)).filter(p=>p.length>=3)
}
function towerFracturePolys(w,h,seed,count,vertical){
 const rnd=towerRng(typeof seed==='number'?seed:1);
 const pieces=Math.max(2,count||2);
 const seams=[];
 if(vertical){
  seams.push([{x:-w/2,y:-h/2},{x:-w/2,y:h/2}]);
  for(let i=1;i<pieces;i++){
   const cut=-w/2+w*i/pieces;
   seams.push(towerJaggedSeam(cut,{x:cut,y:-h/2},{x:cut,y:h/2},w/pieces,rnd))
  }
  seams.push([{x:w/2,y:-h/2},{x:w/2,y:h/2}]);
  return seams.slice(0,-1).map((left,i)=>{
   const right=seams[i+1];
   return left.concat(right.slice().reverse())
  })
 }
 seams.push([{x:-w/2,y:-h/2},{x:w/2,y:-h/2}]);
 for(let i=1;i<pieces;i++){
  const cut=-h/2+h*i/pieces;
  seams.push(towerJaggedSeam(cut,{x:-w/2,y:cut},{x:w/2,y:cut},h/pieces,rnd))
 }
 seams.push([{x:-w/2,y:h/2},{x:w/2,y:h/2}]);
 return seams.slice(0,-1).map((top,i)=>{
  const bot=seams[i+1];
  return top.concat(bot.slice().reverse())
 })
}
function towerShardBodies(){
 return towerView.blocks.filter(b=>b.state==='shard'&&b.body).length
}
function towerSpawnDust(block,count){
 const now=towerView.anim?towerView.anim.t:0;
 const rnd=towerRng((typeof block.id==='number'?block.id:block.id.length)+now);
 for(let i=0;i<count;i++){
  const size=2+rnd()*3;
  towerView.blocks.push({
   id:'dust-'+block.id+'-'+i+'-'+Math.round(now),n:block.n,boss:false,state:'dust',
   w:size,h:size*.6,x:block.x+(rnd()-.5)*10,y:block.y+(rnd()-.5)*6,
   rot:rnd()*Math.PI,vx:(rnd()-.5)*46,vy:-8-rnd()*16,
   alpha:1,born:now,life:350+rnd()*150
  })
 }
}
function towerSpawnShard(block,poly,index,gen){
 const M=towerMatterLib();
 if(towerShardBodies()>=110){towerSpawnDust(block,3);return}
 const z=towerView.zoom||1;
 const c=towerPolyCentroid(poly);
 const local=poly.map(p=>({x:p.x-c.x,y:p.y-c.y}));
 const xs=local.map(p=>p.x),ys=local.map(p=>p.y);
 const w=Math.max(6,Math.max(...xs)-Math.min(...xs));
 const h=Math.max(4,Math.max(...ys)-Math.min(...ys));
 const ang=block.body?block.body.angle:(block.rot||0);
 const cos=Math.cos(ang),sin=Math.sin(ang);
 const parent=block.body?block.body.position:towerScreen(block);
 const sx=parent.x+(c.x*cos-c.y*sin)*z;
 const sy=parent.y+(c.x*sin+c.y*cos)*z;
 const world=towerWorldFromScreen(sx,sy);
 const wx=world.x,wy=world.y;
 const now=towerView.anim?towerView.anim.t:0;
 const shard={
  id:'shard-'+block.id+'-g'+gen+'-'+index+'-'+Math.round(now),n:block.n,boss:false,state:'shard',kind:gen===1?'chunk':'splinter',gen,
  poly:local,w,h,x:wx,y:wy,ox:wx,oy:wy,rot:ang,
  alpha:1,fade:0,born:now,graceUntil:now+(gen===1?160:140),parentKey:block.parentKey||block.id,body:null
 };
 const body=M.Bodies.rectangle(sx,sy,Math.max(5,w*z),Math.max(4,h*z),{
  friction:.38,restitution:.42,frictionAir:.012,density:.0016,angle:ang,
  collisionFilter:{group:0,category:0x0002,mask:0x0002|0x0004}
 });
 const pvx=block.body?block.body.velocity.x:0;
 const pvy=block.body?block.body.velocity.y:0;
 const pav=block.body?block.body.angularVelocity:0;
 const nudge=(index%2?1:-1)*(0.5+(index%3)*0.3);
 const vy=block.splitFloor?-Math.max(1.1,Math.min(3.8,Math.abs(pvy)*.45+.8)):pvy*.6;
 M.Body.setVelocity(body,{x:pvx+nudge,y:vy});
 M.Body.setAngularVelocity(body,pav+(index%2?1:-1)*.04);
 shard.body=body;
 body.towerBlock=shard;
 M.Composite.add(towerView.matter.engine.world,body);
 towerView.blocks.push(shard)
}
function towerRemoveBody(block){
 const M=towerMatterLib();
 if(block.body&&towerView.matter&&M)M.Composite.remove(towerView.matter.engine.world,block.body);
 block.body=null
}
function towerShatter(block){
 const M=towerMatterLib();
 if(!M||!towerView.matter||!block.body||block.shattered)return;
 block.shattered=true;
 const count=block.w>220?4:block.w>110?3:2;
 const polys=towerFracturePolys(block.w,block.h,typeof block.id==='number'?block.id+17:17,count,true);
 polys.forEach((poly,i)=>towerSpawnShard(block,poly,i,1));
 towerRemoveBody(block);
 block.state='gone'
}
function towerSplitShard(block){
 if(block.shattered||!block.body)return;
 block.shattered=true;
 const gen=block.gen||1;
 if(gen>=2||towerShardBodies()>=110){
  towerSpawnDust(block,4+(String(block.id).length%3));
  towerRemoveBody(block);
  block.state='gone';
  return
 }
 const parentPoly=block.poly&&block.poly.length>=3?block.poly:[{x:-block.w/2,y:-block.h/2},{x:block.w/2,y:-block.h/2},{x:block.w/2,y:block.h/2},{x:-block.w/2,y:block.h/2}];
 const polys=towerSplitPoly(parentPoly,block.w>=block.h,String(block.id).length+gen*13);
 (polys.length>=2?polys:towerFracturePolys(block.w,block.h,String(block.id).length+gen*13,2,block.w>=block.h)).forEach((poly,i)=>towerSpawnShard(block,poly,i,gen+1));
 towerRemoveBody(block);
 block.state='gone'
}
function towerStepDust(dt){
 const now=towerView.anim?towerView.anim.t:0;
 let moving=false;
 for(const d of towerView.blocks){
  if(d.state!=='dust')continue;
  const age=now-(d.born||0);
  d.vy-=420*dt;
  d.x+=d.vx*dt; d.y+=d.vy*dt;
  d.vx*=Math.max(0,1-dt*1.4);
  if(d.y<2){d.y=2;d.vy=Math.abs(d.vy)*.28;d.vx*=.6}
  const u=Math.min(1,age/(d.life||420));
  d.alpha=1-u;
  d.w=Math.max(.4,(d.w||3)*(1-u*.7));
  if(u>=1)d.state='gone';
  else moving=true
 }
 return moving
}
function towerStepMatter(dt){
 const M=towerMatterLib();
 if(!M||!towerView.matter)return false;
 towerView.matter.acc+=dt*1000;
 const step=1000/60;
 while(towerView.matter.acc>=step){
  M.Engine.update(towerView.matter.engine,step);
  towerView.matter.acc-=step
 }
 let moving=false;
 const floorY=towerFloorY();
 const now=towerView.anim?towerView.anim.t:0;
 for(const b of towerView.blocks.slice()){
  if((b.state!=='debris'&&b.state!=='shard')||!b.body)continue;
  towerSyncMatterBlock(b);
  if(b.state==='debris'&&b.startScreenY!=null&&towerScreen(b).y>b.startScreenY+24)b.fell=true;
  if(b.state==='debris'&&b.startScreenY!=null){
   const p=towerScreen(b);
   const maxRise=Math.max(8,b.startScreenY-58);
   const corners=towerDrawnCorners(b);
   const minX=Math.min(...corners.map(c=>c.x)),maxX=Math.max(...corners.map(c=>c.x));
   let sx=p.x,sy=p.y;
   if(minX<6)sx+=6-minX;
   if(maxX> (towerView.w||800)-6)sx-=maxX-((towerView.w||800)-6);
   if(sy<maxRise){sy=maxRise;if(b.body.velocity.y<0)M.Body.setVelocity(b.body,{x:b.body.velocity.x,y:.4})}
   if(sx!==p.x||sy!==p.y){
    const world=towerWorldFromScreen(sx,sy);
    b.x=world.x;b.y=world.y;
    M.Body.setPosition(b.body,{x:sx,y:sy})
   }
  }
  const lowest=Math.max(...towerDrawnCorners(b).map(p=>p.y));
  if(b.state==='debris'&&!b.shattered&&b.crackUntil&&now>=b.crackUntil){
   towerShatter(b);
   moving=true;
   continue
  }
  if(b.state==='debris'&&b.crackUntil&&now<b.crackUntil){moving=true;continue}
  if(lowest>floorY+8){
   const sy=towerScreen(b).y-(lowest-floorY);
   const world=towerWorldFromScreen(towerScreen(b).x,sy);
   b.y=world.y;
   M.Body.setPosition(b.body,{x:b.body.position.x,y:sy});
   if(b.body.velocity.y>0)M.Body.setVelocity(b.body,{x:b.body.velocity.x,y:0})
  }
  if(b.state==='shard'&&!b.shattered){
   const speed=Math.hypot(b.body.velocity.x,b.body.velocity.y);
   const settled=(b.gen||1)>=2&&now>(b.graceUntil||0)&&speed<.35;
   if(now>4000||b.pendingSplit||settled){
    towerSplitShard(b);
    moving=true;
    continue
   }
  }
  if(b.state==='debris'&&now>4200){
   towerSpawnDust(b,4);
   towerRemoveBody(b);
   b.state='gone';
   moving=true;
   continue
  }
  if(b.state==='debris'||b.state==='shard')moving=true
 }
 return moving||towerStepDust(dt)||towerView.blocks.some(b=>b.state==='wait')
}
function towerStop(){
 if(towerView.raf&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(towerView.raf);
 towerView.raf=0;towerView.anim=null
}
function towerLoop(){
 if(towerView.raf||typeof requestAnimationFrame!=='function')return;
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
  if(block){
   const dir=block.pullDir||towerPullDir(block);
   const ease=u*u*(3-2*u);
   block.pull=ease;
   block.rot=0;
   block.y=block.oy+ease*10;
   block.x=block.ox+dir*ease*Math.max(28,block.w*.42)
  }
  if(u>=1)towerBeginSettle(anim.fallen);
  return true
 }
 if(anim.phase==='settle'){
  const gone=new Set(anim.fallen||[]);
  const pulled=towerView.blocks.find(b=>gone.has(b.id)&&b.wakeAt===0)||null;
  for(const b of towerView.blocks.slice()){
   if(b.state!=='wait'||anim.t<(b.wakeAt||0))continue;
   const M=towerMatterLib();
   if(b.body&&towerView.matter&&M)M.Composite.remove(towerView.matter.engine.world,b.body);
   b.body=null;
   towerArmDebris(b,gone,pulled)
  }
  const moving=towerStepMatter(dt);
  if(!moving||anim.t>anim.dur){
   towerView.blocks=towerView.blocks.filter(b=>b.state!=='gone'&&b.state!=='debris'&&b.state!=='wait'&&b.state!=='shard'&&b.state!=='dust');
   towerView.anim=null;
   towerPaintChrome();
   return false
  }
  return true
 }
 return false
}

towerView.resize=function(){
 towerEnsure();
 if(typeof document==='undefined')return;
 const stage=el('stage'),canvas=towerView.canvas;if(!stage||!canvas||canvas.hidden)return;
 const width=stage.clientWidth;if(!width)return;
 towerView.w=width;
 const nextPer=towerPerRow(width);
 const pulled=towerView.history.length>0||towerView.remaining.length<(towerView.sampleSize||towerView.remaining.length);
 if(towerView.remaining.length&&!pulled&&(nextPer!==towerView.perRow||towerView.fitWidth!==width)){
  towerView.perRow=nextPer;towerView.fitWidth=width;towerLayout()
 }else{
  towerView.perRow=nextPer;towerView.fitWidth=width
 }
 const content=Math.ceil((towerView.top||180)+56);
 const minH=Math.max(180,content);
 const height=minH;
 const needW=Math.ceil((towerView.layoutW||0)+28);
 if(!towerView.userZoom){
  towerView.zoom=needW>stage.clientWidth?Math.min(1,(stage.clientWidth-16)/needW):1
 }
 if(!(towerView.userZoom&&towerView.zoom>towerFitZoom()+.01))towerView.panX=0;
 const drawnH=Math.ceil((towerView.top||180)*(towerView.zoom||1)+56);
 const canvasH=Math.max(height,drawnH);
 stage.style.height=canvasH+'px';
 stage.style.overflowY='hidden';
 stage.style.overflowX='hidden';
 stage.scrollLeft=0;
 stage.scrollTop=0;
 const w=stage.clientWidth,h=canvasH;
 const scale=Math.min(2,(typeof window!=='undefined'&&window.devicePixelRatio)||1);
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
 canvas.style.width=w+'px';canvas.style.height=h+'px';
 canvas.style.position='relative';canvas.style.inset='auto';
 towerView.ctx.setTransform(scale,0,0,scale,0,0);
 towerView.w=w;towerView.h=h;
 towerPaint();
 towerCue(stage,false)
};
function towerFitZoom(){
 const stage=typeof el==='function'?el('stage'):null;
 const width=stage&&stage.clientWidth||towerView.w||800;
 const needW=Math.ceil((towerView.layoutW||0)+28);
 return needW>width?Math.min(1,(width-16)/needW):1
}
towerView.zoomBy=function(f){towerView.userZoom=true;towerView.zoom=Math.max(.45,Math.min(2.1,towerView.zoom*f));towerPaintChrome();towerView.resize()};
towerView.fit=function(){towerView.userZoom=false;towerView.panX=0;towerView.panY=0;towerView.userPan=false;towerView.resize();towerPaintChrome()};

function towerScreen(b){
 const z=towerView.zoom||1;
 const ground=(towerView.h||400)-28+towerView.panY;
 return {x:(towerView.w||800)/2+b.x*z+towerView.panX,y:ground-b.y*z,w:b.w*z,h:b.h*z,rot:b.rot||0,scale:z}
}
function towerLibColor(lib){
 return TOWER_WOOD[lib]||TOWER_WOOD[6]
}
function towerWoodFill(b,dim){
 if(dim)return '#efe6d8';
 if(b.boss)return '#f6df9a';
 return towerLibColor(b.n.lib)
}
function towerFitLabel(c,name,maxW,boss){
 if(maxW<28)return null;
 let size=boss?15:13;
 const weight=boss?'bold ':'';
 while(size>=11){
  c.font=weight+size+'px Georgia, "Times New Roman", serif';
  if(c.measureText(name).width<=maxW)return {text:name,size};
  size--
 }
 c.font=weight+'11px Georgia, "Times New Roman", serif';
 if(c.measureText(name).width<=maxW)return {text:name,size:11};
 let lo=1,hi=name.length,best='';
 while(lo<=hi){
  const mid=(lo+hi)>>1;
  const text=name.slice(0,mid)+'…';
  if(c.measureText(text).width<=maxW){best=text;lo=mid+1}
  else hi=mid-1
 }
 return best?{text:best,size:11}:null
}
function towerFallSet(){
 const id=towerView.hover>=0?towerView.hover:(towerView.focus>=0&&towerView.focus!==towerView.boss?towerView.focus:-1);
 if(id<0||typeof nodes==='undefined'||!towerView.remaining.includes(id))return null;
 return new Set(towerCollapse(nodes,towerView.remaining,id))
}
function towerWash(hex,amount=.58){
 const n=String(hex||'#888').replace('#','');
 const r=parseInt(n.slice(0,2),16),g=parseInt(n.slice(2,4),16),b=parseInt(n.slice(4,6),16);
 const mix=v=>Math.round(v+(255-v)*amount);
 return '#'+[mix(r),mix(g),mix(b)].map(v=>v.toString(16).padStart(2,'0')).join('')
}
function towerCue(stage,show){
 if(typeof document==='undefined')return;
 const cue=el('towercue');
 if(cue)cue.hidden=!show
}
function towerPaint(){
 const c=towerView.ctx;if(!c||!towerView.w)return;
 const w=towerView.w,h=towerView.h;
 c.fillStyle='#fbf7f1';c.fillRect(0,0,w,h);
 c.fillStyle='#efe4d4';c.fillRect(0,h-28,w,28);
 c.fillStyle='rgba(92,64,36,.16)';
 c.beginPath();
 if(typeof c.ellipse==='function')c.ellipse(w/2,h-30,Math.min(w*.38,220),8,0,0,Math.PI*2);
 else c.rect(w/2-120,h-34,240,8);
 c.fill();
 for(const b of towerLive())if(b.state!=='debris'&&b.state!=='shard'&&b.state!=='pull')towerDrawBlock(c,b);
 for(const b of towerLive())if(b.state==='pull')towerDrawBlock(c,b);
 for(const b of towerLive())if(b.state==='debris')towerDrawBlock(c,b,true);
 for(const b of towerLive())if(b.state==='debris'&&b.crackUntil)towerDrawCracks(c,b);
 for(const b of towerLive())if(b.state==='shard')towerDrawShard(c,b);
 for(const b of towerLive())if(b.state==='dust')towerDrawDust(c,b);
 if(towerView.boss<0){
  c.fillStyle='#000';c.font='22px Georgia, "Times New Roman", serif';c.textAlign='center';
  c.fillText(towerView.missingRoot?'That theorem is not in this snapshot':'Raise a proof tower',w/2,h*.42);
  c.font='15px Georgia, "Times New Roman", serif';c.fillStyle='#485365';
  c.fillText(towerView.missingRoot?'Search any theorem, or choose a flagship tower.':'Choose a flagship theorem, or search for any result.',w/2,h*.42+28)
 }
}
function towerDrawCracks(c,b){
 const p=towerScreen(b);
 const rnd=towerRng((typeof b.id==='number'?b.id:1)+3);
 c.save();
 c.translate(p.x,p.y);c.rotate(p.rot);
 const branch=(x,y,ang,len,depth)=>{
  const segs=3;
  let cx=x,cy=y;
  c.beginPath();c.moveTo(cx,cy);
  for(let i=0;i<segs;i++){
   cx+=Math.cos(ang+(rnd()-.5)*.5)*len/segs;
   cy+=Math.sin(ang+(rnd()-.5)*.5)*len/segs;
   c.lineTo(cx,cy)
  }
  c.strokeStyle='#f3e6d2';c.lineWidth=2.4;c.stroke();
  c.strokeStyle='#4a3728';c.lineWidth=1.2;c.stroke();
  if(depth<=0)return;
  branch(cx,cy,ang-.55-rnd()*.3,len*.62,depth-1);
  branch(cx,cy,ang+.5+rnd()*.35,len*.58,depth-1)
 };
 branch(0,p.h*.35,-Math.PI/2,p.h*.7,2);
 branch(0,p.h*.35,-Math.PI*.15,p.w*.28,2);
 branch(0,p.h*.35,-Math.PI*.85,p.w*.28,2);
 c.restore()
}
function towerDrawDust(c,b){
 const p=towerScreen(b);
 c.save();
 c.globalAlpha=Math.max(0,b.alpha??1);
 c.translate(p.x,p.y);c.rotate(b.rot||0);
 c.fillStyle=towerWoodFill(b,false);
 c.beginPath();
 c.moveTo(0,-p.h/2);c.lineTo(p.w/2,p.h/2);c.lineTo(-p.w/2,p.h/3);c.closePath();
 c.fill();
 c.restore()
}
function towerDrawShard(c,b){
 const p=towerScreen(b);
 const z=towerView.zoom||1;
 const fill=towerWoodFill(b,false);
 c.save();
 c.globalAlpha=b.alpha??1;
 c.shadowColor='rgba(60,36,16,.32)';
 c.shadowBlur=8;c.shadowOffsetX=3;c.shadowOffsetY=5;
 c.translate(p.x,p.y);c.rotate(p.rot);
 const poly=b.poly||[{x:-p.w/2,y:-p.h/2},{x:p.w/2,y:0},{x:0,y:p.h/2}];
 c.beginPath();
 poly.forEach((pt,i)=>{const x=pt.x*z,y=pt.y*z;if(i)c.lineTo(x,y);else c.moveTo(x,y)});
 c.closePath();
 c.fillStyle=fill;c.fill();
 c.lineJoin='miter';
 c.strokeStyle='#f6ead8';c.lineWidth=b.kind==='fleck'?1:1.8;c.stroke();
 c.strokeStyle='#4a3728';c.lineWidth=b.kind==='fleck'?.7:1.1;c.stroke();
 c.restore()
}
function towerDrawBlock(c,b,front){
 const p=towerScreen(b);
 if(b.state==='pull')p.y-=Math.sin(Math.PI*(b.pull||0))*14*(towerView.zoom||1);
 if(front){p.w*=1.04;p.h*=1.04}
 const selected=b.id===towerView.focus||(typeof state!=='undefined'&&b.id===state.sel);
 const hover=b.id===towerView.hover;
 const fallen=towerFallSet();
 const chain=fallen?fallen.has(b.id):towerView.chain.has(b.id);
 const dim=!!(fallen&&!fallen.has(b.id));
 const fill=towerWoodFill(b,dim);
 c.save();
 c.globalAlpha=b.alpha??1;
 if(front){
  c.shadowColor='rgba(60,36,16,.38)';
  c.shadowBlur=12;
  c.shadowOffsetX=5;
  c.shadowOffsetY=8
 }
 c.translate(p.x,p.y);c.rotate(p.rot);
 const lift=b.state==='pull'?(b.pull||0):0;
 c.fillStyle=`rgba(74,48,24,${.18+lift*.22})`;
 c.fillRect(-p.w/2+2+lift*3,-p.h/2+3+lift*4,p.w,p.h);
 c.fillStyle=fill;
 c.fillRect(-p.w/2,-p.h/2,p.w,p.h);
 c.fillStyle=dim?'rgba(255,255,255,.28)':'rgba(255,255,255,.38)';
 c.fillRect(-p.w/2,-p.h/2,p.w,Math.max(3,p.h*.18));
 c.fillStyle=dim?'rgba(255,255,255,.16)':'rgba(255,255,255,.22)';
 c.fillRect(-p.w/2,-p.h/2,Math.max(3,p.w*.08),p.h);
 c.fillStyle='rgba(84,52,24,.16)';
 c.fillRect(-p.w/2,p.h/2-Math.max(3,p.h*.16),p.w,Math.max(3,p.h*.16));
 c.fillStyle='rgba(84,52,24,.12)';
 c.fillRect(p.w/2-Math.max(3,p.w*.07),-p.h/2,Math.max(3,p.w*.07),p.h);
 if(selected||hover||chain){
  c.strokeStyle=selected?'#3b2714':'#6a4520';
  c.lineWidth=selected?2.2:1.4;
  c.strokeRect(-p.w/2+.5,-p.h/2+.5,p.w-1,p.h-1)
 }
 if(b.state!=='shard'&&p.w>=28&&p.h>=14){
  c.save();
  c.beginPath();c.rect(-p.w/2+4,-p.h/2+2,p.w-8,p.h-4);c.clip();
  const fitted=towerFitLabel(c,towerShort(b.n),p.w-12,b.boss);
  if(fitted){
   c.fillStyle='#1c140e';
   c.font=(b.boss?'bold ':'')+fitted.size+'px Georgia, "Times New Roman", serif';
   c.textAlign='center';c.textBaseline='middle';
   c.fillText(fitted.text,0,1)
  }
  c.restore()
 }
 c.restore()
}
function towerPick(px,py){
 let hit=-1,best=-Infinity;
 for(const b of towerStanding()){
  const p=towerScreen(b);
  const dx=px-p.x,dy=py-p.y;
  const c=Math.cos(-p.rot),s=Math.sin(-p.rot);
  const lx=dx*c-dy*s,ly=dx*s+dy*c;
  if(Math.abs(lx)<=p.w/2&&Math.abs(ly)<=p.h/2&&p.y>best){best=p.y;hit=b.id}
 }
 return hit
}
function towerPointerDown(e){
 if(!isTower()||e.button!==0||towerView.anim)return;
 const p=towerView.point(e),id=towerPick(p.x,p.y);
 if(id>=0)towerView.canvas.setPointerCapture(e.pointerId);
 towerView.drag={id,x:p.x,y:p.y,ox:p.x,oy:p.y,moved:false,pulling:id>=0,panning:id<0,touch:e.pointerType==='touch',panX:towerView.panX,panY:towerView.panY};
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
   if(b&&b.state==='stack'){
    const dx=p.x-d.ox;
    b.pullDir=dx<0?-1:1;
    b.pull=Math.min(1.2,Math.abs(dx)/Math.max(40,b.w*towerView.zoom));
    const dir=dx<0?-1:1;
    const room=Math.min(12,Math.max(0,towerPullClearance(b,dir)));
    const shift=Math.max(-room,Math.min(room,dx/Math.max(.55,towerView.zoom)));
    b.x=b.ox+shift;
    b.y=b.oy;
    towerPaint();return
   }
  }
  if(d.panning&&d.moved){
   if(d.touch&&Math.abs(p.x-d.ox)>Math.abs(p.y-d.oy))return;
   const fit=towerFitZoom();
   if(towerView.userZoom&&towerView.zoom>fit+.01){
    const span=Math.max(0,(towerView.layoutW||0)*towerView.zoom-(towerView.w||0))/2+24;
    towerView.panX=Math.max(-span,Math.min(span,d.panX+(p.x-d.ox)))
   }else towerView.panX=0;
   towerView.panY=d.panY+(p.y-d.oy);
   towerPaint();return
  }
  return
 }
 const id=towerPick(p.x,p.y);
 towerView.canvas.style.cursor=id>=0?'pointer':'default';
 if(id!==towerView.hover){
  towerView.hover=id;
  towerView.chain=id>=0?towerChain(id):(towerView.focus>=0?towerChain(towerView.focus):new Set());
  towerPaintChrome();towerPaint()
 }
}
function towerPointerCancel(){
 const d=towerView.drag;towerView.drag=null;
 if(!d)return;
 const b=d.id>=0?towerBlock(d.id):null;
 if(b){b.pull=0;b.x=b.ox}
 if(d.panning){towerView.panX=d.panX;towerView.panY=d.panY}
 towerPaint()
}
function towerPointerUp(e){
 const d=towerView.drag;towerView.drag=null;
 if(!d)return;
 const p=towerView.point(e);
 if(d.pulling&&d.id>=0){
  const b=towerBlock(d.id);
  if(b&&b.pull>.45){b.pull=0;b.x=b.ox;towerSelect(d.id);towerPull(d.id);return}
  if(b){b.pull=0;b.x=b.ox}
 }
 if(!d.moved){
  const id=d.id>=0?d.id:towerPick(p.x,p.y);
  if(id>=0){
   if(d.touch&&towerView.focus!==id){towerSelect(id);return}
   towerSelect(id);towerPull(id)
  }else if(typeof state!=='undefined'&&state.sel>=0&&typeof closeInspector==='function')closeInspector()
 }else towerPaint()
}
function towerMoveFocus(dx,dy){
 const live=towerStanding();
 if(!live.length)return;
 let cur=live.find(b=>b.id===towerView.focus)||live.find(b=>b.id===towerView.boss)||live[0];
 if(towerView.focus<0){towerSelect(cur.id);return}
 let best=null,bestScore=Infinity;
 for(const b of live){
  if(b.id===cur.id)continue;
  const vx=b.x-cur.x,vy=b.y-cur.y;
  if(dx&&Math.sign(vx)!==dx)continue;
  if(dy&&Math.sign(vy)!==dy)continue;
  if(dx&&Math.abs(vy)>Math.abs(vx)+8)continue;
  if(dy&&Math.abs(vx)>Math.abs(vy)+blockSlack(cur,b))continue;
  const score=Math.hypot(vx,vy);
  if(score<bestScore){bestScore=score;best=b}
 }
 if(!best&&dy){
  for(const b of live){
   if(b.id===cur.id)continue;
   if(Math.sign(b.y-cur.y)!==dy)continue;
   const score=Math.abs(b.y-cur.y)*4+Math.abs(b.x-cur.x);
   if(score<bestScore){bestScore=score;best=b}
  }
 }
 if(best)towerSelect(best.id)
}
function blockSlack(a,b){return Math.max(a.w,b.w)}
function towerKey(e){
 if(!isTower())return;
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='u'||e.key==='U'){e.preventDefault();towerUndo();return}
 if(e.key==='r'||e.key==='R'){e.preventDefault();towerReset();return}
 const live=towerStanding();
 if(!live.length)return;
 if(e.key==='ArrowRight'){e.preventDefault();towerMoveFocus(1,0);return}
 if(e.key==='ArrowLeft'){e.preventDefault();towerMoveFocus(-1,0);return}
 if(e.key==='ArrowUp'){e.preventDefault();towerMoveFocus(0,1);return}
 if(e.key==='ArrowDown'){e.preventDefault();towerMoveFocus(0,-1);return}
 if(e.key==='Enter'||e.key==='p'||e.key==='P'||e.key===' '){
  if(e.repeat)return;
  const id=towerTarget();
  if(id<0||!towerView.remaining.includes(id))return;
  e.preventDefault();towerPull(id);return
 }
 if(e.key==='i'||e.key==='I'){
  const id=towerTarget();
  if(id>=0&&typeof inspect==='function'){e.preventDefault();inspect(id)}
 }
}
function towerLaunch(name,push=true){
 const resolved=towerResolveRoot(name);
 if(!resolved)return;
 if(!isTower()&&typeof showLayout==='function')showLayout('tower',-1,false);
 towerSetRoot(resolved,false);
 if(push&&typeof updateURL==='function')updateURL(true);
 if(typeof el==='function')el('towercanvas')?.focus?.({preventScroll:true})
}

if(typeof globalThis!=='undefined'){
 Object.assign(globalThis,{
  TOWER_FLAGSHIPS,towerCone,towerDepends,towerUsersIn,towerSample,towerSampledDepth,
  towerLongestChain,towerDirectDeps,towerNontrivialDeps,towerPathCounts,towerDiamondStats,
  towerAltChain,towerKeystones,towerPairIndex,towerCollapse,towerImpactText,towerSampleLabel,
  towerResolveRoot,isTower,towerView,towerShow,towerHide,towerCommitAnim,
  towerSetRoot,towerLaunch,towerPull,towerTarget,towerCanPull,towerChain,
  towerPlacements,towerHasseEdges,towerUndo,towerReset,towerKey,towerLayout
 })
}
