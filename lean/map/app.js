'use strict';
const el=id=>document.getElementById(id),fmt=v=>Number(v).toLocaleString('en-AU');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain=x=>String(x||'').replace(/`/g,'').replace(/\*\*/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1');
const prose=x=>esc(plain(x)).replaceAll('\n','<br>');
const colors=['#2663b7','#734bb6','#04896c','#c15d17','#b3265e','#068cab','#636f83','#287568','#ac5d1c','#7054a0','#9e4268','#444e5c','#2868aa','#414961','#97621d','#54623a'];
const nav=[['map','Theorem map'],['list','List of results'],['compare','Compare proofs'],['sources','External repositories'],['saved','Saved results']];
const allLibs=()=>new Set([0,1,2,3,4,5]);
const kindLabel=k=>({def:'Definition',theorem:'Theorem',instance:'Instance',structure:'Structure',abbrev:'Abbreviation',projection:'Projection',inductive:'Inductive',opaque:'Opaque',axiom:'Axiom',constructor:'Constructor',class:'Class',constant:'Constant'}[k]||k);
const nameEnd=s=>s.split('.').pop(),short=n=>nameEnd(n.name);
let nodes=[],edges=[],repos=[],pairs=[],idx=new Map(),graph,cache={},delay,ready=false,historyTrail=[],trailPos=-1,activeItem=0,searchItems=[],returnTo=null;
let saved=new Set();
try{saved=new Set(JSON.parse(localStorage.getItem('physics-lean-saved')||'[]'))}catch{}
const state={view:'map',sel:-1,tab:'overview',libs:allLibs(),kinds:new Set([0,1,2]),labels:true,external:true,method:'graph',layout:'grid',trace:-1,area:null,source:-1,compare:0,query:'',limit:45,sort:'used',catalogue:false,towerRoot:''};
const typeNames=['Theorems','Definitions','Structures and instances'];
const repoURL=r=>'https://github.com/'+r.repo;
const link=(u,label)=>`<a href="${esc(u)}">${label}</a>`;
const dot=i=>`<i aria-hidden="true" class="swatch" style="--dot:${colors[i]}"></i>`;
const action=(act,label,attr='')=>`<button class="textlink" data-do="${act}" ${attr}>${label}</button>`;
const book=n=>action('save',saved.has(n.name)?'Unsave':'Save',`data-book="${n.i}" aria-pressed="${saved.has(n.name)}"`);
const isCompare=n=>pairs.findIndex(p=>p.shared.includes(n.name)||p.routes.some(r=>r.uses.includes(n.name)));
const resultLink=(n,label)=>`<a href="#${routeKey()}?result=${encodeURIComponent(n.name)}" data-i="${n.i}" title="${esc(n.name)}">${label||esc(short(n))}</a>`;
const pairLink=(i,label)=>`<a href="#compare/${i}" data-pair="${i}">${label||esc(pairs[i].title)}</a>`;
const sourceLink=(i,label)=>i<0?`<a href="#map/foundations" data-nav="sources">${label}</a>`:
 `<a href="#sources/${i}" data-source="${i}">${label||esc(repos[i].name)}</a>`;
const here=()=>state.view==='map'&&state.method==='list'?'list':state.view;
function notify(msg){let bar=el('message');bar.hidden=false;bar.textContent=msg;clearTimeout(delay);delay=setTimeout(()=>bar.hidden=true,2200)}
const connectionsPage=()=>foundations.active()&&!foundations.root;
function showNav(){
 const current=connectionsPage()?'sources':here()==='sources'?null:here();
 el('nav').innerHTML=nav.map(([id,title])=>{
  let label=title+(id==='saved'&&saved.size?' ('+saved.size+')':'');
  const url=id==='list'?'map/list':id==='sources'?'map/foundations':id;
  return current===id?`<b aria-current="page">${label}</b>`:`<a href="#${url}" data-nav="${id}">${label}</a>`
 }).map(t=>'<span>['+t+']</span>').join(' ');
}
function menu(){
 showNav();
 const check=(label,attr,on)=>`<label><input type="checkbox" ${attr} ${on?'checked':''}> ${label}</label>`;
 el('filters').hidden=!['map','list','saved'].includes(here())||state.layout==='paths'||foundations.active()||state.trace>=0;
 el('motionfield').hidden=here()!=='map'||!motion.media;
 if(state.layout==='tower'){el('filters').hidden=false;el('side').hidden=true}else el('side').hidden=false;
 const off=(6-state.libs.size)+(3-state.kinds.size)+Number(!state.external);
 el('filtercount').textContent=off?' ('+off+' hidden)':'';
 el('side').innerHTML=`<div class="options">${repos.slice(0,6).map((r,i)=>check(dot(i)+esc(r.name)+' ('+fmt(r.count)+')','data-libs="'+i+'"',state.libs.has(i))).join('')}${action('toggleLibs',state.libs.size===6?'Hide all libraries':'Show all libraries')}</div>
 <div class="options">${typeNames.map((t,i)=>check(t,'data-kinds="'+i+'"',state.kinds.has(i))).join('')}
 ${check('External results','data-do="external"',state.external)}
 ${here()==='map'&&state.layout==='network'?check('Library labels','data-do="labels"',state.labels):''}
 ${action('reset','Reset filters')}</div>`;
}
function visibility(){
 const local=nodes.filter(n=>!n.ext&&(n.visible=state.libs.has(n.lib)&&state.kinds.has(n.type)));
 let external=0;
 for(let n of nodes)if(n.ext){
  n.visible=state.external&&((state.libs.size===6&&state.kinds.size===3)||n.inc.some(v=>v.visible));
  if(n.visible)external++;
 }
 if(state.trace>=0&&state.view==='map'){
  const g=proofGroups[state.trace];
  for(const n of nodes)n.visible=g.marks.has(n.i)||g.members.includes(n.i);
  external=nodes.filter(n=>n.ext&&n.visible).length
 }
 let count=0;
 for(let [a,b] of edges)if(a.visible&&b.visible)count++;
 return {local:state.trace>=0?nodes.filter(n=>!n.ext&&n.visible).length:local.length,external,count}
}
function render(){
 const page=el('page'),board=el('board'),isMap=here()==='map'&&state.layout!=='paths'&&!foundations.active();
 board.hidden=!isMap;page.hidden=isMap;
 if(!isMap){document.body.classList.remove('expanded');el('expand').textContent='Expand map'}
 menu();layoutNav();
 const title=nav.find(n=>n[0]===(connectionsPage()?'sources':here()))[1];
 el('title').textContent=title;document.title=title+' | Physics in Lean';
 const intro={
  map:foundations.active()?(foundations.root?'Trace a result through Physlib, Mathlib and Lean core. Use Find a result to change the starting point.':'Choose a band or library to see which declarations connect it to our work. The repository directory includes versions, licences and separately checked projects.'):state.layout==='paths'?'Follow two proofs to the same result, or see where two names share a single proof.':state.layout==='tower'?'Stack a theorem on the results it uses. Pull a supporting block to drop exactly the proofs that depend on it.':state.layout==='grid'?`Columns show dependency depth from left to right. <b>Pick a dot</b> to see <b class="below">what it uses</b> and <b class="above">what uses it</b>.`:`Each dot is a result from one of six physics libraries or an external source. <b>Pick a dot</b> to see <b class="below">what it uses</b> and <b class="above">what uses it</b>. Pick a library name to zoom in.`,
  list:'Browse the declarations on the map. The catalogue filter selects the 51 entries reviewed for reuse across libraries.',
  compare:state.compare>=4?'These declarations have the same type in Lean. Inspect their names, proof terms and sources.':'Each example proves one Lean statement in two ways. Choose a path to follow its steps.',
  sources:'Browse the upstream proofs and definitions indexed here. Each link points to the revision used in this snapshot.',
  saved:'Saved results are kept in this browser.'
 };
 el('intro').innerHTML=intro[here()];
 el('find').hidden=['list','saved'].includes(here())||(here()==='sources'&&state.source>=0);
 el('examples').hidden=!isMap||state.trace>=0||state.layout==='tower';
 el('meaning').hidden=!isMap;
 const v=visibility();
 el('lookup').hidden=el('find').hidden;
 if(isMap){
  const examples=[['PhyslibQuantumOptics.unitPlaneWave','Plane wave'],['PhysLibRelativity.SR.doppler_forward','Doppler shift'],['PhyslibElectromagnetism.integral_laplacian_mul_coulombPotential','Coulomb potential'],['PhyslibQuantumMechanics.Rabi.rabi','Rabi oscillations']];
  el('examples').innerHTML='Try '+examples.filter(([k])=>idx.has(k)).map(([k,t])=>resultLink(nodes[idx.get(k)],t)).join(' ');
  el('heading').innerHTML=`<span class="stats" aria-live="polite"><b>${fmt(v.local+v.external)}</b> results · <b>${fmt(v.count)}</b> dependencies</span>
    <span id="legend">${['Theorem','Definition','Structure or instance'].map((k,i)=>`<button class="key" data-kinds="${i}" aria-pressed="${state.kinds.has(i)}" title="Show or hide ${typeNames[i].toLowerCase()}"><i class="sym t${i}"></i>${k}</button>`).join('')}<button class="key" data-do="external" aria-pressed="${state.external}" title="Show or hide external results"><i class="sym outline"></i>External</button></span>`;
  el('loading').hidden=v.local+v.external!==0;
  if(!el('loading').hidden)el('loading').innerHTML=empty('All results hidden','Choose a library or result type to show.','reset','Reset filters');
  el('key').innerHTML=state.trace>=0?traceKey():isGrid()?gridKey():'';
  el('board').classList.toggle('tracing',state.trace>=0);
  el('expand').hidden=isGrid();
  if(state.layout==='tower')towerShow();
  else{towerHide();graph.resize()}
 }else{
  towerHide();
  if(foundations.active())foundations.render(page);
  else if(state.view==='map'&&state.layout==='paths')page.innerHTML=pathsHTML();
  else if(state.view==='compare')page.innerHTML=state.compare>=4?implementationHTML(proofGroups[state.compare]):compareHTML(pairs[state.compare]);
  else listPage()
 }
}
function empty(title,text,act,label){
 return `<div class="empty"><h2>${title}</h2><p>${text}</p><button data-do="${act}">${label}</button></div>`
}
function resetFilters(){
 state.area=null; state.libs=allLibs();state.kinds=new Set([0,1,2]);state.external=true;state.query='';state.catalogue=false;state.limit=45;
}
function routeKey(){
 if(here()==='list'&&state.area?.route)return state.area.route;
 let route=state.view;
 if(route==='compare')route+='/'+state.compare;
 if(route==='sources'&&state.source!==-1)route+='/'+state.source;
 if(route==='map'){
  if(state.method==='list')route+='/list';
  else if(state.trace>=0)route+='/trace/'+state.trace;
  else if(state.layout!=='grid')route+='/'+state.layout
 }
 return route
}
function updateURL(push=false){
 let route=routeKey();
 if(foundations.active())route+=foundations.query();
 else{
  const q=new URLSearchParams();
  if(state.layout==='tower'&&state.towerRoot)q.set('root',state.towerRoot);
  if(state.sel>=0)q.set('result',nodes[state.sel].name);
  const s=q.toString();if(s)route+='?'+s
 }
 const path='#'+route;if(location.hash!==path)history[push?'pushState':'replaceState'](null,'',path)
}
function navigate(view,param=null,historyChange=true,layout='grid',trace=-1){
 if(view==='sources'&&!(param>=6&&repos[param]))return flow.open(null,historyChange);
 const same=state.view===view;
 closeInspector(false);closeSearch();returnTo=null;state.area=null;state.trace=trace;state.layout=layout;graph.cursor=-1;
 if(view==='map'&&!same){state.method='graph';resetFilters();graph.z=graph.gridScale=1;graph.x=graph.y=0}
 if(view==='saved'&&!same)resetFilters();
 state.view=view;state.query='';state.limit=45;state.catalogue=false;
 if(view==='compare')state.compare=param??0;
 if(view==='sources')state.source=param;
 if(view==='map'&&param!==null)state.method=param;
 render();if(historyChange){updateURL(true);window.scrollTo?.(0,0)}
}
function route(){
 const [slug,params]=location.hash.slice(1).split('?'),[view,id,trace]=slug.split('/');
 const search=new URLSearchParams(params||''),name=search.get('result');
 if(slug&&!['map','compare','sources','saved'].includes(view)){
  const target=mapBookmark(slug,idx,nodes);
  if(target?.result!=null){
   navigate('map','graph',false);
   inspect(target.result,false,true);
   updateURL();return
  }
  if(target?.items){
   resetFilters();
   navigate('map','list',false);
   state.area=target;listPage();
   if(idx.has(name))inspect(idx.get(name),false,true);
   return
  }
 }
 if(view==='map'&&id==='foundations'){
  const root=search.get('root')||name;
  return root?foundations.open(root,search.get('to')||'',false):flow.open(search,false)
 }
 let param=null;
 if(view==='map')param=id==='list'?'list':'graph';
 if(view==='compare'&&proofGroups[+id])param=+id;
 if(view==='sources'){
  const selected=nodes[idx.get(name)];
  param=+id>5&&repos[+id]?+id:selected?.ext?selected.lib:null;
  if(param===null){
   if(selected){
    navigate('map','graph',false);
    inspect(selected.i,false,true)
   }else flow.open(search,false);
   updateURL();return
  }
 }
 const layout=view==='map'&&['network','paths','tower'].includes(id)?id:'grid';
 if(layout==='tower'){
  const raw=search.get('root')||'';
  const resolved=raw?towerResolveRoot(raw):'';
  if(raw&&!resolved){state.towerRoot='';towerView.missingRoot=raw}
  else{state.towerRoot=resolved||state.towerRoot;if(resolved)towerView.missingRoot=''}
 }
 navigate(['map','compare','sources','saved'].includes(view)?view:'map',param,false,layout,view==='map'&&id==='trace'&&proofGroups[+trace]?+trace:-1);
 if(layout==='tower'){
  if(towerView.missingRoot)towerSetRoot(towerView.missingRoot,false,true);
  else if(state.towerRoot)towerSetRoot(state.towerRoot);
  else if(idx.has(name))towerSetRoot(name);
 }
 if(idx.has(name))inspect(idx.get(name),false,true);
 if(view==='sources'&&!id)updateURL()
}

function row(n){
 return `<tr class="resultrow ${n.i===state.sel?'picked':''}"><td><b>${resultLink(n)}</b>${n.matches.length?' '+matchLink(n.matches[0],forkIcon(proofGroups[n.matches[0]].sides.length===1)+' Same statement'):''}
 <div class="soft"><code>${esc(n.module)}</code></div>${n.summary?`<div class="summary">${esc(n.summary)}</div>`:''}</td>
 <td class="libname">${esc(repos[n.lib].name)}<br><small>${n.ext?esc(n.status):kindLabel(n.kind)}</small></td><td class="num">${fmt(n.inc.length)}</td><td>${book(n)}</td></tr>`
}
function listPage(){
 const source=state.view==='sources',r=repos[state.source],archive=state.area?.archive;
 el('page').innerHTML=`${source?`<p>${sourceLink(-1,'All repositories and connections')} &gt; ${esc(r.name)}</p><h2>${esc(r.name)}</h2><p class="text">${esc(r.about)}</p><p>${sourceLinks(r)} · ${flow.repositoryLink(state.source,'Show connections')}</p>`:''}
 ${archive?`<p class="text"><code>${esc(archive.name)}</code> belongs to an earlier snapshot. ${link(archive.url,'Read the original Lean source')}. The results below are from the current module.</p>`:''}
 ${state.area?`<p><b>${esc(state.area.name)}</b> [${action('cleararea','All subjects')}]</p>`:''}
 <p class="listtools"><label>Filter these results <input type="search" id="listquery" value="${esc(state.query)}"></label>
 <label>Sort by <select id="sortby"><option value="used">Most used</option><option value="name">Name A–Z</option><option value="uses">Most dependencies</option></select></label>
 <label><input type="checkbox" data-do="catalogue" ${state.catalogue?'checked':''}> Catalogue only</label></p>
 <p id="list-count" role="status"></p>
 <div id="rows" class="wide"></div>`;
 el('sortby').value=state.sort;
 el('sortby').onchange=e=>{state.sort=e.target.value;listResults()};
 el('listquery').oninput=e=>{state.query=e.target.value;state.limit=45;listResults()};
 listResults()
}
function listResults(){
 const source=state.view==='sources',own=state.view==='saved',words=normalise(state.query).split(' ');
 const list=nodes.filter(n=>(!state.area||state.area.items.has(n))&&(source?n.lib===state.source:n.visible)&&(!own||saved.has(n.name))&&(!state.catalogue||n.catalogue)&&words.every(w=>n.search.includes(w)));
 list.sort(state.sort==='used'?(a,b)=>b.inc.length-a.inc.length:state.sort==='uses'?(a,b)=>b.out.length-a.out.length:(a,b)=>short(a).localeCompare(short(b)));
 el('list-count').textContent=fmt(list.length)+' '+(list.length===1?'result':'results');
 el('rows').innerHTML=list.length?`<table><thead><tr><th>Result</th><th>Library</th><th class="num" title="Number of declarations directly using this result">Used by</th><th>Save</th></tr></thead><tbody>`+list.slice(0,state.limit).map(row).join('')+'</tbody></table>'+(list.length>state.limit?`<p><button data-do="more">Show more (${fmt(list.length-state.limit)} left)</button></p>`:''):own&&!saved.size?empty('No saved results yet','Choose Save on any result to keep it here.','home','Explore the map'):empty('No matches','Try a different term or clear the filters.','reset','Reset filters')
}
function sourceLinks(r){
 return `${link(repoURL(r)+'/tree/'+r.rev,'<code>'+r.rev.slice(0,8)+'</code>')} · ${link(repoURL(r)+'/blob/'+r.rev+'/'+(r.root?r.root+'/':'')+'LICENSE',r.licence)} · Lean ${r.lean}${r.name==='Maxwell 1865'?' · '+link(repoURL(r)+'/blob/'+r.rev+'/NOTICE','NOTICE'):''}`
}
function clickName(name){
 return idx.has(name)?resultLink(nodes[idx.get(name)],'<code>'+esc(short(nodes[idx.get(name)]))+'</code>'):'<code>'+esc(name)+'</code>'
}
function compareHTML(p){
 return `<nav class="pairs" aria-label="Worked examples">${['Plane wave','Doppler shift','Rabi oscillations','Entropy'].map((label,i)=>i===state.compare?'<b aria-current="page">'+label+'</b>':pairLink(i,label)).join(' ')}<span>${pathLink()}</span></nav>
 <h2>${esc(p.title)}</h2>
 ${diagram(proofGroups[state.compare])}
 <p class="text">${esc(p.summary)}</p><details><summary>Shared assumptions</summary><ul>${p.assumptions.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></details>
 <div class="two">${p.routes.map((r,i)=>`<section class="proof ${i?'above':'below'}">
 <h3>${esc(r.name)}</h3><p>${esc(r.description)}</p>
 <ol>${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
 <p><b>Uses</b> ${r.uses.map(clickName).join(', ')}</p></section>`).join('')}</div>
 ${compareDependencies(proofGroups[state.compare])}
 <h3>Shared results and definitions</h3>
 <p>${p.shared.map(clickName).join(', ')}</p>
 <p class="text">Lean 4.36.0 checked both proofs of <code>TheoremMap.${esc(p.target)}</code>. Both use only <code>propext</code>, <code>Classical.choice</code> and <code>Quot.sound</code>.</p>
 <p><button data-do="code">Read both proofs in Lean</button> <button data-do="download">Download ${esc(p.file)}</button></p><p>${pathLink()} · View the nine matching library statements</p>`
}
async function json(url){
 let response=await fetch(url);if(!response.ok)throw Error(response.status+' '+url);return response.json()
}
async function detail(n){
 let b=Math.floor(n.i/180);
 try{
  if(!cache[b])cache[b]=json('data/records/'+b+'.json');
  return (await cache[b])[n.i%180]
 }catch(e){delete cache[b];throw e}
}

function selectionMarkers(i){
 document.querySelectorAll('.dep-readout').forEach(x=>x.textContent=i>=0&&x.parentElement.querySelector('.stones [data-i="'+i+'"]')?nodes[i].name:'');
 document.querySelectorAll('.stones button[aria-pressed="true"]').forEach(b=>b.setAttribute('aria-pressed','false'));
 if(i>=0)document.querySelectorAll('.stones [data-i="'+i+'"]').forEach(b=>b.setAttribute('aria-pressed','true'));
}
function closeInspector(replace=true){
 selectionMarkers(-1);
 state.sel=-1;el('inspector').hidden=true;document.body.classList.remove('selected');
 if(graph?.focus>=0)graph.setFocus(-1);
 if(graph)graph.clearHover();
 document.querySelectorAll('.picked').forEach(b=>b.classList.remove('picked'));
 if(replace)updateURL()
}
function inspect(i,saveHistory=true,tracking=true){
 const n=nodes[i];if(!n)return;
 closeSearch();document.body.classList.remove('expanded');el('expand').textContent='Expand map';
 if(tracking&&i!==historyTrail[trailPos]){historyTrail=historyTrail.slice(0,trailPos+1);trailPos=historyTrail.push(i)-1}
 if(state.sel!==i)state.tab='overview';
 if(!el('inspector').contains(document.activeElement)&&(document.activeElement===el('graph')||document.activeElement===el('towercanvas')))returnTo=document.activeElement;
 state.sel=i;selectionMarkers(i);
 el('inspector').hidden=false;
 document.body.classList.add('selected');
 document.querySelectorAll('.picked').forEach(b=>b.classList.remove('picked'));
 document.querySelector('.resultrow [data-i="'+i+'"]')?.closest('tr')?.classList.add('picked');
 inspector(n);
 if(!el('board').hidden){
  if(!n.visible){state.trace=-1;resetFilters();render()}
  if(state.layout==='tower'){
   towerView.focus=i;towerView.chain=towerChain(i);towerPaintChrome();towerPaint()
  }else{
   if(graph.focus>=0)graph.setFocus(i);
   if(!isGrid())graph.revealOnPaint=i;
   graph.clearHover();graph.resize();graph.draw();
   if(!isGrid()&&graph.focus<0&&graph.z>1.2&&(!n.active||n.x<32||n.x>graph.w-35||n.y<87||n.y>graph.h-53))graph.centre(i)
  }
 }
 if(saveHistory)updateURL(tracking);
 el('inspector').focus?.({preventScroll:true});
 if(asGrid())revealCell(n);
 else if(window.innerWidth>900){
  const r=el('inspector').getBoundingClientRect();
  if(r.top>window.innerHeight*.5||r.bottom<80)el('inspector').scrollIntoView({block:'start'})
 }
}
function dependencyList(n){
 const group=(title,list,cls)=>{
  if(!list.length)return '';
  return `<section class="relgroup ${cls}"><h3>${title} (${fmt(list.length)})</h3><ul class="plain">${list.slice().sort((a,b)=>a.lib-b.lib||b.inc.length-a.inc.length).map(v=>`<li>${resultLink(v)} <small>${esc(repos[v.lib].name)} · ${kindLabel(v.kind)}</small></li>`).join('')}</ul></section>`
 };
 const body=group(n.kind==='theorem'?'In the statement':'In the definition',n.out.filter(v=>n.links.get(v.i)&1),'below')+group('Used only in the proof',n.out.filter(v=>n.links.get(v.i)===2),'below')+group('Used directly by',n.inc,'above');
 return (n.ext?'<p>This list covers uses by the six local libraries. The Foundations view follows upstream dependencies where available.</p>':'')+(body||'<p>No direct references in the current index.</p>')
}
function locationLinks(n){
 const suffix='?result='+encodeURIComponent(n.name);
 const onMap=here()==='map'&&!el('board').hidden;
 const links=[];
 if(!onMap||!isGrid()||state.trace>=0)links.push(`<a data-locate="grid" href="#map${suffix}">Find on grid</a>`);
 if(!onMap||isGrid()||graph.focus>=0)links.push(`<a data-locate="network" href="#map/network${suffix}">View in network</a>`);
 if(state.layout!=='tower'||state.towerRoot!==n.name)links.push(`<a data-locate="tower" href="#map/tower?root=${encodeURIComponent(n.name)}">Build tower</a>`);
 links.push(foundations.link(n.name,'Foundations'));
 return links.length?`<p class="locations">${links.join(' · ')}</p>`:''
}
function tabBar(n){
 return `<p class="tabs">${[['overview','Overview'],['deps','Links ('+(n.inc.length+n.out.length)+')'],['lean','Lean']].map(([k,s])=>k===state.tab?'<b>'+s+'</b>':`<button class="textlink" data-tab="${k}">${s}</button>`).join(' · ')}</p>`
}
async function inspector(n){
 const r=repos[n.lib],p=isCompare(n),b=el('inspector');
 b.innerHTML=`<div class="controls">${action('prev','Previous',trailPos<=0?'disabled':'')} ${action('next','Next',trailPos>=historyTrail.length-1?'disabled':'')} ${book(n)} ${action('copylink','Copy link')} ${action('close','Close')}</div>
  <p class="crumb">${n.ext?sourceLink(n.lib):esc(r.name)} · ${kindLabel(n.kind)}${n.ext?'':' · Depth '+n.depth}</p><h2>${esc(short(n))}</h2>
  <p class="fullname"><code>${esc(n.name)}</code> ${action('copyname','Copy name')}</p>
  ${locationLinks(n)}${matchNote(n)}${tabBar(n)}<div class="insbody"><p>Reading statement…</p></div>`;
 let body=b.querySelector('.insbody');b.scrollTop=0;
 if(state.tab==='deps'){body.innerHTML=dependencyList(n);return}
 try{
  let d=await detail(n);if(!body.isConnected)return;
  let info=`<h3>Source</h3><p><code>${esc(n.module)}</code><br>${link(repoURL(r)+'/blob/'+r.rev+'/'+d.path+'#L'+n.line,`View source at line ${n.line}`)}</p><p>${sourceLinks(r)}</p>`;
  let axioms=foundations.audit(n.name)||(d.ax!==undefined?`<h3>Transitive axioms</h3><p>${d.ax?d.ax.split(',').map(a=>`<code>${esc(a.trim())}</code>`).join(', '):'No axioms'}</p>`:'');
  const status=n.status==='Source only'?'Source only. No compilation or axiom check is recorded.':n.status==='Ported'?'Checked with a temporary port.':n.status==='Isolated'?'Checked in isolation.':n.status==='Proof example'?'Used in a proof comparison.':n.status==='Bridge'?'Checked bridge.':n.ext?'Checked upstream reference.':'Checked with Lean.';
  let lean=`<h3>${d.header?'Declaration from pinned source':'Lean statement'}</h3><pre>${esc(d.statement)}</pre>${action('copycode','Copy statement')}`;
  if(state.tab==='lean'){body.innerHTML=lean+'<p>'+status+'</p>'+axioms+info;return}
  body.innerHTML=`<div>
   ${n.summary?`<p>${prose(n.summary)}</p>`:lean}
   ${d.description?`<p>${prose(d.description)}</p>`:''}
   ${d.reuse?`<h3>How it connects</h3><p>${prose(d.reuse)}</p>`:''}
   ${d.hypotheses?.length?`<details><summary>Hypotheses (${d.hypotheses.length})</summary>${d.hypotheses.map(h=>`<pre>${esc(h)}</pre>`).join('')}</details>`:''}</div>
   <p><i>${status}</i></p>
   <p><button class="textlink" data-tab="deps">${fmt(n.out.length)} dependencies</button> · <button class="textlink" data-tab="deps">${fmt(n.inc.length)} direct users</button></p>
   ${p>=0?`<p><b>Compare proofs</b><br>${pairLink(p)}</p>`:''}
   ${n.inc.length+n.out.length?'<button data-do="focus">Focus on connections</button>':''}
   ${axioms}${info}`;
 }catch(e){body.innerHTML='<p>Could not load this record.</p><button data-do="retry">Retry</button>'}
}
function save(i){
 const n=nodes[i];if(saved.has(n.name))saved.delete(n.name);else saved.add(n.name);
 try{localStorage.setItem('physics-lean-saved',JSON.stringify([...saved]));notify(saved.has(n.name)?'Saved in this browser':'Removed from saved')}catch{notify('Bookmarks are only available in this session')}
 document.querySelectorAll('[data-book="'+i+'"]').forEach(b=>b.outerHTML=book(n));
 showNav();if(state.view==='saved')listResults()
}
function normalise(v){return String(v||'').toLowerCase().trim().replace(/[._/\\-]+/g,' ').replace(/\s+/g,' ')}
function highlightHit(){
 let items=Array.from(el('hits').querySelectorAll('[role="option"]'));
 items.forEach((x,k)=>x.setAttribute('aria-selected',k===activeItem));
 const item=items[activeItem],box=el('hits');
 if(!item){el('q').removeAttribute('aria-activedescendant');return}
 el('q').setAttribute('aria-activedescendant',item.id);
 if(!activeItem)box.scrollTop=0;
 else if(item.offsetTop<box.scrollTop)box.scrollTop=item.offsetTop;
 else if(item.offsetTop+item.offsetHeight>box.scrollTop+box.clientHeight)box.scrollTop=item.offsetTop+item.offsetHeight-box.clientHeight
}
function search(){
 if(!ready)return;
 const query=normalise(el('q').value),words=query.split(' ');
 document.body.classList.add('searching');
 el('cancel').hidden=false;el('hits').hidden=false;el('q').setAttribute('aria-expanded','true');
 let defaults=['PhyslibQuantumOptics.unitPlaneWave','PhysLibRelativity.SR.doppler_forward','PhyslibStatisticalMechanics.PhotonMode.minimum','PhyslibQuantumMechanics.Rabi.rabi','PhyslibElectromagnetism.integral_laplacian_mul_coulombPotential','PhyslibColdAtoms.Scattering.vacuumPhoton_iff'];
 let results=query?nodes.filter(n=>words.every(w=>n.search.includes(w))):defaults.map(k=>nodes[idx.get(k)]).filter(Boolean);
 const score=n=>{let last=normalise(short(n));return (last===query?150:n.name.toLowerCase()===el('q').value.trim().toLowerCase()?160:last.startsWith(query)?100:last.includes(query)?80:n.norm.includes(query)?57:0)+(n.catalogue?9:0)+Math.min(6,n.inc.length/10)};
 if(query){results.forEach(n=>n.score=score(n));results.sort((a,b)=>b.score-a.score||a.name.length-b.name.length)}
 searchItems=results.slice(0,65);activeItem=0;
 el('hits').innerHTML=`<div class="hithead">${query?fmt(results.length)+(results.length===1?' matching result':' matching results')+(results.length>65?' · first 65':''):'Suggested results'}</div>`+
 (searchItems.length?searchItems.map((n,i)=>`<button role="option" tabindex="-1" id="opt${i}" data-hit="${i}">${dot(n.lib)}<span><b>${esc(short(n))}</b>${n.matches.length?' ◎':''}<small>${esc(repos[n.lib].name)} · ${esc(n.module.split('.').slice(-2).join('.'))}</small></span><em>${kindLabel(n.kind)}</em></button>`).join(''):'<p class="muted noresults">Try a shorter Lean name, library or topic.</p>');
 highlightHit();
}

function chooseHit(n){
 returnTo=null;closeSearch();
 if(foundations.active())return foundations.open(n.name);
 if(graph.focus>=0)graph.setFocus(-1);
 if(state.layout==='tower'){towerLaunch(n.name);el('towercanvas')?.focus?.({preventScroll:true});return}
 if(here()!=='map'||state.layout==='paths'||!n.visible){resetFilters();navigate('map','graph')}
 inspect(n.i);if(!isGrid())graph.centre(n.i)
}
function closeSearch(){
 el('hits').hidden=true;el('q').setAttribute('aria-expanded','false');el('q').removeAttribute('aria-activedescendant');el('q').value='';el('cancel').hidden=true;document.body.classList.remove('searching');el('q').blur()
}
function dialog(type){
 const d=el('dialog'),p=pairs[state.compare];
 const text=type==='code'?`<p>Check both proofs in <b>${esc(repos[p.lib].name)}</b> at commit ${link(repoURL(repos[p.lib])+'/tree/'+repos[p.lib].rev,repos[p.lib].rev.slice(0,8))} with <code>lake env lean ${esc(p.file)}</code>.</p><pre>${esc(p.code)}</pre><button data-do="copyproof">Copy Lean</button> <button data-do="download">Download .lean</button>`:type==='data'?`<p>The map includes 8,607 local declarations and 363 external names they use. Ten more results appear for comparison or reference. Six results from the combined project are grouped with Electromagnetism.</p>
 <p>The catalogue filter selects the 51 entries reviewed for interoperability. Two are source references only. The source for each entry links to the revision checked.</p>
 <p>${link(repoURL(repos[5])+'/tree/'+repos[5].rev+'/interop','Read the catalogue and audits')}</p>
 <h3>Attribution</h3><p>Physics library reference data © 2026 Tony Yan and the respective contributors. References have been reorganised for this explorer. The sources use the Apache 2.0 licence except for Lean4EM (MIT).</p>
 <p>${['Apache-2.0','MaxwellLean','Lean4EM'].map(k=>link('notices/'+k+'.txt',k)).join(' · ')}</p>`:
 `<p>The grid groups results by library and subject. Use <b>Jump to library</b> to skip to another section. Pick a subject to browse its results. The arrow keys move between dots and Enter opens a result.</p><p>Depth is the longest chain of recorded dependencies. Depth zero means no dependencies appear in this index. Darker marks mean more results use that declaration, directly or indirectly. Filtering leaves both measures unchanged.</p>
 <p>Pink rings mark declarations with identical Lean statements. A dashed pink arc connects matching declarations. Proof paths distinguish different implementations from aliases. The four worked comparisons are separate from the library index.</p>
 <p>In the network, choose a library name to zoom in. Pick any result to see its statement, hypotheses and links. Drag to move the map. Use the zoom buttons or hold Shift while scrolling. Select the percentage to reset the view. Expand the map for touch controls.</p>
 <p>Blue lines lead to the results a declaration uses. Orange lines lead to its users. Larger dots have more connections. The overview draws a selection of the links. Focus shows every direct connection and resets the library filters.</p>
 <p>Foundations and External repositories open the same diagram. The directory below it links to map entries, licences and pinned revisions. Pick a band or a grid cell, then a result to see one shortest path. The distance counts links between displayed declarations. The grid’s depth counts the longest chain in its smaller index.</p>
 <p>When the map rearranges, a ring and name follow the selected result. In Filters, set Map motion to Slow to follow the moves more closely or Off for instant changes. The map respects your device’s reduced motion setting.</p>
 <p>The Tower view stacks one theorem on the results it uses. Choose a flagship tower, or use Search any theorem to raise a tower for any result. On a mouse, click a block to pull it. On a touch screen, tap once to select and preview, then tap again or use Pull block. Hover a block to preview it, then use Read statement or I to open the details. Arrow keys move between blocks, and Enter or P pulls. Hold Shift while scrolling to zoom.</p>
 <p>The list and search box work with the keyboard. Use <kbd>/</kbd> for search, <kbd>+</kbd> and <kbd>−</kbd> to zoom, <kbd>F</kbd> to fit the graph and <kbd>Esc</kbd> to close a selection.</p>`;
 d.innerHTML=`<div class="dialoghead"><button data-do="closedialog">Close</button><h2>${type==='code'?p.title:type==='data'?'Coverage and licences':'How to use the map'}</h2></div>${text}`;if(!d.open)d.showModal();d.scrollTop=0
}
async function copy(t){
 try{await navigator.clipboard.writeText(t);notify('Copied to clipboard')}
 catch{let ta=document.createElement('textarea');ta.value=t;(el('dialog').open?el('dialog'):document.body).append(ta);ta.select();let ok=document.execCommand('copy');ta.remove();notify(ok?'Copied to clipboard':'Clipboard unavailable')}
}
function download(){
 let p=pairs[state.compare],a=document.createElement('a');a.href=URL.createObjectURL(new Blob([p.code],{type:'text/plain;charset=utf-8'}));a.download=p.file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function filterChange(){
 closeInspector();graph.setFocus(-1);state.limit=45;render()
}

function handleAction(a,b){
 const n=nodes[state.sel];
 switch(a){
 case 'about':case 'code':case 'data':dialog(a);break;
 case 'closedialog':el('dialog').close();break;
 case 'cleararea':state.area=null;listPage();updateURL();break;
 case 'home':resetFilters();navigate('map','graph');graph.fit();break;
 case 'toggleLibs':state.libs=state.libs.size===6?new Set():allLibs();filterChange();break;
 case 'labels':state.labels=!state.labels;menu();graph.draw();break;
 case 'external':state.external=!state.external;filterChange();break;
 case 'reset':resetFilters();graph.setFocus(-1);render();updateURL();break;
 case 'catalogue':state.catalogue=!state.catalogue;state.limit=45;listResults();break;
 case 'more':state.limit+=60;listResults();break;
 case 'save':save(Number(b.dataset.book));break;
 case 'in':if(state.layout==='tower')towerView.zoomBy(1.12);else graph.zoom(1.32);break;
 case 'out':if(state.layout==='tower')towerView.zoomBy(1/1.12);else graph.zoom(1/1.32);break;
 case 'fit':if(state.layout==='tower')towerView.fit();else graph.fit();break;
 case 'expand':{
  let expanded=document.body.classList.toggle('expanded');
  b.textContent=expanded?'Exit expanded map':'Expand map';
  if(!expanded)el('board').scrollIntoView({block:'nearest'});break
 }
 case 'focus':{
   const i=n.i;resetFilters();navigate('map','graph',true,'network');graph.setFocus(i);inspect(i);el('board').scrollIntoView({block:'start'});break
 }
 case 'unfocus':graph.setFocus(-1);closeInspector();break;
 case 'top':el('top').scrollIntoView({block:'start'});el('title').focus?.({preventScroll:true});break;
 case 'close':{
  const back=returnTo;returnTo=null;closeInspector();
  if(back?.isConnected){
   if(back!==el('graph')&&back!==el('towercanvas'))back.scrollIntoView({block:'nearest'});
   back.focus?.({preventScroll:true})
  }else if(state.layout==='tower')el('towercanvas')?.focus?.({preventScroll:true});
  if(asGrid()&&n&&window.innerWidth>900&&(!back||back===el('graph'))){graph.resize();revealCell(n)}
  break
 }
 case 'copyname':copy(n.name);break;
 case 'copylink':copy(location.href);break;
 case 'copycode':detail(n).then(d=>copy(d.statement));break;
 case 'copyproof':copy(pairs[state.compare].code).then(()=>{b.textContent=el('message').textContent;setTimeout(()=>b.textContent='Copy Lean',2200)});break;
 case 'download':download();break;
 case 'prev':case 'next':trailPos+=a==='prev'?-1:1;inspect(historyTrail[trailPos],true,false);break;
 case 'retry':inspector(n);break;
 }
}
// Give the small comparison dots a legible label before a selection is made.
function describeDot(e){
 const b=e.target.closest?.('.stones button');
 if(!b)return;
 const panel=b.closest('.distribution');
 const active=panel.querySelector('[aria-pressed="true"]');
 const target=e.type==='focusout'||e.type==='pointerout'?active:b;
 panel.querySelector('.dep-readout').textContent=target?nodes[+target.dataset.i].name:''
}
for(const type of ['pointerover','pointerout','focusin','focusout'])document.addEventListener(type,describeDot);
document.addEventListener('click',e=>{
 if(!ready)return;
 if(!e.target.closest('.global')&&!e.target.closest('[data-tower-act="search"]')&&!el('hits').hidden)closeSearch();
 let b=e.target.closest('button,a,input[type=checkbox]');if(!b||b.disabled)return;
 const d=b.dataset;
 if(b.matches('a')){
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!b.getAttribute('href')?.startsWith('#'))return;
  e.preventDefault();
 }
 const moves=['base','nav','hit','locate','layout','trace','match','group','i','pair','kinds','libs'].some(k=>k in d)||
  ['home','toggleLibs','external','reset','in','out','fit','expand','focus','unfocus','close','prev','next'].includes(d.do);
 if(moves)return motion.move(()=>activate(b,d));
 activate(b,d)
});
function activate(b,d){
 if('connect'in d)return flow.connect(d.connect);
 if('flowBack'in d)return flow.open(new URLSearchParams(flow.query()));
 if('base'in d)return foundations.open(d.base,d.to||'');
 if('dest'in d)return foundations.destination(+d.dest);
 if('dist'in d)return foundations.filter(+d.lib,+d.dist);
 if('foundation'in d)return foundations.action(d.foundation);
 if(b.id==='cancel'){closeSearch();return}
 if(d.nav){
  if(d.nav==='sources'&&connectionsPage()&&el('flow-repos'))return flow.jump('flow-repos');
  if(d.nav==='list')navigate('map','list');
  else navigate(d.nav,d.nav==='map'?'graph':null);
  if(d.nav==='map')graph.fit();return
 }
 if('hit'in d){chooseHit(searchItems[+d.hit]);return}
 if(d.locate){
  const i=state.sel;resetFilters();
  if(d.locate==='tower'){state.towerRoot=nodes[i].name;navigate('map','graph',false,'tower');towerSetRoot(nodes[i].name);inspect(i);updateURL(true);return}
  navigate('map','graph',false,d.locate);
  inspect(i);if(!isGrid())graph.centre(i);return
 }
 if('layout'in d){showLayout(d.layout);return}
 if('trace'in d){showLayout('grid',+d.trace);return}
 if('lane'in d){laneList(+d.lane,'whole'in d);return}
 if('match'in d){navigate('compare',+d.match);return}
 if('step'in d){
  const panels=document.querySelectorAll('.proof');
  for(const p of panels)p.classList.remove('chosen');
  document.querySelectorAll('[data-step]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));
  panels[+d.step].classList.add('chosen');panels[+d.step].scrollIntoView({block:'center'});return
 }
 if('group'in d){graph.group(+d.group);return}
 if('i'in d){if(!b.closest('#inspector'))returnTo=b;inspect(+d.i);return}
 if('source'in d){navigate('sources',+d.source);return}
 if('pair'in d){navigate('compare',+d.pair);return}
 if('tab'in d){
  state.tab=d.tab;inspector(nodes[state.sel]);el('inspector').focus?.({preventScroll:true});return
 }
 for(let k of ['libs','kinds'])if(k in d){let a=state[k],i=+d[k];if(a.has(i))a.delete(i);else a.add(i);filterChange();return}
 if(d.do)handleAction(d.do,b)
}
el('dialog').onclick=e=>{if(e.target===el('dialog'))el('dialog').close()};
el('q').onfocus=el('q').oninput=search;
el('hits').addEventListener('mousedown',e=>{if(e.target.closest('[role=option]'))e.preventDefault()});
el('find').addEventListener('focusout',e=>{
 if(e.relatedTarget&&!el('find').contains(e.relatedTarget)&&!el('hits').hidden)closeSearch()
});
el('q').onkeydown=e=>{
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();activeItem=Math.max(0,Math.min(searchItems.length-1,activeItem+(e.key==='ArrowDown'?1:-1)));highlightHit()
 }else if(e.key==='Enter'&&searchItems[activeItem]){e.preventDefault();motion.move(()=>chooseHit(searchItems[activeItem]))}
};
document.addEventListener('keydown',e=>{
 if(!ready||e.ctrlKey||e.metaKey||e.altKey||el('dialog').open)return;
 if(e.key==='Escape'){
  if(!el('hits').hidden)closeSearch();else if(document.body.classList.contains('expanded'))el('expand').click();else if(state.sel>=0)motion.move(()=>handleAction('close'));
  else if(graph.focus>=0)motion.move(()=>graph.setFocus(-1));else el('listquery')?.blur();return
 }
 if(e.target.matches('input,select,textarea'))return;
 if(e.key==='/'){e.preventDefault();(el('find').hidden?el('listquery'):el('q'))?.focus();return}
 if(e.key==='?')dialog('about');
  if(!el('board').hidden){
  if(state.layout==='tower'&&['p','P','u','U','r','R','i','I',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.key)&&e.target!==el('towercanvas')&&!e.target.closest?.('button,a,input,select,textarea,summary')){
   towerKey(e);return
  }
  const a={'+':'in','=':'in','-':'out',f:'fit'}[e.key.toLowerCase()];
  if(a)motion.move(()=>handleAction(a))
 }
});
window.addEventListener('popstate',()=>{if(ready)motion.move(route)});
async function init(){
 let [d,positions,comparisons,subjects,groups]=await Promise.all(['index','positions','pairs','areas','groups'].map(k=>json('data/'+k+'.json')));
 repos=d.repos;pairs=comparisons;repos.forEach(r=>r.count=0);
 repos[12].about='The main map includes the reflection result used by the photon bridge. Foundations follows all reachable Mathlib declarations with source locations.';
 nodes=d.nodes.map(([name,lib,kind,m,s,status,line,catalogue],i)=>{
  const module=d.modules[m],summary=plain(s),norm=normalise(name);
  idx.set(name,i);repos[lib].count++;
  return {matches:[],area:lib>=6?repos[lib].name:subjects[m],name,lib,kind,module,summary,status,line,catalogue,i,ext:lib>=6,norm,pos:positions[i],type:kind==='theorem'?0:['def','abbrev'].includes(kind)?1:2,out:[],inc:[],links:new Map(),search:normalise([name,module,summary,repos[lib].name,status,kindLabel(kind)].join(' '))}
 });
 edges=d.edges.map(([i,j,mode])=>{let a=nodes[i],b=nodes[j];a.out.push(b);b.inc.push(a);a.links.set(j,mode);return [a,b]});
 saved=new Set([...saved].filter(n=>idx.has(n)));
 el('versions').innerHTML=`<table><thead><tr><th>Library</th><th class="num">Results</th><th>Commit</th></tr></thead><tbody>${repos.slice(0,6).map(r=>`<tr><td>${link(repoURL(r),esc(r.name))}</td><td class="num">${fmt(r.count)}</td><td>${link(repoURL(r)+'/tree/'+r.rev,'<code>'+r.rev.slice(0,8)+'</code>')}</td></tr>`).join('')}</tbody></table>`;
 indexGrid();indexGroups(groups);graph=new ExplorerGraph();motion.setup();ready=true;route();if(document.activeElement===el('q'))search()
}
init().catch(e=>{console.error(e);el('loading').hidden=false;el('loading').innerHTML='<strong>Could not read this snapshot.</strong><p>Reload the page to try again.</p>'})
