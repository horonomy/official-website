// One-shot route marker, parsed before paint; no private data or credentials.
(function(){try{
 var key='horonom.portal.handoff.v3',raw=sessionStorage.getItem(key);sessionStorage.removeItem(key);if(!raw||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 var s=JSON.parse(raw),age=Date.now()-s.at,nav=performance.getEntriesByType('navigation')[0];
 if((s.kind!=='instrument'&&s.kind!=='firmament')||s.path!==location.pathname||s.search!==location.search||!Number.isFinite(age)||age<0||age>30000||(nav&&nav.type!=='navigate'))return;
 document.documentElement.dataset.portalArrival=s.kind;
 setTimeout(function(){if(!document.documentElement.dataset.portalArrivalMounted)delete document.documentElement.dataset.portalArrival},2200);
}catch{}})();
