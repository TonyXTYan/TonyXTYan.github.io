'use strict';
// Keep the global depth and reuse count fixed as filters change.
function descendants(n,relation){
 const todo=n[relation].slice(),found=new Set();
 while(todo.length){
  const v=todo.pop();
  if(!found.has(v)){found.add(v);for(const w of v[relation])todo.push(w)}
 }
 return found
}
function indexGrid(){
 const depth=n=>n.depth??=n.out.reduce((m,d)=>Math.max(m,depth(d)+1),0);
 for(const n of nodes){
  depth(n);n.users=descendants(n,'inc').size;
  n.ink=n.users>=100?'#1b2a63':n.users>=10?'#4f66a3':n.users?'#8c9cc4':'#c0c8da'
 }
}
function isGrid(){return state.layout==='grid'&&graph?.focus===-1}
function asGrid(){return here()==='map'&&isGrid()&&!el('board').hidden}
function gridSetup(g){
 g.cursor=-1;g.gridScale=1;
 const canvas=g.el;
 el('jump').onchange=e=>{
  const id=e.target.value;if(!id||!asGrid())return;
  const heading=el('library-'+id);if(!heading)return;
  g.clearHover();g.cursor=-1;
  heading.scrollIntoView({block:'start'});
  heading.querySelector('button')?.focus?.({preventScroll:true});
  e.target.value=''
 };
 canvas.addEventListener('blur',()=>{g.cursor=-1;if(asGrid())g.clearHover()});
 canvas.addEventListener('keydown',e=>{
  if(!asGrid())return;
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(e.key==='Enter'&&g.cursor>=0){e.preventDefault();motion.move(()=>inspect(g.cursor));return}
  if(!dir||!g.shown.length)return;
  motion.stop();
  e.preventDefault();
  const now=nodes[g.cursor];
  let next=now;
  if(!now?.active)next=nodes[state.sel]?.active?nodes[state.sel]:g.shown[0];
  else{
   let score=Infinity;
   for(const n of g.shown){
    const dx=n.x-now.x,dy=n.y-now.y,d=dx*dir[0]+dy*dir[1],cost=d+3*Math.abs(dx*dir[1]+dy*dir[0]);
    if(d>.5&&cost<score){next=n;score=cost}
   }
  }
  g.cursor=next.i;g.hover=next;g.highlights();g.tooltip(next);revealCell(next)
 })
}
function revealCell(n){
 if(!n?.active||!asGrid())return;
 const spot=el('location');
 spot.style.top=n.y+'px';spot.style.left=n.x+'px';
 const height=window.innerHeight,top=spot.getBoundingClientRect().top;
 const mobile=window.innerWidth<=900&&state.sel>=0;
 const usable=mobile?height-el('inspector').getBoundingClientRect().height:height-62;
 if(top>=52&&top<usable-24)return;
 if(height&&mobile)window.scrollBy?.(0,top-Math.max(68,usable*.55));
 else spot.scrollIntoView({block:'center',inline:'nearest'})
}
function gridRows(g){
 const byLib=new Map();
 g.shown=[];
 for(let n of nodes){
  n.active=n.visible;if(!n.active)continue;
  const key=n.ext?6:n.lib;
  if(!byLib.has(key))byLib.set(key,new Map());
  const areas=byLib.get(key);
  if(!areas.has(n.area))areas.set(n.area,[]);
  areas.get(n.area).push(n);g.shown.push(n)
 }
 let levels=Math.max(0,...g.shown.map(n=>n.depth))+1;
 const rows=[];
 for(const [lib,areas] of byLib){
  for(const [subject,items] of areas){
   const bins=Array.from({length:levels},()=>[]);
   for(const n of items)bins[n.depth].push(n);
   rows.push({lib,subject,items,bins})
  }
 }
 return {rows,levels}
}
// Spend extra horizontal space where it saves the most vertical stacking.
function stepSizes(rows,levels,budget){
 const size=Array(levels).fill(1);
 const weights=size.map((_,d)=>Math.sqrt(rows.reduce((s,r)=>s+r.bins[d].length**2,0)));
 for(let i=levels;i<budget;i++){
  let winner=0,best=-1;
  weights.forEach((weight,k)=>{
   const score=weight/(size[k]*(1+size[k]));
   if(score>best){winner=k;best=score}
  });
  size[winner]++
 }
 return size
}
function gridLayout(g,w){
 const {rows,levels}=gridRows(g),wide=w>=740,side=wide?Math.min(231,Math.round(w*.255)):0;
 const room=w-side-9,step=Math.min(wide?5:1.5,room/levels*.2);
 const maxPitch=room/levels-step,base=Math.min(wide?5.8:3.75,maxPitch);
 const maxScale=Math.min(2.3,maxPitch/base);
 g.gridScale=Math.min(maxScale,g.gridScale);
 const pitch=base*g.gridScale;
 el('less').disabled=g.gridScale<=.751;
 el('more').disabled=g.gridScale>=maxScale-.001;
 const sizes=stepSizes(rows,levels,Math.floor((room-levels*step)/pitch));
 const centres=[];
 let x=side+4;
 for(const k of sizes){centres.push(x+k*pitch/2);x+=k*pitch+step}
 let last=-1,y=3,labels='',lines=[],options='<option value="">Jump to library</option>';
 for(const [j,r] of rows.entries()){
  if(r.lib!==last){
   if(last>=0)y+=15;
   lines.push(y-4);last=r.lib;
   const total=g.shown.filter(n=>(n.ext?6:n.lib)===r.lib).length;
   const label=r.lib===6?'External repositories':repos[r.lib].name;
   options+=`<option value="${r.lib}">${esc(label)}</option>`;
   labels+=`<div class="gridlib" id="library-${r.lib}" style="top:${y}px"><button class="textlink" data-lane="${j}" data-whole="true">${esc(label)}</button> <small>${fmt(total)} results</small></div>`;
   y+=41
  }
  const nrows=Math.max(...r.bins.map((a,k)=>Math.ceil(a.length/sizes[k])));
  const height=Math.max(nrows*pitch,wide?26:8);
  const mid=y+height/2+(wide?0:32);
  r.start=y;r.end=mid+height/2;
  const t=wide?mid-14:y;
  const linked=state.trace<0?[...new Set(r.items.flatMap(n=>n.matches))]:[];
  const proof=linked.map(i=>`<button class="lane-pair" data-match="${i}" title="${esc(proofGroups[i].label)}" aria-label="Compare ${esc(proofGroups[i].label)}">${forkIcon(proofGroups[i].sides.length===1)}</button>`).join('');
  labels+=`<div class="gridrow" style="top:${t}px;max-width:${wide?(side-12)+'px':'100%'}"><button class="textlink" data-lane="${j}" title="Browse ${fmt(r.items.length)} results">${esc(r.subject)}</button>${proof}</div>`;
  r.bins.forEach((a,d)=>{
   const cols=sizes[d],lines=Math.ceil(a.length/cols);
   a.sort((a,b)=>b.users-a.users||a.i-b.i);
   a.forEach((n,i)=>{
    const row=Math.floor(i/cols),num=Math.min(cols,a.length-row*cols);
    const offset=(row%2?-(row+1)/2:row/2)+(lines%2===0?.5:0);
    n.x=centres[d]+(i%cols-(num-1)/2)*pitch;n.y=mid+offset*pitch;n.r=pitch*.39;
   })
  });
  y=mid+height/2+12
 }
 g.grid={rows,wide,lines,centres,pitch,maxScale};
 const jump=el('jump');
 if(g.options!==options){jump.innerHTML=options;g.options=options}
 jump.hidden=lines.length<2;
 g.w=w;g.h=Math.max(128,Math.ceil(y+5));
 el('labels').innerHTML=labels;
 el('stage').style.height=g.h+'px';
 el('zoom').textContent=Math.round(g.gridScale*100)+'%';
 el('zoom').title='Reset grid scale (F)';
 const scale=Math.min(2.25,window.devicePixelRatio||1,8100/g.h,Math.sqrt(6400000/(w*g.h)));
 for(const c of [g.c,g.layer]){
  c.canvas.width=Math.round(w*scale);c.canvas.height=Math.round(g.h*scale);
  c.setTransform(scale,0,0,scale,0,0)
 }
 gridPaint(g)
}
function gridDot(c,n,color,r=n.r){
 c.fillStyle=c.strokeStyle=color;c.beginPath();
 if(n.ext){c.arc(n.x,n.y,r,0,2*Math.PI);c.lineWidth=1.15;c.stroke()}
 else if(n.type===0){c.arc(n.x,n.y,r,0,2*Math.PI);c.fill()}
 else if(n.type===1){c.rect(n.x-r+.42,n.y-r+.42,2*r-.84,2*r-.84);c.lineWidth=.9;c.stroke()}
 else c.fillRect(n.x-r,n.y-r,2*r,2*r)
}
function gridPaint(g){
 if(!g.grid)return;
 const {wide,centres,lines}=g.grid,c=g.c;
 c.clearRect(0,0,g.w,g.h);
 const ticks=wide?['<b>Dependency depth</b>']:[];
 for(const [j,row] of g.grid.rows.entries()){
  if(j%2===1){c.fillStyle='#f7f9fc';c.fillRect(0,row.start-5,g.w,row.end-row.start+10)}
 }
 let last=-40;
 centres.forEach((x,i)=>{
  if(i!==0&&i<centres.length-1&&(x-last<26||centres.at(-1)-x<26))return;
  last=x;c.fillStyle='#e1e7f1';c.fillRect(Math.round(x),0,1,g.h);
  ticks.push(`<span style="left:${Math.max(7,Math.min(x,g.w-10))}px">${i}</span>`)
 });
 el('axis').innerHTML=ticks.join(' ');
 c.fillStyle='#8e99ad';for(const y of lines)if(y>0)c.fillRect(0,Math.round(y),g.w,1);
 for(const n of g.shown){
  const color=state.trace>=0?traceColour(n):n.ink;
  gridDot(c,n,color);
  if(n.matches.length){
   c.beginPath();c.arc(n.x,n.y,n.r+1,0,2*Math.PI);c.strokeStyle='#9b185a';c.lineWidth=1.1;c.stroke()
  }
 }
 gridHighlight(g)
}
function gridHighlight(g){
 const c=g.layer;c.clearRect(0,0,g.w,g.h);
 const n=g.hover||nodes[state.sel];if(!n?.active||!g.grid)return;
 c.fillStyle='rgba(255,255,255,.74)';c.fillRect(0,0,g.w,g.h);
 for(const [rel,color] of [['out','#1d4ed8'],['inc','#c2410c']]){
  c.beginPath();c.lineWidth=1;c.strokeStyle=color;c.globalAlpha=.5;
  for(const v of n[rel])if(v.active){
   const x=(n.x+v.x)/2;
   c.moveTo(n.x,n.y);c.bezierCurveTo(x,n.y,x,v.y,v.x,v.y)
  }
  c.stroke();c.globalAlpha=1;
  for(const v of descendants(n,rel))if(v.active)gridDot(c,v,color,v.r+.2)
 }
 for(const m of n.matches)for(const member of proofGroups[m].members){
  const v=nodes[member];if(v===n||!v.active)continue;
  c.strokeStyle='#9b185a';c.lineWidth=1.6;c.setLineDash([4,3]);c.beginPath();
  c.moveTo(n.x,n.y);c.quadraticCurveTo((n.x+v.x)/2+18,(n.y+v.y)/2-12,v.x,v.y);c.stroke();
  c.setLineDash([]);gridDot(c,v,'#9b185a',v.r+1)
 }
 gridDot(c,n,'black',n.r+1);
 c.beginPath();c.arc(n.x,n.y,n.r+3.5,0,Math.PI*2);c.strokeStyle='black';c.lineWidth=1.5;c.stroke()
}
