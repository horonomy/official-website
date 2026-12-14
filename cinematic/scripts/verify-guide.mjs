import assert from 'node:assert/strict';
import {readPublic} from './public-files.mjs';
import {guideLayout} from '../public/natural/guide.mjs';
const data=JSON.parse(readPublic('data/celestial-j2000.json'));
for(const [x,w] of [[0,1000],[108,784],[225,260],[210,390],[252,165]]){
 const groups=guideLayout(data,{x,w});
 assert.equal(groups.length,data.groups.length);
 for(const g of groups){
  const source=data.figures.filter(f=>g.ids.includes(f.id)).flatMap(f=>f.lines);
  assert.equal(g.lines.length,source.length);
  assert.deepEqual(g.lines.map(l=>l.length),source.map(l=>l.length));
  assert.ok(g.lines.flat().every(p=>p.every(Number.isFinite)));
  assert.ok(g.scale>0);
 }
}
assert.deepEqual(guideLayout(data,{x:0,w:1000}).find(g=>g.name==='Eltanin').ids,['Dra']);
console.log(`Guide PASS: ${data.groups.length} identities, complete source line topology, finite projections at five crops`);
