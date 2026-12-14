// R5: native-pixel, source-derived costume material. R3's plate and atlas
// remain immutable. Apply two baked repairs once, before uploading the plate.
import {costumeDrive,smooth,wrap,PERIOD} from './motion.mjs';
export const COSTUME_PATCHES=[
 {tile:[0,0,141,83],at:[359,547]},
 {tile:[104,85,23,24],at:[507,523]}
];
export const RIBBONS=[
 {name:'scarf-upper',kind:'ribbon',root:[288,339],rect:[0,0,68,5.3],tile:[0,85,100,12],seed:0},
 {name:'scarf-lower',kind:'ribbon',root:[291,345],rect:[0,0,61,6],tile:[0,99,100,12],seed:1}
];
export const FABRIC_KINDS={grass:0,plant:1,vine:2,ribbon:3,cape:4,banner:5};
export function fabricObjects(items){
 const order={cape:0,banner:1,vine:2,grass:3,plant:4};
 return [...items.filter(i=>i.kind in order).sort((a,b)=>order[a.kind]-order[b.kind]),...RIBBONS];
}
export function composeCostumePlate(plate,atlas){
 const c=document.createElement('canvas');c.width=plate.naturalWidth;c.height=plate.naturalHeight;
 const g=c.getContext('2d',{alpha:false});g.drawImage(plate,0,0);
 for(const {tile:[x,y,w,h],at:[dx,dy]} of COSTUME_PATCHES)g.drawImage(atlas,x,y,w,h,dx,dy,w,h);
 return c;
}
// Integrate a unit tangent down the fabric. Gravity sets the rest direction;
// the shared shoulder wind lifts the free length, with delayed traveling folds.
// Two physically separate strips, not a rotated rectangular cutout.
export function ribbonAngle(item,t,s){
 const [rx,ry]=item.root,seed=item.seed;
 const {wind,fold}=costumeDrive(t,rx-22*s,ry+36*s,s);
 const gust=smooth(.84,1.35,-wind),free=smooth(0,.24,s);
 const flutter=Math.sin(63*2*Math.PI*wrap(t)/PERIOD-5.8*s+seed*.8);
 return (.27-.15*seed)+free*(gust*(1.18-.10*seed)+(.06+.18*gust)*fold*s+.095*gust*s*s*flutter);
}
export function ribbonPoint(item,t,s,v=.5){
 let x=item.root[0],y=item.root[1];const l=item.rect[2]*s/8;
 for(let i=0;i<8;i++){const a=ribbonAngle(item,t,s*(i+.5)/8);x-=l*Math.sin(a);y+=l*Math.cos(a)}
 const a=ribbonAngle(item,t,s),w=item.rect[3]*(1-.72*s)*(v-.5);
 return [x+w*Math.cos(a),y+w*Math.sin(a)];
}
