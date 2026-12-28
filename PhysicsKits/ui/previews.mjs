import {canvasPalette,themeValue,isSkyScene} from './design.mjs';
import {isRecordedSky,claimPreviewSlot} from './preview-policy.mjs';
import {overlayGate} from './preview-overlay-gate.mjs';
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:850px), (pointer:coarse)');
// Catalogue playback and the reading preference are independent. A reader
// choosing Reduce can return to Full without losing their preview setting.
const query=new URLSearchParams(location.search);
const single=key=>query.getAll(key).length===1?query.get(key):null;
const validMotion=value=>['system','reduce','full'].includes(value);
let enabled=true,storedMotion;
try{enabled=localStorage.getItem('physics-ui-motion')!=='off'}catch{}
try{storedMotion=JSON.parse(localStorage.getItem('physics-doc-reading-v1'))?.motion}catch{}
if(['0','1'].includes(single('motion')))enabled=single('motion')==='1';
let readingMotion=[single('readingMotion'),document.documentElement.dataset.motion,storedMotion,'system'].find(validMotion);
const suppressed=()=>readingMotion==='reduce'||(readingMotion==='system'&&reduced.matches);
let moving=enabled&&!suppressed(),layout='native',theme='dark';
const liveModules=new Map();
let records=new Map(),observer,queued=false;
const button=document.querySelector('#motion');
function show(){
 if(!button)return;
 button.disabled=suppressed();
 button.textContent=moving?'Animated previews: on':'Animated previews: off';
 button.setAttribute('aria-label','Animated previews');
 button.setAttribute('aria-pressed',String(moving));
 button.title=button.disabled?'Previews paused by reduced motion':moving?'Pause animations':'Play animations';
}
function policy({kit,name,item}){
 const light=themeValue(layout,theme)==='light'&&!isSkyScene(kit,name)&&!isRecordedSky(kit,name);
 const poster=light?item.poster:item.dark||item.poster;
 let source='still';
 if(item.frames)source='frames';
 else if(item.liveBase&&(kit==='SRKit'||light||!item.video))source='live';
 else if(item.video)source='recorded';
 return {source,poster,light,video:item.video};
}
function skin(r){const p=policy(r);r.el.dataset.source=p.source;r.el.dataset.previewTheme=p.light?'light':'dark';if(r.img.getAttribute('src')!==p.poster){r.img.classList.add('poster-loading');r.img.src=p.poster;if(r.img.complete&&r.img.naturalWidth&&r.img.currentSrc===new URL(p.poster,location.href).href)r.img.classList.remove('poster-loading')}return p}
function visible(r){return r.visible&&r.el.isConnected&&r.el.getClientRects().length>0}
function request(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;sync()})}}
function stop(r){
 r.generation++;r.running=false;
 if(r.timer!=null){clearInterval(r.timer);r.timer=null}
 if(r.view){try{r.view.destroy()}catch{}r.view=null}
 if(r.media){if(r.media.tagName==='VIDEO'){r.media.pause();r.media.removeAttribute('src');r.media.load()}r.media.remove();r.media=null}
}
function fail(r,id,error){if(id!==r.generation)return;stop(r);r.failed=true;console.warn('Preview fallback:',r.name,String(error))}
// Match the staged em-motion.mjs sequence and cadence. Keep its still
// underneath and detach the frame layer whenever playback is suspended.
function spinEcho(r,id,light){
 const img=document.createElement('img');r.media=img;img.alt='';img.className='native-preview';
 img.onload=()=>{if(id===r.generation)img.classList.add('is-playing')};
 img.onerror=()=>fail(r,id,'spin echo frame unavailable');
 let n=0;
 const frame=()=>{
  if(id!==r.generation||gate.held||document.hidden)return;
  img.src=r.item.frames+(light?'light':'dark')+'-'+n+'.svg';
  n=(n+1)%12;
 };
 r.el.append(img);frame();r.timer=setInterval(frame,250);
}
async function start(r){
 if(r.running||r.failed||gate.held)return;r.running=true;const id=++r.generation;
 const p=policy(r);
 if(p.source==='frames')spinEcho(r,id,p.light);
 else if(p.source==='live'){
  try{
   const {liveBase:base,liveVersion:version}=r.item;
   if(!liveModules.has(base))liveModules.set(base,Promise.all([import(base+'open.js?v='+version),import(base+'kit/mount.js?v='+version)]).catch(e=>{liveModules.delete(base);throw e}));
   const [{open},{mount}]=await liveModules.get(base);
   if(id!==r.generation)return;
   const demo=await open(r.name);
   if(id!==r.generation)return;
   if(gate.held||!visible(r)||document.hidden){r.running=false;return}
   const box=document.createElement('span');box.className='native-preview';box.setAttribute('aria-hidden','true');box.inert=true;r.el.append(box);r.media=box;
   const {params={},speed=1,units=440,from=0}=demo.thumb??{};
   const appearance=r.kit==='SRKit'?canvasPalette(r.kit,layout,theme,'kit',r.name):(p.light?'light':'dark');
   r.view=mount(box,demo,{params,speed,units,theme:appearance,hands:false,buttons:false,sound:false,seed:1,play:true,time:null,notices:false});
   const ready=()=>{if(id===r.generation&&r.view?.shown)box.classList.add('is-playing')};
   r.view.on('frame',ready);ready();
   // Non-SR clips sometimes begin later in their run. Use the native
   // numeric start time, but leave function-valued starts to the native clock.
   if(r.kit!=='SRKit'&&typeof from==='number'&&from>0)r.view.seek(from);
  }catch(e){fail(r,id,e)}
 }else if(p.source==='recorded'){
  const v=document.createElement('video');r.media=v;v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='metadata';v.setAttribute('aria-hidden','true');v.disablePictureInPicture=true;v.tabIndex=-1;
  v.src=p.video;
  v.onplaying=()=>{if(id===r.generation)v.classList.add('is-playing')};
  v.onerror=()=>fail(r,id,v.error?.message||'video error');
  r.el.append(v);v.play().catch(e=>{if(!gate.held&&e.name!=='AbortError')fail(r,id,e)});
 }
}
function sync(){
 const small=mobile.matches,sidebar=layout==='workbench';
 const budget={live:0,video:0,maxLive:small||sidebar?1:3,maxVideo:small?2:sidebar?3:6};
 const stopRows=[],startRows=[];
 for(const [el,r] of records){
  if(!el.isConnected){stop(r);observer.unobserve(el);records.delete(el);continue}
  const on=visible(r);
  if(!on)r.failed=false;
  const source=policy(r).source;
  const should=moving&&!document.hidden&&on&&!r.failed&&claimPreviewSlot(budget,source);
  if(!should&&r.running)stopRows.push(r);
  else if(should&&!r.running&&!r.failed&&!gate.held)startRows.push(r);
 }
 // Tear down earlier owners before mounting new owners, including asynchronous
 // imports which completed on the last frame.
 stopRows.forEach(stop);startRows.forEach(start);
}
observer=new IntersectionObserver(entries=>{for(const e of entries){const r=records.get(e.target);if(r){r.visible=e.isIntersecting&&e.intersectionRatio>.08;if(!r.visible)r.failed=false}}request()},{threshold:[0,.1]});
export function preview(el,kit,name,originalImage=null,item=null){
 if(records.has(el))return;el.classList.add('preview-motion');
 const img=originalImage||Object.assign(document.createElement('img'),{alt:'',loading:'lazy',decoding:'async'});
 if(!originalImage)el.append(img);
 img.addEventListener('error',()=>{const fallback=policy({kit,name,item}).light?'/PhysicsKits/ui/native-preview.svg':'/PhysicsKits/ui/native-preview-dark.svg';if(!img.getAttribute('src')?.startsWith('/PhysicsKits/ui/native-preview')){img.src=fallback;img.classList.remove('poster-loading')}});
 img.addEventListener('load',()=>{if(img.currentSrc===new URL(img.getAttribute('src'),location.href).href)img.classList.remove('poster-loading')});
 const r={el,kit,name,item,img,visible:false,running:false,failed:false,generation:0,view:null,media:null,timer:null};skin(r);records.set(el,r);observer.observe(el);request();
}
export function setPreviewSkin(l,t){
 if(t==='system')t=themeValue(l,t);
 const changed=l!==layout||t!==theme;layout=l;theme=t;
 if(changed)for(const r of records.values()){
  const prior=r.el.dataset.source,p=skin(r);
  if(prior!==p.source||p.source==='frames'){stop(r);r.failed=false;}
  else if(r.view&&r.kit==='SRKit')r.view.theme=canvasPalette(r.kit,layout,theme,'kit',r.name);
 }request();
}
function refreshMotion(){
 moving=enabled&&!suppressed();show();sync();
}
export function setReadingMotion(choice){
 readingMotion=validMotion(choice)?choice:'system';
 refreshMotion();
}
if(button)button.onclick=()=>{
 if(suppressed())return;
 enabled=!enabled;
 try{localStorage.setItem('physics-ui-motion',enabled?'on':'off')}catch{}
 const url=new URL(location.href);url.searchParams.set('motion',enabled?'1':'0');
 try{history.replaceState(history.state,'',url)}catch{}
 for(const r of records.values())r.failed=false;
 refreshMotion();
};
reduced.addEventListener('change',refreshMotion);
mobile.addEventListener('change',request);
document.addEventListener('visibilitychange',()=>{if(document.hidden)sync();else request()});show();

// Catalogue overlays and animated previews must not compete for compositor
// updates. Freeze, hide moving surfaces (poster remains), and wait for a
// complete static paint after dismissal before restarting. Generation-fenced
// resumption cannot resurrect an old preview or override the motion preference.
const gate=overlayGate(requestAnimationFrame,()=>{
 document.documentElement.dataset.previewOverlay='true';
 for(const r of records.values()){
  // Native view.pause() stops model time, but its intersecting mount still
  // schedules one RAF per frame. Dispose ephemeral live previews (including
  // in-flight imports) while the overlay is held; the still stays visible.
  // Recorded media can pause without tearing down its decoder.
  if(r.running&&(policy(r).source==='live'||r.timer!=null))stop(r);
  if(r.media?.tagName==='VIDEO')r.media.pause();
 }
},()=>{
 delete document.documentElement.dataset.previewOverlay;
 sync();
 if(moving&&!document.hidden)for(const r of records.values())if(r.running){
  if(r.view&&typeof r.view.play==='function'&&!r.view.playing)try{r.view.play()}catch{}
  if(r.media?.tagName==='VIDEO'&&r.media.paused){const id=r.generation;r.media.play().catch(e=>{if(!gate.held&&e.name!=='AbortError')fail(r,id,e)})}
 }
});
export function setPreviewOverlayOpen(open){gate.set(open)}
