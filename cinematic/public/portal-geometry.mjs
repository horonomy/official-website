import {cropFor,filmAt,mix} from './timeline.mjs';
export const PORTALS={instrument:{x:357,y:318.8,rx:23,ry:25},firmament:{x:685,y:164,rx:36,ry:28}};
// Landmarks along the luminous arm on the 1000 × 563 painting, ending at its nucleus.
// These are artwork coordinates, independent of the astronomical catalogue.
const arm=[[340,253],[400,239],[443,222],[511,205],[583,165],[634,143],[685,164]];
function armHeight(x){
 const i=arm.findIndex(point=>point[0]>=x);
 if(i<0)return arm[arm.length-1][1];
 if(i===0)return arm[0][1];
 const [x0,y0]=arm[i-1],[x1,y1]=arm[i];
 return mix(y0,y1,(x-x0)/(x1-x0));
}
export function portalPosition(w,h,kind){
 const p=PORTALS[kind],c=cropFor(1000,563,w,h,filmAt(0));
 const rx=Math.max(22,p.rx*c.scale),ry=Math.max(22,p.ry*c.scale);
 let source=p;
 if(kind==='firmament'){
  // Leave room for the finger and focus hint as the right side of the painting is cropped.
  const inset=Math.max(rx+5,w*.17,Math.min(78,w/4));
  const sx=Math.min(p.x,c.x+c.w-inset/c.scale);
  if(sx<p.x)source={x:sx,y:armHeight(sx)};
 }
 const x=(source.x-c.x)*c.scale,y=(source.y-c.y)*c.scale;
 return {source,x,y,rx,ry,visible:x-rx>=0&&x+rx<=w&&y-ry>=0&&y+ry<=h};
}
