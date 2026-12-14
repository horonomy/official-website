import {craftInstrument,drawPlaqueFocus} from './instrument-art.mjs';
import {instrumentLayers} from './instrument-layers.mjs';
import {localFigure,nearestTurn,indexAtTurn,instrumentFraming} from './geometry.mjs';
const TAU=Math.PI*2,TILT=.975;
// Periodic, continuous handoff as each product passes the stationary index.
// One product is lit at rest; only adjacent plaques share light in transit.
export function focusWeights(turn,count){
 const position=((-turn/TAU*count)%count+count)%count,index=Math.floor(position);
 const t=Math.max(0,Math.min(1,(position-index-.32)/.36)),blend=t*t*(3-2*t);
 const weights=Array(count).fill(0);weights[index]=1-blend;weights[(index+1)%count]+=blend;return weights;
}
// Cached, shaded physical layers. Rotation composites only the baked face;
// the engraved housing, contact shadow and environmental lighting stay fixed.
export function mountInstrument(canvas,items,{select,reduce,status}){
 const g=canvas.getContext('2d');if(!g)throw Error('Instrument canvas unavailable');
 const backend='atlas-crafted-canvas';let art=null,bg=null,w=1,h=1,ratio=1,active=false,angle=0,target=0,frame=0,last=0,drag=null,selected=0,initialized=false;
 let preparing=null,disposed=false;
 const dimensions=()=>instrumentFraming(w,h);
 function present(){
  canvas.dataset.backend=backend;
  status(backend);
  resize();
  schedule();
 }
 async function prepare(){
  const images=[new Image(),new Image()];
  const filenames=[instrumentLayers.face,instrumentLayers.bezel];
  let timer;
  try{
   const decoded=Promise.all(images.map(async (image,i)=>{
    image.src=new URL('../art/instrument/'+filenames[i],import.meta.url).href;
    await image.decode();
    if(image.naturalWidth!==2048||image.naturalHeight!==2048)throw Error('Unexpected instrument texture dimensions');
   }));
   // A cold cellular download must not keep the instrument hidden. The same
   // drawing instructions remain available locally when the images are slow.
   const budget=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Instrument texture deadline')),850)});
   await Promise.race([decoded,budget]);
   if(disposed)return;
   art={face:images[0],bezel:images[1],figures:items.map(p=>localFigure(p.group,p.figures,246,205))};
   canvas.dataset.layerSource='prepared';
  }catch(error){
   for(const image of images)image.removeAttribute('src');
   if(disposed)return;
   console.warn('Instrument textures unavailable; drawing the procedural original.',error);
   art=craftInstrument(items,localFigure,{willReadFrequently:true});
   canvas.dataset.layerSource='procedural';
  }finally{clearTimeout(timer)}
  // Compositing both the decoded plates and the CPU fallback from ordinary
  // canvases preserves the original sampler at phone scale and high density.
  for(const key of ['face','bezel']){
   const source=art[key],plate=document.createElement('canvas');
   plate.width=source.width;
   plate.height=source.height;
   // The decoded or painted sources are already usable if the extra
   // compositor storage is unavailable on a memory-constrained device.
   try{
    const context=plate.getContext('2d');
    if(!context)break;
    context.drawImage(source,0,0);
    if(context.isContextLost?.())break;
    art[key]=plate;
   }catch(error){
    console.warn('Using the original Instrument layers after a canvas allocation failure.',error);
    break;
   }
  }
  if(active)present();
 }
 function backdrop(){
  bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;const b=bg.getContext('2d'),{cx,cy,r}=dimensions();b.scale(ratio,ratio);
  const v=b.createRadialGradient(cx-r*.19,cy-r*.28,r*.05,cx,cy,r*1.85);v.addColorStop(0,'#2a3231');v.addColorStop(.46,'#1c242a');v.addColorStop(.80,'#0d1520');v.addColorStop(1,'#070c15');b.fillStyle=v;b.fillRect(0,0,w,h);
  let seed=421;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<520;i++){const x=rnd()*w,y=rnd()*h,k=rnd();b.fillStyle='rgba(230,202,157,'+(.05+.19*k*k)+')';b.beginPath();b.arc(x,y,.32+k*.66,0,TAU);b.fill()}
  b.save();b.translate(cx+r*.015,cy+r*.035);b.scale(1,TILT);const sh=b.createRadialGradient(0,0,r*.87,0,0,r*1.15);sh.addColorStop(0,'#000b');sh.addColorStop(.46,'#000a');sh.addColorStop(1,'#0000');b.fillStyle=sh;b.fillRect(-r*1.15,-r*1.15,r*2.3,r*2.3);b.restore();
 }
 function draw(){if(!active||!art||!bg)return;const {cx,cy,r}=dimensions();g.setTransform(1,0,0,1,0,0);g.drawImage(bg,0,0);g.setTransform(ratio,0,0,ratio,0,0);
  g.save();g.translate(cx,cy);g.scale(1,TILT);
  g.save();g.rotate(angle);g.drawImage(art.face,-r,-r,2*r,2*r);
  const weights=focusWeights(angle,items.length);
  for(let i=0;i<weights.length;i++){const strength=weights[i];if(strength<=0)continue;
   g.save();g.rotate(i*TAU/items.length);drawPlaqueFocus(g,r,strength,items[i].name,art.figures[i],items.length);g.restore();
  }
  canvas.dataset.focusProduct=items[indexAtTurn(angle,items.length)].id;
  canvas.dataset.focusSettled=String(!drag&&angle===target);
  g.restore();
  g.drawImage(art.bezel,-r,-r,2*r,2*r);
  g.restore();
 }
 function resize(){if(!active)return;const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;w=b.width;h=b.height;ratio=Math.min(devicePixelRatio||1,1.7,1800/Math.max(w,h));canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);backdrop();draw()}
 function tick(now){frame=0;if(!active||document.hidden)return;const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;if(drag)angle=target;else{angle+=(target-angle)*(1-Math.exp(-dt*12));if(Math.abs(target-angle)<.0005)angle=target}draw();if(!drag&&angle!==target)frame=requestAnimationFrame(tick);else last=0}
 function schedule(){if(!active)return;if(reduce.matches){angle=target;draw();return}if(!frame&&!document.hidden){last=0;frame=requestAnimationFrame(tick)}}
 function pointAngle(e){const b=canvas.getBoundingClientRect(),{cx,cy}=dimensions();return Math.atan2((e.clientY-b.top-cy)/TILT,e.clientX-b.left-cx)}
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;drag={id:e.pointerId,a:pointAngle(e)};if(frame)cancelAnimationFrame(frame);frame=0;target=angle;draw();canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const a=pointAngle(e);target+=Math.atan2(Math.sin(a-drag.a),Math.cos(a-drag.a));drag.a=a;schedule()});
 function release(e){if(!drag||e.pointerId!==drag.id)return;angle=target;drag=null;select(items[indexAtTurn(angle,items.length)].id);schedule()}
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
 canvas.tabIndex=0;canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(items[(selected+(e.key==='ArrowRight'?1:items.length-1))%items.length].id)}});
 document.addEventListener('visibilitychange',()=>{if(frame)cancelAnimationFrame(frame);frame=0;if(active)schedule()});reduce.addEventListener('change',()=>{if(frame)cancelAnimationFrame(frame);frame=0;schedule()});
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 return {whenReady(){return preparing},setActive(v){if(active===v)return;active=v;if(v){if(art){present()}else if(!preparing){preparing=prepare()}}else{if(frame)cancelAnimationFrame(frame);frame=0;drag=null}},setSelected(id){selected=items.findIndex(p=>p.id===id);if(selected<0)selected=0;target=nearestTurn(angle,selected,items.length);if(!initialized||!active){angle=target;initialized=true}schedule()},dispose(){disposed=true;if(frame)cancelAnimationFrame(frame);observer.disconnect();art=bg=null;active=false}};
}
