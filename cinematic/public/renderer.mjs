// Public interface. The frozen R5 renderer remains an explicit comparison,
// never a silently substituted result of the new GPU experiment.
import {createNaturalScene} from './natural/scene.mjs';
import {createCinema as createLegacy} from './legacy-renderer.mjs';
export async function createCinema(canvas){
 if(new URLSearchParams(location.search).get('renderer')==='canvas'){
  const scene=await createLegacy(canvas);scene.backend='legacy-canvas';return scene;
 }
 return createNaturalScene(canvas);
}
