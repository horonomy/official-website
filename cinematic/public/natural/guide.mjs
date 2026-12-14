// A painted-sky guide, not a tiled product chart or a single physical sky view.
// Each group retains its catalogue topology and one uniform tangent-plane scale.
function localProject(ra,dec,anchor){
 const d=Math.PI/180,a=(ra-anchor[0])*d,b=dec*d,p=anchor[1]*d;
 const z=Math.sin(b)*Math.sin(p)+Math.cos(b)*Math.cos(p)*Math.cos(a);
 if(z<=.05)throw Error('Figure crosses projection horizon');
 return [-Math.cos(b)*Math.sin(a)/z,-(Math.sin(b)*Math.cos(p)-Math.cos(b)*Math.sin(p)*Math.cos(a))/z];
}
const wide=[
 ['Eltanin',.15,60,.26,42],['Ophiuchus',.16,153,.26,84],
 ['Libra',.38,110,.14,48],['Circinus',.49,57,.11,30],
 ['AI Agent Assembly',.30,205,.29,76],['Octans',.86,115,.16,52],
 ['Fornax',.91,181,.15,26],['Horologium',.72,51,.18,42]
];
const compact=[
 ['Eltanin',.25,44,.42,30],['Fornax',.75,44,.38,22],
 ['Ophiuchus',.25,99,.42,43],['Circinus',.75,99,.34,26],
 ['AI Agent Assembly',.25,155,.44,40],['Libra',.75,155,.34,34],
 ['Horologium',.25,212,.39,32],['Octans',.75,212,.34,29]
];
function magnitude(data,v){
 let best=.18*.18,mag=4.6;
 for(const s of data.stars){const dx=((s[0]-v[0]+540)%360-180)*Math.cos(v[1]*Math.PI/180),dy=s[1]-v[1],d=dx*dx+dy*dy;if(d<best){best=d;mag=s[2]}}
 return mag;
}
export function guideLayout(data,crop){
 const x0=Math.max(crop.w<410?270:300,crop.x+10),x1=Math.min(962,crop.x+crop.w-10),width=x1-x0;
 if(width<80)return [];
 const layout=width<315?compact:wide,font=width<315?Math.max(5.3,Math.min(7,width*.035)):8.4;
 return layout.map(([name,cx,cy,boxW,boxH])=>{
  const group=data.groups.find(g=>g.name===name);if(!group)throw Error('Missing '+name);
  const ids=name==='Eltanin'?['Dra']:group.ids,figures=data.figures.filter(f=>ids.includes(f.id));
  if(figures.length!==ids.length)throw Error('Missing figure '+name);
  const vertices=figures.flatMap(f=>f.lines),raw=vertices.map(l=>l.map(v=>localProject(...v,group.anchor)));
  const points=raw.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const scale=Math.min((width*boxW-4)/Math.max(.001,maxX-minX),boxH/Math.max(.001,maxY-minY));
  const center=x0+cx*width,transform=p=>[center+(p[0]-(minX+maxX)/2)*scale,cy+(p[1]-(minY+maxY)/2)*scale];
  const lines=raw.map(l=>l.map(transform)),nodes=new Map();
  vertices.forEach((line,i)=>line.forEach((v,j)=>nodes.set(v.join(','),{point:lines[i][j],mag:magnitude(data,v)})));
  const label=[center,cy+(maxY-minY)*scale/2+font*.85];
  return {name,ids,lines,nodes:[...nodes.values()],anchor:transform(localProject(...group.anchor,group.anchor)),label,scale,font};
 });
}
export function drawGuide(ctx,data,crop){
 const layout=guideLayout(data,crop);
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const g of layout){
  ctx.lineWidth=.48;ctx.strokeStyle='rgba(225,214,190,.34)';
  for(const line of g.lines){ctx.beginPath();line.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}
  for(const {point:[x,y],mag} of g.nodes){
   const r=Math.max(.58,Math.min(1.36,1.55-mag*.17));
   ctx.fillStyle='rgba(244,231,202,.82)';ctx.shadowColor='rgba(236,224,199,.65)';ctx.shadowBlur=2.2;
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  if(g.name==='Eltanin'){const [x,y]=g.anchor;ctx.shadowBlur=3;ctx.fillStyle='#f8dfa7';ctx.beginPath();ctx.arc(x,y,1.7,0,Math.PI*2);ctx.fill()}
  ctx.shadowBlur=2.5;ctx.shadowColor='rgba(5,10,21,.84)';ctx.font=g.font+'px Georgia';ctx.fillStyle='rgba(239,222,191,.84)';ctx.fillText(g.name,...g.label);
 }
 ctx.restore();return layout.length;
}
