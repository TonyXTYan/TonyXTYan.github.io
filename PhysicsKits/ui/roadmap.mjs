import {subjects} from './catalogue-state.mjs';
import {canonicalIssue,checkedDate,matchingPlannedTags,showPlannedCollection} from './roadmap-validation.mjs';

// One independent disclosure. Issue links never enter the lab picker, saved
// collection, preview engine, evidence popover or preference URL decorator.
const panel=document.querySelector('[data-roadmap]');
const front=panel.dataset.roadmap==='all';
const summary=panel.querySelector('summary');
const list=panel.querySelector('.planned-list');
const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
const node=(tag,cls,text)=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
const plannedKey='planned';

function issueCard(item,date){
 const a=node('a','planned-link','');
 a.href=item.issue;
 a.id='planned-'+item.kit.toLowerCase()+'-'+item.number;
 a.target='_blank';a.rel='noopener noreferrer external';
 const tile=node('span','planned-tile',item.status==='developing'?'Under development':item.status==='blocked'?'Blocked':'Planned');
 const copy=node('span','planned-copy','');
 const title=node('strong','planned-title',item.title);
 const description=node('span','planned-description',item.description);
 const link=node('span','planned-issue',item.kit+' issue #'+item.number+' on GitHub');
 link.append(node('span','planned-sr',' (opens in a new tab)'));
 const checked=node('span','planned-date','Open as of '+date);
 copy.append(title,description,link,checked);
 a.append(tile,copy);
 return a;
}

function install(snapshot){
 const checked=checkedDate(snapshot?.checkedAt);
 if(!checked||!Array.isArray(snapshot.planned))return;
 const date=checked.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 const rows=snapshot.planned.filter(i=>i&&canonicalIssue(i.kit,i.number,i.issue)&&
  (front||i.kit===panel.dataset.roadmap));
 if(!rows.length)return;
 const query=()=>new URLSearchParams(location.search);
 let signature='',autoOpen=false;
 function update(){
  const p=query(),kit=front?p.get('kit')||'all':panel.dataset.roadmap;
  const topic=p.get('topic')||'all',group=p.get('group')||'topic',sort=p.get('sort');
  const words=(p.get('q')||'').toLowerCase().split(/\s+/).filter(Boolean);
  const excluded=!showPlannedCollection(p)||p.get('saved')==='1'||(front&&p.get('pilots')==='1');
  const matches=excluded?[]:rows.filter(i=>{
   if(kit!=='all'&&i.kit!==kit)return false;
   if(topic!=='all'&&topic!==(front?i.topic:i.nativeTopic))return false;
   if(!matchingPlannedTags(i,p.get('filter')))return false;
   const searchable=[i.title,i.description,i.kit,i.topic,i.nativeLabel,subjects[i.kit],'issue #'+i.number,'under development planned'].join(' ').toLowerCase();
   return words.every(w=>searchable.includes(w));
  });
  if(sort==='title'||sort==='title-desc')matches.sort((a,b)=>(sort==='title'?1:-1)*collator.compare(a.title,b.title));
  panel.hidden=!matches.length;
  const empty=document.querySelector(front?'#empty-result p':'.native-no-match');
  if(empty)empty.hidden=matches.length>0;
  const key=JSON.stringify([group,matches.map(i=>i.issue)]);
  if(signature!==key){
   signature=key;
   summary.textContent=matches.length+' planned '+(matches.length===1?'lab':'labs');
   const bins=new Map();
   for(const item of matches){
    const name=group==='topic'?item.kit+' · '+(front?item.topic:item.nativeLabel):group==='kit'?item.kit:'';
    if(!bins.has(name)){
     const box=node('div','planned-group','');
     if(name)box.append(node('p','planned-group-name',name));
     bins.set(name,box);
    }
    bins.get(name).append(issueCard(item,date));
   }
   list.replaceChildren(...bins.values());
  }
  // A direct title search can match both the existing Penrose process lab
  // and the proposed diagrams. Keep both visible in their separate sections.
  autoOpen=Boolean(words.length&&matches.length&&
   (empty||matches.some(i=>words.every(w=>i.title.toLowerCase().includes(w)))));
  const direct=matches.find(item=>location.hash==='#planned-'+item.kit.toLowerCase()+'-'+item.number);
  panel.open=p.get(plannedKey)==='1'||(!p.has(plannedKey)&&(autoOpen||Boolean(direct)));
  if(direct&&!panel.dataset.directOpened){panel.dataset.directOpened='true';requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'center'}))}
 }
 function save(open){
  const u=new URL(location.href);
  if(open===null)u.searchParams.delete(plannedKey);
  else u.searchParams.set(plannedKey,open?'1':'0');
  history.replaceState(history.state,'',u);
 }
 panel.addEventListener('toggle',()=>{
  const p=query();
  if(panel.open===(p.get(plannedKey)==='1'||(!p.has(plannedKey)&&autoOpen)))return;
  save(panel.open);
 });
 panel.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&panel.open){e.preventDefault();panel.open=false;summary.focus({preventScroll:true})}
 });
 document.querySelector(front?'#resetBrowse':'#nativeReset')?.addEventListener('click',()=>{
  save(null);update();
 });
 // The native renderer writes its canonical filter query immediately before
 // this event. Its detail is the motion flag, not the filter state.
 window.addEventListener(front?'physics-front-browse':'physics-catalogue-motion',update);
 window.addEventListener('pageshow',update);
 update();
}

try{
 const result=await fetch(new URL('./planned-labs.json',import.meta.url));
 if(result.ok)install(await result.json());
}catch{
 // A missing offline snapshot must not disable any runnable experiments.
 panel.hidden=true;
}
