// Two quiet lens dissolves, composited by CSS. No extra GPU, frame readbacks,
// ray marching, large zoom or fabricated interstitial worlds.
const KEY='horonom.portal.handoff.v3';
export const DEPARTURE_MS=680,ARRIVAL_MS=720,READY_LIMIT_MS=1800;
const allowed=k=>k==='instrument'||k==='firmament';
export function rememberArrival(kind,href){try{const u=new URL(href,location.href);if(u.origin===location.origin&&allowed(kind))sessionStorage.setItem(KEY,JSON.stringify({kind,path:u.pathname,search:u.search,at:Date.now()}))}catch{}}
export function forgetArrival(){try{sessionStorage.removeItem(KEY)}catch{}}
export function startDeparture(kind,href,{origin='50% 50%',onCancel=()=>{}}={}){
 const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)');let closed=false,started=false,timer=0;
 if(!allowed(kind)||reduce.matches){forgetArrival();location.assign(href);return ()=>{}}
 root.style.setProperty('--portal-origin',origin);root.dataset.portalDeparture=kind;
 const veil=document.createElement('div');veil.className='portal-lens';veil.dataset.kind=kind;veil.setAttribute('aria-hidden','true');document.body.append(veil);
 function cleanup(){if(closed)return;closed=true;clearTimeout(timer);veil.remove();delete root.dataset.portalDeparture;root.style.removeProperty('--portal-origin');window.removeEventListener('pagehide',hide);document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility);reduce.removeEventListener('change',motion)}
 function cancel(){if(started)return;cleanup();forgetArrival();onCancel()}
 function hide(){cleanup()}
 function key(e){if(e.key==='Escape'&&!started){e.preventDefault();cancel()}}
 function visibility(){if(document.hidden&&!started)cancel()}
 function navigate(){if(closed||started)return;started=true;if(reduce.matches)forgetArrival();else rememberArrival(kind,href);location.assign(href);timer=setTimeout(()=>{cleanup();forgetArrival();onCancel()},8000)}
 function motion(e){if(e.matches&&!started)navigate()}
 document.addEventListener('keydown',key);document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',hide);reduce.addEventListener('change',motion);
 // CSS animation begins with insertion. Timeout is a navigation bound, not a
 // per-frame rendering loop; no new work is done on the original GPU scene.
 timer=setTimeout(navigate,DEPARTURE_MS);return cancel;
}
export function mountArrival(reduced){
 const root=document.documentElement,kind=root.dataset.portalArrival;if(!allowed(kind)||reduced.matches){delete root.dataset.portalArrival;return ()=>{}}
 const veil=document.createElement('div');veil.className='portal-lens portal-arrive';veil.dataset.kind=kind;veil.setAttribute('aria-hidden','true');document.body.append(veil);root.dataset.portalArrivalMounted='true';
 let closed=false,revealing=false,timer=0,deadline=0,raf=0;
 function cleanup(){if(closed)return;closed=true;clearTimeout(timer);clearTimeout(deadline);cancelAnimationFrame(raf);veil.remove();delete root.dataset.portalArrival;delete root.dataset.portalArrivalMounted;window.removeEventListener('pagehide',cleanup);window.removeEventListener('pageshow',restore);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('keydown',key);reduced.removeEventListener('change',motion)}
 function restore(e){if(e.persisted)cleanup()}
 function visibility(){if(document.hidden)cleanup()}
 function key(e){if(e.key==='Escape')cleanup()}
 function motion(e){if(e.matches)cleanup()}
 function finish(){if(closed||revealing)return;revealing=true;clearTimeout(deadline);raf=requestAnimationFrame(()=>{if(closed)return;raf=requestAnimationFrame(()=>{if(closed)return;veil.classList.add('portal-reveal');timer=setTimeout(cleanup,ARRIVAL_MS+80)})})}
 window.addEventListener('pagehide',cleanup);window.addEventListener('pageshow',restore);document.addEventListener('visibilitychange',visibility);document.addEventListener('keydown',key);reduced.addEventListener('change',motion);
 veil.addEventListener('pointerdown',cleanup,{once:true});deadline=setTimeout(finish,READY_LIMIT_MS);return finish;
}
