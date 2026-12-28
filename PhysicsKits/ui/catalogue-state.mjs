import {DISCOVERY_SORTS,compareDiscovery,collectionKeys,featuredGroup} from './catalogue-recency.mjs';
import {compareLearning,learningRank,levelOrder,LEVELS,taxonomyFor,matchTaxonomy,taxonomySearch} from './learning-taxonomy.mjs';
/** A single, renderer-independent catalogue model. No simulated measurements or invented dates. */
export const KITS=['QMKit','SRKit','GRKit','EMKit'];
export const subjects={QMKit:'Quantum mechanics',SRKit:'Special relativity',GRKit:'General relativity',EMKit:'Electromagnetism'};
export const SORTS=['recommended','featured','title','title-desc','kit',...DISCOVERY_SORTS];
export const GROUPS=['level','topic','kit','featured','none'];
export const VIEWS=['auto','grid','list'];
export const DENSITIES=['compact','normal','spacious'];
export function presentation(view,density){return {view:view==='compact'?'list':valid(view,VIEWS,'auto'),density:valid(density,DENSITIES,view==='compact'?'compact':'normal')}}
export const effectiveView=(view,layout)=>view==='auto'&&layout==='plain'?'grid':view;
export const labKey=i=>i.kit+'/'+i.name;
export const valid=(value,options,fallback)=>options.includes(value)?value:fallback;
const collator=new Intl.Collator('en',{sensitivity:'base',numeric:true});
const byTitle=(a,b)=>collator.compare(a.title,b.title)||collator.compare(labKey(a),labKey(b));
const byKit=(a,b)=>KITS.indexOf(a.kit)-KITS.indexOf(b.kit)||byTitle(a,b);
export function topicOptions(items,kit='all'){
 return [...new Set(items.filter(i=>kit==='all'||i.kit===kit).map(i=>i.topic))].sort(collator.compare);
}
export function matching(items, state, isPilot, saved=new Set()){
 const words=state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const scope=items.filter(i=>state.kit==='all'||i.kit===state.kit);
 return scope.filter(i=>(state.topic==='all'||i.topic===state.topic)&&matchTaxonomy(i,state.filters)&&(!state.pilots||isPilot(i))&&(!state.savedOnly||saved.has(labKey(i)))&&words.every(w=>[i.title,i.name,i.description,i.topic,i.kit,subjects[i.kit],taxonomySearch(i)].join(' ').toLowerCase().includes(w)));
}
export function orderedGroups(items,group,sort,isPilot){
 const bins=new Map();
 for(const i of items){
  const level=taxonomyFor(i).level;const id=group==='featured'?i.kit+'|'+featuredGroup(i):group==='level'?i.kit+'|'+level:group==='topic'?i.kit+'|'+i.topic:group==='kit'?i.kit:'all';
  if(!bins.has(id))bins.set(id,{id,kit:group==='none'?null:i.kit,topic:group==='topic'?i.topic:null,level:group==='level'?level:null,featured:group==='featured'?featuredGroup(i):null,items:[]});
  bins.get(id).items.push(i);
 }
 const compare=DISCOVERY_SORTS.includes(sort)?(a,b)=>compareDiscovery(a,b,sort)||compareLearning(a,b):sort==='title'?byTitle:sort==='title-desc'?(a,b)=>-byTitle(a,b):sort==='kit'?byKit:sort==='featured'?(a,b)=>Number(isPilot(b))-Number(isPilot(a)):compareLearning;
 const result=[...bins.values()];
 for(const g of result)g.items.sort(compare);
 if(group!=='none'){
  result.sort((a,b)=>{
   if(group==='featured')return Number(b.featured==='featured:yes')-Number(a.featured==='featured:yes')||KITS.indexOf(a.kit)-KITS.indexOf(b.kit);
   if(group==='level')return levelOrder.indexOf(a.level)-levelOrder.indexOf(b.level)||KITS.indexOf(a.kit)-KITS.indexOf(b.kit);
   if(DISCOVERY_SORTS.includes(sort))return compare(a.items[0],b.items[0]);
   if(group==='topic'&&sort==='recommended')return Math.min(...a.items.map(learningRank))-Math.min(...b.items.map(learningRank))||KITS.indexOf(a.kit)-KITS.indexOf(b.kit);
   if(group==='topic'&&sort==='featured')return KITS.indexOf(a.kit)-KITS.indexOf(b.kit)||Number(b.items.some(isPilot))-Number(a.items.some(isPilot));
   if(group==='topic'&&sort==='title')return collator.compare(a.topic,b.topic)||KITS.indexOf(a.kit)-KITS.indexOf(b.kit);
   if(group==='topic'&&sort==='title-desc')return collator.compare(b.topic,a.topic)||KITS.indexOf(a.kit)-KITS.indexOf(b.kit);
   return KITS.indexOf(a.kit)-KITS.indexOf(b.kit)||collator.compare(a.topic??'',b.topic??'');
  });
 }
 return result;
}
