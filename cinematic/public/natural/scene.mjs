import {cropFor,filmAt} from '../timeline.mjs';
import {drawGuide} from './guide.mjs';
import {composeCostumePlate} from './costume.mjs';
import {createGPU,W,H} from './gpu.mjs';
import {createAtmosphere} from './atmosphere.mjs';
import {createFabric} from './fabric.mjs';
import {createInstrument} from './instrument.mjs';
import {createEffects} from './effects.mjs';
import {createFire} from './fire.mjs';
import {wrap} from './motion.mjs';
function load(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Missing material '+url));img.src=url})}
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
export async function createNaturalScene(canvas,{assetURL=f=>new URL('../art/natural/'+f,import.meta.url).href,metadataURL=new URL('../art/natural/scene.json',import.meta.url).href}={}){
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('Canvas output unavailable');
 const [plate,materials,coverage,stars,costumeAtlas,meta]=await Promise.all([load(assetURL('plate.webp')),load(assetURL('materials.webp')),load(assetURL('coverage.webp')),load(assetURL('stars.webp')),load(assetURL('costume-r5.webp')),fetch(metadataURL).then(r=>{if(!r.ok)throw Error('Scene manifest HTTP '+r.status);return r.json()})]);
 if(meta.source[0]!==plate.naturalWidth||meta.source[1]!==plate.naturalHeight)throw new Error('Incompatible scene assets');
 const low=new URLSearchParams(location.search).get('quality')==='low',factor=low?.60:1;
 const guideLayer=surface(plate.naturalWidth,plate.naturalHeight);
 const gpu=createGPU(Math.round(plate.naturalWidth*factor),Math.round(plate.naturalHeight*factor)),atmosphere=createAtmosphere(gpu,{plate:composeCostumePlate(plate,costumeAtlas),materials,coverage,stars,guide:guideLayer},meta.items),fabric=createFabric(gpu,materials,meta.items,costumeAtlas),instrument=createInstrument(gpu),fire=createFire(gpu),effects=createEffects(materials,meta.items);
 const stage=surface(plate.naturalWidth,plate.naturalHeight),g=stage.getContext('2d',{alpha:false});let catalogue=null,showGuide=true,resolution=1,visible={x:0,w:W};
 function refreshGuide(){const g=guideLayer.getContext('2d');g.clearRect(0,0,guideLayer.width,guideLayer.height);if(showGuide&&catalogue){g.save();g.scale(guideLayer.width/W,guideLayer.height/H);drawGuide(g,catalogue,visible);g.restore()}atmosphere.setGuide(guideLayer,showGuide&&!!catalogue)}
 return {backend:'natural-webgl2',stats:{meshObjects:fabric.count,meshTriangles:fabric.triangles,instrumentTriangles:instrument.triangles,stars:meta.stars},setCatalogue(d){catalogue=d;refreshGuide()},setGuide(v){showGuide=v;refreshGuide()},resize(w,h,dpr=1){resolution=Math.min(dpr,1.5,1920/Math.max(w,h));canvas.width=Math.max(1,Math.round(w*resolution));canvas.height=Math.max(1,Math.round(h*resolution));const crop=cropFor(W,H,canvas.width,canvas.height,filmAt(0));visible={x:crop.x,w:crop.w};refreshGuide()},render(t,portal={}){t=wrap(t);gpu.begin();atmosphere.draw(t,portal.galaxyExtra||0,portal.galaxyEntry,1);fabric.draw(t);instrument.draw(t,portal.instrumentExtra||0,portal.glow||0);fire.draw(t);const err=gpu.gl.getError();if(err!==gpu.gl.NO_ERROR)throw Error('Natural scene GL error '+err);
  g.drawImage(gpu.canvas,0,0,stage.width,stage.height);g.save();g.scale(stage.width/W,stage.height/H);effects.draw(g,t);g.restore();
  const c=cropFor(stage.width,stage.height,canvas.width,canvas.height,filmAt(0));ctx.drawImage(stage,c.x,c.y,c.w,c.h,0,0,canvas.width,canvas.height);
 },dispose(){gpu.dispose()},get resolution(){return resolution}};
}
