import assert from 'node:assert/strict';
import {readPublic} from './public-files.mjs';
import {createHash} from 'node:crypto';
import {PERIOD,windAt,springWind,meshOffset,costumeDrive,flowPhases,cloudPass,mistPass,emberPosition} from '../public/natural/motion.mjs';
import {COSTUME_PATCHES,RIBBONS,fabricObjects,ribbonPoint} from '../public/natural/costume.mjs';
import {gridMesh} from '../public/natural/fabric.mjs';
import {annulus,instrumentMeshes,instrumentTurn} from '../public/natural/instrument.mjs';
import {fireLight,lampLight} from '../public/natural/effects.mjs';
import {BRAZIERS,flameParameters} from '../public/natural/fire.mjs';
const meta=JSON.parse(readPublic('art/natural/scene.json'));
assert.equal(meta.sourceSha256,createHash('sha256').update(readPublic('art/night-deep.webp')).digest('hex'));
assert.equal(createHash('sha256').update(readPublic('art/night.webp')).digest('hex'),'f54c95834459fbef50a2af976f975818162dcaaa5de25a635e02b9f718081250');
assert.deepEqual(meta.reference,[1000,563]);assert.deepEqual(meta.source,[1672,941]);assert.equal(meta.stars,240);
for(const file of ['plate.webp','materials.webp','coverage.webp','stars.webp','costume-r5.webp'])assert.equal(readPublic('art/natural/'+file).subarray(8,12).toString(),'WEBP');
for(const kind of ['galaxy','far-fog','near-fog','sky-cloud','mist','cape','scarf','banner','lantern','fire-frames'])assert.equal(meta.items.filter(i=>i.kind===kind).length,1,kind);
assert.equal(meta.items.filter(i=>i.kind==='plant').length,6);assert.equal(meta.items.filter(i=>i.kind==='flame').length,2);assert.equal(meta.items.filter(i=>i.kind==='cloud').length,3);
const objects=meta.items.filter(i=>['grass','plant','vine','cape','banner'].includes(i.kind));let anchorChecks=0;
for(const o of objects){for(let t=0;t<PERIOD;t+=.5){const d=meshOffset(o,...o.root,t);assert.ok(d.every(x=>Math.abs(x)<1e-10),o.name);anchorChecks++}const [x,y,w,h]=o.rect;const point=o.kind==='cape'?[249,392]:o.kind==='scarf'?[x,y+h/2]:['vine','banner'].includes(o.kind)?[x+w/2,y+h]:[x+w/2,y];const samples=Array.from({length:24},(_,i)=>meshOffset(o,...point,i*.7));assert.ok(samples.every(d=>d.every(Number.isFinite)));assert.ok(Math.max(...samples.map(d=>d[0]))-Math.min(...samples.map(d=>d[0]))>.15,o.name+' wind response');assert.deepEqual(meshOffset(o,...point,0),meshOffset(o,...point,PERIOD));}
const cape=objects.find(i=>i.kind==='cape');for(const x of [190,250,300])assert.deepEqual(meshOffset(cape,x,434,12).map(v=>Math.abs(v)),[0,0]);
for(let t=0;t<PERIOD;t+=.25){for(const x of [0,300,600,1000]){assert.ok(windAt(t,x,400)<0);assert.ok(springWind(t,x,400,.62,.53)<0)}for(const p of [60,90]){const f=flowPhases(t,p);assert.ok(f.weight>=0&&f.weight<=1);assert.deepEqual(f,flowPhases(t+PERIOD,p));}for(let i=0;i<3;i++){const a=cloudPass(t,i),b=cloudPass(t+.1,i),c=mistPass(t,i),d=mistPass(t+.1,i);if(a.opacity>.02&&b.opacity>.02)assert.ok(b.x<a.x);if(c.opacity>.02&&d.opacity>.02)assert.ok(d.x<c.x);}}
assert.ok(Math.abs(cloudPass(116,0).x-250)<3);assert.equal(cloudPass(0,0).opacity,0);
assert.equal(fireLight(0,1),fireLight(PERIOD,1));assert.equal(lampLight(0),lampLight(PERIOD));
const ember={x:826,y:379,life:PERIOD/37,phase:1.2,height:32};for(let t=0;t<PERIOD;t+=.5){const e=emberPosition(t,ember);assert.ok(e.x<=ember.x+1e-7&&e.y<=ember.y+1e-7)}
const g=gridMesh(24,20);assert.equal(g.indices.length,2880);assert.ok(Math.max(...g.indices)<g.vertices.length/2);
const ring=annulus(.4,1,.12,-.12);let min=Infinity,max=-Infinity;for(let i=2;i<ring.length;i+=6){min=Math.min(min,ring[i]);max=Math.max(max,ring[i])}assert.ok(max-min>.23,'not a flat plane');const meshes=instrumentMeshes();assert.equal(meshes.length,14);assert.ok(meshes.every(s=>s.mesh.every(Number.isFinite)));assert.ok(meshes.some(s=>s.moves));
// The fixed neck attachment remains invariant, and the shared driver is
// periodic and negative for both pieces. Fine flutter is bounded at the tip.
assert.equal(fabricObjects(meta.items).filter(o=>o.kind==='ribbon').length,2);
assert.ok(!fabricObjects(meta.items).some(o=>o.kind==='scarf'));
assert.deepEqual(COSTUME_PATCHES.map(p=>p.at),[[359,547],[507,523]]);
for(let t=0;t<PERIOD;t+=.25){
 const {wind,fold}=costumeDrive(t,255,357,.7);assert.ok(wind<0&&Math.abs(fold)<=1.26+1e-10);
 for(const item of RIBBONS){assert.deepEqual(ribbonPoint(item,t,0),item.root);const [x,y]=ribbonPoint(item,t,1);assert.ok(x<item.root[0]&&y>item.root[1]);}
 for(let i=0;i<BRAZIERS.length;i++){const a=flameParameters(t,i);assert.ok(a.wind<0);assert.ok(Math.abs(a.rect[1]+a.rect[3]-BRAZIERS[i].y)<1e-9);assert.ok(a.rect[3]>0)}
}
for(let i=0;i<BRAZIERS.length;i++)assert.deepEqual(flameParameters(0,i),flameParameters(PERIOD,i));
// Check distinct calm and gust poses of the actual free end.
for(const item of RIBBONS){
 const poses=Array.from({length:720},(_,i)=>ribbonPoint(item,i*.25,1).map((v,j)=>v-item.root[j]));
 assert.ok(poses.some(([x,y])=>y>2*Math.abs(x)),'gravity-first rest');
 assert.ok(poses.some(([x,y])=>Math.abs(x)>y),'gust lifts the free end');
 assert.deepEqual(ribbonPoint(item,0,1),ribbonPoint(item,PERIOD,1));
}
assert.ok(Math.abs(instrumentTurn(PERIOD)-instrumentTurn(0))<1e-10);
console.log(`Natural scene PASS: ${objects.length} mesh objects, ${anchorChecks} anchor checks, ${g.indices.length/3*objects.length} fabric triangles, ${meshes.reduce((n,s)=>n+s.mesh.length/18,0)} instrument triangles; asset integrity, wind, phase, cloud direction, fire and geometry`);
