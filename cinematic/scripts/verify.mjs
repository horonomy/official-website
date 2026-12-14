import './verify-portal.mjs';
import './verify-display-mode.mjs';
import './verify-natural.mjs';
import assert from 'node:assert/strict';
import {readPublic} from './public-files.mjs';
import { spawn } from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import { DURATION,wrap,filmAt,cropFor,projectDirection } from '../public/timeline.mjs';
import { bendAt,windAt,cloudAt,galaxyAt,flameFrame,emberAt,starIntensity,lanternIntensity,mistAt,astrolabeAngle } from '../public/legacy-renderer.mjs';
import { createHash } from 'node:crypto';
assert.equal(DURATION,180);assert.equal(wrap(DURATION),0);assert.deepEqual(filmAt(0),filmAt(DURATION));
for(const [w,h] of [[1440,900],[390,844],[320,568],[1920,1080]])for(let t=0;t<=DURATION;t+=.5){const c=cropFor(1672,941,w,h,filmAt(t));assert.ok(c.x>=0&&c.y>=0&&c.x+c.w<=1672+.001&&c.y+c.h<=941+.001)}
const motion=JSON.parse(readPublic('art/night-motion.json'));assert.deepEqual(motion.source,[1672,941]);assert.equal(motion.items.length,48);
const sprites=motion.items.filter(x=>['grass','flower','vine','scarf','cape','banner','flame'].includes(x.kind));assert.equal(sprites.length,20);assert.equal(motion.items.filter(x=>x.kind==='backing').length,20);
assert.equal(motion.items.filter(x=>x.kind==='cloud').length,3);
assert.deepEqual(motion.items.find(x=>x.kind==='fire-frames').frame,[64,84,48,8]);
for(const s of sprites){const [x,y]=s.root;assert.ok(bendAt(s.kind,6,x,y,s.root,s.seed).every(v=>v===0));const tip=['scarf','cape'].includes(s.kind)?[x-45,y]:[x, ['vine','banner'].includes(s.kind)?y+40:y-40];
 assert.deepEqual(bendAt(s.kind,0,...tip,s.root,s.seed),bendAt(s.kind,DURATION,...tip,s.root,s.seed));assert.notDeepEqual(bendAt(s.kind,0,...tip,s.root,s.seed),bendAt(s.kind,6.2,...tip,s.root,s.seed));
 for(let t=0;t<DURATION;t+=.5)assert.ok(bendAt(s.kind,t,...tip,s.root,s.seed)[0]<0,`${s.name}: prevailing wind points left`);
}
assert.equal(windAt(0,200,100),windAt(DURATION,200,100));assert.notEqual(windAt(5,200,100),windAt(5,900,100));
for(let t=0;t<DURATION;t+=.5)for(const x of [0,200,500,900,1000])for(const y of [0,180,450])assert.ok(windAt(t,x,y)<0);
// A positive phase travels to lower x. The main moon cloud has one slow passage.
for(const i of [0,1,2,3]){assert.deepEqual(cloudAt(0,i),cloudAt(DURATION,i));for(let t=0;t<DURATION-1;t++){const a=cloudAt(t,i),b=cloudAt(t+1,i);if(a.opacity>.03&&b.opacity>.03)assert.ok(b.x<a.x&&a.x-b.x<3.1,`cloud ${i}: speed/direction`);}}
assert.ok(Math.abs(cloudAt(94).x-250)<3);
assert.equal(motion.items.filter(x=>x.kind==='flower').length,6);
assert.equal(motion.items.filter(x=>x.kind==='flame').length,2);assert.ok(!motion.items.some(x=>x.name==='flame-0'));
for(const kind of ['lantern','rete','mist'])assert.equal(motion.items.filter(x=>x.kind===kind).length,1);
const star={cycles:73,phase:.4},pulses=Array.from({length:360},(_,i)=>starIntensity(i*.5,star));assert.ok(Math.max(...pulses)-Math.min(...pulses)>.65);assert.equal(starIntensity(0,star),starIntensity(DURATION,star));
const lamp=Array.from({length:360},(_,i)=>lanternIntensity(i*.5));assert.ok(Math.max(...lamp)-Math.min(...lamp)>.45);assert.equal(lanternIntensity(0),lanternIntensity(DURATION));
for(let i=0;i<4;i++){assert.deepEqual(mistAt(0,i),mistAt(DURATION,i));for(let t=0;t<DURATION-1;t++){const a=mistAt(t,i),b=mistAt(t+1,i);if(a.opacity>.025&&b.opacity>.025)assert.ok(b.x<a.x)}}
assert.equal(astrolabeAngle(0),astrolabeAngle(DURATION));assert.notEqual(astrolabeAngle(0),astrolabeAngle(12));assert.ok(cloudAt(94).opacity>.9);assert.equal(cloudAt(0).opacity,0);
for(let t=0;t<DURATION;t+=.25){assert.ok(Math.abs(galaxyAt(t,0).weight+galaxyAt(t,1).weight-1)<1e-10);for(const i of [0,1,2]){const f=flameFrame(t,i);assert.ok(f.index>=0&&f.index<48&&f.next>=0&&f.next<48&&f.mix>=0&&f.mix<1)}}
assert.deepEqual(galaxyAt(0,0),galaxyAt(DURATION,0));for(const i of [0,1,2])assert.deepEqual(flameFrame(0,i),flameFrame(DURATION,i));
const ember={x:826,y:376,a:10,h:35,offset:.15,cycles:33};
for(let t=0;t<DURATION;t+=.25){const e=emberAt(t,ember);assert.ok(e.x<=ember.x+1e-6&&e.y<=ember.y-4+1e-6)}
assert.deepEqual(emberAt(0,ember),emberAt(DURATION,ember));
const atlasArt=readPublic('art/night-motion.webp');assert.equal(atlasArt.subarray(8,12).toString(),'WEBP');assert.ok(atlasArt.length>50000);
const master=readPublic('art/night.webp');assert.equal(createHash('sha256').update(master).digest('hex'),'f54c95834459fbef50a2af976f975818162dcaaa5de25a635e02b9f718081250');
const night=readPublic('art/night-deep.webp');assert.equal(night.subarray(8,12).toString(),'WEBP');assert.notDeepEqual(master,night);
assert.deepEqual(projectDirection(180,0,{ra:180,dec:0,fov:90},1000,600),[500,300,1]);assert.ok(projectDirection(195,0,{ra:180,dec:0,fov:90},1000,600)[0]<500);
console.log('Motion subset PASS: locked camera, immutable master, anchor/leftward wind, cloud and valley paths, star/glass intensity, fire frames, ember advection, rete angle, loop, crop and material inventory');
if(process.argv.includes('--motion-only'))process.exit(0);
await import('./verify-atlas.mjs');
await import('./verify-guide.mjs');
const data=JSON.parse(readPublic('data/celestial-j2000.json'));assert.equal(data.stars.length,2557);assert.equal(data.groups.length,8);assert.deepEqual(data.groups.find(g=>g.name==='Eltanin').anchor,[-90.8485,51.4889]);assert.deepEqual(data.groups[0].ids,['Car','Pup','Vel']);
assert.deepEqual(projectDirection(180,0,{ra:180,dec:0,fov:90},1000,600),[500,300,1]);assert.ok(projectDirection(195,0,{ra:180,dec:0,fov:90},1000,600)[0]<500);
const art=readPublic('art/night.webp');assert.equal(art.subarray(0,4).toString(),'RIFF');assert.equal(art.subarray(8,12).toString(),'WEBP');assert.ok(art.length>500000);
// Serve the actual static files on an OS-assigned port. The check is safe to
// run beside other worktrees and cannot accidentally validate another site.
const directory = fileURLToPath(new URL('../public/', import.meta.url));
const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', directory], {
  stdio: ['ignore', 'pipe', 'ignore'],
});
const output = createInterface({input: server.stdout});
try {
  const [line] = await Promise.race([
    once(output, 'line', {signal: AbortSignal.timeout(10000)}),
    once(server, 'exit').then(([code]) => { throw new Error('Preview server exited with code ' + code); }),
  ]);
  const match = /port (\d+)/.exec(line);
  assert.ok(match, 'Static file server must report its port');
  const base = 'http://127.0.0.1:' + match[1] + '/';
  const response = await fetch(base);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /The Quiet Night/);
  for (const path of ['style.css','app.mjs','timeline.mjs','renderer.mjs','atlas.mjs','portals.mjs','portal-geometry.mjs','portal-cinema.mjs','portal-motion.css','portal-arrival.js','atlas/index.html','atlas/atlas.css','atlas/atlas-page.mjs','atlas/catalogue.mjs','atlas/reference-links.mjs','atlas/geometry.mjs','atlas/instrument.mjs','atlas/instrument-art.mjs','atlas/firmament.mjs','art/night.webp','art/night-deep.webp','art/night-motion.webp','art/night-motion.json','legacy-renderer.mjs','natural/gpu.mjs','natural/motion.mjs','natural/atmosphere.mjs','natural/fabric.mjs','natural/instrument.mjs','natural/effects.mjs','natural/fire.mjs','natural/scene.mjs','art/natural/plate.webp','art/natural/materials.webp','art/natural/coverage.webp','art/natural/stars.webp','art/natural/scene.json','art/keeper.webp','art/celestial-chart.svg','data/celestial-j2000.json']) {
    const asset = await fetch(base + path);
    assert.equal(asset.status, 200, path);
    assert.ok((await asset.arrayBuffer()).byteLength > 0, path);
  }
  console.log('Timeline, separate silhouettes, wind, clouds, emission, crop, catalogue and asset transport PASS');
} finally {
  output.close();
  server.kill();
}
