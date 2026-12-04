import {normalized as norm,mul,slerp,identity,type Q} from './ball-geometry.js';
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

/** Roll from the numbered table face to the saved oracle orientation.
 * A full turn is intentional, including when both endpoints face forward. */
export function poolReturnPose(t:number,destination:number[]):Q{
 const u=smooth(t),q=slerp(identity,norm(destination),u);
 const angle=Math.PI*2*u,half=angle/2,k=Math.sin(half);
 return norm(mul([-.34*k,.9*k,Math.sqrt(1-.34**2-.9**2)*k,Math.cos(half)],q));
}

/** The same physical pose is sampled in either camera direction. At progress
 * zero the saved oracle faces exactly as captured; at the zoom peak the table's number
 * eight is upright and facing the viewer, before switching glyph resolution.
 * Reversing an incomplete entry retraces the actual displayed orientation. */
export function poolPoseProgress(progress:number){return 1-clamp(progress/FOCUS_POINT);}
export function poolTransitionPose(progress:number,saved:number[]):Q{
 return poolReturnPose(poolPoseProgress(progress),saved);
}
