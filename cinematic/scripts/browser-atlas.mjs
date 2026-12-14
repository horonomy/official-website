// Run on an authorized local browser host; captures actual normal-speed journeys.
import assert from 'node:assert/strict';
import {engine, launchBrowser, openPreview} from './browser-session.mjs';
import {mkdir, mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const root=new URL(process.env.PREVIEW_URL||'http://127.0.0.1:4173/'),out=process.env.EVIDENCE_DIR||await mkdtemp(join(tmpdir(), 'horonom-atlas-browser-'));
async function assertFullBleed(p,selector){const b=await p.locator(selector).boundingBox(),v=p.viewportSize();assert.ok(b&&Math.abs(b.x)<2&&Math.abs(b.y)<2&&Math.abs(b.width-v.width)<3&&Math.abs(b.height-v.height)<3,'Canvas must fill the viewport');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)}
async function assertRefs(p,touch,expected){
 const group=p.getByRole('group',{name:'Product references'});
 const details=p.locator('#profile-more');if(!await details.evaluate(e=>e.open))await details.locator('summary').click();
 const links=group.getByRole('link');assert.equal(await links.count(),expected.length);
 for(const [i,[label,url]] of expected.entries()){
  const a=links.nth(i);assert.equal(await a.getAttribute('aria-label'),label+' (opens in a new tab)');assert.equal(await a.getAttribute('href'),url);assert.equal(await a.getAttribute('target'),'_blank');assert.equal(await a.locator('svg').count(),1);
  const box=await a.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44);
 }
 const first=links.first();
 await first.scrollIntoViewIfNeeded();
 if(touch){
  const destination=new URL(expected[0][1]).href;
  const match=url=>url.href===destination;
  const intercept=route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Reference destination</title>'});
  await p.context().route(match,intercept);
  try{
   const [tab]=await Promise.all([p.waitForEvent('popup'),first.tap()]);
   try{
    await tab.waitForURL(match,{waitUntil:'commit'});
    assert.equal(await tab.evaluate(()=>window.opener===null),true);
   }finally{await tab.close()}
  }finally{await p.context().unroute(match,intercept)}
 }else{
  await first.hover();
  assert.equal(await first.locator('.ref-tooltip').evaluate(e=>getComputedStyle(e).visibility),'visible');
 }
 await links.first().focus();await p.keyboard.press(engine==='webkit'&&process.platform==='darwin'?'Alt+Tab':'Tab');
 assert.equal(await links.nth(1).evaluate(e=>e===document.activeElement),true);
 await p.mouse.move(5,5);assert.equal(await links.nth(1).locator('.ref-tooltip').evaluate(e=>getComputedStyle(e).visibility),'visible');
 await links.nth(1).blur();
}
await mkdir(out,{recursive:true});console.log('Browser evidence directory',out);const b=await launchBrowser();
try{for(const [label,width,height] of [['desktop',1440,900],['mobile',390,844]]){const touch=label==='mobile';const activate=locator=>touch?locator.tap():locator.click();const c=await b.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'no-preference',recordVideo:{dir:out,size:{width,height}}});const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(new URL(r.url()).origin===root.origin&&r.status()>=400)errors.push(r.status()+' '+r.url())});try{
 await openPreview(p,root.href);await p.waitForFunction(()=>document.documentElement.dataset.renderer==='natural-webgl2');await p.waitForFunction(()=>document.documentElement.dataset.catalogue==='ready');
 await p.screenshot({path:out+'/'+label+'-home.png'});
 await p.locator('#open-about').click();assert.ok(await p.locator('#about').isVisible());assert.equal(await p.locator('#about-philosophy').innerText(),'Autonomy needs structure.');assert.ok(await p.locator('#about-lore').isVisible());assert.ok(await p.locator('#about-manifesto').isVisible());await p.locator('#about .close').click();assert.equal(await p.locator('#about').isVisible(),false);
 const dial=p.locator('[data-portal=instrument]');assert.ok(await dial.isVisible());await activate(dial);await p.waitForFunction(()=>document.documentElement.dataset.portalDeparture==='instrument');await p.waitForURL(/\/atlas\/.*view=instrument/);await p.waitForFunction(()=>document.documentElement.dataset.catalogue==='ready'&&document.documentElement.dataset.atlasRenderer==='atlas-crafted-canvas');await p.waitForFunction(()=>!document.documentElement.dataset.portalArrival);await assertFullBleed(p,'#dial');await p.screenshot({path:out+'/'+label+'-instrument.png'});
 await assertRefs(p,touch,[['Product website','https://agent-assembly.com/'],['Documentation','https://docs.agent-assembly.com/'],['GitHub','https://github.com/ai-agent-assembly/agent-assembly']]);await p.locator('#product-links').screenshot({path:out+'/'+label+'-reference-icons.png'});
 await p.waitForFunction(()=>{const d=document.querySelector('#dial').dataset;return d.focusProduct==='agent-assembly'&&d.focusSettled==='true'});await p.locator('#next').click();await p.waitForFunction(()=>document.querySelector('#product-name').textContent==='Fornax');assert.equal(await p.locator('#product-version').innerText(),'v0.0.8');await p.waitForFunction(()=>{const d=document.querySelector('#dial').dataset;return d.focusProduct==='fornax'&&d.focusSettled==='true'});await p.screenshot({path:out+'/'+label+'-instrument-selected-fornax.png'});await p.locator('#view-firmament').click();await p.waitForFunction(()=>document.documentElement.dataset.atlasRenderer==='canvas-catalogue');await assertFullBleed(p,'#sky');assert.equal(await p.locator('#product-name').innerText(),'Fornax');assert.equal(await p.locator('#product-version').innerText(),'v0.0.8');await p.screenshot({path:out+'/'+label+'-firmament.png'});await assertRefs(p,touch,[['Product website','https://fornax.horonom.com'],['Documentation','https://docs.fornax.horonom.com']]);
 await p.locator('#sky-reset').click();await p.waitForFunction(()=>document.documentElement.dataset.skyProjection==='hammer');await p.locator('#sky-reset').click();await p.waitForFunction(()=>document.documentElement.dataset.skyProjection==='stereographic');await p.getByRole('button',{name:'Eltanin',exact:true}).click();assert.match(await p.locator('#product-astronomy').innerText(),/Gamma Draconis/);assert.equal(await p.locator('#project-list button').count(),8);assert.equal(await p.locator('#product-version').innerText(),'v0.2.0-preview');await p.getByRole('button',{name:'Octans',exact:true}).click();assert.equal(await p.locator('#product-version').innerText(),'Unreleased');await p.getByRole('button',{name:'Horologium',exact:true}).click();assert.equal(await p.locator('#product-version').innerText(),'v0.0.0');await p.locator('#view-instrument').click();await p.waitForFunction(()=>document.querySelector('#dial').dataset.focusProduct==='horologium'&&document.querySelector('#dial').dataset.focusSettled==='true');await assertFullBleed(p,'#dial');await p.screenshot({path:out+'/'+label+'-instrument-horologium.png'});await activate(p.locator('.back'));await p.waitForURL(root.href);await p.waitForFunction(()=>document.documentElement.dataset.renderer==='natural-webgl2'&&!document.documentElement.dataset.portalArrival);
 const sky=p.locator('[data-portal=firmament]');assert.ok(await sky.isVisible(),'Painted galaxy must be directly interactive');await sky.hover();await p.waitForTimeout(400);assert.equal(new URL(p.url()).pathname,root.pathname);await activate(sky);await p.waitForFunction(()=>document.documentElement.dataset.portalDeparture==='firmament');await p.waitForURL(/\/atlas\/.*view=firmament/);await p.waitForFunction(()=>document.documentElement.dataset.catalogue==='ready'&&document.documentElement.dataset.atlasRenderer==='canvas-catalogue');await p.waitForFunction(()=>!document.documentElement.dataset.portalArrival);
 await activate(p.locator('.back'));await p.waitForURL(root.href);await p.waitForFunction(()=>document.documentElement.dataset.renderer==='natural-webgl2'&&!document.documentElement.dataset.portalArrival);
 assert.deepEqual(errors,[]);console.log(label,'instrument, shared selection, sky, both returns PASS');
 }finally{await c.close()}}
 const c=await b.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});try{const p=await c.newPage();await openPreview(p,root.href);await p.waitForFunction(()=>document.documentElement.dataset.renderer==='natural-webgl2');await p.locator('[data-portal=instrument]').click();await p.waitForURL(/\/atlas\/.*view=instrument/);assert.equal(await p.locator('.portal-active,.portal-lens').count(),0);console.log('Reduced-motion direct route PASS')}finally{await c.close()}
}finally{await b.close()}
