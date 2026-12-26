'use strict';
// This is a separate, lazy graph. The main map's positions, counts and
// definition of depth are unchanged even after this view has been visited.
const foundations={
 examples:[
  ['PhyslibElectromagnetism.integral_laplacian_mul_coulombPotential','Coulomb potential'],
  ['PhyslibElectromagnetism.vacuumImpedance_pos','Vacuum impedance'],
  ['PhysLibRelativity.SR.doppler_forward','Doppler shift'],
  ['PhyslibInterop.photon_gap','Photon gap']
 ],
 differing:['Dimension','WithDim.mk','WithDim.val','Maxwell.VectorField'],
 audit(name){
  if(!this.differing.includes(name))return '';
  return `<div class="f-audit"><b>Two axiom reports differ</b>
   <p>Lean 4.36.0 reports no axioms for this entry with <code>#print axioms</code>. Following the compiled constants without Lean’s imported axiom table reaches <code>propext</code>, <code>Classical.choice</code> and <code>Quot.sound</code>.</p>
   <a href="data/VerifyAudit.lean" download>Download the Lean check</a></div>`
 },
 active(){return state.view==='map'&&state.method==='graph'&&state.layout==='foundations'},
 query(root=this.root,to=this.to){
  if(!root)return flow.query();
  return '?root='+encodeURIComponent(root)+(to?'&to='+encodeURIComponent(to):'')
 },
 link(root,label){
  return `<a href="#map/foundations${esc(this.query(root,''))}" data-base="${esc(root)}">${esc(label)}</a>`
 },
 open(name,to='',push=true){
  this.root=name||this.examples[0][0];this.to=to;
  flow.lastRoot=this.root;
  navigate('map','graph',false,'foundations');
  if(push){updateURL(true);window.scrollTo?.(0,0)}
 },
 async load(){
  const data=await json('data/foundations.json');
  this.libs=[...repos,...data.sources.map(([name,repo,rev,prefix])=>({name,repo,rev,prefix}))];
  this.byName=new Map();
  this.items=data.rows.map(([name,m,line,k,out],i)=>{
   const [module,lib]=data.modules[m],kind=data.kinds[k];
   this.byName.set(name,i);
   // Each row holds sorted destination IDs as deltas. The bottom three
   // bits encode references from the type, body and folded helpers.
   let id=0;
   for(let j=0;j<out.length;j++){
    const entry=out[j];id+=entry>>>3;out[j]=(id<<3)|(entry&7)
   }
   return {i,name,module,lib,line,kind,out}
  })
 },
 // Breadth-first search counts a shared dependency once. Recording just the
 // first parent makes a shortest route cheap to reconstruct, even with cycles.
 walk(root){
  const size=this.items.length,dist=new Int32Array(size).fill(-1),prev=new Int32Array(size),from=new Uint8Array(size);
  const queue=[root.i],counts=new Map(),all=Array(6).fill(0);
  dist[root.i]=0;
  for(let h=0;h<queue.length;h++){
   const i=queue[h];
   for(const edge of this.items[i].out){
    const j=edge>>>3;
    if(dist[j]!==-1)continue;
    dist[j]=dist[i]+1;prev[j]=i;from[j]=edge&7;queue.push(j);
    const lib=this.items[j].lib,d=Math.min(5,dist[j]);
    if(!counts.has(lib))counts.set(lib,Array(6).fill(0));
    const cells=counts.get(lib);
    cells[d]++;cells[0]++;all[d]++;all[0]++
   }
  }
  counts.set(-1,all);
  // Within a distance, put mathematical results ahead of implicit machinery.
  const order={theorem:0,axiom:1,def:2,structure:3,abbrev:4};
  const ids=queue.slice(1).sort((a,b)=>dist[a]-dist[b]||
   (order[this.items[a].kind]??5)-(order[this.items[b].kind]??5));
  this.tree={root,dist,prev,from,counts,ids};
  this.axioms=ids.filter(i=>this.items[i].kind==='axiom')
 },
 source(n){
  const repo=this.libs[n.lib];
  const path=n.module==='Combined'?'interop/combined/Combined.lean':(repo.prefix||'')+n.module.replaceAll('.','/')+'.lean';
  return link(repoURL(repo)+'/blob/'+repo.rev+'/'+path+(n.line?'#L'+n.line:''),'Source')
 },
 async render(page){
  if(!this.root)return flow.render(page);
  const samples=this.examples.map(([n,label])=>n===this.root?`<b>${label}</b>`:this.link(n,label)).join(' · ');
  page.innerHTML=`<div id="foundations"><p class="f-views"><a href="#map/foundations${esc(flow.query())}" data-flow-back>Library connections</a> · <b>Trace one result</b></p><p class="f-examples">Try ${samples}</p>
   <div id="f-body"><p role="status">Loading compiled dependencies…</p></div></div>`;
  const box=el('f-body');
  try{
   if(!this.pending)this.pending=this.load();
   await this.pending
  }catch{
   this.pending=null;
   if(box.isConnected)box.innerHTML=`<p role="alert">Could not load the dependency index.</p><button data-foundation="retry">Retry</button>`;
   return
  }
  if(!box.isConnected||!this.active())return;
  const root=this.items[this.byName.get(this.root)];
  if(!root){
   const n=nodes[idx.get(this.root)];
   box.innerHTML=`<h2>${esc(n?.name||'Result unavailable')}</h2>
    <p class="text">${n?'This entry is outside the combined Lean build. Its upstream dependencies are unknown here.':'No compiled declaration was found under this name.'} Choose an example above or search for another result.</p>
    ${n?`<p><a href="#map?result=${encodeURIComponent(n.name)}" data-foundation="grid">Read the indexed result</a></p>`:''}`;
   return
  }
  if(this.tree?.root!==root)this.walk(root);
  const {counts,dist,ids}=this.tree;
  this.lib=-1;this.distance=0;this.limit=16;
  const total=counts.get(-1)[0];
  const about=`<details class="f-notes text"><summary>What counts as a dependency?</summary>
   <p>Lean 4.36.0 recorded constant references in types, constructor signatures, proofs and definitions. The index includes implicit arguments and typeclass instances. A step follows a reference to the next displayed declaration, passing through private or generated helpers without a displayed entry. The source links use the revisions from the combined build.</p>
   <p>Distance is the fewest displayed steps from the starting result. Shared dependencies count once, at their nearest distance. A path shows one way to reach a declaration. It does not establish that every proof needs that declaration.</p>
   <p>Coverage includes 8,972 of the 8,980 map entries and their dependencies, for ${fmt(this.items.length)} displayed declarations in total. The other eight entries were outside the combined build. Only the part of each upstream library reached by these results is included.</p>
   <p>Four entries reach axioms that Lean’s imported axiom table omits. See ${this.differing.map(n=>this.link(n,n)).join(', ')}. The <a href="data/VerifyAudit.lean" download>Lean check</a> compares both reports using an adaptation of Lean’s <a href="https://github.com/leanprover/lean4/blob/611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9/src/Lean/Util/CollectAxioms.lean">axiom collector</a> (<a href="notices/Apache-2.0.txt">Apache 2.0</a>).</p></details>`;
  const source=this.libs[root.lib];
  box.innerHTML=`<div class="f-title"><div><h2>${esc(root.name)}</h2>
   <small>${esc(source.name)} · ${esc(kindLabel(root.kind))} · ${this.source(root)}${idx.has(root.name)?` · <a href="#map?result=${encodeURIComponent(root.name)}" data-foundation="grid">Show on grid</a>`:''} · ${action('copylink','Copy link')}${total?'<span class="f-jump"> · <button class="textlink" data-foundation="path">View path</button></span>':''}</small></div>
   <p><b>${fmt(counts.get(-1)[1])}</b> one step away · <b>${fmt(total)}</b> in total</p></div>
   ${this.audit(root.name)}
   ${total?`<div class="f-columns">
    <section class="f-index" aria-label="Dependencies">
     <h3>Dependencies by distance</h3>
     <p class="f-hint">Choose a count to filter by library and number of steps.</p>
     <div class="wide" id="f-matrix">${this.matrix()}</div>
     <div id="f-browse"><label for="f-search"><b>Find a dependency</b></label>
      <input type="search" id="f-search" placeholder="Lean name or module" autocomplete="off" spellcheck="false">
      <p class="f-results"><span id="f-count" aria-live="polite"></span><button class="textlink" data-foundation="clear" hidden>Clear filters</button></p></div>
     <div id="f-rows"></div>
    </section>
    <section id="f-route" tabindex="-1" aria-label="Dependency path"></section>
   </div>`:'<p>No further constant references were found in this declaration.</p>'}${about}`;
  if(!total)return;
  const requested=this.byName.get(this.to);
  const first=this.axioms.find(i=>this.items[i].name==='Classical.choice')??this.axioms[0]??ids[0];
  this.dest=dist[requested]>0?requested:first;
  this.invalid=!!this.to&&!(dist[requested]>0);
  el('f-search').oninput=()=>{this.limit=16;this.results()};
  this.results();this.path();
  if(this.to&&page.clientWidth&&page.clientWidth<=960)el('f-route').scrollIntoView({block:'start'})
 },
 matrix(){
  const {counts}=this.tree;
  const names=['All','1','2','3','4','5+'];
  const max=Math.max(...[...counts.entries()].filter(([k])=>k!==-1).flatMap(([,a])=>a.slice(1)));
  const libraries=[6,12,13,...[...counts.keys()].filter(k=>k>=0&&![6,12,13].includes(k)).sort((a,b)=>a-b),-1].filter(k=>counts.has(k));
  return `<table aria-label="Distinct declarations by library and shortest distance"><thead><tr><th scope="col">Library</th>${[1,2,3,4,5,0].map(d=>`<th scope="col">${names[d]}</th>`).join('')}</tr></thead>
   <tbody>${libraries.map(lib=>{
    const title=lib<0?'All libraries':this.libs[lib].name;
    return `<tr><th scope="row">${lib<0?'':dot(lib)}${esc(title)}</th>${[1,2,3,4,5,0].map(d=>{
     const n=counts.get(lib)[d],a=d&&lib>=0 ? .04+.21*Math.sqrt(n/max) : 0;
     const tip=title+', '+(d===0?'all distances':names[d]+(d===1?' step':' steps'))+', '+fmt(n)+' declarations';
     return `<td>${n?`<button type="button" style="--density:${a.toFixed(3)}" aria-pressed="${lib<0&&!d}" aria-label="${esc(tip)}" title="${esc(tip)}" data-lib="${lib}" data-dist="${d}">${fmt(n)}</button>`:'<span>–</span>'}</td>`
    }).join('')}</tr>`
   }).join('')}</tbody></table>`
 },
 filter(lib,d){
  this.lib=lib;this.distance=d;this.limit=16;
  for(const b of el('f-matrix').querySelectorAll('[data-dist]'))b.setAttribute('aria-pressed',String(+b.dataset.lib===lib&&+b.dataset.dist===d));
  this.results()
 },
 results(){
  const {ids,dist}=this.tree,d=this.distance,k=this.lib;
  const q=normalise(el('f-search').value),terms=q.split(' ');
  const matches=ids.filter(i=>{
   const n=this.items[i];
   if(k>=0&&k!==n.lib||d&&Math.min(5,dist[i])!==d)return false;
   if(!q)return true;
   n.search??=normalise(n.name+' '+n.module);
   return terms.every(t=>n.search.includes(t))
  });
  if(q){
   const exact=matches.findIndex(i=>normalise(this.items[i].name)===q);
   if(exact>0)matches.unshift(matches.splice(exact,1)[0])
  }
  const desc=[fmt(matches.length)+(matches.length===1?' result':' results'),k>=0?this.libs[k].name:'',d?(d===5?'5+':d)+(d===1?' step':' steps'):''];
  el('f-count').textContent=desc.filter(Boolean).join(' · ');
  el('f-browse').querySelector('button').hidden=!(d||q||k>=0);
  el('f-rows').innerHTML=matches.length?`<ol class="plain">${matches.slice(0,this.limit).map(i=>{
   const n=this.items[i];
   return `<li><button class="textlink" data-dest="${i}" aria-pressed="${i===this.dest}">${esc(n.name)}</button>
     <small>${dot(n.lib)}${esc(this.libs[n.lib].name)} · ${kindLabel(n.kind)} · ${dist[i]} ${dist[i]===1?'step':'steps'}</small></li>`
  }).join('')}</ol>${matches.length>this.limit?'<button data-foundation="more">Show more</button>':''}`:'<p>No matching dependencies. Try a shorter name or clear the filters.</p>'
 },
 destination(i){
  if(!(this.tree.dist[i]>0))return;
  this.invalid=false;this.dest=i;this.to=this.items[i].name;updateURL(true);
  el('f-rows').querySelectorAll('[data-dest]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.dest===i)));
  this.path(true);this.reveal()
 },
 reveal(){
  const box=el('f-route');box.scrollTop=0;box.focus?.({preventScroll:true});
  const r=box.getBoundingClientRect();
  if(r.top<0||r.top>window.innerHeight*.32)box.scrollIntoView({block:'start'})
 },
 path(animate=false){
  const panel=el('f-route');
  const transition=animate&&motion.media&&!motion.media.matches&&el('motion').value!=='off'&&panel.animate;
  const previous=new Map();
  if(transition)for(const row of panel.querySelectorAll('[data-point]'))previous.set(row.dataset.point,row.offsetTop);
  const {root,prev,from}=this.tree,steps=[];
  for(let i=this.dest;i!==root.i;i=prev[i])steps.push(i);
  steps.push(root.i);steps.reverse();
  const list=steps.map((i,j)=>{
   const n=this.items[i],v=this.items[prev[i]],mask=from[i];
   const body=v.kind==='theorem'?'proof':'definition';
   const label=(mask&3)===3?'statement and '+body:mask&1?'statement':body;
   return `<li data-point="${i}" style="--dot:${colors[n.lib]}">
    ${j?`<small>via ${label}${mask&4?' through a helper':''}</small>`:''}
    <strong>${esc(n.name)}</strong>
    <small>${esc(this.libs[n.lib].name)} · ${kindLabel(n.kind)} · ${this.source(n)}${j?' · '+this.link(n.name,'Start here'):''}</small>
    <code>${esc(n.module)}</code></li>`
  }).join('');
  const ax=this.axioms.map(i=>`<button class="textlink" data-dest="${i}" aria-pressed="${this.dest===i}">${esc(this.items[i].name)}</button>`).join(' · ');
  panel.innerHTML=`<h3>A shortest path <small>${steps.length-1} ${steps.length===2?'step':'steps'}</small></h3>
   ${this.invalid?'<p>This destination is unavailable from the starting result. Showing another path.</p>':''}
   <p class="f-hint">Pick a dependency to trace it.${ax?' Or follow an axiom.':''}</p>
   ${ax?`<p class="f-axioms">${ax}</p>`:''}
   <ol class="f-chain">${list}</ol><button class="textlink f-return" data-foundation="results">Back to dependencies</button>`;
  if(transition){
   const speed=el('motion').value==='slow'?2.4:1;
   for(const [j,row] of panel.querySelectorAll('[data-point]').entries()){
    const old=previous.get(row.dataset.point),moved=old!==undefined;
    const dy=moved?old-row.offsetTop:-8;
    if(!dy)continue;
    row.animate([{opacity:moved?1:0,transform:`translateY(${dy}px)`},{opacity:1,transform:'none'}],
     {duration:260*speed,delay:Math.min(j,6)*30*speed,easing:'ease-out',fill:'backwards'})
   }
  }
 },
 action(key){
  if(key==='path')this.reveal();
  if(key==='grid'){
   const i=idx.get(this.root);
   if(i!==undefined){resetFilters();navigate('map','graph',false);inspect(i)}
  }
  if(key==='retry')this.render(el('page'));
  if(key==='clear'){el('f-search').value='';this.filter(-1,0)}
  if(key==='more'){this.limit+=40;this.results()}
  if(key==='results'){
   const b=el('f-rows').querySelector('[aria-pressed=true]')||el('f-search');
   b.focus?.({preventScroll:true});b.scrollIntoView({block:'center'})
  }
 }
};
