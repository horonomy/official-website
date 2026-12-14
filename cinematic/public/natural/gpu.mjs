// One WebGL 2 scene context; no per-frame context resizing or readback between
// atmospheric passes. Textures are uploaded once and rendered in source space.
export const W=1000,H=563;
export function createGPU(width,height,{alpha=false}={}){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const gl=canvas.getContext('webgl2',{alpha,antialias:true,preserveDrawingBuffer:true});
 if(!gl)throw new Error('WebGL 2 is required for Natural Flow');
 let lost=false;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
 const programs=[],textures=[],buffers=[],vaos=[];
 function program(vs,fs){
  const shaders=[vs,fs].map((code,i)=>{const sh=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(sh,code);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw new Error(error)}return sh});
  const p=gl.createProgram();shaders.forEach(s=>gl.attachShader(p,s));gl.linkProgram(p);shaders.forEach(s=>gl.deleteShader(s));if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));programs.push(p);return p;
 }
 function texture(image,rect){
  let input=image;if(rect){const [x,y,w,h]=rect;input=document.createElement('canvas');input.width=w;input.height=h;input.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h)}
  const tex=gl.createTexture();textures.push(tex);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input);return tex;
 }
 function updateTexture(tex,image){gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,image)}
 function bind(p,name,tex,unit){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(gl.getUniformLocation(p,name),unit)}
 function buffer(data,usage=gl.STATIC_DRAW,target=gl.ARRAY_BUFFER){const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,data,usage);return b}
 function vao(){const a=gl.createVertexArray();vaos.push(a);return a}
 function begin(){if(lost||gl.isContextLost())throw new Error('Natural Flow WebGL context lost');gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(0,0,0,alpha?0:1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
 function dispose(){textures.forEach(t=>gl.deleteTexture(t));programs.forEach(p=>gl.deleteProgram(p));buffers.forEach(b=>gl.deleteBuffer(b));vaos.forEach(a=>gl.deleteVertexArray(a))}
 return {canvas,gl,program,texture,updateTexture,bind,buffer,vao,begin,dispose};
}
export const QUAD_VERTEX=`#version 300 es
out vec2 uv;
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}`;
