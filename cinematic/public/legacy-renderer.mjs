import {DURATION,wrap,clamp,cropFor,filmAt,projectDirection} from './timeline.mjs';
const TAU=Math.PI*2;
const W=1000,H=563;
// All static scenery is drawn at the original pixel coordinates. Extracted
// foreground silhouettes have repaired backing tiles; no scene pixels are warped.
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function load(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Artwork missing: '+url));img.src=url})}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const ease=(x)=>{x=clamp(x);return x*x*(3-2*x)};
// Coherent traveling wind field. Phase advances with location; flexible tips
// respond strongly, roots are fixed. Gusts also drive flame lean and embers.
// Screen-space x increases rightward. A persistent negative velocity and
// gusts traveling from high x to low x (kx + wt) establish one wind direction.
export function windAt(t,x,y){
 const p=TAU*wrap(t)/DURATION;
 const gust=.30*Math.sin(21*p+x*.014+y*.006)+.16*Math.sin(33*p+x*.024+.8)+.07*Math.sin(57*p+x*.036+y*.013);
 return -(.82+gust);
}
export function bendAt(kind,t,x,y,root,seed){
 const p=TAU*wrap(t)/DURATION,w=windAt(t,x,y),q=Math.abs(w);
 if(kind==='flower'){const f=clamp((root[1]-y)/18);return [f*f*(4.6*w+.55*Math.sin(39*p+seed*.7)),f*f*.65*Math.sin(33*p+seed)]}
 if(kind==='grass'){const f=clamp((root[1]-y)/72);return [f*f*(13.8*w+1.45*Math.sin(39*p+seed*.4)),f*f*(1.8*q+.65*Math.sin(21*p+seed))]}
 if(kind==='vine'||kind==='banner'){const f=clamp((y-root[1])/(kind==='banner'?78:54));const amp=kind==='banner'?10.5:8.6;return [f*f*(amp*w+1.4*Math.sin(27*p+seed*.3)),.9*f*f*Math.sin(21*p+seed)]}
 if(kind==='scarf'||kind==='cape'){const f=clamp((root[0]-x)/(kind==='cape'?78:53));const gain=kind==='cape'?.84:1.35;
 // Free end pulls left, the wave travels down the length from the attachment.
 return [gain*f*f*9.2*w,gain*f*f*(2.6*w+5.0*Math.sin(21*p+f*5.0+seed))]}
 if(kind==='flame'){const f=clamp((root[1]-y)/22);return [f*f*1.4*w,0]}
 return [0,0]
}
// Over three minutes, a broad cloud progresses slowly right to left. The
// cloud begins/ends outside the moon neighborhood, with feathered boundaries.
export function cloudAt(t,which=0){
 const u=wrap(t)/DURATION, f=(u+[0,.46,.71,.19][which])%1;
 const opacity=ease(f/.12)*ease((1-f)/.14);
 if(which===0)return {x:524-525*f,y:91+3*Math.sin(TAU*f),w:306,h:91,opacity:.96*opacity};
 if(which===1)return {x:1090-530*f,y:198-8*f,w:456,h:123,opacity:.57*opacity};
 if(which===2)return {x:625-465*f,y:143+5*Math.sin(TAU*f),w:330,h:85,opacity:.31*opacity};
 return {x:1100-495*f,y:48+6*Math.sin(TAU*f),w:490,h:91,opacity:.35*opacity};
}
// Three independent circulation passes per atmosphere loop. Moving, textured
// emission (not just its glow) is phase blended at the ends, behind the stars.
export function galaxyAt(t,i){const u=(wrap(t)/60+i*.5)%1;return {angle:.34*(u-.5),x:48*(u-.5),y:-17*(u-.5),weight:Math.sin(Math.PI*u)**2}}
export function starIntensity(t,star){const p=TAU*wrap(t)/DURATION;const a=.5+.5*Math.sin(star.cycles*p+star.phase),b=.5+.5*Math.sin((star.cycles+17)*p+star.phase*2.2);return .12+.88*Math.pow(a,.95)*(.68+.32*b)}
export function lanternIntensity(t){const p=TAU*wrap(t)/DURATION;return .55+.21*Math.sin(79*p+.2)+.13*Math.sin(123*p+1.1)+.065*Math.sin(211*p+2.8)}
export function mistAt(t,i){const f=(wrap(t)/DURATION+[0,.35,.68,.19][i])%1;const path=[{x:715,y:323,w:310,h:47,dx:265,dy:10},{x:985,y:309,w:265,h:47,dx:260,dy:20},{x:785,y:360,w:265,h:38,dx:255,dy:-5},{x:615,y:312,w:215,h:29,dx:225,dy:4}][i];return {x:path.x-path.dx*f,y:path.y+path.dy*f,w:path.w,h:path.h,opacity:Math.sin(Math.PI*f)**2*[.53,.44,.46,.32][i]}}
export function astrolabeAngle(t){const p=TAU*wrap(t)/DURATION;return .28*Math.sin(3*p-.4)+.065*Math.sin(9*p)}
export function flameFrame(t,i,n=48){const cycle=(wrap(t)/DURATION*(i===0?53:i===1?79:91)+i*.37)%1;const f=cycle*n;return {index:Math.floor(f),next:(Math.floor(f)+1)%n,mix:f%1}}
export function emberAt(t,e){const age=(wrap(t)/DURATION*e.cycles+e.offset)%1,life=age*DURATION/e.cycles;
 // Integrate the signed wind over the ember's lifetime, rather than jittering
 // a point by instantaneous wind (which could reverse its visible direction).
 let drift=0;for(let j=0;j<6;j++)drift+=windAt(t-life+(j+.5)*life/6,e.x,e.y)*life/6;
 return {age,x:e.x+drift*5.0+e.a*.10*age,y:e.y-4-e.h*age};
}
// Each atlas entry contains a real alpha silhouette extracted from the original
// art. Only the silhouette moves; its repaired backing is static. Per-strip
// bending is source-space, not a screen-wide or ROI pixel warp.
function drawTile(ctx,atlas,item,x=item.x,y=item.y,w=item.w,h=item.h){ctx.drawImage(atlas,...item.tile,x,y,w,h)}
// Affine strips with interpolated endpoints. Their joins share the same
// displacement and slope, preserving engraved cloth and plant texture.
function drawBent(ctx,atlas,s,t){
 const [ax,ay,sw,sh]=s.tile,vertical=s.kind==='scarf'||s.kind==='cape',total=vertical?sw:sh,chunk=3;
 for(let j=0;j<total;j+=chunk){
  const count=Math.min(chunk,total-j),f0=j/total,f1=(j+count)/total;
  const x0=s.x+(vertical?f0*s.w:s.w*.5),y0=s.y+(vertical?s.h*.5:f0*s.h);
  const x1=s.x+(vertical?f1*s.w:s.w*.5),y1=s.y+(vertical?s.h*.5:f1*s.h);
  const d0=bendAt(s.kind,t,x0,y0,s.root,s.seed),d1=bendAt(s.kind,t,x1,y1,s.root,s.seed);
  ctx.save();
  if(vertical){const dw=s.w*count/sw;ctx.transform(1+(d1[0]-d0[0])/dw,(d1[1]-d0[1])/dw,0,1,x0+d0[0],s.y+d0[1]);ctx.drawImage(atlas,ax+j,ay,count,sh,0,0,dw+.22,s.h)}
  else{const dh=s.h*count/sh;ctx.transform(1,0,(d1[0]-d0[0])/dh,1+(d1[1]-d0[1])/dh,s.x+d0[0],y0+d0[1]);ctx.drawImage(atlas,ax,ay+j,sw,count,0,0,s.w,dh+.22)}
  ctx.restore();
 }
}
function drawFire(ctx,atlas,book,s,t,i){
 const [fw,fh,n,cols]=book.frame,[bx,by]=book.tile,frame=flameFrame(t,i,n),[x,y]=s.root;
 const intensity=fireIntensity(t,i),w=[9,17,24][i],h=[19,18,27][i]*(.90+.18*intensity),lean=i===0?.06:.29*Math.abs(windAt(t,x,y));
 // Lantern glass shields its flame; open braziers respond to the breeze.
 ctx.save();ctx.translate(x,y-.8);ctx.transform(1,0,lean,1,0,0);ctx.globalCompositeOperation='source-over';
 // Retain a little of the source's fine flame detail under the animated tongues.
 ctx.globalAlpha=.25;drawTile(ctx,atlas,s,-w*.5,-h,w,h);ctx.globalAlpha=1;
 for(const [idx,alpha] of [[frame.index,1-frame.mix],[frame.next,frame.mix]]){
  if(alpha<=0)continue;ctx.globalAlpha=.82*alpha;ctx.drawImage(atlas,bx+(idx%cols)*fw,by+Math.floor(idx/cols)*fh,fw,fh,-w*.5,-h,w,h);
 }
 ctx.restore();
}
// Clip clouds behind real foreground geometry; the moon and stars are inside
// the sky region, and so are dimmed by cloud alpha in source-over composition.
function skyClip(ctx){ctx.beginPath();ctx.moveTo(185,59);ctx.lineTo(220,43);ctx.lineTo(305,38);ctx.lineTo(400,29);ctx.lineTo(510,9);ctx.lineTo(1000,0);ctx.lineTo(1000,206);ctx.lineTo(956,218);ctx.lineTo(920,232);ctx.lineTo(858,235);ctx.lineTo(808,230);ctx.lineTo(748,255);ctx.lineTo(680,251);ctx.lineTo(600,277);ctx.lineTo(546,273);ctx.lineTo(472,265);ctx.lineTo(395,251);ctx.lineTo(294,220);ctx.lineTo(263,204);ctx.lineTo(266,164);ctx.lineTo(230,148);ctx.lineTo(207,119);ctx.lineTo(185,100);ctx.closePath();ctx.clip()}
function makeSkyMask(){const c=surface(W,H),g=c.getContext('2d');g.save();skyClip(g);g.fillStyle='#fff';g.fillRect(0,0,W,H);g.restore();const mask=surface(W,H),m=mask.getContext('2d');m.filter='blur(5px)';m.drawImage(c,0,0);return mask}
function drawClouds(ctx,atlas,clouds,t,layer,mask){const g=layer.getContext('2d');g.clearRect(0,0,W,H);g.globalCompositeOperation='source-over';for(let i=0;i<4;i++){const c=cloudAt(t,i);g.globalAlpha=c.opacity;drawTile(g,atlas,clouds[i===1?1:i===3?2:0],c.x-c.w/2,c.y-c.h/2,c.w,c.h)}g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);g.globalCompositeOperation='source-over';ctx.drawImage(layer,0,0)}
// Broad valley fog travels across the actual mountain ravines, behind the
// foreground. Feather the terrain mask to avoid visible rectangle boundaries.
function makeValleyMask(){const c=surface(W,H),g=c.getContext('2d');g.beginPath();for(const [i,p] of [[0,[390,289]],[1,[445,299]],[2,[502,309]],[3,[556,315]],[4,[610,317]],[5,[665,305]],[6,[715,297]],[7,[765,287]],[8,[824,279]],[9,[874,271]],[10,[937,265]],[11,[981,265]],[12,[985,331]],[13,[927,340]],[14,[863,336]],[15,[846,342]],[16,[797,347]],[17,[756,370]],[18,[693,364]],[19,[626,355]],[20,[574,344]],[21,[519,339]],[22,[463,326]],[23,[406,316]]]){if(i===0)g.moveTo(...p);else g.lineTo(...p)}g.closePath();g.fillStyle='#fff';g.fill();const mask=surface(W,H),m=mask.getContext('2d');m.filter='blur(6px)';m.drawImage(c,0,0);return mask}
function drawMist(ctx,atlas,cloud,t,layer,mask){const g=layer.getContext('2d');g.clearRect(0,0,W,H);for(let i=0;i<4;i++){const p=mistAt(t,i);g.globalAlpha=p.opacity;drawTile(g,atlas,cloud,p.x-p.w/2,p.y-p.h/2,p.w,p.h)}g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);g.globalCompositeOperation='source-over';ctx.drawImage(layer,0,0)}
function drawLantern(ctx,atlas,tile,t){const level=lanternIntensity(t);ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.25+.75*level;ctx.filter=`brightness(${.72+.85*level})`;drawTile(ctx,atlas,tile);ctx.restore();ctx.save();ctx.globalCompositeOperation='screen';glow(ctx,126,443,32,'238,142,63',.035+.19*level);glow(ctx,125,461,24,'217,129,53',.018+.075*level);ctx.restore()}
function drawAstrolabe(ctx,atlas,tile,t){ctx.save();ctx.translate(357,318.8);ctx.rotate(-.60);ctx.scale(14.3,10.5);ctx.rotate(astrolabeAngle(t));drawTile(ctx,atlas,tile,-1,-1,2,2);ctx.restore()}
const FIRES=[[126,440,42],[406,355,58],[826,376,72]];
function fireIntensity(t,i){const p=TAU*wrap(t)/DURATION;return .56+.24*Math.sin(93*p+i*2.3)+.13*Math.sin(141*p+i)+.07*Math.sin(219*p+i*4)}
function glow(ctx,x,y,r,color,alpha){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${color},${alpha})`);g.addColorStop(.38,`rgba(${color},${alpha*.3})`);g.addColorStop(1,`rgba(${color},0)`);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function makeEmbers(){const r=rng(291);return FIRES.flatMap(([x,y],i)=>Array.from({length:i===0?0:17},()=>({x,y,i,offset:r(),a:(r()-.5)*20,h:16+r()*43,size:.35+r()*.95,phase:r()*TAU,cycles:27+Math.floor(r()*15)})))}
// Select high-contrast local maxima from the actual painted star field, with
// non-maximum spacing. No stars on trees, moon, mountains or the stonework.
function makeTwinkles(img){
 const w=img.naturalWidth,h=img.naturalHeight,c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);const px=g.getImageData(0,0,w,h).data,stars=[],rand=rng(317),cand=[];
 const l=(x,y)=>{const k=(y*w+x)*4;return .2126*px[k]+.7152*px[k+1]+.0722*px[k+2]};
 for(let y=Math.floor(.065*h);y<.43*h;y++)for(let x=Math.floor(.28*w);x<.98*w;x++){
  const v=l(x,y);if(v<107)continue;let near=0;for(const [dx,dy] of [[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,2],[-2,2],[2,-2]])near+=l(x+dx,y+dy)/8;
  const peak=v-near;if(peak<25||v<l(x-1,y)||v<l(x+1,y)||v<l(x,y-1)||v<l(x,y+1))continue;
  cand.push({x,y,peak,v,rank:peak*(.66+.34*rand())})
 }
 cand.sort((a,b)=>b.rank-a.rank);for(const q of cand){if(stars.length>=205)break;if(stars.some(s=>Math.hypot(s.x-q.x,s.y-q.y)<12))continue;
 stars.push({...q,phase:rand()*TAU,cycles:36+Math.floor(rand()*77),r:.65+1.45*clamp(q.peak/140),bright:q.peak>91&&rand()<.48})}
 return stars;
}
function drawTwinkle(ctx,s,t){const a=starIntensity(t,s),spark=Math.pow(a,5);glow(ctx,s.x,s.y,s.r*5.4,'180,212,255',.045+.64*spark);ctx.fillStyle=`rgba(240,247,255,${.12+.80*a})`;ctx.beginPath();ctx.arc(s.x,s.y,s.r*(.42+.56*spark),0,TAU);ctx.fill();if(s.bright&&spark>.28){ctx.strokeStyle=`rgba(232,239,255,${.43*spark})`;ctx.lineWidth=.65;const r=s.r*(1.4+2*spark);ctx.beginPath();ctx.moveTo(s.x-r,s.y);ctx.lineTo(s.x+r,s.y);ctx.moveTo(s.x,s.y-r);ctx.lineTo(s.x,s.y+r);ctx.stroke()}}
// Sample actual engraved gold pixels in the painted circle, not arbitrary
// geometric rings. A quiet traveling reflection stays registered to the stone.
function makeEngravings(img){const w=img.naturalWidth,h=img.naturalHeight,c=surface(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);const px=ctx.getImageData(0,0,w,h).data,r=rng(416),points=[];for(let n=0;n<18000&&points.length<220;n++){const x=505+(r()*2-1)*188,y=428+(r()*2-1)*52;if(x<400||Math.hypot((x-505)/188,(y-428)/52)>1)continue;const k=(Math.round(y*h/H)*w+Math.round(x*w/W))*4;const a=px[k],b=px[k+1],d=px[k+2];if(a>130&&b>90&&a>d*1.26&&b>d*1.08)points.push({x,y,a:Math.atan2((y-428)/52,(x-505)/188),r:.35+r()*.65})}return points}
// One real perspective projection, clipped to the clear painted sky. The
// underlying matte is fantasy artwork; this is explicitly a catalogue guide.
const SKY_VIEW={ra:240,dec:-9,fov:115};
function drawGuide(ctx,data,t,iw,ih){if(!data)return;ctx.save();ctx.scale(iw/W,ih/H);ctx.beginPath();ctx.moveTo(295,50);ctx.lineTo(440,24);ctx.lineTo(970,15);ctx.lineTo(985,210);ctx.lineTo(910,238);ctx.lineTo(820,248);ctx.lineTo(690,263);ctx.lineTo(575,281);ctx.lineTo(420,272);ctx.lineTo(300,232);ctx.closePath();ctx.clip();const point=([ra,dec])=>{const q=projectDirection(ra,dec,SKY_VIEW,1000,563);return q?[q[0]+151,q[1]-140]:null};const visible=q=>q&&q[0]>301&&q[0]<975&&q[1]>34&&q[1]<252;const p=TAU*wrap(t)/DURATION;ctx.lineWidth=.65;ctx.lineCap='round';ctx.font='11px Georgia';ctx.textAlign='center';const nodes=new Map();for(const group of data.groups){const lines=data.figures.filter(f=>group.ids.includes(f.id)).flatMap(f=>f.lines);ctx.strokeStyle='rgba(228,213,184,.43)';for(const line of lines){ctx.beginPath();let prev=null;for(const v of line){const q=point(v);if(!q){prev=null;continue}if(prev)ctx.lineTo(...q);else ctx.moveTo(...q);prev=q;if(visible(q))nodes.set(v.join(','),q)}ctx.stroke()}const a=point(group.anchor);if(visible(a)){if(!group.ids.length)nodes.set(group.anchor.join(','),a);ctx.shadowBlur=3;ctx.shadowColor='#020711';ctx.fillStyle='rgba(244,226,192,.90)';ctx.fillText(group.name,a[0],a[1]-12);ctx.shadowBlur=0}}
 for(const [key,[x,y]] of nodes){const phase=key.length*.83;glow(ctx,x,y,7,'245,211,150',.23+.07*Math.sin(3*p+phase));ctx.fillStyle='#fff0d4';ctx.beginPath();ctx.arc(x,y,1.2,0,TAU);ctx.fill()}
 ctx.restore()}
export async function createCinema(canvas,{assetURL=f=>new URL('./art/'+f,import.meta.url).href,metadataURL=new URL('./art/night-motion.json',import.meta.url).href}={}){
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas unavailable');
 const [img,atlas,meta]=await Promise.all([load(assetURL('night-deep.webp')),load(assetURL('night-motion.webp')),fetch(metadataURL).then(r=>{if(!r.ok)throw Error('Motion metadata HTTP '+r.status);return r.json()})]);
 const iw=img.naturalWidth,ih=img.naturalHeight;if(meta.source[0]!==iw||meta.source[1]!==ih)throw Error('Motion atlas does not match original art');
 const work=surface(iw,ih),a=work.getContext('2d'),backing=surface(iw,ih),bc=backing.getContext('2d');
 const sprites=meta.items.filter(x=>['grass','flower','vine','scarf','cape','banner','flame'].includes(x.kind)),repairs=meta.items.filter(x=>x.kind==='backing'),emission=meta.items.find(x=>x.kind==='emission'),clouds=meta.items.filter(x=>x.kind==='cloud'),fireBook=meta.items.find(x=>x.kind==='fire-frames'),mist=meta.items.find(x=>x.kind==='mist'),lantern=meta.items.find(x=>x.kind==='lantern'),rete=meta.items.find(x=>x.kind==='rete');
 if(!emission||clouds.length!==3||!fireBook||!mist||!lantern||!rete||sprites.length!==20||repairs.length!==20)throw Error('Incomplete motion atlas');
 bc.drawImage(img,0,0);bc.save();bc.scale(iw/W,ih/H);for(const s of repairs)drawTile(bc,atlas,s);bc.globalCompositeOperation='difference';drawTile(bc,atlas,emission);bc.restore();
 const cloudLayer=surface(W,H),skyMask=makeSkyMask(),valleyMask=makeValleyMask(),mistLayer=surface(W,H);
 const embers=makeEmbers(),stars=makeTwinkles(img),engravings=makeEngravings(img);let resolution=1,catalogue=null,guide=true;
 return {setCatalogue(d){catalogue=d},setGuide(v){guide=v},resize(w,h,dpr=1){resolution=Math.min(dpr,1.5,1920/Math.max(w,h));canvas.width=Math.max(1,Math.round(w*resolution));canvas.height=Math.max(1,Math.round(h*resolution))},render(t){t=wrap(t);const p=TAU*t/DURATION;const w=canvas.width,h=canvas.height;a.globalAlpha=1;a.globalCompositeOperation='source-over';a.drawImage(backing,0,0);
 // Independent diffuse emission streams circulate. The original point stars
 // remain on the locked backdrop, not stretched with the moving gas.
 a.save();a.scale(iw/W,ih/H);a.globalCompositeOperation='lighter';for(let i=0;i<2;i++){const e=galaxyAt(t,i);a.save();a.globalAlpha=e.weight;a.translate(emission.root[0]+e.x,emission.root[1]+e.y);a.rotate(e.angle);a.translate(-emission.root[0],-emission.root[1]);drawTile(a,atlas,emission);a.restore()}a.restore();
 a.save();a.scale(iw/W,ih/H);skyClip(a);a.scale(W/iw,H/ih);a.globalCompositeOperation='screen';for(const s of stars)drawTwinkle(a,s,t);a.restore();if(guide)drawGuide(a,catalogue,t,iw,ih);
 a.save();a.scale(iw/W,ih/H);drawClouds(a,atlas,clouds,t,cloudLayer,skyMask);drawMist(a,atlas,mist,t,mistLayer,valleyMask);
 // Draw separated vegetation and scarf above atmosphere. Static stone, books,
 // hands, face and the engraved circle never participate in deformation.
 for(const s of sprites)if(s.kind!=='flame')drawBent(a,atlas,s,t);
 for(const s of sprites.filter(x=>x.kind==='flame'))drawFire(a,atlas,fireBook,s,t,Number(s.name.split('-').at(-1)));
 drawLantern(a,atlas,lantern,t);drawAstrolabe(a,atlas,rete,t);
 a.globalCompositeOperation='screen';for(const [i,[x,y,r]] of FIRES.entries()){if(i===0)continue;const intensity=fireIntensity(t,i);glow(a,x,y,r,'236,138,60',.055+intensity*.14);glow(a,x,y+17,r*.85,'220,134,68',.035+intensity*.07)}
 for(const e of embers){const {age,x,y}=emberAt(t,e),alpha=Math.sin(Math.PI*age)*(.25+.22*fireIntensity(t,e.i));a.fillStyle=`rgba(255,193,109,${alpha})`;a.beginPath();a.arc(x,y,e.size*(1-.55*age),0,TAU);a.fill()}
 for(const e of engravings){const v=Math.pow(Math.max(0,Math.cos(e.a-2*p)),9)*(.50+.20*Math.sin(3*p));if(v<.04)continue;a.fillStyle=`rgba(255,206,122,${v*.19})`;a.beginPath();a.ellipse(e.x,e.y,e.r*1.3,e.r*.55,0,0,TAU);a.fill()}
 glow(a,357,321,10,'246,206,135',.035+.045*Math.pow(.5+.5*Math.sin(3*p),3));a.restore();
 const c=cropFor(iw,ih,w,h,filmAt(t));ctx.drawImage(work,c.x,c.y,c.w,c.h,0,0,w,h)},get resolution(){return resolution}}
}
