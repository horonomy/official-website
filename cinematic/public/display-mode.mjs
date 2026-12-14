// Presentation mode only: these public URL flags are not authorization or deployment boundaries.
export function displayMode(search){
 const query=new URLSearchParams(search);
 const explicit=query.get('mode');
 const mode=['dev','beta','prod'].includes(explicit)?explicit:query.get('debug')==='1'?'dev':'prod';
 return {mode,diagnostics:mode==='dev',betaMarker:mode==='beta',expanded:mode==='dev'&&query.get('debug')==='1'};
}
