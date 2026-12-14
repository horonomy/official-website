// All scene coordinates are in the locked 1000 × 563 artistic reference.
// The analytic spring response is the periodic steady-state solution of a
// damped oscillator driven by traveling wind harmonics, not a frame-rate
// dependent offset. No resettable simulation state is needed at the loop.
export const PERIOD=180;
const TAU=Math.PI*2;
export const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
export const wrap=(t,p=PERIOD)=>((t%p)+p)%p;
export const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)};
const harmonics=[{n:21,a:.30,k:.014},{n:39,a:.20,k:.022},{n:63,a:.10,k:.034}];
export function windAt(t,x,y){const p=TAU*wrap(t)/PERIOD;return -(.84+harmonics.reduce((v,h)=>v+h.a*Math.sin(h.n*p+h.k*x+.006*y),0))}
export function springWind(t,x,y,frequency=1.5,damping=.44){
 const p=TAU*wrap(t)/PERIOD,wn=TAU*frequency;
 return -.84-harmonics.reduce((sum,h)=>{const w=TAU*h.n/PERIOD,lag=Math.atan2(2*damping*wn*w,wn*wn-w*w),gain=wn*wn/Math.hypot(wn*wn-w*w,2*damping*wn*w);return sum+h.a*gain*Math.sin(h.n*p+h.k*x+.006*y-lag)},0);
}
// A single shoulder-driven fold wave travels toward the hem and the two
// scarf tips. The lighter fabric has a shorter lag and a larger free-end
// response, but cannot reverse its broad gust relative to the cape.
export function costumeDrive(t,x,y,free){
 const delayed=wrap(t)-.48*free;
 const wind=springWind(delayed,292,342,.62,.53);
 const phase=TAU*wrap(delayed)/PERIOD;
 const fold=Math.sin(21*phase+(292-x)*.040+(y-342)*.018)+.26*Math.sin(39*phase+(292-x)*.069);
 return {wind,fold};
}
export function meshOffset(item,x,y,t){
 const [rx,ry]=item.root,[left,top,width,height]=item.rect;
 const p=TAU*wrap(t)/PERIOD,kind=item.kind;
 if(kind==='cape'){
  const free=clamp((rx-x)/Math.max(1,rx-left)),lift=smooth(431,390,y),attach=smooth(0,26,Math.hypot(x-rx,y-ry));
  const pin=attach*smooth(329,309,x)*smooth(433,420,y),weight=pin*(.34+.66*free);
  const {wind,fold}=costumeDrive(t,x,y,free);
  return [weight*(11.8*wind+2.1*fold),weight*(5.3*lift*wind+3.8*fold)];
 }
 if(kind==='scarf'){
  const f=clamp((rx-x)/Math.max(1,rx-left)),weight=f*f;
  const {wind,fold}=costumeDrive(t,x,y,f);
  // Broad wave is shared with the cape. Fine flutter only grows at the tip.
  const flutter=Math.sin(63*p-f*5.2+(y-346)*.055);
  return [weight*(14.1*wind+2.4*fold),weight*(5.7*fold+2.8*wind+1.65*f*flutter)];
 }
 const hanging=kind==='vine'||kind==='banner',length=hanging?Math.max(1,top+height-ry):Math.max(1,ry-top);
 const f=clamp((hanging?y-ry:ry-y)/length);
 const wind=springWind(t,x,y,kind==='plant'?2.0:kind==='grass'?1.4:.85,.43);
 const amp=kind==='plant'?Math.min(15,height*.27):kind==='grass'?Math.min(25,height*.24):kind==='banner'?13:11;
 // Quadratic bending grows toward free ends; phase shifts across the plant,
 // while the root and adjacent grounded vertices are invariant.
 return [f*f*(amp*wind+1.2*Math.sin(39*p+x*.09+item.seed)),f*f*(kind==='plant'?1.5:2.8)*Math.sin(21*p+x*.05+item.seed)];
}
// Dual backward trajectories reset only when their contribution is zero.
// A dominant phase reduces the old constant double-exposure appearance.
export function flowPhases(t,period){
 const u=wrap(t,period)/period,v=(u+.5)%1;
 const a=Math.sin(Math.PI*u)**6,b=Math.sin(Math.PI*v)**6;
 return {a:u-.5,b:v-.5,weight:a/(a+b)};
}
export function cloudPass(t,index){
 const p=wrap(t+index*47)/PERIOD;
 const spec=[{from:590,to:65,y:95,w:370,h:115,opacity:.94},{from:1200,to:550,y:201,w:490,h:125,opacity:.68},{from:1100,to:360,y:62,w:560,h:110,opacity:.43}][index];
 return {x:spec.from+(spec.to-spec.from)*p,y:spec.y+4*Math.sin(TAU*p),w:spec.w,h:spec.h,opacity:spec.opacity*smooth(0,.10,p)*smooth(1,.87,p)};
}
export function emberPosition(t,e){
 const age=wrap(t+e.phase,e.life)/e.life,elapsed=age*e.life;
 let dx=0;for(let i=0;i<8;i++)dx+=windAt(t-elapsed+(i+.5)*elapsed/8,e.x,e.y)*elapsed/8;
 return {x:e.x+dx*8+2*Math.sin(age*8+e.phase)*age,y:e.y-e.height*age,alpha:Math.sin(Math.PI*age)*(1-.45*age)};
}

export function mistPass(t,i){
 const f=wrap(t+[0,61,117][i])/PERIOD;
 const a=[{x:695,dx:290,y:325,dy:12,w:330,h:46,a:.34},{x:940,dx:380,y:286,dy:77,w:365,h:61,a:.41},{x:825,dx:295,y:338,dy:26,w:310,h:48,a:.32}][i];
 return {x:a.x-a.dx*f,y:a.y+a.dy*f,w:a.w,h:a.h,opacity:a.a*Math.sin(Math.PI*f)**2};
}
