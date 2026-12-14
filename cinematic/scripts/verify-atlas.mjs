import {renderReferenceLinks} from '../public/atlas/reference-links.mjs';
import {guideLayout} from '../public/natural/guide.mjs';
import {focusWeights} from '../public/atlas/instrument.mjs';
import {plaqueScale} from '../public/atlas/instrument-art.mjs';
import assert from 'node:assert/strict';
import {readPublic} from './public-files.mjs';
import {products,joinCatalogue,productById,productVersionLabel} from '../public/atlas/catalogue.mjs';
import {hammer,skyPoint,localFigure,nearestTurn,indexAtTurn,hitTest,panoramaPoint,overviewPoint,instrumentFraming,skyFraming} from '../public/atlas/geometry.mjs';
const d=JSON.parse(readPublic('data/celestial-j2000.json'));const p=joinCatalogue(d);assert.equal(p.length,8);assert.equal(new Set(p.map(x=>x.id)).size,8);assert.deepEqual(hammer(150,0),[0,0]);assert.equal(skyPoint(150,0,800,500)[0],400);
for(const item of p){const f=localFigure(item.group,item.figures,330,275);assert.equal(f.lines.flat().length,item.figures.flatMap(x=>x.lines).flat().length);for(const [x,y] of f.lines.flat()){assert.ok(Math.abs(x)<=165.000001&&Math.abs(y)<=137.500001);assert.ok(Number.isFinite(x+y))}}
for(let i=0;i<p.length;i++)for(const current of [-10,-3,0,5,20]){const t=nearestTurn(current,i,p.length);assert.equal(indexAtTurn(t,p.length),i);assert.ok(Math.abs(t-current)<=Math.PI+1e-9)}
for(const [w,h] of [[800,500],[390,450],[1200,800]])for(const s of d.stars){const [x,y]=skyPoint(s[0],s[1],w,h);assert.ok(x>=0&&x<=w&&y>=0&&y<=h)}
assert.equal(hitTest([5,1],[{id:'test',points:[[0,0]],segments:[[[0,0],[10,0]]]}]),'test');assert.equal(hitTest([50,50],[{id:'test',points:[[0,0]],segments:[]}]),null);
assert.ok(products.flatMap(x=>x.links).every(l=>l.url.startsWith('https://')));console.log('Atlas catalogue, local projection, full-sky bounds, rotation snapping and hit testing PASS');

for(const [w,h] of [[1440,900],[1920,1080],[390,844],[320,568],[820,1180],[1180,820],[844,390]]){
 const {cx,cy}=skyFraming(w,h);const dial=instrumentFraming(w,h);assert.ok(dial.r>Math.min(w,h)*.35);assert.ok(dial.cx>=0&&dial.cx<=w&&dial.cy>=0&&dial.cy<=h);
 for(const item of p){const [ra,dec]=item.group.anchor,q=panoramaPoint(ra,dec,w,h,ra,dec);assert.ok(Math.hypot(q[0]-cx,q[1]-cy)<1e-7);assert.equal(panoramaPoint(ra+180,-dec,w,h,ra,dec),null)}
 for(const star of d.stars){const q=panoramaPoint(star[0],star[1],w,h,150,0);assert.ok(q===null||q.every(Number.isFinite));assert.ok(overviewPoint(star[0],star[1],w,h,150).every(Number.isFinite))}
 assert.ok(panoramaPoint(140,0,w,h,150)[0]>cx);assert.ok(panoramaPoint(150,10,w,h,150)[1]<cy);
}
console.log('Immersive panorama, framing and Hammer overview PASS');

// The dial illumination follows actual angular position, including the wrap
// seam. A snapped target is the sole lit sector; transfers are continuous.
const tau=2*Math.PI;
for(let i=0;i<p.length;i++){const w=focusWeights(-i*tau/p.length,p.length);assert.equal(w[i],1);assert.equal(w.filter(x=>x>0).length,1)}
let previous=null;
for(let j=-1400;j<=1400;j++){
 const a=j*tau/1400,w=focusWeights(a,p.length),repeat=focusWeights(a+tau,p.length);
 assert.ok(w.every(x=>x>=0&&x<=1));assert.ok(Math.abs(w.reduce((sum,x)=>sum+x,0)-1)<1e-10);
 assert.ok(w.filter(x=>x>1e-9).length<=2);assert.ok(w.every((x,i)=>Math.abs(x-repeat[i])<1e-10));
 if(previous)assert.ok(w.every((x,i)=>Math.abs(x-previous[i])<.025));previous=w;
}
console.log('Instrument illumination: all eight targets, smooth handoff and wrap seam PASS');

// All eight products carry a verified version or explicit unreleased state.
for(const product of products){assert.ok(typeof product.versionStatus==='string'&&product.versionStatus.length>0);assert.ok(product.version===null||/^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(product.version));assert.equal(productVersionLabel(productById(product.id)),product.version??'Unreleased');assert.equal(joinCatalogue(d).find(x=>x.id===product.id).version,product.version)}
assert.equal(productVersionLabel(productById('octans')),'Unreleased');assert.equal(productById('octans').version,null);
assert.equal(productVersionLabel(productById('horologium')),'v0.0.0');
console.log('Atlas version metadata and unreleased fallback PASS');

// Public portfolio contract: runtime and reference chart must agree.
assert.deepEqual(products.map(x=>x.id),['agent-assembly','fornax','circinus','libra','eltanin','ophiuchus','octans','horologium']);
assert.deepEqual(d.groups.map(g=>g.name).sort(),products.map(p=>p.celestialName??p.name).sort());
assert.deepEqual(d.figures.map(f=>f.id).sort(), [...new Set([...d.groups.flatMap(g=>g.ids), 'Dra'])].sort());
const chart=readPublic('art/celestial-chart.svg','utf8');
const chartLabels = Array.from(chart.matchAll(/<text\b[^>]*>([^<]+)<\/text>/g), match => match[1]);
assert.deepEqual(chartLabels.sort(), [...products.map(item => item.name), 'EQUATORIAL ATLAS · J2000 · FULL CELESTIAL SPHERE'].sort());
for(const item of p){assert.ok(chart.includes('>'+item.name+'</text>'));assert.ok(item.links.some(l=>l.label==='Product website'));assert.ok(item.links.some(l=>l.label==='Documentation'));assert.ok(item.availability.length>0)}
assert.equal(productById('libra').name,'Libra Governor');
for(const count of [7,8]){const k=plaqueScale(count);for(const [x,y] of [[310,82],[412,157],[634,270],[716,170]])assert.ok(Math.atan2(y*k,x)<Math.PI/count-.02)}
console.log('Public portfolio, links, reference chart, and plaque clearance PASS');

// The painted homepage guide used to carry a separate fixed product list.
// Verify both layout families against the actual public catalogue.
for(const crop of [{x:0,w:1000},{x:350,w:230},{x:300,w:320},{x:460,w:290}]){
 const guides=guideLayout(d,crop);assert.equal(guides.length,8);assert.deepEqual(guides.map(g=>g.name).sort(),d.groups.map(g=>g.name).sort());
 for(const g of guides){assert.ok(g.lines.flat().length>0);assert.ok(g.lines.flat().every(q=>q.every(Number.isFinite)));assert.ok(g.label.every(Number.isFinite));assert.ok(g.scale>0)}
}
console.log('Homepage guide public identity and projection PASS');


// Narrative layer contract: every profile has a concise purpose, audience,
// value and explicit reality. Avoid a blank or duplicated tagline.
for(const item of products){
 for(const field of ['tagline','why','who','problem','availability'])assert.ok(typeof item[field]==='string'&&item[field].trim().length>0,item.id+' '+field);
 assert.ok(item.tagline.length<=100,item.id+' tagline');
 assert.ok(item.why.length<=180,item.id+' purpose');
 assert.ok(item.problem.length<=220,item.id+' value');
 assert.notEqual(item.tagline,item.why);
}
assert.equal(new Set(products.map(x=>x.tagline)).size,products.length);
assert.match(productById('agent-assembly').problem,/routed agent actions/);
assert.match(productById('agent-assembly').availability,/Only actions routed/);
assert.match(productById('circinus').availability,/not production security software/);
console.log('Purpose-led profile fields and material scope qualifiers PASS');

// Reference icons preserve real links and accessible labels for every product.
function refNode(tag,ns=null){
 return {tag,ns,attrs:{},children:[],hidden:false,ownerDocument:refDocument,
 setAttribute(k,v){this.attrs[k]=v},replaceChildren(){this.children=[]},
 append(...children){this.children.push(...children)}};
}
const refDocument={createElement:tag=>refNode(tag),createElementNS:(ns,tag)=>refNode(tag,ns)};
const refContainer=refNode('div');
for(const item of products){
 renderReferenceLinks(refContainer,item.links);
 assert.equal(refContainer.hidden,false);assert.equal(refContainer.children.length,item.links.length);
 for(const [i,a] of refContainer.children.entries()){
  const link=item.links[i];assert.equal(a.tag,'a');assert.equal(a.href,link.url);
  assert.equal(a.target,'_blank');assert.equal(a.rel,'noopener noreferrer');
  assert.equal(a.attrs['aria-label'],link.label+' (opens in a new tab)');
  assert.equal(a.children[0].ns,'http://www.w3.org/2000/svg');assert.equal(a.children[0].attrs['aria-hidden'],'true');
  assert.ok(a.children[0].children.length>0);assert.equal(a.children[1].textContent,link.label);
 }
}
renderReferenceLinks(refContainer,[]);assert.equal(refContainer.hidden,true);assert.equal(refContainer.children.length,0);
renderReferenceLinks(refContainer,[{label:'Other source',url:'https://example.invalid/'}]);assert.equal(refContainer.hidden,false);assert.equal(refContainer.children[0].attrs['aria-label'],'Other source (opens in a new tab)');
console.log('Reference icon destinations, accessible names, SVG fallback and replacement PASS');
