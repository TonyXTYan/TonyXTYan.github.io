'use strict';
// One edge counts distinct upstream declarations per local library. A target
// can occur in several bands but only once in the upstream label's total.
const flow={
 area:'libraries',filter:'all',view:'ribbons',local:'',up:'',
 // These libraries have no separate result list in the main map.
 support:{
  13:{"name":"Lean core","repo":"leanprover/lean4","rev":"611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9","about":"Core types, logic and basic operations supplied with Lean."},
  14:{"name":"Batteries","repo":"leanprover-community/batteries","rev":"b4b25a3886a16daacaf6615c2eea7170a6e8f458","about":"Supporting definitions and lemmas shared across Lean libraries."},
  15:{"name":"Aesop","repo":"leanprover-community/aesop","rev":"66ff77cf0c4c898799e4b94d14db55f7a02d0c5a","about":"Reached through other libraries. No local declaration refers to Aesop in one displayed step."}
 },
 leftOrder:['0','1','2','3','4','5'],
 rightOrder:['12','13','6','14','9','7','8'],
 query(){
  const params=new URLSearchParams();
  if(this.area!=='libraries')params.set('area',this.area);
  if(this.filter!=='all')params.set('filter',this.filter);
  if(this.view!=='ribbons')params.set('view',this.view);
  if(this.local)params.set('local',this.local);
  if(this.up)params.set('up',this.up);
  return params.toString()?'?'+params:''
 },
 open(params,push=true){
  const get=key=>params?.get(key)||'';
  this.area=['physlib','mathlib'].includes(get('area'))?get('area'):'libraries';
  this.filter=['shared','theorems'].includes(get('filter'))?get('filter'):'all';
  this.view=get('view')==='matrix'?'matrix':'ribbons';
  this.local=get('local');this.up=get('up');
  if(nodes[state.sel])this.lastRoot=nodes[state.sel].name;
  foundations.root='';foundations.to='';
  navigate('map','graph',false,'foundations');
  if(push){updateURL(true);window.scrollTo?.(0,0)}
 },
 titles:{},
 name(key){return this.titles[key]||repos[key]?.name||this.support[key]?.name||key},
 repositoryLink(id,label){
  return this.rightOrder.includes(String(id))?
   `<a href="#map/foundations?up=${id}" data-connect="${id}" aria-label="${esc(this.name(id))} · ${esc(label)}">${esc(label)}</a>`:
   '<span class="soft">No first-step connections</span>'
 },
 connect(id){
  if(!this.rightOrder.includes(id))return;
  if(connectionsPage()&&el('flow-plot')){
   if(this.area==='libraries'&&this.filter==='all')this.pin('',id);
   else{
    this.area=el('flow-area').value='libraries';
    this.filter=el('flow-filter').value='all';
    this.up=id;this.local='';this.refresh(true);updateURL(true)
   }
   this.jump('flow-plot');return
  }
  this.open(new URLSearchParams({up:id}));
  el('title').focus?.({preventScroll:true})
 },
 repository(id){
  return repos[id]||{...this.support[id],licence:'Apache-2.0',lean:'4.36.0'}
 },
 entries(id){
  const r=repos[id];
  return sourceLink(id,fmt(r.count)+(r.count===1?' map entry':' map entries'))
 },
 directory(){
  const line=id=>{
   const r=this.repository(id),indexed=!!repos[id],total=this.totals?.get(id);
   const links=total?this.repositoryLink(id,'Show '+fmt(total)+' in diagram'):
    this.rightOrder.includes(String(id))?'':id===15?'Indirect only':'No first-step links';
   const status=({Imported:'Imported',Isolated:'Checked in isolation',Ported:'Temporary port'})[r.status];
   return `<dt class="${indexed?'repo':'support-repo'}" id="repo-${id}">${dot(id)}<b>${esc(r.name)}</b>
    ${indexed?`<span>${this.entries(id)}</span>`:''}<span>${links}</span></dt>
    <dd><p>${esc(r.about)}</p><small>${status?`<b>${status}</b> · `:''}${sourceLinks(r)}</small></dd>`
  };
  return `<details id="flow-repos" open><summary>Repository directory</summary>
   <p class="flow-note">The main map includes selected entries from seven repositories. Diagram counts cover all distinct declarations reached in one step, including implicit references.</p>
   <dl class="repolist">${repos.slice(6).map((r,k)=>line(k+6)).join('')}</dl>
   <h4>Additional Lean dependencies</h4>
   <dl class="repolist">${Object.keys(this.support).map(Number).map(line).join('')}</dl>
   ${this.items?'<p class="repo-jumps"><button class="textlink" data-jump-to="flow-plot">Back to connections</button> · <button class="textlink" data-jump-to="flow-heading">Browse declarations</button></p>':''}
  </details>`
 },
 repositoryFocus(){
  const id=this.area==='physlib'?6:this.area==='mathlib'?12:Number(this.up);
  const focus=el('flow-focus'),directory=el('flow-repos');
  directory.open=!id&&!this.local&&this.filter==='all';
  focus.hidden=!id;
  if(!id){focus.innerHTML='';return}
  const r=this.repository(id);
  const inside=this.area==='libraries'&&(id===6||id===12)?
   ` · <button class="textlink" data-inside="${id===6?'physlib':'mathlib'}">Split by subject</button>`:'';
  focus.style.borderLeftColor=colors[id];
  focus.innerHTML=`<h3>${dot(id)}${esc(r.name)}</h3>
   <p>${esc(r.about)}</p><p>${repos[id]?this.entries(id)+' · ':''}${sourceLinks(r)}${inside}</p>`
 },
 jump(id){
  const target=el(id);if(!target)return;
  if(id==='flow-repos')target.open=true;
  const start=id==='flow-repos'?target.querySelector('summary'):target;
  start.focus?.({preventScroll:true});start.scrollIntoView({block:'start'})
 },
 async load(){
  const {mods,targets}=await json('data/flow.json');
  const keep=['Analysis','Algebra','MeasureTheory','Topology','Data','Order','Basic','Tactic','LinearAlgebra'];
  this.totals=new Map();
  this.items=targets.map(([name,m,kind,uses])=>{
   const [module,lib]=mods[m];
   this.totals.set(lib,(this.totals.get(lib)||0)+1);
   const [top,field]=module.split('.');
   let area=top==='QuantumInfo'?'QuantumInfo':field;
   if(lib===12&&!keep.includes(area))area='Other Mathlib';
   if(lib===12||lib===6)this.titles[area]=area.replace(/([a-z])([A-Z])/g,'$1 $2').replace('Space And Time','Space and Time');
   return {name,module,lib,area,kind,uses,shared:uses.filter(Boolean).length,
    total:uses.reduce((sum,r)=>sum+(r?r[0]:0),0)}
  })
 },
 async render(page){
  const root=this.lastRoot||foundations.examples[0][0];
  page.innerHTML=`<div id="flow">
   <div class="flow-tools"><p class="f-views"><b>Library connections</b> · <button class="textlink" data-jump-to="flow-repos">Repositories</button> · <button class="textlink" data-jump-to="flow-heading">Declarations</button> · ${foundations.link(root,'Trace one result')}</p>
   <div class="flow-options">
    <select id="flow-area" aria-label="Group upstream declarations"><option value="libraries">All libraries</option><option value="physlib">Inside Physlib</option><option value="mathlib">Inside Mathlib</option></select>
    <select id="flow-filter" aria-label="Upstream declarations"><option value="all">All declarations</option><option value="theorems">Theorems only</option><option value="shared">Shared by 2+ libraries</option></select>
    <div class="flow-modes" role="group" aria-label="Visualisation"><button data-flow-view="ribbons">Ribbons</button><button data-flow-view="matrix">Grid</button></div>
   </div></div>
   <div id="flow-body" role="status">Reading library connections…</div></div>`;
  const container=el('flow'),box=el('flow-body');
  container.addEventListener('click',e=>this.click(e));
  try{
   this.pending??=this.load();
   await this.pending
  }catch{
   this.pending=null;
   if(box.isConnected){
    box.removeAttribute('role');
    container.querySelector('.flow-options').hidden=true;
    for(const b of container.querySelectorAll('button[data-jump-to]'))b.disabled=b.dataset.jumpTo!=='flow-repos';
    box.innerHTML='<p>Could not load the library overview. <a href="#map/foundations" data-flow-back>Retry</a></p>'+this.directory()
   }
   return
  }
  if(!box.isConnected||!foundations.active()||foundations.root)return;
  box.removeAttribute('role');
  box.innerHTML=`<div id="flow-plot" tabindex="-1"></div>
   <div class="flow-strip"><span id="flow-info" role="status"></span>
    <button class="textlink" id="flow-reset" data-flow-reset>Show all</button>
    <button class="textlink" id="flow-save" data-flow-save>Download SVG</button></div>
   <p class="flow-hint" id="flow-scale"></p>
   <section id="flow-focus" hidden></section>
   ${this.directory()}
   <div class="flow-browser"><h3 id="flow-heading" tabindex="-1">Referenced declarations</h3>
    <input type="search" id="flow-find" aria-label="Search referenced declarations" placeholder="Find an upstream name or module" autocomplete="off" spellcheck="false"></div>
   <div id="flow-evidence"></div>
   <details class="text"><summary>How the connections were counted</summary>
    <p>Each local declaration links to the first displayed declarations in its Lean type, constructor signatures, definition or proof. Private and generated helpers without entries are folded into the link. Implicit arguments and instances are included.</p>
    <p>Each band counts distinct upstream declarations used by one local library. If several libraries use the same declaration, the right side counts it once. A reference is a distinct pair of local and upstream declarations. Shared declarations are used by at least two local libraries.</p>
    <p>The overview covers all 8,607 local entries, including the six combined results grouped with Electromagnetism. Atlas Coelestis and OpenAI Math occur only in separate checks or source records. Aesop is reached through other dependencies. None of the three has a first-step link here.</p>
    <p>Inside Physlib groups the Physlib and PhyslibAlpha modules by subject and includes QuantumInfo. Inside Mathlib separates the nine largest module families and groups the rest under Other Mathlib. The full module name appears under each declaration.</p>
   </details>`;
  for(const key of ['area','filter']){
   const select=el('flow-'+key);select.value=this[key];
   select.onchange=()=>{
    this[key]=select.value;
    if(key==='area')this.up='';
    this.refresh(true);updateURL(true)
   }
  }
  container.addEventListener('keydown',e=>{
   const path=e.target.closest('path[data-flow-pair]');
   if(path&&(e.key==='Enter'||e.key===' ')){e.preventDefault();this.choose(path)}
   if(e.key==='Escape'&&(this.local||this.up)){e.preventDefault();this.pin('','')}
  });
  const plot=el('flow-plot');
  for(const type of ['pointerover','focusin'])plot.addEventListener(type,e=>{
   if(e.pointerType==='touch')return;
   const node=e.target.closest('[data-local],[data-upstream],[data-flow-pair]');
   if(node)this.highlight(...this.coords(node))
  });
  for(const type of ['pointerout','focusout'])plot.addEventListener(type,e=>{
   if(e.target.closest('[data-local],[data-upstream],[data-flow-pair]'))this.highlight(this.local,this.up)
  });
  el('flow-find').oninput=()=>{this.limit=10;this.evidence()};
  this.refresh()
 },
 // Aggregate the seven actual upstream libraries, or split one by subject.
 aggregate(){
  const pairs=new Map(),locals=new Map(),ups=new Map(),all={count:0,refs:0};
  const group=(map,key)=>{
   if(!map.has(key))map.set(key,{key,count:0,refs:0});
   return map.get(key)
  };
  const add=(g,n)=>{g.refs+=n;g.count++};
  const area=this.area;
  this.pool=[];
  for(const t of this.items){
   if(area==='mathlib'&&t.lib!==12||area==='physlib'&&t.lib!==6)continue;
   if(this.filter==='shared'&&t.shared<2||this.filter==='theorems'&&t.kind!=='theorem')continue;
   const b=area==='libraries'?String(t.lib):t.area;
   this.pool.push({t,b});
   add(all,t.total);add(group(ups,b),t.total);
   for(const a of this.leftOrder){
    const use=t.uses[a];if(!use)continue;
    const edge=group(pairs,a+':'+b);edge.a=a;edge.b=b;
    add(edge,use[0]);add(group(locals,a),use[0])
   }
  }
  this.all=all;this.pairs=pairs;this.locals=locals;this.ups=ups;
  this.left=this.leftOrder.filter(k=>locals.has(k));
  this.right=area==='libraries'?this.rightOrder.filter(k=>ups.has(k)):
    [...ups.keys()].sort((a,b)=>ups.get(b).count-ups.get(a).count||a.localeCompare(b));
  if(!this.locals.has(this.local))this.local='';
  if(!this.ups.has(this.up)||this.local&&this.up&&!pairs.has(this.local+':'+this.up))this.up=''
 },
 refresh(animate=false){
  this.aggregate();
  this.limit=10;el('flow-find').value='';
  for(const b of el('flow').querySelectorAll('[data-flow-view]'))b.setAttribute('aria-pressed',String(this.view===b.dataset.flowView));
  const ribbons=this.view==='ribbons';
  const plot=el('flow-plot');
  const before=ribbons&&plot.querySelector('svg')?this.drawing:null;
  el('flow-save').hidden=!ribbons;
  plot.innerHTML=ribbons?this.ribbons():this.matrix();
  el('flow-scale').textContent=ribbons?'Both sides count distinct upstream declarations. Width uses a square-root scale with a minimum for small links. Select a library to see its share of each total.':'Each cell counts distinct upstream declarations. A declaration used by several libraries counts once in the bottom row.';
  if(animate&&plot.animate&&motion.media&&!motion.media.matches&&el('motion').value!=='off'){
   const duration=el('motion').value==='slow'?1050:450;
   if(before&&before.area===this.area&&window.CSS?.supports?.('d','path("M0 0 L1 1")')){
    const prev=new Map(before.edges.map(e=>[e.key,e]));
    for(const path of plot.querySelectorAll('path[data-flow-pair]')){
     const edge=prev.get(path.dataset.flowPair);
     path.animate(edge?[{d:'path("'+edge.path+'")'},{d:'path("'+path.getAttribute('d')+'")'}]:[{opacity:0},{opacity:1}],{duration,easing:'ease-in-out'})
    }
    for(const label of plot.querySelectorAll('.flow-end')){
     const rows=label.dataset.local?before.l:before.r;
     const old=rows.find(row=>row.key===(label.dataset.local||label.dataset.upstream));
     if(old)label.animate([{top:old.y+'px'},{top:label.style.top}],{duration,easing:'ease-in-out'})
    }
   }else plot.animate([{opacity:.4},{opacity:1}],{duration:duration*.6})
  }
  this.selection()
 },
 coords(node){
  const d=node.dataset;
  return d.flowPair?d.flowPair.split(':'):[d.local||'',d.upstream||'']
 },
 title(a,b){
  return [a&&this.name(a),b&&this.name(b)].filter(Boolean).join(' → ')||'All connections'
 },
 pairAttrs(pair){
  const label=esc(this.title(pair.a,pair.b)+', '+fmt(pair.count)+' upstream declarations, '+fmt(pair.refs)+' references');
  return `data-flow-pair="${pair.key}" data-count="${pair.count}" aria-label="${label}"`
 },
 color(key){return colors[key]||colors[this.area==='mathlib'?12:6]},
 ribbons(){
  const left=this.left,right=this.right,edges=[...this.pairs.values()];
  const h=Math.max(380,right.length*44+6);
  const side=(keys,isLeft)=>keys.map(key=>({
   key,edges:(isLeft?right:left).map(x=>this.pairs.get(isLeft?key+':'+x:x+':'+key)).filter(Boolean)
  }));
  const l=side(left,true),r=side(right,false);
  // Reserve at least a full text line for each label. Fit one common width
  // scale to both ends, including a hairline minimum for tiny dependencies.
  function stack(column,scale,prop){
   let height=0;
   for(const row of column){
    row.span=0;
    for(const e of row.edges){
     e.width=Math.max(2.4,scale*Math.sqrt(e.count));
     row.span+=e.width+1
    }
    row.span--;row.height=Math.max(35,row.span);height+=row.height
   }
   const gap=(h-height)/column.length;
   if(prop){
    let y=gap/2;
    for(const row of column){
     row.y=y+row.height/2;
     let start=row.y-row.span/2;
     for(const e of row.edges){e[prop]=start;start+=e.width+1}
     y+=row.height+gap
    }
   }
   return gap
  }
  let low=0,high=128;
  for(let k=0;k<18;k++){
   const s=(low+high)/2;
   if(Math.min(stack(l,s),stack(r,s))>=8)low=s;else high=s
  }
  stack(l,low,'y');stack(r,low,'z');
  const label=(row,local)=>{
   const key=row.key,count=(local?this.locals:this.ups).get(key).count;
   return `<button class="flow-end" data-${local?'local':'upstream'}="${key}" style="top:${row.y}px;--bar:${Math.max(5,row.span)}px;--ink:${this.color(key)}" aria-label="${esc(this.name(key))}, ${fmt(count)} upstream declarations">
    <span>${esc(this.name(key))}</span><small>${fmt(count)}</small></button>`
  };
  const paths=edges.sort((a,b)=>b.count-a.count).map(e=>{
   const a=e.y,b=e.z,c=b+e.width,d=a+e.width;
   const path=e.path=`M0 ${a} C255 ${a} 345 ${b} 600 ${b} L600 ${c} C345 ${c} 255 ${d} 0 ${d}Z`;
   return `<path role="button" tabindex="0" ${this.pairAttrs(e)} fill="${colors[e.a]}" d="${path}"></path>`
  }).join('');
  const labelRight=this.area==='libraries'?'Upstream libraries':this.area==='physlib'?'Physlib areas':'Mathlib areas';
  this.drawing={l,r,h,edges,labelRight,area:this.area};
  return `<div class="flow-axis"><b>Our libraries</b><span aria-hidden="true">use ⟶</span><b>${labelRight}</b></div>
   <div class="flow-drawing" style="height:${h}px">
    <div class="flow-left">${l.map(row=>label(row,true)).join('')}</div>
    <svg viewBox="0 0 600 ${h}" preserveAspectRatio="none" role="group" aria-label="Connections from the physics libraries to ${labelRight}">${paths}</svg>
    <div class="flow-right">${r.map(row=>label(row,false)).join('')}</div>
   </div>`
 },
 // Export from the same bands and label coordinates that appear on screen.
 endCount(x,y,a,b){
  const total=(x?this.locals.get(x):this.ups.get(y)).count;
  const edge=(x&&b)||(a&&y)?this.pairs.get((x||a)+':'+(y||b)):null;
  return edge?fmt(edge.count)+' / '+fmt(total):fmt(total)
 },
 svg(){
  const {l,r,h,edges,labelRight}=this.drawing;
  const a=this.local,b=this.up;
  const subset=a&&b?this.pairs.get(a+':'+b):a?this.locals.get(a):b?this.ups.get(b):this.all;
  const filter={shared:'Shared by at least two libraries',theorems:'Theorems only',all:'All declarations'}[this.filter];
  const title=this.area==='libraries'?'Physics in Lean':this.area==='physlib'?'Physics in Lean · Inside Physlib':'Physics in Lean · Inside Mathlib';
  const band=e=>`<path d="${e.path}" fill="${colors[e.a]}" fill-opacity="${(!a||a===e.a)&&(!b||b===e.b)?(a||b ? .86 : .53):.065}"><title>${esc(this.title(e.a,e.b))} · ${fmt(e.count)}</title></path>`;
  const endpoint=(row,isLeft)=>{
   const x=isLeft?226:974,key=row.key,selected=(isLeft?a:b)===key;
   const count=this.endCount(isLeft?key:'',isLeft?'':key,a,b),span=Math.max(row.span,5);
   return `<g text-anchor="${isLeft?'end':'start'}" transform="translate(0 ${row.y})">
    <rect x="${isLeft?236:956}" y="${-span/2}" width="8" height="${span}" fill="${this.color(key)}"/>
    <text x="${x}" y="-1" font-weight="${selected?'bold':'normal'}">${esc(this.name(key))}</text>
    <text x="${x}" y="16" font-size="15" fill="#485365">${count}</text></g>`
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${h+202}" viewBox="0 0 1200 ${h+202}" font-family="Liberation Serif,Times New Roman,serif" font-size="18" fill="#142344">
   <title>${title} · ${esc(this.title(a,b))}</title><rect width="1200" height="${h+202}" fill="white"/>
   <text x="24" y="39" font-size="29" font-weight="bold">${title}</text>
   <text x="1176" y="38" text-anchor="end" fill="#485365">${filter}</text>
   <path d="M24 56H1176 M24 ${h+118}H1176" stroke="#99a5b8"/>
   <g font-weight="bold" font-size="17"><text x="226" y="81" text-anchor="end">Our libraries</text><text x="974" y="81">${labelRight}</text></g>
   <g transform="translate(0 96)"><g transform="translate(244 0) scale(1.186666667 1)">${edges.map(band).join('')}</g>
    ${l.map(row=>endpoint(row,true)).join('')}${r.map(row=>endpoint(row,false)).join('')}</g>
   <text x="24" y="${h+148}" font-weight="bold">${esc(this.title(a,b))} · ${fmt(subset.count)} upstream declarations · ${fmt(subset.refs)} references</text>
   <text x="24" y="${h+177}" font-size="16" fill="#485365">${a||b?'Numbers show the selection / total where a connection is highlighted.':'Both sides count distinct upstream declarations.'} Widths use a square-root scale with a minimum for small links.</text>
   <text x="1176" y="${h+177}" font-size="16" text-anchor="end" fill="#485365">Lean 4.36.0</text></svg>`
 },
 download(){
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([this.svg()],{type:'image/svg+xml;charset=utf-8'}));
  link.href=url;link.download='physics-lean-'+this.area+'-'+this.filter+'.svg';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500)
 },
 matrix(){
  const max=Math.max(...[...this.pairs.values()].map(p=>p.count));
  const head=(id,attr)=>`<button class="textlink" data-${attr}="${id}">${esc(this.name(id))}</button>`;
  return `<div class="wide flow-matrix"><table aria-label="Distinct upstream declarations by library"><thead><tr><th>Our libraries ↓<br>Use →</th>
   ${this.right.map(b=>`<th scope="col">${head(b,'upstream')}</th>`).join('')}<th>All</th></tr></thead>
   <tbody>${this.left.map(a=>`<tr><th scope="row">${dot(a)}${head(a,'local')}</th>${this.right.map(b=>{
    const p=this.pairs.get(a+':'+b);
    return `<td>${p?`<button ${this.pairAttrs(p)} style="--shade:${.07+.46*Math.sqrt(p.count/max)}">${fmt(p.count)}</button>`:'–'}</td>`
   }).join('')}<td>${fmt(this.locals.get(a).count)}</td></tr>`).join('')}
   <tr><th scope="row">Distinct</th>${this.right.map(b=>`<td>${fmt(this.ups.get(b).count)}</td>`).join('')}<td>${fmt(this.all.count)}</td></tr>
   </tbody></table></div>`
 },
 click(e){
  const b=e.target.closest('button,path');if(!b)return;
  const d=b.dataset;
  if(d.jumpTo)return this.jump(d.jumpTo);
  if(d.inside){
   const select=el('flow-area');select.value=d.inside;select.onchange();
   this.jump('flow-plot');return
  }
  if(d.flowView&&this.view!==d.flowView){this.view=d.flowView;this.refresh(true);updateURL(true)}
  if('flowSave'in d)this.download();
  if('flowReset'in d)this.pin('','');
  if('flowPair'in d||'local'in d||'upstream'in d)this.choose(b);
  if('flowMore'in d){this.limit+=25;this.evidence()}
  if('flowUsers'in d)this.users(b)
 },
 choose(node){
  let [a,b]=this.coords(node);
  if(a&&b){if(a===this.local&&b===this.up)a=b=''}
  else if(a){
   a=a===this.local?'':a;
   if(!a||this.pairs.has(a+':'+this.up))b=this.up
  }else{
   b=b===this.up?'':b;
   if(!b||this.pairs.has(this.local+':'+b))a=this.local
  }
  this.pin(a,b)
 },
 pin(a,b){
  this.local=a;this.up=b;this.limit=10;el('flow-find').value='';
  this.selection();updateURL(true)
 },
 selection(){
  const a=this.local,b=this.up;
  el('flow-reset').disabled=!a&&!b;
  for(const node of el('flow-plot').querySelectorAll('[data-local],[data-upstream],[data-flow-pair]')){
   const [x,y]=this.coords(node);
   node.setAttribute('aria-pressed',String((!x||a===x)&&(!y||b===y)))
  }
  this.highlight(a,b);this.repositoryFocus();this.evidence()
 },
 highlight(a,b){
  const data=a&&b?this.pairs.get(a+':'+b):a?this.locals.get(a):b?this.ups.get(b):this.all;
  if(!data)return;
  const plot=el('flow-plot');
  plot.classList.toggle('focused',!!(a||b));
  for(const node of plot.querySelectorAll('[data-local],[data-upstream],[data-flow-pair]')){
   const [x,y]=this.coords(node);
   const fit=(!a||!x||a===x)&&(!b||!y||b===y)&&
    (!a||!y||this.pairs.has(a+':'+y))&&(!x||!b||this.pairs.has(x+':'+b));
   node.classList.toggle('muted-edge',!fit);
   if(node.classList.contains('flow-end'))node.querySelector('small').textContent=this.endCount(x,y,a,b)
  }
  el('flow-info').innerHTML=`<b>${esc(this.title(a,b))}</b> · ${fmt(data.count)} upstream ${data.count===1?'declaration':'declarations'} · ${fmt(data.refs)} ${data.refs===1?'reference':'references'}`
 },
 trace(t,i){
  const n=nodes[i],href='#map/foundations'+foundations.query(n.name,t.name);
  return `<a href="${esc(href)}" data-base="${esc(n.name)}" data-to="${esc(t.name)}" title="${esc(n.name+' → '+t.name)}">${esc(short(n))}</a>`
 },
 evidence(){
  const a=this.local,b=this.up,q=normalise(el('flow-find').value);
  const matches=this.pool.filter(({t,b:key})=>(!a||t.uses[a])&&(!b||key===b)&&(!q||normalise(t.name+' '+t.module).includes(q)));
  const score=t=>(q&&normalise(t.name)===q?1e9:0)+(t.kind==='theorem'?1e7:0)+
    (t.lib===6?1e6:0)+(!a?t.shared*10000+t.total:t.uses[a][0]);
  matches.sort((x,y)=>score(y.t)-score(x.t)||x.t.name.localeCompare(y.t.name));
  this.matches=matches;
  el('flow-heading').textContent=this.title(a,b)+' ('+fmt(matches.length)+')';
  const list=matches.slice(0,this.limit).map(({t},j)=>{
   const ids=this.leftOrder.filter(id=>t.uses[id]&&(!a||a===id));
   const total=a?t.uses[a][0]:t.total;
   return `<li><div class="flow-up"><b>${esc(t.name)}</b><small>${esc(kindLabel(t.kind))} · ${esc(t.module)}</small></div>
    <div class="flow-uses">${ids.map(id=>`<div>${dot(id)}${esc(this.name(id))} · ${this.trace(t,t.uses[id][1])}</div>`).join('')}
     ${total>ids.length?`<button class="textlink" data-flow-users="${j}" aria-expanded="false">All ${fmt(total)} local users</button>`:''}</div></li>`
  }).join('');
  el('flow-evidence').innerHTML=list?`<p class="flow-note">Choose a local result to trace its link to the declaration. One example is shown per library.</p>
   <div class="flow-key"><b>Upstream declaration</b><b>Local results that use it</b></div>
   <ul class="plain">${list}</ul>${matches.length>this.limit?'<button data-flow-more>Show more</button>':''}`:'<p>No matches. Try another name or clear the selection.</p>'
 },
 async users(button){
  const {t}=this.matches[+button.dataset.flowUsers],local=this.local;
  if(button.getAttribute('aria-expanded')==='true'){
   button.nextElementSibling.remove();button.setAttribute('aria-expanded','false');button.textContent=button.dataset.label;return
  }
  button.dataset.label=button.textContent;button.disabled=true;button.textContent='Reading references…';
  try{
   foundations.pending??=foundations.load();
   await foundations.pending;
   if(!button.isConnected)return;
   const key=foundations.byName.get(t.name),users=[];
   for(const n of nodes){
    if(n.ext||local&&String(n.lib)!==local)continue;
    const row=foundations.items[foundations.byName.get(n.name)];
    if(row.out.some(v=>(v>>>3)===key))users.push(n)
   }
   const box=document.createElement('div');box.className='flow-all';
   let limit=0;
   const more=()=>{
    const chunk=users.slice(limit,limit+30);limit+=chunk.length;
    const list=document.createElement('ul');list.className='plain';
    list.innerHTML=chunk.map(n=>`<li>${dot(n.lib)}${esc(this.name(n.lib))} · ${this.trace(t,n.i)}</li>`).join('');
    box.appendChild(list);
    if(limit<users.length){
     const next=document.createElement('button');next.textContent='Show more users';
     next.onclick=()=>{next.remove();more()};box.appendChild(next)
    }
   };
   more();button.parentElement.appendChild(box);button.setAttribute('aria-expanded','true');button.textContent='Hide full list'
  }catch{foundations.pending=null;button.textContent='Retry loading users'}
  finally{button.disabled=false}
 }
};
