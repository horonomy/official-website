const D=Math.PI/180,TAU=Math.PI*2;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const mod=(x,n)=>((x%n)+n)%n;
export const wrapDegrees=x=>mod(x+180,360)-180;
export function hammer(ra,dec,center=150){
 const a=-wrapDegrees(ra-center)*D,b=dec*D,den=Math.sqrt(1+Math.cos(b)*Math.cos(a/2));
 const x=Math.cos(b)*Math.sin(a/2)/den,y=Math.sin(b)/den;
 // Both signs of zero represent the same coordinate on a projection axis.
 return [x===0?0:x,y===0?0:y];
}
export function skyPoint(ra,dec,w,h,center=150){const rx=Math.max(1,Math.min((w-24)/2,h-86)),ry=rx/2;const [x,y]=hammer(ra,dec,center);return [w/2+x*rx,h/2-y*ry]}
export function localPoint(ra,dec,anchor){const a=wrapDegrees(ra-anchor[0])*D,b=dec*D,p=anchor[1]*D,z=Math.sin(b)*Math.sin(p)+Math.cos(b)*Math.cos(p)*Math.cos(a);if(z<=.05)throw Error('Projection horizon');return [-Math.cos(b)*Math.sin(a)/z,-(Math.sin(b)*Math.cos(p)-Math.cos(b)*Math.sin(p)*Math.cos(a))/z]}
export function localFigure(group,figures,width,height){const source=figures.flatMap(f=>f.lines),lines=source.map(l=>l.map(v=>localPoint(...v,group.anchor)));const pts=lines.flat();if(!pts.length)return {lines:[],point:[0,0]};const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]),minX=Math.min(...x),maxX=Math.max(...x),minY=Math.min(...y),maxY=Math.max(...y),s=Math.min(width/Math.max(.0001,maxX-minX),height/Math.max(.0001,maxY-minY));return {lines:lines.map(l=>l.map(([a,b])=>[(a-(minX+maxX)/2)*s,(b-(minY+maxY)/2)*s])),scale:s}}
export function nearestTurn(current,index,count){const target=-index*TAU/count;return current+mod(target-current+Math.PI,TAU)-Math.PI}
export function indexAtTurn(turn,count){return mod(Math.round(-turn*count/TAU),count)}
export function segmentDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],q=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/Math.max(1e-9,dx*dx+dy*dy),0,1);return Math.hypot(p[0]-a[0]-q*dx,p[1]-a[1]-q*dy)}
export function hitTest(point,groups,limit=18){let best=limit,result=null;for(const g of groups){let d=Math.min(...g.points.map(p=>Math.hypot(point[0]-p[0],point[1]-p[1])),...g.segments.map(([a,b])=>segmentDistance(point,a,b)));if(g.label&&point[0]>=g.label.x&&point[0]<=g.label.x+g.label.w&&point[1]>=g.label.y&&point[1]<=g.label.y+g.label.h)d=0;if(d<best){best=d;result=g.id}}return result}

// Full viewport composition. The canvas is the environment, not a chart box.
export function compactAtlas(w,h){return w<=850||h<=560}
export function instrumentFraming(w,h){const compact=compactAtlas(w,h);return compact?{cx:w*(w/h>1.5?.33:.5),cy:h*.39,r:Math.min(w*.69,h*.52)}:{cx:w*.34,cy:h*.55,r:Math.min(w*.48,h*.72)}}
export function skyFraming(w,h){return {cx:w*(compactAtlas(w,h)?.5:.35),cy:h*(compactAtlas(w,h)?.39:.55),span:Math.min(w,h)}}
// Angularly conformal stereographic camera. Exclude the antipode rather
// than connecting unrelated sides of a constellation at the projection seam.
export function panoramaPoint(ra,dec,w,h,center,pitch=0,fov=140){
 const a=wrapDegrees(ra-center)*D,b=dec*D,p=pitch*D;
 const forward=Math.sin(b)*Math.sin(p)+Math.cos(b)*Math.cos(p)*Math.cos(a);
 const den=1+forward;if(den<.10)return null;
 const {cx,cy,span}=skyFraming(w,h),scale=span/(2*Math.tan(fov*D/4));
 const x=cx-scale*Math.cos(b)*Math.sin(a)/den;
 const y=cy-scale*(Math.sin(b)*Math.cos(p)-Math.cos(b)*Math.sin(p)*Math.cos(a))/den;
 return Number.isFinite(x+y)?[x,y]:null;
}
export function overviewPoint(ra,dec,w,h,center){const {cx,cy}=skyFraming(w,h);const aw=compactAtlas(w,h)?w:w*.69,ah=h*.72;const [x,y]=skyPoint(ra,dec,aw,ah,center);return [cx-aw/2+x,cy-ah/2+y]}
