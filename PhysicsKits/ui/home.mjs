import {normalCollection,curated,featuredLabel,createDateLabel,renderDateLabel,pinnedRows,pinsFiltered,legacyCollectionAnchor,chronologicalSort,observePinCapacity} from './catalogue-recency.mjs';
import {LEVELS,parseFilters,taxonomyText,installTaxonomyFilters} from './learning-taxonomy.mjs';
import {selection,save,dress,radioGroup,themeValue,canvasSelection,observeSystemTheme,debugEnabled} from './design.mjs';
import {preview,setPreviewSkin,setPreviewOverlayOpen,setReadingMotion} from './previews.mjs';
import {installPopovers} from './lab-popovers.mjs';
import {installFontPreview} from './font-preview.mjs';
import {KITS,subjects as kitNames,SORTS,GROUPS,presentation,effectiveView,labKey as key,valid,topicOptions,matching,orderedGroups} from './catalogue-state.mjs';
const $=s=>document.querySelector(s),root=document.documentElement;
const layout=radioGroup($('#layout')),theme=radioGroup($('#theme')),search=$('#labSearch'),only=$('#pilotOnly'),groups=$('#groups'),frame=$('#labframe'),full=$('#fullLab'),workbench=$('#workbench'),browse=$('#browseToggle'),workspace=$('#workspace');
const topicFilter=$('#topicFilter'),sortOrder=radioGroup($('#sortOrder')),groupBy=radioGroup($('#groupBy')),viewMode=radioGroup($('#catalogueView')),density=radioGroup($('#catalogueDensity')),savedOnly=$('#savedOnly'),showDescriptions=$('#showDescriptions'),resetBrowse=$('#resetBrowse');
const narrow=matchMedia('(max-width:850px)');
const sections={
 'Waves and interference':'Quantum amplitudes add, interfere and propagate. Explore how barriers, paths and periodic structures change the probability patterns measured at a detector.',
 'Measurement and foundations':'Quantum predictions depend on what is measured. Explore coherence, measurement, correlations and how different experimental choices affect the outcomes.',
 'Light and atom optics':'Interference, polarisation, photon statistics and coherent control make quantum optics a practical laboratory for the principles.',
 'Quantum control and information':'Single systems and entangled systems can store and transform information. Change the measurements, control operations and preparation.',
 'Matter and symmetries':'From atoms and collective states to fields and symmetries, examine how the mathematical structures give rise to different observables.',
 'Interactive puzzles':'Learn by experimenting: the puzzles let you manipulate states, trajectories or constraints and see their consequences.',
 'Spacetime and motion':'Observers disagree on time and distance, but proper time is invariant. These labs explore motion, relativity of simultaneity and clocks.',
 'Light and observation':'Light carries information from another event, not an instantaneous snapshot. Explore optical and relativistic effects.',
 'Gravity and orbits':'Explore paths, clock rates and observations in gravitational settings; each lab documents its model and limits.',
 'Curved spacetime and orbits':'In general relativity, motion and light depend on spacetime geometry. The available lab models and assumptions differ, so compare their documented regimes.',
 'Gravitational waves':'Explore how dynamical spacetime produces signals, and the way those signals appear in gravitational-wave observations.'
};
let items=[],rows=[],selected=null,indexClosed=false,frameItem=null,filterTimer=0;
const q=new URLSearchParams(location.search),debug=debugEnabled(location.search);
// Reading, kit homes, docs and lab links use the staged showcase contract.
// motion=0/1 controls previews only. Accept the reading and layout aliases
// used by links from the kit homes and docs without overwriting that switch.
const initialURL=new URL(location.href);
if(!q.has('size')&&q.has('readingSize'))initialURL.searchParams.set('size',q.get('readingSize'));
if(['system','reduce','full'].includes(q.get('motion'))){
 if(!q.has('readingMotion'))initialURL.searchParams.set('readingMotion',q.get('motion'));
 initialURL.searchParams.delete('motion');
}
if(q.get('layout')==='academic'||q.get('layout')==='modern')initialURL.searchParams.set('layout',q.get('layout')==='academic'?'plain':'native');
if(initialURL.href!==location.href)history.replaceState(history.state,'',initialURL);
let reading={size:'100',motion:'system'};
document.addEventListener('physics-kit-reading-change',e=>{
 reading=e.detail;
 setReadingMotion(reading.motion);
});
await import('./site-nav.mjs');
$(".site-actions").hidden=!debug;
let local={};try{const v=JSON.parse(localStorage.getItem('physics-ui-browse')||'{}');if(v&&typeof v==='object'&&!Array.isArray(v))local=v}catch{}
const selectedKey=q.get('lab')??local.selected;
let kit=valid(q.get('kit')??local.kit,['all',...KITS],'all');
let topic=q.get('topic')??local.topic??'all';
let filters=parseFilters(q.has('filter')?q.get('filter'):local.filters);
const legacyCollection=normalCollection(q.get('collection')??local.collection);
const legacyAnchor=legacyCollectionAnchor(q.get('collection'));
const taxonomyUI=installTaxonomyFilters(document.querySelector('#browseOptions #catalogueView'),next=>{filters=next;filter()});
let favouriteKeys=new Set();try{const stored=JSON.parse(localStorage.getItem('physics-ui-saved')||'[]');if(Array.isArray(stored))favouriteKeys=new Set(stored.filter(x=>typeof x==='string'))}catch{}
sortOrder.value=valid(q.get('sort')??local.sort,SORTS,'recommended');
groupBy.value=valid(q.get('group')??local.group,GROUPS,'level');
if(!q.has('sort')&&legacyCollection==='updated')sortOrder.value='updated';
if(!q.has('sort')&&['featured','recent'].includes(legacyCollection))sortOrder.value='recommended';
if(sortOrder.value==='curated')sortOrder.value='recommended';if(groupBy.value==='featured')groupBy.value='level';
const pref=presentation(q.get('view')??local.view,q.get('density')??local.density);viewMode.value=pref.view==='auto'?'grid':pref.view;density.value=pref.density;
savedOnly.checked=q.has('saved')?q.get('saved')==='1':!!local.savedOnly;
showDescriptions.checked=q.has('descriptions')?q.get('descriptions')==='1':!!local.descriptions;
search.value=q.has('q')?q.get('q'):local.q||'';
only.checked=debug&&(q.has('pilots')?q.get('pilots')==='1':!!local.pilots);
const wbCanvas=$('#wbCanvas'),wbCanvasWrap=$('#wbCanvasWrap');let canvasChoice=canvasSelection();wbCanvas.value=canvasChoice;
const initial=selection();layout.value=initial.layout;theme.value=initial.theme;
const font=installFontPreview($('#fontPreview'),()=>{updateLinks();saveBrowse();measure();document.fonts?.ready.then(measure)},debug);
const isShared=i=>i?.kind==='shared';
const interfaceNames={shared:'Shared workbench',original:'Original interface',bridge:'Native lab selector'};
const specialistDesk=i=>i?.kit==='QMKit'&&i.kind==='bridge';
const interfaceName=i=>specialistDesk(i)?'Specialist desk':interfaceNames[i.kind];
const hasOriginal=i=>!!i.originalUrl;
function hrefFor(i,original=false){
 const lab=new URL(i.url,location.origin);
 const u=original?new URL(i.originalUrl,location.origin):lab;
 u.searchParams.set('layout',layout.value==='plain'?'plain':'workbench');
 u.searchParams.set('theme',theme.value);
 u.searchParams.set('readingSize',reading.size);
 u.searchParams.set('readingMotion',reading.motion);
 if(debug)u.searchParams.set('debug','1');
 if(i.kit==='SRKit'&&canvasChoice!=='kit')u.searchParams.set('canvas',canvasChoice);
 return u.href;
}
function docsHrefFor(i){
 const u=new URL(i.exampleDoc,location.origin);
 u.searchParams.set('layout',layout.value==='plain'?'academic':'modern');
 u.searchParams.set('theme',theme.value);
 u.searchParams.set('size',reading.size);
 u.searchParams.set('motion',reading.motion);
 return u.href;
}
function saveBrowse(){
 // Preserve an old Workbench deep link until its catalogue target is loaded.
 if(q.get('layout')==='workbench'&&q.has('lab')&&!items.length)return;
 const u=new URL(location.href);u.searchParams.set('layout',layout.value);u.searchParams.set('theme',theme.value);u.searchParams.set('size',reading.size);u.searchParams.set('readingMotion',reading.motion);u.searchParams.delete('readingSize');if(debug)u.searchParams.set('font',font.value);else{u.searchParams.delete('font');u.searchParams.delete('pilots');}
 const state={kit,q:search.value,topic,filters,collection:'all',pilots:only.checked,savedOnly:savedOnly.checked,descriptions:showDescriptions.checked,sort:sortOrder.value,group:groupBy.value,view:viewMode.value,density:density.value,selected:selected?key(selected):selectedKey};
 // Explicit false/all/empty values make copied links independent of old local filters.
 for(const [k,v] of Object.entries({kit,q:state.q.trim(),topic,filter:filters.join(','),collection:state.collection,pilots:state.pilots?'1':'0',saved:state.savedOnly?'1':'0',descriptions:state.descriptions?'1':'0',sort:state.sort,group:state.group,view:state.view,density:state.density}))if(k!=='pilots'||debug)u.searchParams.set(k,v);
 if(layout.value==='workbench'&&state.selected)u.searchParams.set('lab',state.selected);else u.searchParams.delete('lab');
 history.replaceState(null,'',u);
 try{localStorage.setItem('physics-ui-browse',JSON.stringify({...state,pilots:debug?state.pilots:!!local.pilots}));}catch{}
}
function tag(t,c,v){const e=document.createElement(t);if(c)e.className=c;if(v!==undefined)e.textContent=v;return e}
function createLink(i,cls,text){
 const a=tag('a',cls,text);a.dataset.kitDestination='lab';a.href=hrefFor(i);
 a.addEventListener('click',e=>{
  if(layout.value!=='workbench'||narrow.matches||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();choose(i,true);
 });
 return a;
}
function updateSaved(row){
 const active=favouriteKeys.has(key(row.i));
 row.star.setAttribute('aria-pressed',String(active));
 row.star.setAttribute('aria-label',(active?'Remove saved experiment: ':'Save experiment: ')+row.i.title);
 row.star.title=active?'Remove from saved':'Save this experiment';
}
// Native links remain links. One anchored info panel at a time; mouse hover,
// keyboard focus and explicit taps all use the same content and state.
let activeInfo=null,infoTimer=0,skipFocus=false,suppressHover=false,lastPointer=null;
// Covering or uncovering a stationary pointer with View must not trigger More.
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch')return;
 const point=[e.clientX,e.clientY];
 if(suppressHover&&!options.open){
  if(lastPointer&&Math.hypot(lastPointer[0]-point[0],lastPointer[1]-point[1])<=3)return;
  suppressHover=false;
  const li=e.target.closest?.('.lab-entry');
  if(li&&!activeInfo)openInfo(rows.find(r=>r.li===li));
 }
 lastPointer=point;
});
function placeInfo(){
 const row=activeInfo;if(!row||row.info.hidden)return;
 const anchor=(row.pinned?row.infoButton:row.heading).getBoundingClientRect();
 if(anchor.bottom<0||anchor.top>innerHeight){closeInfo();return}
 row.info.style.maxHeight='';
 const box=row.info.getBoundingClientRect(),below=Math.max(0,innerHeight-anchor.bottom-11),above=Math.max(0,anchor.top-11);
 const down=box.height<=below||below>=above,available=down?below:above;
 row.info.style.maxHeight=Math.max(24,Math.min(390,available))+'px';
 const height=row.info.getBoundingClientRect().height;
 const left=Math.max(8,Math.min(row.pinned?anchor.right-box.width:anchor.left,innerWidth-box.width-8));
 const top=down?anchor.bottom+3:anchor.top-height-3;
 row.info.style.left=left+'px';row.info.style.top=Math.max(8,top)+'px';
}
function closeInfo(restore=false){
 clearTimeout(infoTimer);const row=activeInfo;if(!row)return;activeInfo=null;row.pinned=false;row.li.classList.remove('info-open');
 if(typeof row.info.hidePopover==='function'&&row.info.matches(':popover-open'))row.info.hidePopover();row.info.removeAttribute('popover');row.info.hidden=!showDescriptions.checked;row.infoButton.setAttribute('aria-expanded','false');
 if(restore){skipFocus=true;row.infoButton.focus({preventScroll:true});skipFocus=false}
}
function openInfo(row,pinned=false){
 if(!row||options.open||showDescriptions.checked||!row.li.getClientRects().length)return;
 clearTimeout(infoTimer);if(activeInfo&&activeInfo!==row)closeInfo();
 activeInfo=row;row.pinned=pinned||row.pinned;row.li.classList.add('info-open');row.info.hidden=false;
 row.infoButton.setAttribute('aria-expanded','true');if(typeof row.info.showPopover==='function'&&!row.info.matches(':popover-open')){row.info.setAttribute('popover','manual');row.info.showPopover()}placeInfo();
}
function deferInfoClose(row){
 clearTimeout(infoTimer);infoTimer=setTimeout(()=>{if(activeInfo===row&&!row.pinned&&!row.li.contains(document.activeElement))closeInfo()},160);
}
function applyDescriptions(){
 const value=String(showDescriptions.checked);if(root.dataset.catalogueDescriptions===value)return;
 closeInfo();root.dataset.catalogueDescriptions=value;
 for(const row of rows){row.info.hidden=!showDescriptions.checked;row.infoButton.hidden=showDescriptions.checked;row.evidence.open=!showDescriptions.checked;}
}
function createRow(i){
 const li=tag('li','lab-entry'+(isShared(i)?' is-pilot':''));li.dataset.key=key(i);
 const a=createLink(i,'lab-image'),thumb=tag('span');a.append(thumb);a.setAttribute('aria-label','Open '+i.title);
 const copy=tag('div','entry-copy'),title=createLink(i,'entry-title',i.title),desc=tag('p','entry-description',i.description||'Interactive experiment.');
 const info=tag('div','entry-info'),id='lab-info-'+i.kit+'-'+i.name;info.id=id;info.hidden=!showDescriptions.checked;desc.id=id+'-description';
 for(const link of [title,a])link.setAttribute('aria-describedby',desc.id+' '+id+'-interface');
 const meta=tag('div','entry-meta');let original=null;
 const status=tag('span','',interfaceName(i));status.id=id+'-interface';meta.append(status);
 if(hasOriginal(i)){
  original=tag('a','original-link','Original interface');
  original.dataset.kitDestination='lab';original.href=hrefFor(i,true);
  original.setAttribute('aria-label','Original interface for '+i.title);meta.append(original);
 }
 meta.append(tag('span','entry-classification',i.kit+' · '+i.topic));meta.append(tag('span','entry-classification learning-classification',taxonomyText(i)));
 const star=tag('button','save-lab');star.type='button';
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 const shape=document.createElementNS('http://www.w3.org/2000/svg','path');shape.setAttribute('d','M12 2.7 14.85 8.85 21.6 9.57 16.55 14.17 17.93 20.8 12 17.4 6.07 20.8 7.45 14.17 2.4 9.57 9.15 8.85Z');svg.append(shape);star.append(svg);
 const infoButton=tag('button','about-lab','ⓘ');infoButton.type='button';infoButton.hidden=showDescriptions.checked;infoButton.title='More information';infoButton.setAttribute('aria-label','More about '+i.title);infoButton.setAttribute('aria-expanded','false');infoButton.setAttribute('aria-controls',id);
 const actions=tag('span','entry-actions');
 if(i.kind==='original')actions.append(tag('span','interface-hint','Original'));
 if(specialistDesk(i))actions.append(tag('span','interface-hint','Desk'));
 actions.append(infoButton,star);
 const titleRow=tag('div','entry-heading');titleRow.append(title,actions);const sourceDateLabel=createDateLabel();
 // Rich information uses the same immutable excerpt as the native kit card.
 // Inline descriptions stay compact: the excerpt is an optional disclosure.
 const evidence=tag('details','entry-evidence');evidence.open=!showDescriptions.checked;
 evidence.addEventListener('toggle',()=>{if(activeInfo?.evidence===evidence)placeInfo()});
 evidence.append(tag('summary','', 'Code and documentation'));
 if(i.example){
  const pre=tag('pre','entry-example');pre.setAttribute('aria-label',i.exampleLanguage+' code excerpt');
  pre.append(tag('code','',i.example));evidence.append(pre);
 }else evidence.append(tag('p','entry-example-missing','No source excerpt supplied for this lab.'));
 const links=tag('div','entry-evidence-links');
 if(i.exampleSource){const source=tag('a','','Source code');source.href=i.exampleSource;source.setAttribute('aria-label','Source code for '+i.title);links.append(source)}
 const docs=tag('a','entry-doc-link',i.exampleDocScope==='kit'?'Kit documentation':'Documentation');
 docs.href=docsHrefFor(i);docs.dataset.kitDestination='docs';docs.setAttribute('aria-label',i.exampleDocScope==='kit'?i.kit+' documentation':'Documentation for '+i.title);links.append(docs);evidence.append(links);
 info.append(desc);if(i.detail)info.append(tag("p","entry-detail",i.detail));if(i.previewNote)info.append(tag('p','entry-detail',i.previewNote));info.append(evidence,meta);copy.append(titleRow,sourceDateLabel,info);li.append(a,copy,tag('span','entry-id',key(i)));
 preview(thumb,i.kit,i.name,null,i);
 const row={i,li,a,title,star,info,infoButton,evidence,docs,original,heading:titleRow,sourceDateLabel,pinned:false};rows.push(row);updateSaved(row);
 star.onclick=()=>{if(favouriteKeys.has(key(i)))favouriteKeys.delete(key(i));else favouriteKeys.add(key(i));try{localStorage.setItem('physics-ui-saved',JSON.stringify([...favouriteKeys]))}catch{}updateSaved(row);if(savedOnly.checked){filter();if($('#browseOptions').open)savedOnly.focus();else $('#browseOptions summary').focus()}};
 infoButton.onclick=()=>{if(activeInfo===row&&row.pinned)closeInfo(true);else openInfo(row,true)};
 li.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){if(suppressHover||options.open)return;if(activeInfo&&activeInfo!==row&&(activeInfo.pinned||activeInfo.li.contains(document.activeElement)))return;clearTimeout(infoTimer);openInfo(row)}});
 li.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')deferInfoClose(row)});
 li.addEventListener('focusin',e=>{if(!skipFocus&&!showDescriptions.checked&&e.target!==infoButton)openInfo(row)});
 li.addEventListener('focusout',e=>{if(!li.contains(e.relatedTarget)){row.pinned=false;deferInfoClose(row)}});
 return row;
}
let renderedState='',lastCatalogueMembers=[];
const pinCapacity=observePinCapacity(groups,'.lab-group:not(.pinned-row)>.entries',()=>{if(lastCatalogueMembers.length&&!pinsFiltered({q:search.value,topic,savedOnly:savedOnly.checked,pilots:only.checked,filters}))renderCatalogue(lastCatalogueMembers)});
function updateTopics(){
 const options=topicOptions(items,kit);
 if(topic!=='all'&&!options.includes(topic))topic='all';
 const existing=[...topicFilter.options].map(o=>o.value).join('|');
 if(existing!==['all',...options].join('|'))topicFilter.replaceChildren(...[['all','All topics'],...options.map(t=>[t,t])].map(([value,label])=>Object.assign(document.createElement('option'),{value,textContent:label})));
 topicFilter.value=topic;
}
function build(){
 groups.replaceChildren();rows=[];renderedState='';
 for(const b of document.querySelectorAll('.subject-nav [data-kit]')){
  const n=b.dataset.kit==='all'?items.length:items.filter(i=>i.kit===b.dataset.kit).length;
  b.querySelector('span').textContent=String(n);
 }
 items.forEach(createRow);
 updateTopics();
}
function renderCatalogue(members){
 lastCatalogueMembers=members;applyView();
 const state={group:groupBy.value,sort:sortOrder.value};
 const pins=pinnedRows(members,pinsFiltered({q:search.value,topic,savedOnly:savedOnly.checked,pilots:only.checked,filters}),pinCapacity.read());
 const latest=new Set(pins.recent.map(key)),featured=new Set(pins.featured.map(key));
 for(const row of rows)renderDateLabel(row.sourceDateLabel,row.i,latest.has(key(row.i))?'newest':featured.has(key(row.i))?'recommended':state.sort,'all');
 root.dataset.catalogueGroup=state.group;
 const signature=state.group+'|'+state.sort+'|'+[...latest,...featured].join(',')+'|'+members.map(key).join(',');
 // A grid/list change never remounts an active simulation or the catalogue thumbnails.
 if(signature===renderedState)return;
 // Reparenting a focused card through a fragment blurs it in native DOM.
 // Remember focus before closing the transient information overlay or moving
 // nodes. Never move a user whose focus is outside the catalogue.
 const focused=document.activeElement;
 const focusedRow=rows.find(row=>row.li.contains(focused));
 closeInfo();renderedState=signature;
 const byKey=new Map(rows.map(row=>[key(row.i),row]));
 const fragment=document.createDocumentFragment();
 const pinned=[{id:'featured-labs',title:'Featured',items:pins.featured},{id:'new-labs',title:'What’s new',items:pins.recent}].filter(g=>g.items.length);
 for(const g of [...pinned,...orderedGroups(pins.remaining,chronologicalSort(state.sort)?'none':state.group,state.sort,isShared)]){
  const group=tag('section','lab-group'),head=tag('div','group-heading');
  const title=g.title||(g.featured?featuredLabel(g.featured):g.level?LEVELS[g.level]:g.topic||(g.kit?kitNames[g.kit]:pinned.length?'Browse simulations':'Simulations'));
  if(g.title){group.classList.add('pinned-row');group.id=g.id;}
  const h=tag('h2','',title);head.append(h);
  if(g.topic||g.level||g.featured)head.append(tag('span','kit-ref',kitNames[g.kit]+' · '+g.kit));
  head.append(tag('span','group-count',g.items.length+(g.items.length===1?' lab':' labs')));
  const ul=tag('ul','entries');
  g.items.forEach((i,n)=>{const row=byKey.get(key(i));row.li.classList.toggle('is-featured',!g.title&&curated(i));row.li.setAttribute('aria-current',String(!!selected&&key(selected)===key(i)));ul.append(row.li)});
  group.append(head);if(g.topic&&sections[g.topic])group.append(tag('p','group-explanation',sections[g.topic]||'Explore the simulations.'));
  group.append(ul);fragment.append(group);
 }
 if(!members.length){const p=tag('div','no-matches');p.id='empty-result';p.append(tag('p','','No matching simulations.'));const reset=tag('button','','Reset browsing filters');reset.type='button';reset.onclick=()=>resetBrowse.click();p.append(reset);fragment.append(p);}
 // Keep hidden cards connected, so their preview records remain reusable and hidden
 // rather than being destroyed and recreated on every keystroke.
 const stash=tag('ul','catalogue-stash');stash.hidden=true;
 const included=new Set(members.map(key));for(const row of rows)if(!included.has(key(row.i)))stash.append(row.li);
 fragment.append(stash);groups.replaceChildren(fragment);pinCapacity.schedule();
 if(focusedRow){
  // A retained visible control keeps its identity. A closed info overlay
  // may contain the old focus: return to its disclosure (or title if
  // descriptions are inline). A removed card returns focus to search,
  // never to the hidden stash or body.
  const visible=element=>element?.isConnected&&element.getClientRects().length&&!element.closest('[hidden]');
  const retained=included.has(key(focusedRow.i));
  const target=retained?(visible(focused)?focused:visible(focusedRow.infoButton)?focusedRow.infoButton:focusedRow.title):search;
  if(visible(target)){
   skipFocus=true;
   try{target.focus({preventScroll:true})}finally{skipFocus=false}
   // Keep the existing scroll position whenever the focus is still visible;
   // only reveal a moved/removed target if otherwise offscreen.
   const rect=target.getBoundingClientRect();
   if(rect.bottom<=0||rect.top>=innerHeight||rect.right<=0||rect.left>=innerWidth)
    target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
 }
}
function filter(){
 applyDescriptions();updateTopics();taxonomyUI.sync(items.filter(i=>kit==='all'||i.kit===kit),filters);
 const state={kit,topic,filters,collection:'all',q:search.value,pilots:only.checked,savedOnly:savedOnly.checked};
 const visible=matching(items,state,isShared,favouriteKeys);
 renderCatalogue(visible);
 document.querySelectorAll('.subject-nav [data-kit]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kit===kit)));
 $('#count').textContent=$('#resultStatus').textContent=visible.length+' of '+items.length+' labs';
 const activeFilters=Number(topic!=='all')+Number(savedOnly.checked)+filters.length,badge=$('#viewFilterBadge');badge.hidden=!activeFilters;badge.textContent=activeFilters?'('+activeFilters+')':'';

 selectedFlag(visible);
 resetBrowse.disabled=kit==='all'&&topic==='all'&&!filters.length&&!search.value&&!savedOnly.checked&&sortOrder.value==='recommended'&&groupBy.value==='level'&&viewMode.value==='grid'&&density.value==='normal'&&!showDescriptions.checked;
 saveBrowse();dispatchEvent(new Event('physics-front-browse'));setPreviewSkin(layout.value,theme.value);measure();
 if(layout.value==='workbench'&&indexClosed)setBrowse(false);
}
function send(type,value){if(frameItem&&isShared(frameItem)&&frame.contentWindow)frame.contentWindow.postMessage({type,theme:value,active:value,canvas:value},location.origin)}
function setLegacyTheme(){
 // Frozen original pages support localStorage and a storage event for these native palettes only.
 try{localStorage.setItem('qmkit-theme',themeValue(layout.value,theme.value))}catch{}
}
function setBrowse(closed){
 indexClosed=closed; workspace.classList.toggle('index-collapsed',closed);
 browse.textContent=closed?'Browse labs':'Hide index';browse.setAttribute('aria-expanded',String(!closed));
}
function selectedFlag(visible){if(!selected)return;const inView=visible?visible.some(i=>key(i)===key(selected)):matching(items,{kit,topic,filters,collection:'all',q:search.value,pilots:only.checked,savedOnly:savedOnly.checked},isShared,favouriteKeys).some(i=>key(i)===key(selected));$('#wb-pilot-flag').textContent=interfaceName(selected)+(inView?'':' · Outside current filters');}
function choose(i,collapse=false){
 if(!i)return;selected=i;
 for(const r of rows)r.li.setAttribute('aria-current',String(key(r.i)===key(i)));
 $('#activeLab').textContent=i.title+' · '+i.kit;
 selectedFlag();
 wbCanvasWrap.hidden=!(isShared(i)&&i.kit==='SRKit');
 const url=hrefFor(i);full.href=url;
 if(layout.value==='workbench'&&!narrow.matches){
  setLegacyTheme();
  const same=frameItem&&key(frameItem)===key(i)&&frame.hasAttribute('src');
  if(!same){frameItem=i;frame.src=isShared(i)?url+'&embed=1':url;}
  else if(isShared(i)){send('physics-theme',theme.value);send('physics-canvas',canvasChoice);send('physics-active',!document.hidden)}
 }
 if(collapse){setBrowse(true);browse.focus({preventScroll:true})}saveBrowse();
}
function pauseWorkbench(){
 if(!frameItem)return;
 if(isShared(frameItem))send('physics-active',false);
 else{frame.removeAttribute('src');frameItem=null} // native original has no cooperative suspend; parameter persistence is its own.
}
function updateLinks(){for(const r of rows){r.a.href=r.title.href=hrefFor(r.i);r.docs.href=docsHrefFor(r.i);if(r.original)r.original.href=hrefFor(r.i,true)}}
function applyView(){const actual=effectiveView(viewMode.value,layout.value);root.dataset.catalogueView=actual;root.dataset.catalogueDensity=density.value;$('#browseSummary').textContent=(layout.value==='plain'?'Academic':'Modern')+' · '+(actual==='auto'?'Default':actual[0].toUpperCase()+actual.slice(1))+' · '+density.value[0].toUpperCase()+density.value.slice(1);}
function apply(){
 closeInfo();applyDescriptions();
 const l=layout.value,t=theme.value;dress(l,t);applyView();save(l,t);setLegacyTheme();setPreviewSkin(l,t);

 workbench.hidden=l!=='workbench';workspace.classList.toggle('index-collapsed',l==='workbench'&&indexClosed);
 updateLinks();
 if(l==='workbench'){if(selected)choose(selected);else if(items.length)choose(items.find(i=>key(i)===selectedKey)||items.find(i=>i.name==='tunnelling')||items[0]);}
 else pauseWorkbench();
 saveBrowse();measure();requestAnimationFrame(placeOptions);
}
function measure(){
 const top=workspace.getBoundingClientRect().top+window.scrollY;root.style.setProperty('--shell-top',Math.max(0,top)+'px');
}
frame.addEventListener('load',()=>{if(isShared(frameItem)){send('physics-theme',theme.value);send('physics-canvas',canvasChoice);send('physics-active',layout.value==='workbench'&&!document.hidden)}});
addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='physics-ready')return;
 send('physics-theme',theme.value);send('physics-canvas',canvasChoice);send('physics-active',layout.value==='workbench'&&!document.hidden);
});
document.addEventListener('visibilitychange',()=>{if(isShared(frameItem))send('physics-active',layout.value==='workbench'&&!document.hidden)});
narrow.addEventListener('change',()=>{if(narrow.matches){pauseWorkbench();if(frame.hasAttribute('src')){frame.removeAttribute('src');frameItem=null}}else if(layout.value==='workbench'&&selected)choose(selected);measure()});
const options=$('#browseOptions'),summary=options.querySelector('summary');
const catalogueMenu=installPopovers(document,{details:[options],panelSelector:':scope > .browse-tools',width:430,align:'start',closeSelector:'#closeView',suppressSelector:'.preview-motion',onOpen:()=>{suppressHover=true;closeInfo();setPreviewOverlayOpen(true)},onClose:()=>{suppressHover=true;setPreviewOverlayOpen(false)}});
function placeOptions(){catalogueMenu.schedule()}
document.addEventListener('pointerdown',e=>{if(activeInfo&&!activeInfo.li.contains(e.target))closeInfo()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!catalogueMenu.isOpen()&&activeInfo&&!e.defaultPrevented){e.preventDefault();suppressHover=true;closeInfo(activeInfo.li.contains(document.activeElement))}});
addEventListener('scroll',placeInfo,{passive:true});addEventListener('resize',placeInfo);
function resetView(){sortOrder.value='recommended';groupBy.value='level';viewMode.value='grid';density.value='normal'}


// The same saved list is editable from each kit's showcase, including in a second tab.
function syncSaved(){
 try{
  const stored=JSON.parse(localStorage.getItem('physics-ui-saved')||'[]');
  if(!Array.isArray(stored))return;
  favouriteKeys=new Set(stored.filter(v=>typeof v==='string'));
  rows.forEach(updateSaved);if(savedOnly.checked)filter();
 }catch{}
}
addEventListener('storage',e=>{if(e.key==='physics-ui-saved'||e.key===null)syncSaved()});
addEventListener('pageshow',e=>{if(e.persisted)syncSaved()});
const resize=new ResizeObserver(measure);resize.observe($('.site-bar'));resize.observe($('.find-bar'));resize.observe($('.subject-nav'));
for(const b of document.querySelectorAll('.subject-nav [data-kit]'))b.onclick=()=>{kit=b.dataset.kit;filter()};
search.oninput=()=>{clearTimeout(filterTimer);filterTimer=setTimeout(filter,120)};only.onchange=savedOnly.onchange=sortOrder.onchange=groupBy.onchange=viewMode.onchange=density.onchange=showDescriptions.onchange=filter;
topicFilter.onchange=()=>{topic=topicFilter.value;filter()};
resetBrowse.onclick=()=>{kit='all';topic='all';filters=[];search.value='';savedOnly.checked=false;showDescriptions.checked=false;resetView();filter();summary.focus({preventScroll:true})};

wbCanvas.onchange=()=>{canvasChoice=wbCanvas.value;try{localStorage.setItem('physics-ui-sr-canvas',canvasChoice)}catch{}updateLinks();if(selected)choose(selected);saveBrowse()};
theme.onchange=apply;observeSystemTheme(()=>{if(theme.value==='system')apply()});layout.onchange=()=>{apply();summary.scrollIntoView({block:'nearest'});requestAnimationFrame(measure)};browse.onclick=()=>setBrowse(!indexClosed);
applyDescriptions();applyView();root.dataset.catalogueGroup=groupBy.value;apply();
try{
 const response=await fetch(new URL('./front-catalogue.json',import.meta.url));
 if(!response.ok)throw new Error('HTTP '+response.status);
 items=await response.json();
 const evidenceScope=$('#collection-evidence-scope');
 if(evidenceScope){
  const counts=[
   [items.filter(isShared).length,'regular shared workbench','regular shared workbenches'],
   [items.filter(specialistDesk).length,'specialist desk','specialist desks'],
   [items.filter(i=>i.kind==='bridge'&&!specialistDesk(i)).length,'native lab selector','native lab selectors'],
   [items.filter(i=>i.kind==='original').length,'original interface','original interfaces']
  ].filter(([n])=>n).map(([n,singular,plural])=>n+' '+(n===1?singular:plural));
  const scopeText=counts.length>1?counts.slice(0,-1).join(', ')+' and '+counts.at(-1):counts[0]||'no runnable interfaces';
  evidenceScope.textContent='This collection includes '+items.length+' experiments and tools: '+scopeText+'. Each links to its native kit.';
 }
 const legacyTarget=q.get('layout')==='workbench'&&q.has('lab')?items.find(i=>key(i)===q.get('lab')):null;
 if(legacyTarget)location.replace(hrefFor(legacyTarget));
 else{
  build();
  selected=items.find(i=>key(i)===selectedKey)||matching(items,{kit,topic,filters,collection:'all',q:search.value,pilots:only.checked,savedOnly:savedOnly.checked},isShared,favouriteKeys)[0]||items.find(i=>i.name==='tunnelling')||items[0];
  filter();
 const pinAnchor=['#featured-labs','#new-labs'].includes(location.hash)?location.hash.slice(1):!location.hash?legacyAnchor:null;if(pinAnchor&&document.getElementById(pinAnchor)){const u=new URL(location.href);u.hash=pinAnchor;history.replaceState(history.state,'',u);requestAnimationFrame(()=>document.getElementById(pinAnchor)?.scrollIntoView({block:'start'}));}apply();
 }
}catch(e){
 groups.replaceChildren(tag('p','','The catalogue did not load. Reload this page to try again.'));
 $('#count').textContent=$('#resultStatus').textContent='Catalogue unavailable';
 console.error(e);
}
