'use strict';
class ExplorerGraph {
 constructor() {
  this.el=el('graph'); this.c=this.el.getContext('2d'); this.layer=el('overlay').getContext('2d');
  this.z=1;this.x=this.y=0;this.hover=null;this.pointers=new Map();this.focus=-1;this.shown=[];
  new ResizeObserver(()=>{if(!el('board').hidden)this.resize()}).observe(el('stage'));
  const cv=this.el;gridSetup(this);
  cv.addEventListener('wheel',e=>{
    if(!e.shiftKey&&!document.body.classList.contains('expanded'))return;
    e.preventDefault();
    const p=this.point(e);this.zoom(Math.exp(-Math.max(-140,Math.min(140,(e.deltaY||e.deltaX)*(e.deltaMode===1?17:1)))*.002),p.x,p.y);
  },{passive:false});
  cv.onpointerdown=e=>{
   if(e.button!==0)return;
   // Remember the displayed point on press, even if it moves before release.
   this.pressed=motion.running?motion.pick(e):undefined;
   if(isGrid())return;
   cv.setPointerCapture(e.pointerId);
   this.pointers.set(e.pointerId,this.point(e));this.start=this.point(e);this.moved=this.pointers.size>1;cv.classList.add('drag');
   this.clearHover();
  };
  cv.onclick=e=>{
   if(!isGrid())return;
   const n=this.pressed===undefined?this.pick(this.point(e),e.pointerType==='touch'?12:6):this.pressed;
   this.pressed=undefined;
   if(n){this.cursor=-1;motion.move(()=>inspect(n.i))}else if(state.sel>=0)motion.move(()=>handleAction('close'))
  };
  cv.onpointermove=e=>{
   const now=this.point(e),old=this.pointers.get(e.pointerId);
   if(old){
    this.pointers.set(e.pointerId,now);
    if(this.pointers.size===2){
     motion.stop();
     const other=Array.from(this.pointers.values()).find(p=>p!==now);
     let factor=Math.hypot(now.x-other.x,now.y-other.y)/Math.max(1,Math.hypot(old.x-other.x,old.y-other.y));
     this.zoom(factor,(other.x+now.x)/2,(other.y+now.y)/2);this.moved=true;return
    }
    if(!this.moved&&Math.hypot(now.x-this.start.x,now.y-this.start.y)<4)return;
    motion.stop();this.moved=true;this.x+=now.x-old.x;this.y+=now.y-old.y;this.draw();return;
   }
   if(e.pointerType==='touch'||motion.running)return;
   const node=this.pick(now);
   if(this.hover===node)return;
   this.hover=node;cv.style.cursor=node?'pointer':isGrid()?'default':'grab';
   this.highlights();this.tooltip(node);
  };
  cv.onpointerleave=()=>this.clearHover();
  cv.onpointercancel=e=>{this.pressed=undefined;this.pointers.delete(e.pointerId);this.moved=true;cv.classList.remove('drag')};
  cv.onpointerup=e=>{
   if(!this.pointers.delete(e.pointerId))return;
   cv.classList.remove('drag');
   if(this.moved)return;
   const n=this.pressed===undefined?this.pick(this.point(e),e.pointerType==='touch'?13:7):this.pressed;
   this.pressed=undefined;
   if(n)motion.move(()=>inspect(n.i));else if(state.sel>=0)motion.move(()=>closeInspector());
  };
 }
 point(e){const r=this.el.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
 pick(p,dist=7){
   let n=null,m=dist;
   for(let v of this.shown){let d=Math.hypot(p.x-v.x,p.y-v.y)-v.r*.65;if(d<m){m=d;n=v}}
   return n;
 }
 tooltip(n){
   let t=el('tip');t.hidden=!n;
   if(n){
    t.innerHTML=`<div class="overline">${esc(repos[n.lib].name)} · ${kindLabel(n.kind)}</div><b>${esc(short(n))}</b>${n.summary?'<div class="tip-summary">'+esc(n.summary)+'</div>':''}<small>${fmt(n.out.length)} used · ${fmt(n.inc.length)} users${isGrid()?' · Depth '+n.depth:''}</small>${n.matches.length?'<br><b>Matching statement</b>':''}${state.trace>=0?'<br>'+esc(traceLabel(n)):''}`;
    t.style.left=Math.max(5,Math.min(n.x+13,this.w-t.offsetWidth-10))+'px';
    const y=this.el.getBoundingClientRect().top+n.y;
    t.style.top=(y>t.offsetHeight+52&&n.y>t.offsetHeight+15?n.y-t.offsetHeight-13:n.y+15)+'px';
   }
 }
 clearHover(){this.hover=null;this.tooltip(null);this.highlights()}
 resize(){
  let s=el('stage'),w=s.clientWidth;if(!w||el('board').hidden)return;
  s.classList.toggle('depth-grid',isGrid());
  this.el.tabIndex=isGrid()?0:-1;
  this.el.style.cursor=isGrid()?'default':'grab';
  el('axis').hidden=!isGrid();
  if(isGrid()){gridLayout(this,w);return}
  if(state.layout==='tower'){s.classList.remove('depth-grid');s.style.height='';this.el.tabIndex=-1;towerView.resize();return}
  el('jump').hidden=true;el('less').disabled=false;el('more').disabled=false;
  el('zoom').title='Reset network position and zoom (F)';
  s.style.height='';
  let h=s.clientHeight;if(!h)return;
  let r=Math.min(window.devicePixelRatio||1,2.5);if(this.w&&this.w!==w)this.x*=w/this.w;
  this.w=w;this.h=h;
  for(const c of [this.c,this.layer]){c.canvas.width=w*r;c.canvas.height=h*r;c.setTransform(r,0,0,r,0,0)}
  this.layout();this.draw()
 }
 layout(){
  const w=this.w,h=this.h,portrait=w/h<.91,top=8,bottom=10;
  const height=Math.max(180,h-top-bottom);
  this.cx=w/2;this.cy=top+height/2;
  const positions=portrait?[[.265,.22,.224,.176],[.71,.31,.204,.163],[.286,.57,.209,.143],[.733,.817,.194,.134],[.251,.87,.16,.091],[.74,.586,.159,.105]]:
  [[.21,.355,.17,.284],[.531,.393,.146,.256],[.823,.284,.134,.21],[.815,.739,.139,.189],[.233,.8,.125,.152],[.519,.812,.117,.135]];
  this.centres=positions.map(([a,b,c,d])=>({x:w*a,y:top+height*b,rx:w*c,ry:height*d}));
  this.base=Math.max(.72,Math.min(1.3,Math.sqrt(w*height/650000)));
  for(let n of nodes){
   const [g,xx,yy,rank]=n.pos, ctr=this.centres[g];
   n.bx=ctr.x+ctr.rx*xx/1000;n.by=ctr.y+ctr.ry*yy/1000;
   let strength=Math.min(1.3,Math.pow(14/(rank+11),.48));
   n.rad=n.ext?1.55+Math.min(3,Math.sqrt(n.inc.length)*.29):
    [0.68,.99,1.55,2.18,2.78,3.77][g]+strength*[7.5,7,6.3,6.5,5,4.4][g]+.17*Math.sqrt(Math.min(24,n.inc.length));
  }
  if(this.focus>=0)this.layoutFocus();
 }
 layoutFocus(){
  const n=nodes[this.focus];if(!n)return;
  n.bx=this.cx;n.by=this.cy;n.rad=9;
  const around=[...n.out,...n.inc];
  let steps=Math.max(1,Math.ceil(Math.sqrt(around.length/14)));
  around.sort((a,b)=>a.lib-b.lib||b.inc.length-a.inc.length).forEach((v,j)=>{
   const angle=steps===1?Math.PI*2*j/around.length+.3:j*2.39996,
   d=steps===1?.72:.22+.73*Math.sqrt((j+1)/around.length);
   v.bx=this.cx+Math.cos(angle)*this.w*.46*d;
   v.by=this.cy+Math.sin(angle)*(this.h-80)*.47*d;
   v.rad=Math.min(8,Math.max(3,80/Math.sqrt(around.length)));
  });
 }
 fit(){
  this.z=1;this.x=this.y=0;this.clearHover();
  if(isGrid()){this.scaleGrid(1)}else if(state.layout==='tower')towerView.fit();else this.draw()
 }
 scaleGrid(scale){
  const next=Math.max(.75,Math.min(this.grid?.maxScale||2.3,scale));
  if(next===this.gridScale)return;
  const mid=(window.innerHeight||0)/2,top=this.el.getBoundingClientRect().top;
  const row=this.grid?.rows.find(r=>r.end>=mid-top);
  const anchor=row?.items[0],before=anchor?.y;
  this.gridScale=next;this.clearHover();this.resize();
  if(state.sel>=0)revealCell(nodes[state.sel]);
  else if(anchor&&top<0)window.scrollBy?.(0,anchor.y-before)
 }
 zoom(f,x=this.cx,y=this.cy){
  if(isGrid()){
   this.scaleGrid(this.gridScale*f);return
  }
  if(state.layout==='tower'){towerView.zoomBy(f);return}
  let z=Math.max(.45,Math.min(16,this.z*f));this.x=(x-this.cx)-(x-this.cx-this.x)*z/this.z;this.y=(y-this.cy)-(y-this.cy-this.y)*z/this.z;
  this.z=z;this.clearHover();this.draw();
 }
 group(g){
  if(this.focus>=0)this.setFocus(-1);
  if(isGrid()){const n=this.shown.find(n=>n.lib===g);if(n)revealCell(n);return}
  const c=this.centres[g];this.z=Math.min(3.6,this.w/(2.37*c.rx),(this.h-10)/(2.35*c.ry));this.x=(this.cx-c.x)*this.z;this.y=(this.cy-c.y)*this.z;this.clearHover();this.draw()
 }
 centre(i){
  let n=nodes[i];if(this.focus>=0)this.setFocus(-1);
  if(isGrid()){revealCell(n);return}
  this.z=Math.max(this.z,1.65);this.x=(this.cx-n.bx)*this.z;this.y=(this.cy-n.by)*this.z;this.clearHover();this.draw();
 }
 setFocus(i){
  this.focus=i;this.touching=i>=0?new Set([nodes[i],...nodes[i].out,...nodes[i].inc]):null;
  this.x=this.y=0;this.z=1;this.hover=null;this.resize();
  const stats=el('heading').querySelector('.stats');
  if(stats){
    if(i>=0)stats.textContent=fmt(nodes[i].out.length)+' dependencies · '+fmt(nodes[i].inc.length)+' users';
    else {const v=visibility();stats.textContent=fmt(v.local+v.external)+' results · '+fmt(v.count)+' dependencies'}
  }
  el('focusbar').hidden=i<0;
  if(i>=0)el('focusbar').innerHTML=`Direct connections of <b>${esc(short(nodes[i]))}</b> [<button class="textlink" data-do="unfocus">Show the whole map</button>]`;
 }
 draw(){
  if(this.queued)return;this.queued=true;
  requestAnimationFrame(()=>this.flush());
 }
 flush(){
  if(this.queued){this.queued=false;this.paint()}
 }
 path(c,a,b,offset=1){
  const dx=b.x-a.x,dy=b.y-a.y,k=(((a.i*17+b.i*31)%29-14)/14)*offset*(a.lib!==b.lib?.245:.14);
  c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+b.x)/2-k*dy,(a.y+b.y)/2+k*dx,b.x,b.y)
 }
 mark(c,n,r,fill,stroke='',line=1){
  const x=n.x,y=n.y;
  c.beginPath();
  if(n.ext||n.type===0)c.arc(x,y,r,0,6.284);
  else if(n.type===1){r*=1.12;c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath()}
  else{r*=.9;c.rect(x-r,y-r,r*2,r*2)}
  c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke()}
 }
 paint(){
  if(!this.w||el('board').hidden)return;
  if(isGrid()){gridPaint(this);return}
  if(state.layout==='tower'){towerView.resize();return}
  const c=this.c,z=this.z,w=this.w,h=this.h;
  c.clearRect(0,0,w,h);this.shown=[];
  let focus=this.focus>=0,shown=this.shown;
  let left=w*.48+z*w*.45,up=h*.4+z*h*.43;
  this.x=Math.min(left,Math.max(-left,this.x));this.y=Math.min(up,Math.max(-up,this.y));
  for(const n of nodes){
    n.active=focus?this.touching.has(n):n.visible;if(!n.active)continue;
    n.x=(n.bx-this.cx)*z+this.cx+this.x;n.y=(n.by-this.cy)*z+this.cy+this.y;
    n.r=Math.min(18,n.rad*this.base*Math.pow(z,.52)*(focus||n.ext?1:Math.min(1,[.72,.84,.85,.92,.96,1][n.lib]+.11*(z-1))));
    if(n.x>=-20&&n.x<=w+20&&n.y>=-20&&n.y<=h+20)shown.push(n);
  }
  let paths=new Map();
  for(let [a,b] of edges){
    if(!a.active||!b.active||(focus&&a.i!==this.focus&&b.i!==this.focus))continue;
    if(Math.max(a.x,b.x)<0||Math.min(a.x,b.x)>w||Math.max(a.y,b.y)<0||Math.min(a.y,b.y)>h)continue;
    const cross=a.lib!==b.lib;
    if(!cross&&!focus&&((a.i*13+b.i*23)%100)>[8,32,79,100,100,100][a.lib]*Math.max(1,z))continue;
    if(cross&&!focus&&((a.i*3+b.i*31)%53)>((a.lib===0||a.lib===3)?4:12)*Math.max(1,z))continue;
    const key=focus?a.i===this.focus?8:9:cross?6:a.lib;
    if(!paths.has(key))paths.set(key,new Path2D());
    this.path(paths.get(key),a,b);
  }
  const lc=['#719beb','#987be7','#5ccab4','#ec9067','#e181ac','#4daecf','#9eabc0','#9eabc0','#1d4ed8','#c2410c'];
  for(let [i,p] of paths){
    c.lineWidth=(focus?1.1:.79)*Math.min(2,Math.sqrt(z));
    c.globalAlpha=focus?.64:Math.min(.67,[.23,.25,.33,.4,.48,.55,.35][i]*Math.max(1,z**.31));c.strokeStyle=lc[i];c.stroke(p)
  }
  c.globalAlpha=1;shown.sort((a,b)=>a.r-b.r);
  for(const n of shown){
   const r=n.r,clr=colors[n.lib]||'#8696b1';
   if(n.ext){this.mark(c,n,r,'#fff',focus?'#65718b':'#91a0ba',Math.min(1.8,.7+r*.16));continue}
   c.globalAlpha=focus?1:Math.min(.98,.46+Math.min(.5,r*.15));
   this.mark(c,n,r,clr,r>2.15?'#ffffff':'',Math.min(1.35,r*.24))
  }
  c.globalAlpha=1;
  if(this.revealOnPaint!=null){
   const n=nodes[this.revealOnPaint];this.revealOnPaint=null;
   if(n?.active&&state.sel===n.i&&window.innerHeight){
    const y=this.el.getBoundingClientRect().top+n.y;
    const bottom=window.innerWidth<=900?el('inspector').getBoundingClientRect().top:window.innerHeight;
    if(y<45||y>bottom-35)window.scrollBy?.(0,y-bottom*.53)
   }
  }
  this.labels();el('zoom').textContent=Math.round(z*100)+'%';
  el('less').disabled=z<=.45;el('more').disabled=z>=16;this.highlights()
 }
 labels(){
  let content='',occ=[];
  if(state.labels&&this.focus<0&&this.z<1.98){
   this.centres.forEach((p,g)=>{
    if(!state.libs.has(g)||!nodes.some(n=>n.active&&n.lib===g))return;
    const x=this.cx+this.x+(p.x-this.cx)*this.z,y=this.cy+this.y+(p.y-this.cy)*this.z;
    if(x<-12||x>this.w+12||y<15||y>this.h-15)return;
    let s=repos[g].name;
    let size=Math.min(this.w*.236,(s.length*7.2+44)/2);
    const hx=Math.max(size,Math.min(this.w-size,x));
    content+=`<button class="cluster" style="left:${hx}px;top:${y}px;--dot:${colors[g]}" data-group="${g}" title="Zoom to ${s}">${s}</button>`
   })
  }else if(state.labels){
   for(let n of this.shown.slice().reverse()){
    if(occ.length>=22)break;
    let x=n.x,y=n.y+n.r+12;
    const name=short(n),hw=Math.min(88,name.length*3.4+9);
    if(y<14||y>this.h-15||x<hw||x+hw>this.w||occ.some(p=>Math.abs(x-p[0])<p[2]+hw&&Math.abs(y-p[1])<31))continue;
    content+=`<button class="point-label" data-i="${n.i}" style="left:${x}px;top:${y}px">${esc(name)}</button>`;occ.push([x,y,hw])
   }
  }
  el('labels').innerHTML=content
 }
 highlights(){
  if(isGrid()){gridHighlight(this);return}
  let c=this.layer;c.clearRect(0,0,this.w,this.h);
  const n=this.hover||nodes[state.sel];
  if(!n?.active||this.focus===n.i)return;
  c.fillStyle='rgba(255,255,255,.70)';c.fillRect(0,0,this.w,this.h);
  for(let [v,color] of [[n.out,'#1d4ed8'],[n.inc,'#c2410c']]){
   c.strokeStyle=color;c.globalAlpha=.65;c.beginPath();c.lineWidth=1.2;
   for(let e of v)if(e.active)this.path(c,n,e);
   c.stroke();c.globalAlpha=1;
   for(let e of v)if(e.active)this.mark(c,e,Math.max(3,e.r),colors[e.lib]||'#758299','#fff');
  }
  const r=Math.max(5,n.r);c.beginPath();c.arc(n.x,n.y,r+5,0,Math.PI*2);c.lineWidth=2;c.strokeStyle=colors[n.lib]||'#758299';c.stroke();this.mark(c,n,r+1,colors[n.lib]||'#758299','#fff')
 }
}
