import {panoramaPoint,overviewPoint,skyFraming,compactAtlas,wrapDegrees,hitTest,clamp} from './geometry.mjs';
const D=Math.PI/180,TAU=Math.PI*2;
function color(bv){return bv>.9?'#edcfa4':bv<.15?'#b4d0ff':'#e0e7f2'}
function mistCatalogue(){
 // Decorative radiance follows the real north Galactic pole; these samples
 // are NOT extra catalogue stars or scientific brightness measurements.
 const a=192.85948*D,b=27.12825*D,n=[Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)],e=[Math.sin(a),-Math.cos(a),0],f=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]];
 let seed=412;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 return Array.from({length:1450},(_,i)=>{const lon=rand()*TAU,lat=(rand()+rand()+rand()-1.5)*.43;
  const v=n.map((q,k)=>Math.cos(lat)*(Math.cos(lon)*e[k]+Math.sin(lon)*f[k])+Math.sin(lat)*q);
  return {ra:Math.atan2(v[1],v[0])/D,dec:Math.asin(clamp(v[2],-1,1))/D,weight:Math.exp(-Math.pow(lat/.17,2)),size:rand(),tint:rand(),soft:i<260};
 });
}
const dust=mistCatalogue();
function sprite(tint){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d'),v=g.createRadialGradient(48,48,0,48,48,48);v.addColorStop(0,'rgba('+tint+',.26)');v.addColorStop(.28,'rgba('+tint+',.12)');v.addColorStop(.66,'rgba('+tint+',.035)');v.addColorStop(1,'rgba('+tint+',0)');g.fillStyle=v;g.fillRect(0,0,96,96);return c}
export function mountFirmament(canvas,data,items,{select,preview,reduce,projectionChanged=()=>{}}){
 const g=canvas.getContext('2d');if(!g)throw Error('Canvas 2D unavailable');
 const first=items[0].group.anchor;let center=first[0],pitch=first[1],overview=false,selected=items[0].id,hover=null,geometry=[],background=null,drag=null,active=false,w=1,h=1,ratio=1,frame=0,updateFrame=0,pulse=0;
 const fog=[sprite('80,116,204'),sprite('153,107,193'),sprite('223,175,131')];
 const project=v=>overview?overviewPoint(v[0],v[1],w,h,center):panoramaPoint(v[0],v[1],w,h,center,pitch);
 const visible=(p,pad=12)=>p&&p[0]>=-pad&&p[0]<=w+pad&&p[1]>=-pad&&p[1]<=h+pad;
 function groups(){
  const result=[];
  for(const item of items){
   const points=[],segments=[];
   for(const line of item.figures.flatMap(f=>f.lines)){let prev=null;
    for(const v of line){const q=project(v);if(visible(q))points.push(q);
     if(prev&&q&&prev.q&&visible(q,24)&&visible(prev.q,24)&&(!overview||Math.abs(wrapDegrees(v[0]-center)-wrapDegrees(prev.v[0]-center))<180)&&Math.hypot(q[0]-prev.q[0],q[1]-prev.q[1])<Math.max(w,h)*.78)segments.push([prev.q,q]);
     prev={v,q};
    }
   }
   const anchor=project(item.group.anchor);if(visible(anchor)&&!points.length)points.push(anchor);
   if(!points.length)continue;
   result.push({id:item.id,name:item.name,anchor:visible(anchor)?anchor:points[0],points,segments,label:null});
  }
  return result;
 }
 function base(){
  if(!background)background=document.createElement('canvas');
  if(background.width!==canvas.width||background.height!==canvas.height){background.width=canvas.width;background.height=canvas.height}
  const ctx=background.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);const {cx,cy}=skyFraming(w,h);
  const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.hypot(w,h)*.75);glow.addColorStop(0,'#14233c');glow.addColorStop(.53,'#0b1629');glow.addColorStop(1,'#060a14');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.globalCompositeOperation='screen';
  const s=Math.min(w,h);
  for(const d of dust){const q=project([d.ra,d.dec]);if(!visible(q,d.soft?s*.16:2))continue;
   if(d.soft){const r=s*(.045+d.size*.115)*(overview?.58:1);ctx.globalAlpha=(.10+.24*d.size)*d.weight;const k=d.tint>.80?2:d.tint>.46?1:0;ctx.drawImage(fog[k],q[0]-r,q[1]-r,r*2,r*2)}
   else{ctx.globalAlpha=.06+.21*d.weight*d.size;ctx.fillStyle=d.tint>.85?'#f0c5a6':'#9baddf';ctx.fillRect(q[0],q[1],.55+d.size*.7,.55+d.size*.7)}
  }
  ctx.restore();
  for(const star of data.stars){const q=project(star);if(!visible(q,4))continue;const [x,y]=q,mag=star[2],r=Math.max(.42,2.0-Math.max(-1,mag)*.27);
   ctx.fillStyle=color(star[3]);ctx.globalAlpha=clamp(1.18-mag*.12,.22,1);
   if(mag<1.6){ctx.globalAlpha=.18;ctx.drawImage(fog[0],x-r*6,y-r*6,r*12,r*12);ctx.globalAlpha=clamp(1.18-mag*.12,.22,1)}
   ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
   if(mag<.5){ctx.globalAlpha=.38;ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(x-r*3,y);ctx.lineTo(x+r*3,y);ctx.moveTo(x,y-r*3);ctx.lineTo(x,y+r*3);ctx.strokeStyle=ctx.fillStyle;ctx.stroke()}
  }
  ctx.globalAlpha=1;geometry=groups();
 }
 function draw(){
  if(!active||!background)return;g.setTransform(1,0,0,1,0,0);g.drawImage(background,0,0);g.setTransform(ratio,0,0,ratio,0,0);g.font=(w<430?12:14)+'px Georgia';g.textBaseline='middle';g.lineJoin='round';
  const occupied=[],compact=compactAtlas(w,h),right=compact?w-8:w*.72,bottom=compact?h*.68:h-80;
  for(const a of geometry){a.label=null;const [x,y]=a.anchor;if(x<8||x>right||y<95||y>bottom)continue;
   const tw=g.measureText(a.name).width+12;
   for(const [dx,dy] of [[0,-18],[0,19],[0,-33],[0,34],[27,-6],[-27,6]]){const b={x:clamp(x+dx-tw/2,6,Math.max(6,right-tw)),y:clamp(y+dy-9,95,bottom-20),w:tw,h:20};if(!occupied.some(o=>b.x<o.x+o.w&&b.x+b.w>o.x&&b.y<o.y+o.h&&b.y+b.h>o.y)){a.label=b;occupied.push(b);break}}
  }
  for(const a of geometry){const hot=a.id===hover,chosen=a.id===selected,strong=hot||chosen;g.globalAlpha=hover&&!strong?.38:strong?1:.80;g.lineWidth=strong?1.6:.82;g.strokeStyle=strong?'#f4d59b':'#aebcdb';g.shadowBlur=hot?8+6*pulse:chosen?5:0;g.shadowColor='#efc78e';g.beginPath();for(const [x,y] of a.segments){g.moveTo(...x);g.lineTo(...y)}g.stroke();
   g.fillStyle=strong?'#ffe8ba':'#e2e4f0';for(const q of a.points){g.beginPath();g.arc(q[0],q[1],strong?2.1+.5*pulse:1.35,0,TAU);g.fill()}g.shadowBlur=0;
   if(a.label){const b=a.label;g.fillStyle=strong?'#ffe0a5':'#d3dce9';g.shadowColor='#030711';g.shadowBlur=5;g.fillText(a.name,b.x+6,b.y+10);g.shadowBlur=0}
  }g.globalAlpha=1;
 }
 function update(){if(!active)return;base();draw()}
 function scheduleUpdate(){if(active&&!updateFrame)updateFrame=requestAnimationFrame(()=>{updateFrame=0;update()})}
 function resize(){if(!active)return;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;w=r.width;h=r.height;ratio=Math.min(devicePixelRatio||1,1.5,1920/Math.max(w,h));canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);update()}
 function animate(now){frame=0;if(!active||!hover||reduce.matches||document.hidden)return;pulse=.5+.5*Math.sin(now/240);draw();frame=requestAnimationFrame(animate)}
 function setHover(id){if(id===hover)return;hover=id;pulse=0;preview(id);draw();if(frame)cancelAnimationFrame(frame);frame=0;if(id&&!reduce.matches&&!document.hidden&&active)frame=requestAnimationFrame(animate)}
 function pos(e){const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 function focusSelected(){const a=items.find(i=>i.id===selected)?.group.anchor;if(a){center=a[0];pitch=a[1]}}
 function mode(){projectionChanged(overview);canvas.setAttribute('aria-label',overview?'Interactive J2000 full-sky overview. Drag to rotate.':'Immersive J2000 celestial panorama. Drag to look around; use product buttons to focus.')}
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,start:pos(e),center,pitch,moved:false};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{const q=pos(e);if(drag&&drag.id===e.pointerId){const dx=q[0]-drag.start[0],dy=q[1]-drag.start[1];if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){setHover(null);const sensitivity=overview?.36:140/Math.max(220,Math.min(w,h));center=drag.center+dx*sensitivity;if(!overview)pitch=clamp(drag.pitch+dy*sensitivity,-85,85);scheduleUpdate()}return}if(e.pointerType!=='touch')setHover(hitTest(q,geometry))});
 canvas.addEventListener('pointerup',e=>{if(!drag)return;const moved=drag.moved;drag=null;if(!moved){const id=hitTest(pos(e),geometry,23);if(id)select(id)}});
 canvas.addEventListener('pointercancel',()=>{drag=null;setHover(null)});canvas.addEventListener('lostpointercapture',()=>{drag=null});canvas.addEventListener('pointerleave',()=>{if(!drag)setHover(null)});
 canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')center+=e.key==='ArrowLeft'?-12:12;else if(!overview)pitch=clamp(pitch+(e.key==='ArrowUp'?10:-10),-85,85);scheduleUpdate()}});
 reduce.addEventListener('change',()=>{if(frame)cancelAnimationFrame(frame);frame=0;draw();if(hover&&!reduce.matches&&!document.hidden&&active)frame=requestAnimationFrame(animate)});
 document.addEventListener('visibilitychange',()=>{if(frame)cancelAnimationFrame(frame);frame=0;if(hover&&active&&!reduce.matches&&!document.hidden)frame=requestAnimationFrame(animate)});
 new ResizeObserver(resize).observe(canvas);
 mode();
 return {setActive(v){if(active===v)return;active=v;if(!v){setHover(null);if(frame)cancelAnimationFrame(frame);if(updateFrame)cancelAnimationFrame(updateFrame);frame=updateFrame=0;drag=null}else resize()},setSelected(id){const changed=id!==selected;selected=id;if(changed&&!overview){focusSelected();update()}else draw()},rotate(d){center+=d;scheduleUpdate()},reset(){overview=!overview;if(overview){center=150;pitch=0}else focusSelected();mode();update()}};
}
