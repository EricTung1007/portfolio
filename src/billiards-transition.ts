// All camera coordinates are viewport CSS pixels during the transition.
// Both directions use this same path; the game never changes its physical coordinates.
export type Focus={x:number;y:number;radius:number};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const t=clamp(v);return t*t*t*(t*(t*6-15)+10);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const between=(a:Focus,b:Focus,t:number):Focus=>({
 x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),
 // Logarithmic scaling keeps the apparent camera speed consistent.
 radius:a.radius*Math.pow(b.radius/Math.max(.001,a.radius),t)
});
export const FOCUS_POINT=.48;
export function zoomFocus(progress:number,source:Focus,table:Focus,width:number,height:number){
 const p=clamp(progress),peak={x:width/2,y:height/2,radius:Math.max(Math.hypot(width,height)*.58,source.radius*1.45,table.radius)};
 const into=p<=FOCUS_POINT;
 const phase=into?smooth(p/FOCUS_POINT):smooth((p-FOCUS_POINT)/(1-FOCUS_POINT));
 const focus=into?between(source,peak,phase):between(peak,table,phase);
 return {focus,tableReveal:into?0:smooth((p-FOCUS_POINT)/.18),heroAlpha:into?1:1-smooth((p-FOCUS_POINT)/.15),backdrop:smooth(p/.19),ui:smooth((p-.68)/.30)};
}

/** One screen-axis revolution of the captured material, with zero angular
 * velocity at both ends. The last glyph occupies its exact captured cell. */
export function returnRoll(progress:number){return Math.PI*2*smooth(progress/.64);}
export function returnBlend(progress:number){return 1-smooth(progress/.18);}
