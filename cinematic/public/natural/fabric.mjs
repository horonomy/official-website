import {fabricObjects,FABRIC_KINDS} from './costume.mjs';
// Textured triangle meshes of isolated plants, flag, scarf and the full drape.
// A common right-to-left wind drives damped harmonic spring response per vertex.
// The rest of the painting is never sampled by a deforming mesh.
const VERTEX=`#version 300 es
precision highp float;
in vec2 position;out vec2 uv;out float foldLight;
uniform vec4 rect;uniform vec2 root;uniform float time,kind,seed;
const float TAU=6.28318530718;
float spring(vec2 p,float freq,float damping){
 float phase=TAU*time/180.;float wn=TAU*freq;
 float sum=0.;for(int i=0;i<3;i++){float n=i==0?21.:i==1?39.:63.;float a=i==0?.30:i==1?.20:.10;float k=i==0?.014:i==1?.022:.034;
 float w=TAU*n/180.;float lag=atan(2.*damping*wn*w,wn*wn-w*w);float gain=wn*wn/length(vec2(wn*wn-w*w,2.*damping*wn*w));sum+=a*gain*sin(n*phase+k*p.x+.006*p.y-lag);}
 return -.84-sum;
}
vec2 costumeDrive(vec2 q,float free){
 float delayed=time-.48*free;
 float phase=TAU*delayed/180.;
 // Same pinned-shoulder response as the deterministic CPU reference.
 float wn=TAU*.62,sum=0.;for(int i=0;i<3;i++){float n=i==0?21.:i==1?39.:63.;float a=i==0?.30:i==1?.20:.10;float k=i==0?.014:i==1?.022:.034;
 float w=TAU*n/180.;float lag=atan(2.*.53*wn*w,wn*wn-w*w);float gain=wn*wn/length(vec2(wn*wn-w*w,2.*.53*wn*w));sum+=a*gain*sin(n*phase+k*292.+.006*342.-lag);}
 float fold=sin(21.*phase+(292.-q.x)*.040+(q.y-342.)*.018)+.26*sin(39.*phase+(292.-q.x)*.069);
 return vec2(-.84-sum,fold);
}
float ribbonAngle(float s){
 vec2 drive=costumeDrive(root+vec2(-22.*s,36.*s),s);
 float gust=smoothstep(.84,1.35,-drive.x),free=smoothstep(0.,.24,s);
 float flutter=sin(63.*TAU*time/180.-5.8*s+seed*.8);
 return (.27-.15*seed)+free*(gust*(1.18-.10*seed)+(.06+.18*gust)*drive.y*s+.095*gust*s*s*flutter);
}
void main(){
 uv=position;vec2 q=rect.xy+uv*rect.zw;float phase=TAU*time/180.;vec2 d=vec2(0.);foldLight=1.;
 if(kind==4.){
  float free=clamp((root.x-q.x)/max(1.,root.x-rect.x),0.,1.);float lift=1.-smoothstep(390.,431.,q.y);
  float pin=smoothstep(0.,26.,length(q-root))*(1.-smoothstep(309.,329.,q.x))*(1.-smoothstep(420.,433.,q.y));float weight=pin*(.34+.66*free);
  vec2 drive=costumeDrive(q,free);float w=drive.x,fold=drive.y;
  d=weight*vec2(11.8*w+2.1*fold,5.3*lift*w+3.8*fold);
  foldLight+=weight*.09*fold;
 }else if(kind==3.){
  float s=uv.x,len=rect.z*s/8.;q=root;
  for(int i=0;i<8;i++){float a=ribbonAngle(s*(float(i)+.5)/8.);q+=len*vec2(-sin(a),cos(a));}
  float a=ribbonAngle(s),w=rect.w*(1.-.72*s)*(uv.y-.5);
  q+=w*vec2(cos(a),sin(a));foldLight=.96+.04*sin(21.*phase-s*4.+seed)*s;
 }else{
  bool hanging=kind==2.||kind==5.;float len=hanging?max(1.,rect.y+rect.w-root.y):max(1.,root.y-rect.y);
  float f=clamp((hanging?q.y-root.y:root.y-q.y)/len,0.,1.);float w=spring(q,kind==1.?2.:kind==0.?1.4:.85,.43);
  float amp=kind==1.?min(15.,rect.w*.27):kind==0.?min(25.,rect.w*.24):kind==5.?13.:11.;
  d=f*f*vec2(amp*w+1.2*sin(39.*phase+q.x*.09+seed),(kind==1.?1.5:2.8)*sin(21.*phase+q.x*.05+seed));
 }
 q+=d;gl_Position=vec4(2.*q.x/1000.-1.,1.-2.*q.y/563.,0.,1.);
}`;
const FRAGMENT=`#version 300 es
precision highp float;in vec2 uv;in float foldLight;uniform sampler2D art;out vec4 color;
void main(){vec4 a=texture(art,uv);if(a.a<.006)discard;color=vec4(a.rgb*foldLight,a.a);}`;
export function gridMesh(nx,ny){
 const v=[],index=[];for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++)v.push(x/nx,y/ny);
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=y*(nx+1)+x,b=a+1,c=a+nx+1,d=c+1;index.push(a,b,c,b,d,c)}
 return {vertices:new Float32Array(v),indices:new Uint16Array(index)};
}
export function createFabric(gpu,atlas,items,costumeAtlas){
 const {gl}=gpu,p=gpu.program(VERTEX,FRAGMENT),vao=gpu.vao(),mesh=gridMesh(24,20);
 gl.bindVertexArray(vao);gpu.buffer(mesh.vertices);const pos=gl.getAttribLocation(p,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);gpu.buffer(mesh.indices,gl.STATIC_DRAW,gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);
 const kinds=FABRIC_KINDS,objects=fabricObjects(items).map(i=>({...i,tex:gpu.texture(i.kind==='ribbon'?costumeAtlas:atlas,i.tile)}));
 const u=n=>gl.getUniformLocation(p,n);
 return {count:objects.length,triangles:mesh.indices.length/3*objects.length,draw(t){gl.useProgram(p);gl.bindVertexArray(vao);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(u('time'),t);for(const o of objects){gpu.bind(p,'art',o.tex,0);gl.uniform4fv(u('rect'),o.rect);gl.uniform2fv(u('root'),o.root);gl.uniform1f(u('kind'),kinds[o.kind]);gl.uniform1f(u('seed'),o.seed);gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0)}gl.disable(gl.BLEND)}};
}
