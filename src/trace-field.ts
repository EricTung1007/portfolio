// Spatial brush reconstructed from the Codex screenshot supplied by the owner.
// Fixed lattice: a dense ring core, chevrons at its edge, then faint underscores.
export const CELL_X=16,CELL_Y=20,RADIUS_X=47,RADIUS_Y=42,MAX_CELLS=1800;
export const GLYPHS=['o','>','_'] as const;
export const LIFETIME=1300;
export function brushStrength(dx:number,dy:number){
 return Math.max(0,1-(dx/RADIUS_X)**2-(dy/RADIUS_Y)**2);
}
export function agedStrength(strength:number,age:number){
 return age>=LIFETIME?0:strength*Math.exp(-Math.max(0,age)/430);
}
export function glyphStyle(strength:number){
 if(strength<.075)return null;
 const glyph=strength>=.59?0:strength>=.28?1:2;
 return {glyph,alpha:Math.min(.94,.95*Math.sqrt(strength))* (glyph===2?.73:1)};
}
