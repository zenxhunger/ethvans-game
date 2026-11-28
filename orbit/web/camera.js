import {WORLD} from './map.js';
// Keep the close-up view while exploring; meetings show the expanded station.
export function cameraFor(player, phase, width=1100, height=590) {
 const zoom=phase==='playing'&&player?2.2:Math.min(width/WORLD.width,height/WORLD.height);
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 return {zoom,x:phase==='playing'&&player?clamp(player.x-width/zoom/2,0,WORLD.width-width/zoom):0,
 y:phase==='playing'&&player?clamp(player.y-height/zoom/2,0,WORLD.height-height/zoom):0};
}
