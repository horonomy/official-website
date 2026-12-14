export const DURATION=180;
export const wrap=t=>((t%DURATION)+DURATION)%DURATION;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const mix=(a,b,t)=>a+(b-a)*t;
// Locked camera; all movement comes from independently composited materials.
export function filmAt(t){return {zoom:1,anchor:[.50,.50],screen:[.50,.50]}}
export function cropFor(iw,ih,w,h,shot){const portrait=1-smooth(.62,1.28,w/h);const factor=Math.max(w/iw,h/ih)*shot.zoom;const cw=w/factor,ch=h/factor;const ax=mix(shot.anchor[0],.365+(shot.anchor[0]-.5)*.6,portrait);return {x:clamp(iw*ax-cw*.5,0,iw-cw),y:clamp(ih*shot.anchor[1]-ch*.5,0,ih-ch),w:cw,h:ch,scale:factor}}
export function projectDirection(ra,dec,view,w,h){const d=Math.PI/180, a=ra*d,b=dec*d, y=view.ra*d,p=view.dec*d;const v=[Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)];const f=[Math.cos(p)*Math.cos(y),Math.cos(p)*Math.sin(y),Math.sin(p)],r=[Math.sin(y),-Math.cos(y),0],u=[-Math.sin(p)*Math.cos(y),-Math.sin(p)*Math.sin(y),Math.cos(p)];const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);const z=dot(v,f);if(z<=.07)return null;const focal=Math.min(w,h)/(2*Math.tan(view.fov*d/2));return [w/2+dot(v,r)*focal/z,h/2-dot(v,u)*focal/z,z]}
