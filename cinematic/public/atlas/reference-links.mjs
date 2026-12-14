// Local, theme-colored reference icons; no network asset or icon-library dependency.
const SVG='http://www.w3.org/2000/svg';
const icons={
 'Product website':{viewBox:'0 0 24 24',paths:['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20','M2 12h20M12 2c3 3 4.5 6.4 4.5 10S15 19 12 22c-3-3-4.5-6.4-4.5-10S9 5 12 2']},
 'Documentation':{viewBox:'0 0 24 24',paths:['M12 6c-2.8-2.4-6.2-3-10-2v15c3.8-1 7.2-.4 10 2 2.8-2.4 6.2-3 10-2V4c-3.8-1-7.2-.4-10 2v15','M5 8c1.6-.1 3 .2 4 1M5 12c1.6-.1 3 .2 4 1M19 8c-1.6-.1-3 .2-4 1M19 12c-1.6-.1-3 .2-4 1']},
 'GitHub':{viewBox:'0 0 16 16',fill:true,paths:['M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8z']}
};
const fallback={viewBox:'0 0 24 24',paths:['M13 5h6v6M19 5l-9 9M10 5H5v14h14v-5']};
export function renderReferenceLinks(container,links){
 const doc=container.ownerDocument;
 container.replaceChildren();
 container.hidden=links.length===0;
 for(const link of links){
  const a=doc.createElement('a');
  a.className='ref-link';a.href=link.url;a.target='_blank';a.rel='noopener noreferrer';
  a.setAttribute('aria-label',link.label+' (opens in a new tab)');
  const icon=Object.hasOwn(icons,link.label)?icons[link.label]:fallback;
  const svg=doc.createElementNS(SVG,'svg');
  svg.setAttribute('viewBox',icon.viewBox);svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  svg.setAttribute('fill',icon.fill?'currentColor':'none');
  if(!icon.fill){svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.5');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round')}
  for(const d of icon.paths){const path=doc.createElementNS(SVG,'path');path.setAttribute('d',d);svg.append(path)}
  const tip=doc.createElement('span');tip.className='ref-tooltip';tip.setAttribute('aria-hidden','true');tip.textContent=link.label;
  a.append(svg,tip);container.append(a);
 }
}
