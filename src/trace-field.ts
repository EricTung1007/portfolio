// Spatial brush reconstructed from the Codex screenshot supplied by the owner.
// Same lattice as the sphere, with intentionally unoccupied cells.
export const CELL_X=16,CELL_Y=20,RADIUS_X=47,RADIUS_Y=42,MAX_CELLS=1800;
export const GLYPHS=['o','>','_'] as const;
export const LIFETIME=1300;
export const MIN_BRUSH_SCALE=.34;
// CSS pixels per second. Smoothstep avoids an abrupt width change at either end.
export function brushScale(speed:number){
 const t=Math.max(0,Math.min(1,(speed-120)/1480));
 return 1-(1-MIN_BRUSH_SCALE)*t*t*(3-2*t);
}
// Faster contraction than expansion: a flick immediately narrows the ribbon;
// gentle deceleration restores width without a conspicuous pulse.
export function smoothSpeed(previous:number,instant:number,seconds:number){
 const target=Math.max(0,Math.min(5000,instant)),tau=target>previous?.028:.085;
 return previous+(target-previous)*(-Math.expm1(-Math.max(0,seconds)/tau));
}
export function brushStrength(dx:number,dy:number,scale=1){
 const width=Math.max(MIN_BRUSH_SCALE,Math.min(1,scale));
 return Math.max(0,1-(dx/(RADIUS_X*width))**2-(dy/(RADIUS_Y*width))**2);
}
export function agedStrength(strength:number,age:number){
 return age>=LIFETIME?0:strength*Math.exp(-Math.max(0,age)/430);
}
export function glyphStyle(strength:number){
 if(strength<.075)return null;
 const glyph=strength>=.59?0:strength>=.28?1:2;
 return {glyph,alpha:Math.min(.94,.95*Math.sqrt(strength))* (glyph===2?.73:1)};
}

/** Stable integer lattice occupancy. Do not alter the sphere's glyph spacing. */
export function trailCellOccupied(x:number,y:number,strength:number){
 const grain=((Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0)%100;
 return grain<(strength>=.59?42:strength>=.28?30:20);
}
