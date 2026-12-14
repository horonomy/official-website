import {QUAD_VERTEX} from './gpu.mjs';
import {flowPhases,cloudPass,mistPass,wrap} from './motion.mjs';
// Each moving source material is absent from the clean plate. Backward
// characteristics move actual visible detail, instead of adding glow over a
// stationary galaxy/fog. The analytical velocity field is artistic, not CFD.
export const ATMOSPHERE_FRAGMENT=`#version 300 es
precision highp float;
in vec2 uv;out vec4 outColor;
uniform sampler2D plate,coverage,galaxy,farFog,nearFog,skyCloud,cloud0,cloud1,cloud2,starMap,mistBank,guideMap;
uniform vec4 galaxyRect,farRect,nearRect,skyRect;
uniform vec3 gp,fp,np,sp;
uniform vec4 cloudRect0,cloudRect1,cloudRect2;
uniform vec3 cloudOpacity;
uniform vec4 mistRect0,mistRect1,mistRect2;
uniform vec3 mistOpacity;
uniform float time,showGuide,galaxyExtra;
uniform vec2 galaxyEntry;
const vec2 SIZE=vec2(1000.,563.);
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec4 sampleField(sampler2D tex,vec4 rect,vec2 p){vec2 q=(p-rect.xy)/rect.zw;if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))return vec4(0.);return texture(tex,q);}
vec2 galaxyBack(vec2 p,float seconds){
 vec2 q=rot(.51)*(p-vec2(685.,164.));q.y/=.42;
 float r=length(q);float omega=.009+.035*exp(-r/105.);
 vec2 hoverDistance=rot(.51)*(p-galaxyEntry);hoverDistance.y/=.42;
 seconds+=galaxyExtra*exp(-dot(hoverDistance,hoverDistance)/20000.);
 q=rot(-seconds*omega)*q;
 // Two small-scale curls advect dust filaments along the disk, not the whole sky.
 q+=seconds*vec2(.20*sin(q.y*.037+r*.021),.19*cos(q.x*.041-r*.018));
 q.y*=.42;return rot(-.51)*q+vec2(685.,164.);
}
vec2 fogBack(vec2 p,float seconds,float speed,float layer){
 // Approximate terrain-guided backtrace: valley tangent slopes up/right,
 // the visible flow moves left/down, with small depth-dependent eddies.
 float slope=layer>.5?.30:.12;
 vec2 d=vec2(speed*(.82+.18*sin(p.y*.085)), -speed*slope);
 float w=sin(p.x*.045+p.y*.095)*sin(p.y*.05);
 return p+seconds*(d+vec2(.21*w,.20*cos(p.x*.055+p.y*.04)));
}
vec3 advectGalaxy(vec2 p){
 vec4 local=sampleField(galaxy,galaxyRect,p);
 // The low-density boundary is stationary; moving material is drawn through
 // a continuous vector field, never swept away from a hard cutout boundary.
 float free=smoothstep(.12,.90,local.a)*(1.-smoothstep(213.,261.,p.y));
 vec2 a=mix(p,galaxyBack(p,gp.x),free),b=mix(p,galaxyBack(p,gp.y),free);
 return mix(sampleField(galaxy,galaxyRect,b).rgb,sampleField(galaxy,galaxyRect,a).rgb,gp.z);
}
vec3 advectFog(sampler2D tex,vec4 rect,vec2 p,vec3 phase,float speed,float layer,float gate){
 vec4 local=sampleField(tex,rect,p);float free=gate*smoothstep(.05,.55,local.a);
 vec2 a=mix(p,fogBack(p,phase.x,speed,layer),free),b=mix(p,fogBack(p,phase.y,speed,layer),free);
 vec3 moved=mix(sampleField(tex,rect,b).rgb,sampleField(tex,rect,a).rgb,phase.z);
 return mix(local.rgb,moved,.78*gate);
}
// Periodic spatial noise: the field translates continuously through a
// repeating domain. No opacity reset or whole-scene warp at the loop edge.
float hashCell(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float tiledNoise(vec2 p,vec2 period){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hashCell(mod(i,period)),hashCell(mod(i+vec2(1.,0.),period)),f.x),mix(hashCell(mod(i+vec2(0.,1.),period)),hashCell(mod(i+vec2(1.),period)),f.x),f.y);
}
float billow(vec2 p,float layer){
 float phase=time/180.;float size=mix(31.,48.,layer),cells=mix(12.,16.,layer);
 // Near mist moves faster and follows the slope of the ravine; its edges
 // curl with the same slowly advected field rather than sliding a rectangle.
 vec2 q=vec2(p.x/size,(p.y+(.10+.16*layer)*p.x)/18.);
 q.x+=phase*cells; q.y+=.22*sin(q.x*(6.2831853/cells)*3.+layer*7.);
 vec2 period=vec2(cells,24.);
 float n=tiledNoise(q,period)*.55+tiledNoise(q*2.,period*2.)*.29+tiledNoise(q*4.,period*4.)*.16;
 return smoothstep(.25,.73,n);
}
vec3 valleyRadiance(sampler2D tex,vec4 rect,vec2 p,vec3 phase,float speed,float layer,float gate){
 vec4 local=sampleField(tex,rect,p);
 float free=smoothstep(.02,.55,gate);
 vec2 a=mix(p,fogBack(p,phase.x,speed,layer),free),b=mix(p,fogBack(p,phase.y,speed,layer),free);
 vec3 moved=mix(sampleField(tex,rect,b).rgb,sampleField(tex,rect,a).rgb,phase.z);
 return mix(local.rgb,moved,.95*free);
}
vec3 valleyMedium(vec3 c,vec2 p,float layer,float gate){
 if(gate<.004)return c;
 float density=billow(p,layer),fine=billow(p+vec2(7.,-5.),layer);
 // Beer-Lambert-like optical mixing: a billow attenuates the terrain behind
 // it as well as scattering cool moonlight. Stronger close fog than distant.
 float tau=gate*(.08+density*density*mix(.59,1.06,layer));
 float opacity=1.-exp(-tau);
 vec3 colour=mix(vec3(.32,.40,.53),vec3(.66,.73,.82),clamp(.35*density+.45*max(0.,density-fine)+.22,0.,1.));
 return mix(c,colour,opacity);
}
vec4 bank(sampler2D tex,vec4 rect,vec2 p,float seed){
 vec2 q=(p-rect.xy)/rect.zw;
 q+=vec2(.015*sin(q.y*9.+time*6.2831853/180.+seed),.027*sin(q.x*11.-time*6.2831853*2./180.+seed));
 vec2 edge=smoothstep(vec2(0.),vec2(.05),q)*(1.-smoothstep(vec2(.95),vec2(1.),q));
 vec4 s=texture(tex,clamp(q,0.,1.));s.a*=edge.x*edge.y;return s;
}
void main(){
 vec2 p=uv*SIZE;vec3 gates=texture(coverage,uv).rgb;vec3 c=texture(plate,uv).rgb;
 c+=advectGalaxy(p);
 // Individual stars vary in both directions, before clouds attenuate them.
 vec3 star=texture(starMap,uv).rgb;float cycle=floor(star.b*255.+.5);
 float pulse=pow(.5+.5*sin(time*6.2831853*cycle/180.+star.g*6.2831853),2.8);
 c=c*(1.-star.r*.30*(1.-pulse)*gates.r)+vec3(.66,.80,1.)*star.r*pulse*.34*gates.r;
 c+=advectFog(skyCloud,skyRect,p,sp,1.6,0.,gates.r);
 c+=valleyRadiance(farFog,farRect,p,fp,2.35,0.,gates.g);
 c=valleyMedium(c,p,0.,gates.g);
 c+=valleyRadiance(nearFog,nearRect,p,np,3.9,1.,gates.b);
 c=valleyMedium(c,p,1.,gates.b);
 vec4 guide=texture(guideMap,uv);c=mix(c,guide.rgb,guide.a*showGuide*gates.r);
 vec4 b=bank(cloud0,cloudRect0,p,0.);c=mix(c,b.rgb,b.a*cloudOpacity.x*gates.r);
 b=bank(cloud1,cloudRect1,p,2.);c=mix(c,b.rgb,b.a*cloudOpacity.y*gates.r);
 b=bank(cloud2,cloudRect2,p,4.);c=mix(c,b.rgb,b.a*cloudOpacity.z*gates.r);
 // Low-altitude advected mist sheets occupy three separately occluded
 // depth corridors, rather than translating a single painted fog rectangle.
 vec4 fog=bank(mistBank,mistRect0,p,11.);c=mix(c,fog.rgb,fog.a*mistOpacity.x*gates.g*.54);
 fog=bank(mistBank,mistRect1,p,13.);c=mix(c,fog.rgb,fog.a*mistOpacity.y*gates.b*.54);
 fog=bank(mistBank,mistRect2,p,17.);c=mix(c,fog.rgb,fog.a*mistOpacity.z*gates.b*.54);
 outColor=vec4(clamp(c,0.,1.),1.);
}`;
export function createAtmosphere(gpu,assets,items){
 const {gl}=gpu,p=gpu.program(QUAD_VERTEX,ATMOSPHERE_FRAGMENT),vao=gpu.vao();
 const byKind=k=>items.find(i=>i.kind===k);
 const fields=[['galaxy','galaxyRect',byKind('galaxy')],['farFog','farRect',byKind('far-fog')],['nearFog','nearRect',byKind('near-fog')],['skyCloud','skyRect',byKind('sky-cloud')]];
 const textures=[['plate',gpu.texture(assets.plate)],['coverage',gpu.texture(assets.coverage)],['starMap',gpu.texture(assets.stars)],['mistBank',gpu.texture(assets.materials,byKind('mist').tile)],...fields.map(([name,_,item])=>[name,gpu.texture(assets.materials,item.tile)]),...items.filter(i=>i.kind==='cloud').map((i,n)=>['cloud'+n,gpu.texture(assets.materials,i.tile)])];
 const u=name=>gl.getUniformLocation(p,name);
 const guideMap=gpu.texture(assets.guide);textures.push(['guideMap',guideMap]);let guideEnabled=false;
 return {setGuide(layer,enabled){guideEnabled=enabled;gpu.updateTexture(guideMap,layer)},draw(t,extra=0,entry,guideOpacity=1){gl.useProgram(p);gl.uniform2f(u('galaxyEntry'),entry?.x??685,entry?.y??164);gl.uniform1f(u('galaxyExtra'),extra);gl.bindVertexArray(vao);gl.disable(gl.BLEND);textures.forEach(([name,tex],i)=>gpu.bind(p,name,tex,i));fields.forEach(([_,name,item])=>gl.uniform4fv(u(name),item.rect));
  for(const [name,period,offset] of [['gp',60,0],['fp',90,0],['np',60,0],['sp',90,0]]){const f=flowPhases(t+offset,period);gl.uniform3f(u(name),f.a*period,f.b*period,f.weight)}
  const banks=[0,1,2].map(i=>cloudPass(t,i));banks.forEach((c,i)=>gl.uniform4f(u('cloudRect'+i),c.x-c.w/2,c.y-c.h/2,c.w,c.h));gl.uniform3fv(u('cloudOpacity'),banks.map(c=>c.opacity));const sheets=[0,1,2].map(i=>mistPass(t,i));sheets.forEach((c,i)=>gl.uniform4f(u('mistRect'+i),c.x-c.w/2,c.y-c.h/2,c.w,c.h));gl.uniform3fv(u('mistOpacity'),sheets.map(c=>c.opacity));gl.uniform1f(u('time'),wrap(t));gl.uniform1f(u('showGuide'),guideEnabled?guideOpacity:0);gl.drawArrays(gl.TRIANGLES,0,3);
 }};
}
