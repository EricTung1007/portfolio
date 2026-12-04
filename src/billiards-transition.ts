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

type Q=[number,number,number,number];
const norm=(q:number[]):Q=>{const n=Math.hypot(...q)||1;return q.map(v=>v/n) as Q;};
const mul=(a:Q,b:Q):Q=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
/** Roll from the numbered table face to the saved oracle orientation.
 * A full turn is intentional, including when both endpoints face forward. */
export function poolReturnPose(t:number,destination:number[]):Q{
 const u=smooth(t),a=norm(destination),b=a[3]<0?a.map(v=>-v) as Q:a,d=Math.max(-1,Math.min(1,b[3])),theta=Math.acos(d),s=Math.sin(theta);
 const q=theta<.001?norm([b[0]*u,b[1]*u,b[2]*u,1+(b[3]-1)*u]):norm([b[0]*Math.sin(theta*u)/s,b[1]*Math.sin(theta*u)/s,b[2]*Math.sin(theta*u)/s,(Math.sin(theta*(1-u))+b[3]*Math.sin(theta*u))/s]);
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
