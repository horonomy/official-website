// Actual 3D extruded brass geometry, not a circular sprite. The fixed holding
// position matches the approved painted hand/outer fittings. The rotating
// rete, rule and stationary tympan occupy different depth planes.
const TAU=Math.PI*2;
function v(a,r,z){return [Math.cos(a)*r,Math.sin(a)*r,z]}
export function annulus(inner,outer,front,back,n=96,offset=[0,0]){
 const verts=[];const point=(a,r,z)=>{const p=v(a,r,z);p[0]+=offset[0];p[1]+=offset[1];return p};
 const push=(p,n)=>verts.push(...p,...n);const tri=(a,b,c,n)=>{push(a,n);push(b,n);push(c,n)};
 for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n,m=(a+b)*.5;
  const A=point(a,outer,front),B=point(b,outer,front),C=point(a,inner,front),D=point(b,inner,front),E=point(a,outer,back),F=point(b,outer,back),G=point(a,inner,back),J=point(b,inner,back);
  tri(A,B,C,[0,0,1]);tri(C,B,D,[0,0,1]);tri(E,G,F,[0,0,-1]);tri(G,J,F,[0,0,-1]);
  const normal=[Math.cos(m),Math.sin(m),0];tri(A,E,B,normal);tri(B,E,F,normal);
  if(inner>0){const N=normal.map(x=>-x);tri(C,D,G,N);tri(D,J,G,N)}
 }
 return new Float32Array(verts);
}
function prism(poly,front,back){const v=[];const add=(a,b,c,n)=>v.push(...a,...n,...b,...n,...c,...n);const top=p=>[...p,front],bot=p=>[...p,back];for(let i=1;i<poly.length-1;i++){add(top(poly[0]),top(poly[i]),top(poly[i+1]),[0,0,1]);add(bot(poly[0]),bot(poly[i+1]),bot(poly[i]),[0,0,-1]);}for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),n=[dy/d,-dx/d,0];add(top(a),bot(a),top(b),n);add(top(b),bot(a),bot(b),n)}return new Float32Array(v)}
const VERTEX=`#version 300 es
precision highp float;in vec3 position,normal;uniform float turn,depth,tilt;out vec3 n,p;out vec2 dial;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){vec3 q=position;vec3 nn=normal;q.xy=rotate(turn)*q.xy;nn.xy=rotate(turn)*nn.xy;dial=position.xy;
 float c=cos(tilt),s=sin(tilt);q.yz=mat2(c,s,-s,c)*q.yz;nn.yz=mat2(c,s,-s,c)*nn.yz;
 q.xy=rotate(-.60)*q.xy;nn.xy=rotate(-.60)*nn.xy;n=nn;p=q;
 vec2 screen=vec2(357.,318.8)+q.xy*16.1;gl_Position=vec4(screen.x*2./1000.-1.,1.-screen.y*2./563.,-.25*q.z+depth,1.);
}`;
const FRAGMENT=`#version 300 es
precision highp float;in vec3 n,p;in vec2 dial;uniform float style,lightTime,awakening;out vec4 color;
float line(float v,float width){return 1.-smoothstep(width,width*2.,abs(v));}
float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
void main(){
 // Fixed hand-occlusion at the two grip points; only the 3D prop is clipped.
 vec2 screen=vec2(357.,318.8)+p.xy*16.1;
 if((screen.x<347.&&screen.y>328.5&&screen.y>325.8+(screen.x-340.)*.40)||(screen.x>365.5&&screen.y>326.8&&screen.y>329.-(screen.x-365.5)*.52))discard;
 vec3 N=normalize(n),L=normalize(vec3(-.45,-.65,.85)),V=vec3(0.,0.,1.);float lam=max(0.,dot(N,L));float shine=pow(max(0.,dot(N,normalize(L+V))),23.);
 float radius=length(dial),angle=atan(dial.y,dial.x);float patina=.74+.14*sin(dial.x*21.+dial.y*8.)+.10*hash(floor(dial*195.));
 vec3 brass=mix(vec3(.22,.13,.065),vec3(.83,.64,.36),patina*.78);float engraving=0.;
 // The fixed tympan is visibly darker than the raised brass rete. Offset
 // azimuth/altitude curves and graduations are engraved, not radial spokes.
 if(style<.5&&N.z>.45){
  vec3 patinated=mix(vec3(.105,.145,.155),vec3(.32,.30,.19),patina*.65);
  for(int j=1;j<6;j++){float r=float(j)*.135;engraving=max(engraving,line(length(dial-vec2(0.,-.08))-r,.011));}
  for(int j=0;j<7;j++){float a=(float(j)-3.)*.12;float curve=dial.y-.43*dial.x*dial.x-a;engraving=max(engraving,line(curve,.009)*(1.-smoothstep(.69,.82,radius)));}
  float ticks=line(sin(angle*36.),.085)*smoothstep(.73,.78,radius)*(1.-smoothstep(.88,.92,radius));
  brass=mix(patinated,vec3(.76,.59,.30),max(engraving*.73,ticks*.85));
 }else if(style<1.5){
  float ticks=line(sin(angle*60.),.12)*smoothstep(.87,.91,radius)*(1.-smoothstep(.97,.99,radius));
  brass*=.94-.55*ticks;
 }else {brass=mix(brass,vec3(.83,.65,.37),.44);}
 vec3 light=brass*(.48+.68*lam)+vec3(.40,.30,.16)*shine*(.34+.10*sin(lightTime));light+=awakening*vec3(.20,.13,.045)*(.18+.82*engraving+shine*.45);color=vec4(clamp(light,0.,1.),1.);
}`;
// Five irregular pointed star markers on the rotating pierced rete; their
// geometry follows an offset ecliptic instead of a set of symmetric handles.
function pointer(angle,r,length,width){const tip=[Math.cos(angle)*r,Math.sin(angle)*r],base=[Math.cos(angle)*(r-length),Math.sin(angle)*(r-length)],side=[-Math.sin(angle)*width,Math.cos(angle)*width];return prism([[base[0]-side[0],base[1]-side[1]],tip,[base[0]+side[0],base[1]+side[1]]],.21,.145)}
export function instrumentMeshes(){return [
  {mesh:annulus(0,.945,.025,-.16),style:0,moves:false},
  {mesh:annulus(.91,1.,.15,-.16,120),style:1,moves:false},
  {mesh:annulus(.865,.915,.095,.04,120),style:1,moves:false},
  {mesh:annulus(.955,.98,.175,.13,120),style:2,moves:false},
  // Single throne and suspension ring: no side handles or wheel spokes.
  {mesh:prism([[-.12,-.90],[-.13,-1.12],[.11,-1.12],[.15,-.90]],.12,-.12),style:1,moves:false},
  {mesh:annulus(.105,.17,.14,-.04,48,[0,-1.16]),style:2,moves:false},
  // Dark tympan shows through the open ecliptic ring and asymmetrical tips.
  {mesh:annulus(.54,.622,.19,.12,96,[-.155,.035]),style:2,moves:true},
  ...[[.18,.86,.31,.055],[1.38,.81,.37,.052],[2.45,.78,.24,.051],[3.87,.83,.22,.050],[5.31,.87,.34,.047]].map(([a,r,l,w])=>({mesh:pointer(a,r,l,w),style:2,moves:true})),
  {mesh:prism([[-.10,-.62],[-.035,-.76],[.055,-.08],[.043,.69],[-.035,.77],[-.058,.07]],.255,.19),style:2,moves:true},
  {mesh:annulus(0,.077,.29,.10,40),style:2,moves:false}
 ];}
export function instrumentTurn(t){return .32*Math.sin(t*TAU/20)+.12*Math.sin(t*TAU/10)}
export function createInstrument(gpu){
 const {gl}=gpu,p=gpu.program(VERTEX,FRAGMENT),u=n=>gl.getUniformLocation(p,n);
 const shapes=instrumentMeshes().map(s=>{const vao=gpu.vao();gl.bindVertexArray(vao);gpu.buffer(s.mesh);for(const [name,offset] of [['position',0],['normal',12]]){const a=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,offset)}return {...s,vao,count:s.mesh.length/6}});
 gl.bindVertexArray(null);
 return {triangles:shapes.reduce((a,s)=>a+s.count/3,0),draw(t,extraTurn=0,glow=0){gl.useProgram(p);gl.uniform1f(u('awakening'),glow);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(u('tilt'),.78+.028*Math.sin(t*TAU/12));gl.uniform1f(u('lightTime'),t*TAU/5);gl.uniform1f(u('depth'),0);for(const s of shapes){gl.bindVertexArray(s.vao);gl.uniform1f(u('style'),s.style);gl.uniform1f(u('turn'),s.moves?instrumentTurn(t)+extraTurn:0);gl.drawArrays(gl.TRIANGLES,0,s.count)}gl.disable(gl.DEPTH_TEST)}};
}
