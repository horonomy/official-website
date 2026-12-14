import {PERIOD,wrap,windAt,emberPosition} from './motion.mjs';
const TAU=Math.PI*2;
const fires=[{x:406,y:362,w:17,h:23},{x:826,y:383,w:27,h:34}];
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function glow(ctx,x,y,r,colour,alpha){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${colour},${alpha})`);g.addColorStop(.42,`rgba(${colour},${alpha*.31})`);g.addColorStop(1,`rgba(${colour},0)`);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
export function fireLight(t,i){const p=TAU*wrap(t)/PERIOD;return .60+.19*Math.sin(93*p+i*2.1)+.11*Math.sin(141*p+i)+.07*Math.sin(219*p+i*3.4)}
export function lampLight(t){const p=TAU*wrap(t)/PERIOD;return .61+.17*Math.sin(79*p)+.12*Math.sin(123*p+1.1)+.07*Math.sin(211*p+2.8)}
export function createEffects(atlas,items){
 const glass=items.find(i=>i.kind==='lantern');const rand=rng(317);
 const embers=fires.flatMap((f,i)=>Array.from({length:25},()=>{const life=PERIOD/(32+Math.floor(rand()*18));return {x:f.x+(rand()-.5)*f.w*.6,y:f.y-4,life,phase:rand()*life,height:20+rand()*42,size:.40+rand()*.78,i}}));
 const tile=(ctx,item)=>ctx.drawImage(atlas,...item.tile,...item.rect);
 return {draw(ctx,t){const p=TAU*wrap(t)/PERIOD;
  // The flame itself is rendered by fire.mjs. Only reflected warm light and
  // the embers are composited here; no duplicate flame sprite.
  for(const [i,f] of fires.entries()){
   const heat=fireLight(t,i);
   ctx.save();ctx.globalCompositeOperation='screen';glow(ctx,f.x,f.y-7,f.w*2.6,'239,136,55',.07+.18*heat);glow(ctx,f.x,f.y+16,f.w*2,'222,124,49',.025+.09*heat);ctx.restore();
  }
  // The enclosed lantern has emissive glass only, with no flame tongue or sparks.
  const lamp=lampLight(t);ctx.save();ctx.globalAlpha=.28+.70*lamp;ctx.filter=`brightness(${.75+.85*lamp})`;tile(ctx,glass);ctx.restore();ctx.save();ctx.globalCompositeOperation='screen';glow(ctx,126,443,32,'238,142,63',.035+.24*lamp);glow(ctx,125,461,23,'217,129,53',.02+.07*lamp);
  for(const e of embers){const pos=emberPosition(t,e);ctx.fillStyle=`rgba(255,191,107,${pos.alpha*(.48+.25*fireLight(t,e.i))})`;ctx.beginPath();ctx.arc(pos.x,pos.y,e.size,0,TAU);ctx.fill()}
  ctx.restore();
 }};
}
