// Two physically-inspired turbulent flame fields. Fuel is anchored to each
// brazier. Hot gas rises along advected noise, expands and cools. The rendered
// detail is continuous; no old flipbook is stretched or cross-faded.
import {windAt,wrap,PERIOD} from './motion.mjs';
export const BRAZIERS=[{x:406,y:361.5,w:24,h:30},{x:826,y:382.4,w:35,h:39}];
export const FIRE_VERTEX=`#version 300 es
precision highp float;
out vec2 uv;uniform vec4 rect;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;vec2 xy=rect.xy+vec2(p.x,1.-p.y)*rect.zw;gl_Position=vec4(2.*xy.x/1000.-1.,1.-2.*xy.y/563.,0.,1.);}`;
export const FIRE_FRAGMENT=`#version 300 es
precision highp float;
in vec2 uv;out vec4 color;
uniform float time,wind,seed;
const float PI=3.141592653589793;
float hashCell(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 per=vec2(64.,180.);
 return mix(mix(hashCell(mod(i,per)),hashCell(mod(i+vec2(1.,0.),per)),f.x),mix(hashCell(mod(i+vec2(0.,1.),per)),hashCell(mod(i+vec2(1.),per)),f.x),f.y);}
float turb(vec2 p){return noise(p)*.55+noise(p*2.)*.28+noise(p*4.)*.12+noise(p*8.)*.05;}
void main(){if(uv.x>1.||uv.y>1.||uv.x<0.||uv.y<0.)discard;
 float y=uv.y;float x=uv.x*2.-1.;float t=time+seed*13.;
 // The base is pinned; wind bends the upper plume left, with heat-driven
 // curls and irregular tongues carried upward through the temperature field.
 float phase=time*2.*PI/180.;float lean=.25*wind*y*y;
 float curl=(noise(vec2(y*5.+seed*2.,-t*5.))-.5)*.42*y;
 x-=lean+curl;
 float lengthA=.62+.25*noise(vec2(seed+2.,-t*5.));
 float lengthB=.46+.36*noise(vec2(seed+19.,-t*7.));
 float lengthC=.40+.32*noise(vec2(seed+31.,-t*6.));
 float detail=turb(vec2(x*6.+seed*3.,y*7.-t*7.));
 float small=turb(vec2(x*13.+seed*9.,y*12.-t*11.));
 // Three distinct rolling tongues with different buoyant speeds; width,
 // breakup and centre-line offsets evolve continuously rather than scaling a cone.
 float swirlA=(noise(vec2(y*7.+seed*2.,y*5.-t*6.))-.5)*.36*y;
 float swirlB=(noise(vec2(y*9.+seed*5.,y*6.-t*8.))-.5)*.34*y;
 float qa=(x+.02+.10*sin(y*11.+phase*83.+seed)*y+swirlA)/max(.062,.37*(1.-.82*y));
 float qb=(x+.30+.10*y+swirlB)/max(.046,.24*(1.-.87*y));
 float qc=(x-.29+.19*y-swirlB*.8)/max(.042,.22*(1.-.89*y));
 float a=exp(-qa*qa)*(1.-smoothstep(lengthA-.17,lengthA,y));
 float b=exp(-qb*qb)*(1.-smoothstep(lengthB-.17,lengthB,y));
 float c=exp(-qc*qc)*(1.-smoothstep(lengthC-.15,lengthC,y));
 float hot=max(a,max(b*.91,c*.86));
 float broken=hot*(.38+1.05*detail)+.20*(small-.54);
 float density=smoothstep(.13,.57,broken)*smoothstep(0.,.038,y)*(1.-smoothstep(.86,1.,y));
 float temp=clamp(hot*.75+detail*.32-y*.42,0.,1.);
 vec3 red=vec3(.72,.13,.016),orange=vec3(1.,.43,.075),gold=vec3(1.,.75,.31),white=vec3(1.,.96,.82);
 vec3 emission=mix(red,orange,smoothstep(.08,.46,temp));emission=mix(emission,gold,smoothstep(.36,.70,temp));emission=mix(emission,white,smoothstep(.63,.94,temp));
 emission*=.83+.17*small;
 color=vec4(emission,density*.96);
}`;
export function flameParameters(t,i){const f=BRAZIERS[i],time=wrap(t),p=2*Math.PI*time/PERIOD;
 const h=f.h*(.94+.10*Math.sin(109*p+i*2)+.06*Math.sin(167*p+i));
 return {rect:[f.x-f.w/2,f.y-h,f.w,h],wind:windAt(time,f.x,f.y),seed:i+1,time};}
export function createFire(gpu){const {gl}=gpu,p=gpu.program(FIRE_VERTEX,FIRE_FRAGMENT),vao=gpu.vao(),u=n=>gl.getUniformLocation(p,n);
 return {draw(t){gl.useProgram(p);gl.bindVertexArray(vao);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 for(let i=0;i<BRAZIERS.length;i++){const a=flameParameters(t,i);gl.uniform4fv(u('rect'),a.rect);gl.uniform1f(u('wind'),a.wind);gl.uniform1f(u('seed'),a.seed);gl.uniform1f(u('time'),a.time);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND)}};
}
