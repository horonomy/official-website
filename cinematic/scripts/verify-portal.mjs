import assert from 'node:assert/strict';
import {portalPosition,PORTALS} from '../public/portal-geometry.mjs';
import {cropFor,filmAt} from '../public/timeline.mjs';
import {DEPARTURE_MS,ARRIVAL_MS,READY_LIMIT_MS} from '../public/portal-cinema.mjs';
let checked=0;
for(const [w,h] of [[1440,900],[1920,1080],[390,844],[320,568],[1024,768],[820,1180],[1180,820]])for(const k of Object.keys(PORTALS)){
 const p=portalPosition(w,h,k),c=cropFor(1000,563,w,h,filmAt(0));
 assert.ok(p.visible,k+' hotspot outside '+w+'×'+h);assert.ok(p.rx>=22&&p.ry>=22);
 assert.ok(Number.isFinite(p.x+p.y+p.rx+p.ry));assert.equal(p.x,(p.source.x-c.x)*c.scale);assert.equal(p.y,(p.source.y-c.y)*c.scale);checked++;
}
for(const [w,h] of [[390,844],[820,1180]]){const {source}=portalPosition(w,h,'firmament');assert.ok(source.x<PORTALS.firmament.x&&source.y>PORTALS.firmament.y)}
assert.deepEqual(portalPosition(1440,900,'firmament').source,PORTALS.firmament);
assert.ok(DEPARTURE_MS>=400&&DEPARTURE_MS<=800);assert.ok(ARRIVAL_MS>=400&&ARRIVAL_MS<=900);assert.ok(DEPARTURE_MS+ARRIVAL_MS<=1600);assert.ok(READY_LIMIT_MS<=2000);
console.log('Portal hotspot geometry across seven viewports and bounded compositor timing PASS: '+checked+' samples');
