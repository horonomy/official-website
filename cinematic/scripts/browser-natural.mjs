// Run this on the actual development host against a running isolated preview.
// A passing comparison is not artistic acceptance. Require the new backend
// explicitly: a static poster or legacy fallback must never be called GPU PASS.
import {launchBrowser, openPreview} from './browser-session.mjs';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const origin=process.env.PREVIEW_URL||'http://127.0.0.1:4173/';
const output=process.env.EVIDENCE_DIR||await mkdtemp(join(tmpdir(), 'horonom-natural-browser-'));
await mkdir(output,{recursive:true});console.log('Browser evidence directory',output);
const b=await launchBrowser();
try{
 for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]){
  for(const backend of ['natural-webgl2','legacy-canvas']){
   const url=new URL(origin);url.searchParams.set('debug','1');if(backend==='legacy-canvas')url.searchParams.set('renderer','canvas');
   const context=await b.newContext({viewport:{width,height},reducedMotion:'reduce',recordVideo:{dir:output,size:{width,height}}});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{
    await openPreview(page,url.href);await page.waitForFunction(x=>document.documentElement.dataset.renderer===x,backend,{timeout:15000});
    await page.waitForFunction(()=>document.documentElement.dataset.catalogue==='ready');assert.equal(await page.locator('#play').getAttribute('aria-pressed'),'true');
    const slider=page.getByRole('slider',{name:'Scene time in seconds'});
    for(const t of [0,6,12,24,94,116,140,180]){await slider.evaluate((el,t)=>{el.value=String(t);el.dispatchEvent(new Event('input',{bubbles:true}))},t);await page.screenshot({path:`${output}/${name}-${backend}-${t}.png`})}
    await slider.evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}))});
    await page.locator('#play').click();await page.waitForTimeout(1000);const before=await page.locator('#film').evaluate(c=>c.toDataURL());await page.waitForTimeout(10000);const after=await page.locator('#film').evaluate(c=>c.toDataURL());assert.notEqual(before,after);await page.locator('#play').click();
    await page.locator('#guide').click();assert.equal(await page.locator('#guide').getAttribute('aria-pressed'),'false');await page.locator('#open-atlas').click();await page.waitForFunction(()=>document.documentElement.dataset.catalogue==='ready'&&document.querySelectorAll('#project-list button').length===8);await page.getByRole('button',{name:'Eltanin',exact:true}).click();assert.match(await page.locator('#product-astronomy').innerText(),/Gamma Draconis/);await page.goBack();await page.waitForFunction(x=>document.documentElement.dataset.renderer===x,backend);assert.deepEqual(errors,[]);
    console.log(name,backend,'render / playback / guide / full catalogue PASS',await page.locator('html').getAttribute('data-scene-stats'));
   }finally{await context.close()}
  }
 }
}finally{await b.close()}
