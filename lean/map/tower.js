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
 const narrow=typeof window!=='undefined'&&window.innerWidth<520;
 const ids=towerSample(graph,boss,narrow?20:TOWER_MAX);
 towerView.remaining=ids.slice();
 towerView.fallen=[];
 towerView.coneSize=towerCone(graph,boss).size;
 towerView.sampleSize=ids.length;
 towerView.perRow=0;towerView.userPan=false;towerView.userZoom=false;
 towerLayout();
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
 let cursor=0,maxD=0,topY=blockH;
 for(const root of roots){
  const tree=towerPyramidTree(graph,root,allow,allow.length);
  const depth=new Map();
  const walkD=(id,d)=>{depth.set(id,d);for(const c of tree.kids.get(id)||[])walkD(c,d+1)};
  walkD(root,0);
  const localMax=Math.max(0,...tree.keep.map(id=>depth.get(id)||0));
  maxD=Math.max(maxD,localMax);
  const label=new Map(tree.keep.map(id=>{
   const raw=towerLabelWidth(graph,id,boss,mobile);
   return [id,Math.max(mobile?34:48,Math.round(raw*widthScale))]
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
   towerPlace(blocks,graph,id,boss,left+w/2,yBot+h/2,w,h);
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
 return {blocks,top:topY+18,supports:contacts,layoutW:Math.max(0,maxX-minX),rows:maxD+1}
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
 towerView.blocks=towerView.blocks.filter(b=>b.state!=='gone'&&b.state!=='debris'&&b.state!=='wait'&&b.state!=='shard');
 towerView.topTo=null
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
 const sample=towerSampleLabel(towerView.sampleSize,cone);
 el('heading').innerHTML=boss
  ?`<span class="stats"><b>${esc(towerShort(boss))}</b> · <b>${standing}</b> · cone ${fmt(cone)}${sample?' · '+esc(sample):''}</span>`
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
 if(towerView.missingRoot)return 'No result named '+towerView.missingRoot+' is in this snapshot. Search any theorem, or choose a flagship tower.';
 if(towerView.boss<0)return 'Search any theorem, or choose a flagship tower.';
 if(!towerView.remaining.length)return 'The tower is empty. Undo or Reset to restore the stack.';
 const bossStanding=towerView.remaining.includes(towerView.boss);
 if(!bossStanding)return 'The boss theorem fell. Undo or Reset to restore the stack.';
 if(towerView.remaining.length===1)return 'This result has no other recorded dependencies in the index.';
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
 towerStop();towerRebuild();towerView.history=[];towerClearImpact();
 towerView.focus=towerView.boss;towerView.hover=-1;towerView.chain=towerChain(towerView.boss);towerSyncCursor();
 if(typeof state!=='undefined'&&state.sel>=0&&towerView.boss>=0&&typeof inspect==='function')inspect(towerView.boss,false);
 towerPaintChrome();towerPaint()
}
function towerUndo(){
 const prev=towerView.history.pop();
 if(!prev)return;
 towerStop();towerClearImpact();
 towerView.remaining=prev.remaining;towerView.fallen=prev.fallen;
 towerView.focus=towerView.remaining.includes(towerView.boss)?towerView.boss:towerView.remaining[0]??-1;towerView.hover=-1;
 towerView.chain=towerView.focus>=0?towerChain(towerView.focus):new Set();
 if(typeof state!=='undefined'&&state.sel>=0&&towerView.focus>=0&&typeof inspect==='function')inspect(towerView.focus,false);
 towerLayout();towerSyncCursor();towerPaintChrome();towerPaint()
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
  const vy=-(6.6+(block.id%5)*.5);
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
  collisionFilter:dynamic?{category:0x0002,mask:0x0002|0x0004}:{category:0x0001,mask:0}
 });
 block.body=body;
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
 const floor=M.Bodies.rectangle(w/2,h-2,w+2400,28,{isStatic:true,friction:.62,restitution:.22,collisionFilter:{category:0x0004,mask:0x0002}});
 M.Composite.add(engine.world,floor);
 towerView.matter={engine,floor,acc:0,floorY:h-16}
}
function towerReleaseMatter(block){
 const M=towerMatterLib();
 if(!M||!towerView.matter||!block.body)return;
 M.Body.setStatic(block.body,false);
 M.Body.set(block.body,{friction:.45,restitution:.12,frictionAir:.01,density:.002});
 if(block.startScreenY==null)block.startScreenY=block.body.position.y
}
function towerBridgeGap(block){
 const bottom=block.y-block.h/2;
 const supports=towerView.blocks.filter(other=>{
  if(other.id===block.id||other.state!=='stack')return false;
  const top=other.y+other.h/2;
  const overlap=Math.min(block.x+block.w/2,other.x+other.w/2)-Math.max(block.x-block.w/2,other.x-other.w/2);
  return overlap>4&&Math.abs(bottom-top)<3
 }).sort((a,b)=>a.x-b.x);
 for(let i=0;i<supports.length-1;i++){
  const gapL=supports[i].x+supports[i].w/2,gapR=supports[i+1].x-supports[i+1].w/2;
  if(gapR-gapL>8)return (gapL+gapR)/2
 }
 return null
}
function towerSplitBridge(block){
 const gap=towerBridgeGap(block);
 if(gap==null||block.w<160)return;
 const leftW=gap-1-(block.x-block.w/2),rightW=(block.x+block.w/2)-(gap+1);
 if(leftW<36||rightW<36)return;
 const left={...block,w:leftW,x:block.x-block.w/2+leftW/2,half:'L',body:null,startScreenY:null};
 const right={...block,w:rightW,x:block.x+block.w/2-rightW/2,half:'R',body:null,startScreenY:null};
 left.ox=left.x;right.ox=right.x;
 const index=towerView.blocks.indexOf(block);
 towerView.blocks.splice(index,1,left,right)
}
function towerSupportedFully(block){
 const bottom=(block.oy??block.y)-block.h/2;
 let covered=0;
 for(const other of towerView.blocks){
  if(other.id===block.id||other.state==='gone'||other.state==='debris')continue;
  const top=(other.oy??other.y)+other.h/2;
  if(Math.abs(bottom-top)>3)continue;
  const overlap=Math.min((block.ox??block.x)+block.w/2,(other.ox??other.x)+other.w/2)-Math.max((block.ox??block.x)-block.w/2,(other.ox??other.x)-other.w/2);
  if(overlap>0)covered+=overlap
 }
 return covered>block.w*.82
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
 towerView.collapseHeadroom=110;
 towerView.h=(towerView.h||640)+110;
 if(towerView.canvas){towerView.canvas.height=Math.round(towerView.h*(window.devicePixelRatio||1));towerView.canvas.style.height=towerView.h+'px'}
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
function towerCorners(b){
 const c=Math.cos(b.rot||0),s=Math.sin(b.rot||0),hw=b.w/2,hh=b.h/2;
 return [[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([lx,ly])=>({
  x:b.x+lx*c+ly*s,
  y:b.y-lx*s+ly*c
 }))
}
function towerAxes(corners){
 const axes=[];
 for(let i=0;i<corners.length;i++){
  const a=corners[i],b=corners[(i+1)%corners.length];
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
  axes.push({x:-dy/len,y:dx/len})
 }
 return axes
}
function towerProject(corners,axis){
 let min=Infinity,max=-Infinity;
 for(const p of corners){
  const d=p.x*axis.x+p.y*axis.y;
  if(d<min)min=d;if(d>max)max=d
 }
 return {min,max}
}
function towerSat(a,b){
 const ca=towerCorners(a),cb=towerCorners(b);
 let best=Infinity,nx=0,ny=1;
 for(const axis of towerAxes(ca).concat(towerAxes(cb))){
  const pa=towerProject(ca,axis),pb=towerProject(cb,axis);
  const overlap=Math.min(pa.max,pb.max)-Math.max(pa.min,pb.min);
  if(overlap<=0)return null;
  if(overlap<best){
   best=overlap;nx=axis.x;ny=axis.y;
   const ac=(pa.min+pa.max)/2,bc=(pb.min+pb.max)/2;
   if(ac<bc){nx=-nx;ny=-ny}
  }
 }
 return {depth:best,nx,ny}
}
function towerInvInertia(b){
 return 12/Math.max(1,b.w*b.w+b.h*b.h)
}
function towerContactPoint(dyn,other){
 const corners=towerCorners(dyn);
 let best=null,bestPen=-Infinity;
 const oc=Math.cos(-(other.rot||0)),os=Math.sin(-(other.rot||0));
 for(const p of corners){
  const dx=p.x-other.x,dy=p.y-other.y;
  const lx=dx*oc+dy*os,ly=-dx*os+dy*oc;
  const pen=Math.min(other.w/2-Math.abs(lx),other.h/2-Math.abs(ly));
  if(pen>bestPen){bestPen=pen;best=p}
 }
 return best||{x:dyn.x,y:dyn.y}
}
function towerApplyImpulse(dyn,other,hit,restitution,share){
 const point=towerContactPoint(dyn,other);
 const rx=point.x-dyn.x,ry=point.y-dyn.y;
 const invI=towerInvInertia(dyn);
 const otherDyn=other.state==='debris';
 const orx=point.x-other.x,ory=point.y-other.y;
 const oInvI=otherDyn?towerInvInertia(other):0;
 const rvx=(dyn.vx||0)-(other.vx||0)-(dyn.spin||0)*ry+(other.spin||0)*ory;
 const rvy=(dyn.vy||0)-(other.vy||0)+(dyn.spin||0)*rx-(other.spin||0)*orx;
 const vn=rvx*hit.nx+rvy*hit.ny;
 if(vn>=0)return;
 const rn=rx*hit.ny-ry*hit.nx;
 const orn=orx*hit.ny-ory*hit.nx;
 const denom=1+(otherDyn?1:0)+invI*rn*rn+oInvI*orn*orn;
 const j=-(1+restitution)*vn/denom;
 const ix=j*hit.nx,iy=j*hit.ny;
 dyn.vx+=ix*share;dyn.vy+=iy*share;
 dyn.spin-=invI*(rx*iy-ry*ix)*share;
 if(otherDyn){
  other.vx-=ix*share;other.vy-=iy*share;
  other.spin+=oInvI*(orx*iy-ory*ix)*share
 }
 const tx=-hit.ny,ty=hit.nx;
 const vt=rvx*tx+rvy*ty;
 const jt=Math.max(-Math.abs(j)*.42,Math.min(Math.abs(j)*.42,-vt/denom));
 dyn.vx+=jt*tx*share;dyn.vy+=jt*ty*share;
 dyn.spin-=invI*(rx*jt*ty-ry*jt*tx)*share;
 if(otherDyn){
  other.vx-=jt*tx*share;other.vy-=jt*ty*share;
  other.spin+=oInvI*(orx*jt*ty-ory*jt*tx)*share
 }
}
function towerProjectPair(a,b,hit,share){
 const slop=.05;
 const depth=Math.max(0,hit.depth-slop);
 a.x+=hit.nx*depth*share;
 a.y+=hit.ny*depth*share;
 if(b.state==='debris'){
  b.x-=hit.nx*depth*share;
  b.y-=hit.ny*depth*share
 }
}
function towerStaticBody(other){
 return {x:other.x,y:other.y,w:other.w,h:other.h,rot:0,state:'stack',vx:0,vy:0,spin:0}
}
function towerPushOutOfStatic(b,standing){
 for(let n=0;n<16;n++){
  let moved=false;
  for(const other of standing){
   const body=towerStaticBody(other);
   const hit=towerSat(b,body);
   if(!hit||hit.depth<=.04)continue;
   const beforeX=b.x,beforeY=b.y;
   b.x+=hit.nx*(hit.depth+.02);
   b.y+=hit.ny*(hit.depth+.02);
   if(towerSat(b,body)){
    b.x=beforeX;b.y=beforeY;
    if(b.y>=other.y){
     const top=other.y+other.h/2;
     const minY=Math.min(...towerCorners(b).map(p=>p.y));
     b.y+=Math.max(hit.depth, top-minY)+.02
    }else b.x+=(b.x<other.x?-1:1)*(hit.depth+.02)
   }
   moved=true
  }
  const floor=Math.min(...towerCorners(b).map(p=>p.y));
  if(floor<0){b.y-=floor;moved=true}
  if(!moved)break
 }
}
function towerSolveContacts(){
  const standing=towerView.blocks.filter(b=>b.state==='stack'||b.state==='wait'||b.state==='pull');
 const survivors=towerView.blocks.filter(b=>b.state==='stack'||b.state==='wait'||b.state==='pull');
 const debris=towerView.blocks.filter(b=>b.state==='debris'&&!b.fade);
 for(let iter=0;iter<10;iter++){
  for(const b of debris){
   for(const other of standing){
    const hit=towerSat(b,towerStaticBody(other));
    if(!hit)continue;
    towerProjectPair(b,other,hit,1);
    if(iter===0)towerApplyImpulse(b,towerStaticBody(other),hit,.24,1)
   }
  }
  for(let i=0;i<debris.length;i++)for(let j=i+1;j<debris.length;j++){
   const a=debris[i],c=debris[j];
   const hit=towerSat(a,c);
   if(!hit)continue;
   towerProjectPair(a,c,hit,.5);
   if(iter===0)towerApplyImpulse(a,c,hit,.22,.5)
  }
  for(const b of debris)towerPushOutOfStatic(b,standing)
 }
 for(let n=0;n<24;n++){
  let stuck=false;
  for(const b of debris){
   for(const other of survivors){
    const hit=towerSat(b,towerStaticBody(other));
    if(!hit||hit.depth<=.04)continue;
    b.x+=hit.nx*(hit.depth+.03);
    b.y+=hit.ny*(hit.depth+.03);
    stuck=true
   }
   const floor=Math.min(...towerCorners(b).map(p=>p.y));
   if(floor<0){b.y-=floor;stuck=true}
  }
  if(!stuck)break
 }
 for(const b of debris){
  for(let n=0;n<12;n++){
   const hit=standing.some(other=>{
    const found=towerSat(b,towerStaticBody(other));
    return found&&found.depth>1
   });
   if(!hit)break;
   b.rot*=.5;
   if(Math.abs(b.rot)<.01)b.rot=0;
   towerPushOutOfStatic(b,standing)
  }
 }
}
function towerDrawnCorners(block){
 const p=towerScreen(block);
 const c=Math.cos(p.rot),s=Math.sin(p.rot),hw=p.w/2,hh=p.h/2;
 return [[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]].map(([lx,ly])=>({x:p.x+lx*c-ly*s,y:p.y+lx*s+ly*c}))
}
function towerDrawnOverlap(a,b){
 const ca=towerDrawnCorners(a),cb=towerDrawnCorners(b),axes=[];
 for(const corners of [ca,cb]){
  for(let i=0;i<4;i++){
   const p=corners[i],q=corners[(i+1)%4],dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1;
   axes.push({x:-dy/len,y:dx/len})
  }
 }
 let best=Infinity,nx=0,ny=1;
 for(const axis of axes){
  let amin=Infinity,amax=-Infinity,bmin=Infinity,bmax=-Infinity;
  for(const p of ca){const d=p.x*axis.x+p.y*axis.y; if(d<amin)amin=d; if(d>amax)amax=d}
  for(const p of cb){const d=p.x*axis.x+p.y*axis.y; if(d<bmin)bmin=d; if(d>bmax)bmax=d}
  const overlap=Math.min(amax,bmax)-Math.max(amin,bmin);
  if(overlap<=0)return null;
  if(overlap<best){
   best=overlap;nx=axis.x;ny=axis.y;
   const ac=(amin+amax)/2,bc=(bmin+bmax)/2;
   if(ac<bc){nx=-nx;ny=-ny}
  }
 }
 return {depth:best,nx,ny}
}
function towerSeparateDrawn(block){
 const M=towerMatterLib();
 for(let n=0;n<6;n++){
  let moved=false;
  for(const other of towerView.blocks){
   if(other.id===block.id||other.state==='gone'||other.state==='debris')continue;
   const hit=towerDrawnOverlap(block,other);
   if(!hit||hit.depth<1.2)continue;
   if(Math.abs(block.rot||0)>.001){
    block.rot=0;
    if(M&&block.body)M.Body.setAngle(block.body,0);
   }
   const p=towerScreen(block);
   let sx=p.x+hit.nx*hit.depth, sy=p.y+hit.ny*hit.depth;
   if(block.startScreenY!=null&&sy<block.startScreenY-10)sy=block.startScreenY-10;
   const world=towerWorldFromScreen(sx,sy);
   block.x=world.x;block.y=world.y;
   if(M&&block.body)M.Body.setPosition(block.body,{x:sx,y:sy});
   moved=true
  }
  if(!moved)break
 }
}
function towerFloorY(){
 return towerView.matter&&towerView.matter.floorY!=null?towerView.matter.floorY:(towerView.h||640)-16
}
function towerShatter(block){
 const M=towerMatterLib();
 if(!M||!towerView.matter||!block.body||block.shattered)return;
 const speed=Math.hypot(block.body.velocity.x,block.body.velocity.y);
 block.shattered=true;
 const count=3+(block.id%3);
 const px=block.body.position.x,py=block.body.position.y;
 const vx=block.body.velocity.x,vy=block.body.velocity.y;
 M.Composite.remove(towerView.matter.engine.world,block.body);
 block.body=null;
 if(speed<2.4){
  block.state='debris';
  block.fade=1;
  block.shattered=true;
  return
 }
 block.state='gone';
 const z=towerView.zoom||1;
 for(let i=0;i<count;i++){
  const ang=-Math.PI/2+(i-(count-1)/2)*.55;
  const shard={
   id:'shard-'+block.id+'-'+i,n:block.n,boss:false,state:'shard',
   w:Math.max(22,block.w/(count*.55)),h:Math.max(12,block.h*.55),
   x:block.x,y:block.y,ox:block.x,oy:block.y,rot:block.rot||0,
   alpha:1,fade:0,born:towerView.anim?towerView.anim.t:0,body:null
  };
  const body=M.Bodies.rectangle(px+(i-(count-1)/2)*10*z,py-4,Math.max(6,shard.w*z-1),Math.max(6,shard.h*z-1),{
   friction:.4,restitution:.34,frictionAir:.012,density:.0016,
   collisionFilter:{category:0x0002,mask:0x0002|0x0004}
  });
  M.Body.setVelocity(body,{x:vx+Math.cos(ang)*(2.2+i*.35),y:Math.min(-1.2,vy*.25)+Math.sin(ang)*1.4});
  M.Body.setAngularVelocity(body,(i%2?1:-1)*(.08+i*.02));
  shard.body=body;
  M.Composite.add(towerView.matter.engine.world,body);
  towerView.blocks.push(shard)
 }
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
   const maxRise=b.startScreenY-90;
   let sx=Math.max(18,Math.min((towerView.w||800)-18,p.x));
   let sy=p.y;
   if(sy<maxRise){sy=maxRise;if(b.body.velocity.y<0)M.Body.setVelocity(b.body,{x:b.body.velocity.x,y:.4})}
   if(sx!==p.x||sy!==p.y){
    const world=towerWorldFromScreen(sx,sy);
    b.x=world.x;b.y=world.y;
    M.Body.setPosition(b.body,{x:sx,y:sy})
   }
  }
  const lowest=Math.max(...towerDrawnCorners(b).map(p=>p.y));
  if(b.state==='debris'&&!b.shattered&&lowest>=floorY-2&&(b.fell||b.body.velocity.y>1.2)){
   towerShatter(b);
   moving=true;
   continue
  }
  if(lowest>floorY+8){
   const sy=towerScreen(b).y-(lowest-floorY);
   const world=towerWorldFromScreen(towerScreen(b).x,sy);
   b.y=world.y;
   M.Body.setPosition(b.body,{x:b.body.position.x,y:sy});
   if(b.body.velocity.y>0)M.Body.setVelocity(b.body,{x:b.body.velocity.x,y:0})
  }
  const age=b.state==='shard'?now-(b.born||0):0;
  if(b.state==='shard'&&age>1900)b.fade=1;
  if(b.state==='debris'&&now-(b.born||0)>2600)b.fade=1;
  if(b.state==='debris'&&b.shattered)b.state='gone';
  if(b.fade){
   b.alpha=Math.max(0,(b.alpha??1)-dt*2.4);
   if(b.alpha<=.04){
    if(b.body)M.Composite.remove(towerView.matter.engine.world,b.body);
    b.body=null;b.state='gone'
   }
  }
  if(b.state==='debris'||b.state==='shard')moving=true
 }
 return moving||towerView.blocks.some(b=>b.state==='wait')
}
function towerStepDebris(dt){
 const G=1650;
 const debris=towerView.blocks.filter(b=>b.state==='debris');
 for(const b of debris){
  if(b.fade){
   b.alpha=Math.max(0,b.alpha-dt*.7);
   if(b.alpha<=.04)b.state='gone';
   continue
  }
  b.vy-=G*dt;
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  b.spin=Math.max(-1.6,Math.min(1.6,b.spin));
  b.rot+=b.spin*dt;
  b.spin*=Math.max(0,1-dt*.8)
 }
 towerSolveContacts();
 let moving=false;
 for(const b of debris){
  if(b.state!=='debris')continue;
  const slow=Math.hypot(b.vx,b.vy)<28&&Math.abs(b.spin)<.45;
  if(slow)b.rest=(b.rest||0)+dt;else b.rest=0;
  if(b.rest>1.15)b.fade=1;
  const half=(towerView.layoutW||800)/2;
  if(b.y<-80||b.x<-half-420||b.x>half+420)b.fade=1;
  if(!b.fade||b.alpha>.04)moving=true
 }
 return moving||towerView.blocks.some(b=>b.state==='wait')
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
   towerView.blocks=towerView.blocks.filter(b=>b.state!=='gone'&&b.state!=='debris'&&b.state!=='wait'&&b.state!=='shard');
   towerView.anim=null;
   if(towerView.collapseHeadroom){towerView.collapseHeadroom=0;towerView.resize()}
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
 if(towerView.remaining.length&&(nextPer!==towerView.perRow||towerView.fitWidth!==width)){
  towerView.perRow=nextPer;towerView.fitWidth=width;towerLayout()
 }
 const content=Math.ceil((towerView.top||180)+56);
 const mobile=typeof window!=='undefined'&&window.innerWidth<=740;
 const minH=mobile?Math.max(180,content):360;
 const maxH=Math.round(((typeof window!=='undefined'&&window.innerHeight)||800)*(mobile?.78:.58));
 const height=Math.max(minH,Math.min(maxH,content));
 const needW=Math.ceil((towerView.layoutW||0)+28);
 if(!towerView.userZoom){
  towerView.zoom=needW>stage.clientWidth?Math.min(1,(stage.clientWidth-16)/needW):1
 }
 towerView.panX=0;
 const drawnH=Math.ceil((towerView.top||180)*(towerView.zoom||1)+56);
 stage.style.height=height+'px';
 stage.style.overflowY=drawnH>height?'auto':'hidden';
 stage.style.overflowX='hidden';
 stage.scrollLeft=0;
 const w=stage.clientWidth,h=Math.max(height,drawnH);
 const scale=Math.min(2,(typeof window!=='undefined'&&window.devicePixelRatio)||1);
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
 canvas.style.width=w+'px';canvas.style.height=h+'px';
 canvas.style.position='relative';canvas.style.inset='auto';
 towerView.ctx.setTransform(scale,0,0,scale,0,0);
 towerView.w=w;towerView.h=h;
 towerPaint();
 towerCue(stage,drawnH>height)
};
towerView.zoomBy=function(f){towerView.userZoom=true;towerView.zoom=Math.max(.45,Math.min(2.1,towerView.zoom*f));towerPaintChrome();towerView.resize()};
towerView.fit=function(){towerView.userZoom=false;towerView.panX=0;towerView.panY=0;towerView.userPan=false;towerPaintChrome();towerView.resize()};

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
 for(const b of towerLive())if(b.state==='debris'||b.state==='shard')towerDrawBlock(c,b,true);
 if(towerView.boss<0){
  c.fillStyle='#000';c.font='22px Georgia, "Times New Roman", serif';c.textAlign='center';
  c.fillText(towerView.missingRoot?'That theorem is not in this snapshot':'Raise a proof tower',w/2,h*.42);
  c.font='15px Georgia, "Times New Roman", serif';c.fillStyle='#485365';
  c.fillText(towerView.missingRoot?'Search any theorem, or choose a flagship tower.':'Choose a flagship theorem, or search for any result.',w/2,h*.42+28)
 }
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
    b.x=b.ox+dx/Math.max(.55,towerView.zoom);
    towerPaint();return
   }
  }
  if(d.panning&&d.moved){
   if(d.touch&&Math.abs(p.x-d.ox)>Math.abs(p.y-d.oy))return;
   towerView.panX=0;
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
