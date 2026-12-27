'use strict';
let proofGroups=[];
function indexGroups(groups){
 proofGroups=groups;
 groups.forEach((group,i)=>{
  group.i=i;
  group.marks=new Map();
  group.members.forEach(k=>nodes[k].matches.push(i));
  group.sides.forEach((s,k)=>s.all.forEach(id=>group.marks.set(id,(group.marks.get(id)||0)|(1<<k))));
  group.counts=[1,3,2].map(v=>[...group.marks.values()].filter(m=>m===v).length);
 });
}
function traceColour(n){
 const t=proofGroups[state.trace];
 return ['#9b185a','#1d4ed8','#c2410c','#126344'][t.marks.get(n.i)||0]
}
function traceLabel(n){
 const t=proofGroups[state.trace];
 return ['Same statement',t.sides[0].name,t.sides[1]?.name,'Both proofs'][t.marks.get(n.i)||0]
}
function forkIcon(single=false){
 return `<svg width="36" height="18" viewBox="0 0 36 18" aria-hidden="true"><g fill="none" stroke-width="1.8">${single?'<path d="M3 9 H32" stroke="#333"/>':'<path d="M3 9 C12 9 9 2.5 18 2.5 S25 9 33 9" stroke="#1d4ed8"/><path d="M3 9 C12 9 9 15.5 18 15.5 S25 9 33 9" stroke="#c2410c"/>'}</g><circle cx="3" cy="9" r="2.5"/><circle cx="33" cy="9" r="3"/></svg>`
}
const matchLink=(i,text)=>`<a data-match="${i}" href="#compare/${i}">${text||esc(proofGroups[i].label)}</a>`;
const traceLink=(i,text='See these results on the grid')=>`<a data-trace="${i}" href="#map/trace/${i}">${text}</a>`;
const pathLink=()=>'<a data-layout="paths" href="#map/paths">Proof paths</a>';
function layoutNav(){
 el('viewlinks').hidden=state.view!=='map'||state.method==='list';
 const options=[['grid','Grid'],['network','Network'],['tower','Tower'],['paths','Proof paths'],['foundations','Foundations']];
 el('viewlinks').innerHTML=options.map(([k,label])=>{
  const text=(k==='paths'?forkIcon():'')+label;
  const href=k==='tower'&&state.towerRoot?'#map/tower?root='+encodeURIComponent(state.towerRoot):'#map'+(k==='grid'?'':'/'+k);
  return k===state.layout&&state.trace<0?`<b aria-current="page">${text}</b>`:`<a href="${href}" data-layout="${k}">${text}</a>`
 }).join('');
 const t=proofGroups[state.trace];el('tracebar').hidden=!t||here()!=='map';
 if(t&&here()==='map'){
  el('tracebar').innerHTML=`<h2>${esc(t.label)}</h2><p>${matchLink(t.i,t.sides.length===1?'See why the names match':'Compare the proofs')} · <a href="#map" data-layout="grid">Restore the full grid</a></p>${breakdown(t)}`;
 }
}
function showLayout(mode,trace=-1,push=true){
 if(mode==='foundations')return flow.open(null,push);
 if(!['grid','network','paths','tower'].includes(mode))mode='grid';
 const wasMap=state.view==='map'&&state.method!=='list',old=foundations.active()?nodes[idx.get(foundations.root)]:nodes[state.sel];
 if(!wasMap||state.trace>=0||trace>=0||foundations.active()&&old&&!old.visible)resetFilters();
 closeInspector(false);closeSearch();returnTo=null;
 state.view='map';state.method='graph';state.layout=mode;state.trace=trace;
 state.area=null;graph.hover=null;graph.cursor=-1;graph.z=graph.gridScale=1;graph.x=graph.y=0;
 document.body.classList.remove('expanded');el('expand').textContent='Expand map';
 if(mode==='tower'&&old&&!state.towerRoot)state.towerRoot=old.name;
 render();
 if(mode==='tower'){
  if(state.towerRoot)towerSetRoot(state.towerRoot);
  if(old&&wasMap)inspect(old.i,false);
 }else if(old&&wasMap&&mode!=='paths'&&old.visible&&trace<0)inspect(old.i,false);
 else if(push)el('viewlinks').scrollIntoView({block:'nearest'});
 if(push)updateURL(true)
}
function traceKey(){
 const t=proofGroups[state.trace],parts=[];
 if(t.counts[0])parts.push(`<b class="below">● ${esc(t.sides[0].name)} only</b>`);
 if(t.counts[1])parts.push('<b class="both">● Both proofs</b>');
 if(t.counts[2])parts.push(`<b class="above">● ${esc(t.sides[1].name)} only</b>`);
 if(t.members.length)parts.push('<b class="matches">◎ Matching declarations</b>');
 return '<span class="tracekey">'+parts.join(' &nbsp; ')+'</span>'
}
function gridKey(){
 return `<span title="Number of declarations that use this result, directly or indirectly">Used by</span> ${['100+','10–99','1–9','none'].map((s,i)=>`<span><i class="swatch" style="--dot:${['#1b2a63','#4f66a3','#8c9cc4','#c0c8da'][i]}"></i>${s}</span>`).join('')} <span class="matches">◎ <a data-layout="paths" href="#map/paths">Same statement</a></span>`
}
function laneList(j,whole){
 const r=graph.grid.rows[j],lib=r.lib;
 const content=whole?graph.grid.rows.filter(row=>row.lib===lib).flatMap(row=>row.items):r.items;
 const label=whole?(lib===6?'External repositories':repos[lib].name):r.subject;
 navigate('map','list');
 state.area={name:label,items:new Set(content)};
 listPage();
}
function matchNote(n){
 if(!n.matches.length)return '';
 return n.matches.map(i=>{
  const g=proofGroups[i],other=g.members.filter(j=>j!==n.i).map(j=>resultLink(nodes[j],esc(nodes[j].name))).join(', ');
  return `<div class="matched"><b>${forkIcon(g.sides.length===1)} Same statement</b><p>${other}</p>${g.kind} · ${matchLink(i,'Compare implementations')}</div>`
 }).join('')
}
function routeLine(two,join){
 const stroke=(y,hue,style)=>`<path fill="none" stroke="${hue}" stroke-width="2.4" vector-effect="non-scaling-stroke" d="M0 50 C38 50 40 ${y} 72 ${y} H100" ${style||''}/>`;
 return `<svg aria-hidden="true" class="wires" viewBox="0 0 100 100" preserveAspectRatio="none"><g${join?' transform="translate(100 0) scale(-1 1)"':''}>${two?stroke(25,'#1d4ed8')+stroke(75,'#c2410c','stroke-dasharray="7 3"'):stroke(50,'black')}</g></svg>`
}
function diagram(g,compact=false){
 const two=g.sides.length===2;
 const start=two?'Shared assumptions':g.aliases&&Object.keys(g.aliases).length?'Direct alias':'Same proof';
 return `<div data-figure="${g.i}" class="routefigure ${two?'double':'single'}">
  <div class="start">${start}</div>${routeLine(two,false)}
  <div class="ways">${g.sides.map((s,j)=>{
   const text=esc(s.name);
   const point=g.members.includes(idx.get(s.proof))?` data-proof-id="${idx.get(s.proof)}"`:'';
   return `<div${point} class="way ${j?'above':'below'}">${compact?matchLink(g.i,text):g.members.length?resultLink(nodes[idx.get(s.proof)],text):`<button class="textlink" data-step="${j}" aria-pressed="false">${text}</button>`}</div>`
  }).join('')}</div>
  ${routeLine(two,true)}<div class="finish"><b>${esc(g.formula)}</b></div>
 </div>`
}
function catalogueTable(groups){
 return `<div class="wide"><table class="pathtable"><thead><tr><th>Result</th><th>How the proofs relate</th><th>Libraries</th></tr></thead><tbody>${groups.map(g=>{
  const libs=[...new Set(g.members.map(k=>repos[nodes[k].lib].name))];
  return `<tr><td>${forkIcon(g.sides.length===1)}${matchLink(g.i)}</td><td>${esc(g.method==='different methods'?'Different methods':g.method==='similar method'?'Similar method, different terms':g.kind)}</td><td>${libs.map(esc).join(', ')}</td></tr>`
 }).join('')}</tbody></table></div>`
}
function matchMethod(){
 return `<details class="text"><summary>How the statements were matched</summary>
 <p>Lean compared 7,067 compiled theorem types in the combined environment. The types must agree after renaming bound variables and universe parameters. Hypotheses, argument order, constants and implicit arguments all have to match. Equivalent statements that require rewriting can be missed. Eight source, port or isolated entries were outside this check.</p>
 <p>One statement has three names. Among the 11 pairs, eight have different proof terms and neither theorem uses the other. Two pairs forward arguments directly to another theorem. One pair has the same proof term after renaming. Different terms can still implement the same method.</p></details>`
}
function pathsHTML(){
 return `<h2>One statement, several proofs</h2>
 <p class="text">A fork shows two proofs of the same proposition. A single line shows two names for the same proof or a direct alias.</p>
 <h3>${matchLink(5)}</h3>${diagram(proofGroups[5],true)}
 <p class="text">One proof uses compact support. The other integrates the squared norm. ${matchLink(5,'Inspect the two Lean declarations')} or ${traceLink(5,'see their dependencies on the grid')}.</p>
 <h2>Matching statements in the libraries</h2><p>Lean found 19 declarations with nine distinct statements.</p>
 ${catalogueTable(proofGroups.slice(4))}
 ${matchMethod()}
 <h2>Worked examples</h2><p class="text">These four comparisons use separate Lean files. Each file proves a single proposition twice using results from the libraries.</p>
 ${proofGroups.slice(0,4).map(g=>`<section class="pathsample"><h3>${matchLink(g.i)}</h3>${diagram(g,true)}<p>${matchLink(g.i,'Read the proofs')} · ${traceLink(g.i,'View on the grid')}</p></section>`).join('')}`
}
function breakdown(g){
 if(g.sides.length<2||!g.marks.size)return '';
 const names=[g.sides[0].name+' only','Shared',g.sides[1].name+' only'];
 return `<div class="distribution">${g.counts.map((count,i)=>`<div class="bucket ${['below','both','above'][i]}"><b>${esc(names[i])} (${count})</b><div class="stones">${[...g.marks].filter(([,k])=>k===[1,3,2][i]).map(([k])=>`<button data-i="${k}" aria-pressed="${state.sel===k}" title="${esc(nodes[k].name)}" aria-label="${esc(nodes[k].name)}"></button>`).join('')}</div></div>`).join('')}<code class="dep-readout"></code></div>`
}
function compareDependencies(g){
 if(g.sides.length===1)return '';
 let why=g.members.length?'The counts stop at indexed external declarations. Open Foundations on a result to follow links into Mathlib.':'The counts include references in the statement and definitions. The common target already accounts for '+g.target.length+' shared results.';
 if(!g.marks.size)return '<p class="text">Neither proof has dependencies in this index. Their source links include the underlying mathematics.</p>';
 const names=g.sides.map(s=>s.name);
 return `<section class="proofdata"><h3>What each proof depends on</h3>
 <p class="text">Each dot opens one indexed result used directly or indirectly. ${why}</p>
 ${breakdown(g)}
 <p>${traceLink(g.i)}</p>
 <details><summary>List the dependencies by name</summary>
 ${[1,3,2].map((v,j)=>{
   const ids=[...g.marks].filter(([,k])=>k===v).map(([k])=>k);
   return ids.length?`<h4>${esc([names[0]+' only','Shared',names[1]+' only'][j])}</h4><ul>${ids.map(k=>`<li>${resultLink(nodes[k],esc(nodes[k].name))}</li>`).join('')}</ul>`:''
 }).join('')}</details></section>`
}
function implementationHTML(g){
 return `<p>${pathLink()} &gt; Matching statements</p>
 <h2>${esc(g.title)}</h2><p><i>${g.kind}</i></p>${diagram(g)}
 <p class="text">${esc(g.summary)}</p>
 <h3>Shared statement</h3>
 <p>Shown under the first name. All ${g.members.length} types agree after renaming bound variables.</p>
 <pre class="proposition">${esc(g.statement)}</pre>
 <h3>Implementations</h3><dl>${g.members.map((id,j)=>{
  const n=nodes[id],a=g.aliases[n.name];
  return `<dt><b>${resultLink(n,esc(n.name))}</b></dt>
  <dd>${esc(repos[n.lib].name)} · ${link(g.sources[j],'Lean source at line '+n.line)}${a?' · Direct alias of '+resultLink(nodes[idx.get(a)],esc(a)):''}</dd>`
 }).join('')}</dl>
 ${compareDependencies(g)}${matchMethod()}<p>${pathLink()} · ${traceLink(g.i,'Locate these declarations on the grid')}</p>`
}
