'use strict';
// Draw in viewport coordinates. The real map always owns its final layout,
// so an interrupted transition can't leave a stale hit map or change depth.
const motion = {
 setup(){
  if(!window.matchMedia||typeof cancelAnimationFrame!=='function')return;
  this.canvas=el('morph');
  this.media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const field=el('motion'),key='physics-lean-motion';
  let rate='normal';
  try{const value=localStorage.getItem(key);if(['slow','off'].includes(value))rate=value}catch{}
  const sync=()=>{
   this.stop();
   field.value=this.media.matches?'off':rate;
   field.disabled=this.media.matches;
   el('motionnote').hidden=!this.media.matches
  };
  field.addEventListener('change',()=>{
   rate=field.value;try{localStorage.setItem(key,rate)}catch{}sync()
  });
  this.media.addEventListener?.('change',sync);sync();
  const cancel=()=>this.stop();
  window.addEventListener('resize',cancel);
  window.addEventListener('wheel',cancel,{passive:true});
  document.addEventListener('visibilitychange',cancel);
  el('filters').addEventListener('toggle',cancel);
  document.addEventListener('focusin',e=>{
   if(this.running&&e.target.closest?.('#labels,.stones,.routefigure,#q'))cancel()
  });
  window.addEventListener('scroll',()=>{
   if(this.end&&(window.scrollY!==this.scrollY||window.scrollX!==this.scrollX))this.stop()
  },{passive:true})
 },
 // A point on a proof diagram is paired only with the very same Lean
 // declaration, never with an alias, its other proof or a similar name.
 scene(){
  const points=new Map(),figures=new Map(),chart=!el('board').hidden;
  const proof=!chart&&(here()==='compare'||here()==='map'&&state.layout==='paths');
  const width=document.documentElement.clientWidth||window.innerWidth,height=window.innerHeight;
  const bounds={left:0,top:0,right:width,bottom:height};
  function add(i,x,y,r,ink,shape,alpha=1){
   if(y<bounds.top-r||y>bounds.bottom+r||x<bounds.left-r||x>bounds.right+r)return;
   points.set(i,{i,x,y,r,ink,shape,alpha})
  }
  if(chart){
   graph.flush();
   const grid=isGrid(),box=graph.el.getBoundingClientRect();
   bounds.left=box.left;bounds.right=box.right;
   bounds.top=Math.max(0,box.top,grid?el('axis').getBoundingClientRect().bottom:0);
   const tools=document.querySelector('.maptools').getBoundingClientRect();
   bounds.bottom=Math.min(height,box.bottom,grid&&tools.height?tools.top:height);
   if(state.sel>=0&&window.innerWidth<=900)bounds.bottom=Math.min(bounds.bottom,el('inspector').getBoundingClientRect().top);
   for(const n of graph.shown){
    const ink=grid?(state.trace>=0?traceColour(n):n.ink):n.ext?'#8596af':colors[n.lib];
    const shape=n.ext?'ring':n.type===0?'dot':n.type===2?'square':grid?'box':'diamond';
    const alpha=grid||graph.focus>=0||n.ext?1:Math.min(.96,.46+n.r*.15);
    add(n.i,box.left+n.x,box.top+n.y,n.r,ink,shape,alpha)
   }
  }else if(proof){
   for(const item of el('page').querySelectorAll('[data-figure]')){
    const box=item.getBoundingClientRect();
    if(box.bottom>0&&box.top<height&&box.width)figures.set(item.dataset.figure,{item,box})
   }
   for(const item of el('page').querySelectorAll('.stones [data-i],[data-proof-id]')){
    const b=item.getBoundingClientRect();if(!b.width)continue;
    const mark='proofId'in item.dataset,n=Number(mark?item.dataset.proofId:item.dataset.i);
    const color=item.closest('.both')?'#126344':item.closest('.above')?'#c2410c':'#1d4ed8';
    const phone=mark&&item.closest('.routefigure').getBoundingClientRect().width<=650;
    add(n,b.left+(!mark||phone?b.width/2:0),b.top+(phone?0:b.height/2),mark?4:b.width<22?5.5:7,color,'dot')
   }
  }
  return {chart,proof,points,figures,bounds,selected:state.sel,grid:chart&&isGrid(),focus:graph.focus}
 },
 pick(e){
  let nearest=null,distance=e.pointerType==='touch'?12:6;
  for(const p of this.live.points.values()){
   if(p.alpha<.16||!nodes[p.i].active)continue;
   const d=Math.hypot(p.x-e.clientX,p.y-e.clientY)-p.r*.65;
   if(d<distance){distance=d;nearest=nodes[p.i]}
  }
  return nearest
 },
 stop(){
  if(!this.running)return;
  cancelAnimationFrame(this.frame);
  this.running=false;this.canvas.hidden=true;
  document.body.classList.remove('morphing','entering','to-proof');
  for(const key of ['--settle','--panel'])document.body.style.removeProperty(key);
  for(const {item} of this.end?.figures.values()||[]){
   item.style.removeProperty('transform');item.style.removeProperty('clip-path')
  }
  this.live=this.end=null;
  this.canvas.width=this.canvas.height=1
 },
 move(change){
  if(!this.media||this.media.matches||el('motion').value==='off'||document.hidden)return change();
  const start=this.live||this.scene();
  this.stop();
  change();
  if(!start.chart&&!start.proof)return;
  // Wait until all action handlers, focus changes and automatic scrolling have
  // run, but install the overlay before the browser paints that layout.
  const began=performance.now();
  this.running=true;this.live=start;
  this.frame=requestAnimationFrame(time=>{
   const stage=el('stage');
   if(!el('board').hidden&&(graph.w!==stage.clientWidth||(!isGrid()&&graph.h!==stage.clientHeight)))graph.resize();
   const end=this.end=this.scene();
   if(!end.chart&&!end.proof)return this.stop();
   this.play(start,end,began,time)
  })
 },
 play(start,end,began,time){
  const w=document.documentElement.clientWidth||window.innerWidth,h=window.innerHeight,scale=Math.min(2,window.devicePixelRatio||1,Math.sqrt(4000000/(w*h)));
  const selected=end.selected>=0?end.selected:start.selected;
  const points=new Map(),tracks=[];
  let moving=start.selected!==end.selected||start.chart!==end.chart||start.grid!==end.grid||
   start.focus!==end.focus||start.points.size!==end.points.size;
  function pair(a,b){
   const p={...(a||b)};
   points.set(p.i,p);
   if(!a||!b||Math.abs(a.x-b.x)+Math.abs(a.y-b.y)>.25)moving=true;
   tracks.push({a,b,p})
  }
  for(const a of start.points.values())pair(a,end.points.get(a.i));
  for(const b of end.points.values())if(!start.points.has(b.i))pair(null,b);
  if(!moving&&!end.figures.size)return this.stop();
  this.live={...end,points,bounds:{}};
  const cv=this.canvas;
  cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);cv.hidden=false;
  const c=cv.getContext('2d');c.setTransform(scale,0,0,scale,0,0);
  this.scrollX=window.scrollX;this.scrollY=window.scrollY;
  document.body.classList.add('morphing');
  if(start.chart&&end.proof)document.body.classList.add('to-proof');
  if(start.selected<0&&end.selected>=0)document.body.classList.add('entering');
  const major=start.grid!==end.grid||start.focus!==end.focus||start.chart!==end.chart;
  const duration=(major?760:480)*(el('motion').value==='slow'?2.4:1);
  const tick=now=>{
   const t=Math.max(0,(now-began)/duration);
   if(t>=1)return this.stop();
   const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
   const phase=smooth(t/.88),settle=smooth((t-.77)/.23);
   const enter=smooth((t-.28)/.6),exit=1-smooth(t/.54);
   const mix=(a,b)=>a+(b-a)*phase;
   // Blend each pair of inks just once per frame, even in the full network.
   const inks=new Map();
   function blend(a,b){
    if(a===b)return a;
    const key=a+b;
    if(!inks.has(key)){
     let rgb='#';
     for(const j of [1,3,5])rgb+=Math.round(mix(parseInt(a.slice(j,j+2),16),parseInt(b.slice(j,j+2),16))).toString(16).padStart(2,'0');
     inks.set(key,rgb)
    }
    return inks.get(key)
   }
   for(const {a,b,p} of tracks){
    if(a&&b){
     p.x=mix(a.x,b.x);p.y=mix(a.y,b.y);p.r=mix(a.r,b.r);
     p.ink=blend(a.ink,b.ink);p.alpha=mix(a.alpha,b.alpha);p.shape=phase<.5?a.shape:b.shape
    }else{
     // Offscreen points appear in place. Flying thousands through an edge
     // would obscure the declarations that really are visible at both ends.
     const v=a||b,k=a?exit:enter;
     p.alpha=v.alpha*k;p.r=v.r*(.52+.48*k)
    }
   }
   for(const [id,{item,box}] of end.figures){
    const old=start.figures.get(id)?.box;
    if(old&&box.height){
     const dx=(old.left-box.left)*(1-phase),dy=(old.top-box.top)*(1-phase);
     item.style.transform=`translate(${dx}px,${dy}px) scale(${mix(old.width/box.width,1)},${mix(old.height/box.height,1)})`
    }else{
     const horizontal=box.width>650;
     item.style.clipPath=`inset(0 ${horizontal?(1-phase)*100:0}% ${horizontal?0:(1-phase)*100}% 0)`
    }
   }
   document.body.style.setProperty('--settle',String(settle));
   document.body.style.setProperty('--panel',String(smooth((t-.2)/.45)));
   const bounds=this.live.bounds;
   for(const key of ['left','top','right','bottom'])bounds[key]=mix(start.bounds[key],end.bounds[key]);
   c.clearRect(0,0,w,h);
   c.save();c.beginPath();c.rect(bounds.left,bounds.top,Math.max(0,bounds.right-bounds.left),Math.max(0,bounds.bottom-bounds.top));c.clip();
   const pin=points.get(selected);
   const dim=pin?1-.71*Math.min(1,pin.alpha*1.8):1;
   const fade=1-settle;
   this.dots(c,points,dim*fade);
   if(pin&&pin.alpha>.01)this.follow(c,pin,points,fade,bounds);
   c.restore();
   this.frame=requestAnimationFrame(tick)
  };
  tick(time)
 },
 // Batch the field by ink and opacity. Drawing each path separately
 // spends most of the frame changing canvas state in large libraries.
 dots(c,points,opacity){
  const groups=new Map(),matches=[];
  for(const p of points.values()){
   if(p.alpha<.025)continue;
   const line=p.shape==='box'||p.shape==='ring',alpha=Math.round(p.alpha*16);
   const key=p.ink+(line?'s':'f')+alpha;
   if(!groups.has(key))groups.set(key,{path:new Path2D(),ink:p.ink,alpha:alpha/16,line});
   const path=groups.get(key).path,{shape,x,y,r}=p;
   if(shape==='box'||shape==='square')path.rect(x-r,y-r,r*2,r*2);
   else if(shape==='diamond'){path.moveTo(x,y-r);path.lineTo(x+r,y);path.lineTo(x,y+r);path.lineTo(x-r,y);path.closePath()}
   else{path.moveTo(x+r,y);path.arc(x,y,r,0,Math.PI*2)}
   if(nodes[p.i].matches.length)matches.push(p)
  }
  c.lineWidth=1;
  for(const {path,ink,alpha,line} of groups.values()){
   c.globalAlpha=alpha*opacity;
   if(line){c.strokeStyle=ink;c.stroke(path)}
   else{c.fillStyle=ink;c.fill(path)}
  }
  c.lineWidth=1.1;c.strokeStyle='#9b185a';
  for(const p of matches){
   c.globalAlpha=p.alpha*opacity;
   c.beginPath();c.arc(p.x,p.y,p.r+1,0,Math.PI*2);c.stroke()
  }
 },
 follow(c,p,points,fade,bounds){
  const n=nodes[p.i],r=Math.max(5,p.r),{x,y}=p;
  const peers=n.matches.flatMap(i=>proofGroups[i].members.map(k=>nodes[k]));
  for(const [set,ink] of [[n.out,'#1d4ed8'],[n.inc,'#c2410c'],[peers,'#9b185a']]){
   if(set===peers)c.setLineDash([4,3]);
   c.lineWidth=1.1;c.strokeStyle=ink;
   for(const v of set){
    const q=points.get(v.i);if(!q||q===p||q.alpha<.04)continue;
    c.globalAlpha=.57*fade*p.alpha*q.alpha;
    c.beginPath();c.moveTo(x,y);c.lineTo(q.x,q.y);c.stroke();
    c.globalAlpha=fade*q.alpha*p.alpha;c.fillStyle=ink;
    c.beginPath();c.arc(q.x,q.y,Math.max(2.3,q.r),0,Math.PI*2);c.fill()
   }
   c.setLineDash([])
  }
  c.globalAlpha=fade*Math.min(1,p.alpha*1.8);
  c.beginPath();c.arc(x,y,r+4,0,Math.PI*2);c.fillStyle='white';c.fill();
  c.strokeStyle='#101b39';c.lineWidth=2;c.stroke();
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='#101b39';c.fill();
  c.font='bold 15px serif';c.textBaseline='middle';
  const name=short(n),label=name.length>34?name.slice(0,21)+'…'+name.slice(-10):name;
  const width=Math.min(bounds.right-bounds.left-12,c.measureText(label).width+16);
  const left=Math.max(bounds.left+6,Math.min(bounds.right-width-6,x-width/2)),top=y>bounds.top+r+39?y-r-36:y+r+11;
  c.fillStyle='#fff';c.fillRect(left,top,width,25);
  c.lineWidth=1;c.strokeRect(left,top,width,25);
  c.fillStyle='#101b39';c.fillText(label,left+8,top+13,width-16)
 }
};
