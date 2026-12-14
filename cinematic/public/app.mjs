import {DURATION,wrap} from './timeline.mjs';
import {createCinema} from './renderer.mjs';
import {mountAtlas} from './atlas.mjs';
import {displayMode} from './display-mode.mjs';
import {mountPortals,atlasURL} from './portals.mjs';
import {mountArrival} from './portal-cinema.mjs';
const $=s=>document.querySelector(s),film=$('#film'),poster=$('#poster'),main=$('#experience'),play=$('#play'),guideButton=$('#guide'),atlas=$('#atlas'),about=$('#about'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const finishArrival=mountArrival(reduced);
const presentation=displayMode(location.search),debug=presentation.diagnostics;
document.documentElement.dataset.displayMode=presentation.mode;
if(presentation.betaMarker){const marker=document.createElement('span');marker.className='beta-preview';marker.textContent='BETA PREVIEW';$('.scene-label').append(marker)}
let portal=null;
let debugUI=null,lastRenderMs=0,drawCount=0,windowStart=0,displayFps=0;
let cinema=null,clock=0,playing=!reduced.matches,guide=true,request=0,last=null,lastDraw=-Infinity,atlasView=null,cataloguePromise=null,activeDialog=null,returnFocus=null;
function label(){if(debugUI){debugUI.time.value=String(clock);debugUI.out.textContent=`${document.documentElement.dataset.renderer||'loading'} · ${clock.toFixed(1)}s · ${displayFps.toFixed(0)} fps · ${lastRenderMs.toFixed(1)} ms submit`;debugUI.time.disabled=!cinema;}play.textContent=playing?'Ⅱ':'▷';play.setAttribute('aria-label',playing?'Pause scene':'Play scene');play.setAttribute('aria-pressed',String(!playing));guideButton.setAttribute('aria-pressed',String(guide))}
function render(){if(cinema){try{const started=performance.now();const shot=portal?.advance(started);cinema.render(wrap(clock+(playing?(shot?.elapsed||0):0)),shot);lastRenderMs=performance.now()-started;drawCount++;if(started-windowStart>=1000){displayFps=drawCount*1000/Math.max(1,started-windowStart);windowStart=started;drawCount=0}}catch(error){console.error(error);cinema.dispose?.();cinema=null;playing=false;film.hidden=true;poster.hidden=false;document.documentElement.dataset.renderer='static-error';document.documentElement.dataset.flow='unavailable';document.documentElement.classList.add('static');$('#fallback').textContent=debug?'GPU scene failed. Static artwork is shown. Open ?renderer=canvas&debug=1 for comparison.':'The living scene is unavailable. Still artwork is shown.';$('#fallback').hidden=false;}}label()}
function resize(){if(!cinema)return;const box=main.getBoundingClientRect();cinema.resize(box.width,box.height,devicePixelRatio||1);render()}
function tick(now){request=0;if(!playing||!cinema||activeDialog||document.hidden||portal?.isFlying())return;if(last!==null)clock=wrap(clock+(now-last)/1000);last=now;if(now-lastDraw>=15){render();lastDraw=now}if(cinema&&playing)request=requestAnimationFrame(tick)}
function schedule(){if(request)cancelAnimationFrame(request);request=0;last=null;lastDraw=-Infinity;render();if(playing&&cinema&&!activeDialog&&!document.hidden&&!portal?.isFlying())request=requestAnimationFrame(tick)}
play.addEventListener('click',()=>{playing=!playing;schedule()});guideButton.addEventListener('click',()=>{guide=!guide;cinema?.setGuide(guide);render()});reduced.addEventListener('change',e=>{if(e.matches)playing=false;schedule()});document.addEventListener('visibilitychange',schedule);new ResizeObserver(resize).observe(main);
function catalogue(){if(!cataloguePromise)cataloguePromise=(async()=>{const r=await fetch(new URL('./data/celestial-j2000.json',import.meta.url));if(!r.ok)throw Error('Catalogue HTTP '+r.status);return r.json()})().catch(e=>{$('#atlas-status').textContent='Interactive catalogue unavailable. The full-sky chart is available below.';$('#chart').hidden=true;$('#full-chart').hidden=false;guideButton.disabled=true;console.error(e);return null});return cataloguePromise}
async function ensureAtlas(){if(atlasView)return;const data=await catalogue();if(!data||atlasView)return;atlasView=mountAtlas({canvas:$('#chart'),fullChart:$('#full-chart'),list:$('#project-list'),status:$('#atlas-status'),selection:$('#selection'),zoomIn:$('#zoom-in'),zoomOut:$('#zoom-out'),allSky:$('#all-sky'),data});atlasView.render()}
function open(dialog){if(activeDialog===dialog)return;if(!activeDialog)returnFocus=document.activeElement;else activeDialog.close();activeDialog=dialog;dialog.showModal();schedule();if(dialog===atlas)ensureAtlas().then(()=>atlasView?.render())}
function closed(dialog){if(activeDialog!==dialog)return;activeDialog=null;returnFocus?.focus();schedule()}
for(const dialog of [atlas,about]){dialog.addEventListener('close',()=>closed(dialog));dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close())}$('#open-atlas').href=atlasURL('firmament');$('#open-about').addEventListener('click',()=>open(about));$('#about-atlas').href=atlasURL('firmament');
portal=mountPortals(main,{reduced,render,onStart(){if(request)cancelAnimationFrame(request);request=0;last=null},onFinish(elapsed=0){if(playing)clock=wrap(clock+elapsed);schedule()}});
if(debug){
 const box=document.createElement('details');box.className='render-debug';box.setAttribute('aria-label','Local render diagnostics');box.open=presentation.expanded;
 const summary=document.createElement('summary');summary.textContent='Render diagnostics';
 const out=document.createElement('output');const time=document.createElement('input');time.type='range';time.min='0';time.max=String(DURATION);time.step='.1';time.value='0';time.setAttribute('aria-label','Scene time in seconds');
 const links=document.createElement('div');for(const [name,url] of [['Natural GPU','?debug=1'],['Frozen Canvas','?renderer=canvas&debug=1'],['Reduced GPU','?quality=low&debug=1']]){const a=document.createElement('a');a.textContent=name;a.href=url;links.append(a)}
 box.append(summary,out,time,links);main.append(box);debugUI={out,time};time.addEventListener('input',()=>{playing=false;clock=wrap(Number(time.value));schedule()});
}
try{cinema=await createCinema(film);film.hidden=false;poster.hidden=true;document.documentElement.dataset.renderer=cinema.backend;document.documentElement.dataset.flow=cinema.backend==='natural-webgl2'?'webgl2':'canvas';if(cinema.stats)document.documentElement.dataset.sceneStats=JSON.stringify(cinema.stats);resize();schedule();}catch(e){document.documentElement.dataset.renderer='static';document.documentElement.dataset.flow='unavailable';document.documentElement.classList.add('static');playing=false;$('#fallback').textContent=debug?'GPU scene unavailable. Static artwork is shown. Use ?renderer=canvas&debug=1 to compare the previous renderer.':'The living scene is unavailable. Still artwork is shown.';$('#fallback').hidden=false;console.error(e);label()}finally{finishArrival()}
// Catalogue remains available even on a device without WebGL.
catalogue().then(data=>{if(data){document.documentElement.dataset.catalogue='ready';if(cinema)cinema.setCatalogue(data);render()}});
