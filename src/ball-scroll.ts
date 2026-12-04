// The camera stays still. A scroll rotates the current world-space quaternion
// about an axis tilted 30 degrees left of screen-up. No initial-pose substitution.
export type ScrollPose=[number,number,number,number];
export type BallScroll={distance:number;decorative:boolean};
export const SCROLL_REVOLUTION=1800;
export function scrollRotate(q:ScrollPose,pixels:number):ScrollPose{
 const angle=-pixels/SCROLL_REVOLUTION*Math.PI*2,s=Math.sin(angle/2),c=Math.cos(angle/2);
 const x=-.5*s,y=-Math.sqrt(3)/2*s,z=0;
 const [a,b,d,w]=q;
 const out:ScrollPose=[c*a+x*w+y*d-z*b,c*b-x*d+y*w+z*a,c*d+x*b-y*a+z*w,c*w-x*a-y*b-z*d];
 const n=Math.hypot(...out)||1;return out.map(v=>v/n) as ScrollPose;
}
export const BALL_BACKGROUND_OPACITY=.43;
type Interval={top:number;bottom:number};
/** The document's empty window moves; the object never does.
 * The actual visible overlap controls illumination and input eligibility. */
export function ballStageLight(slot:Interval|null,object:Interval,clip:Interval){
 const height=Math.max(1,object.bottom-object.top);
 const overlap=slot?Math.max(0,Math.min(slot.bottom,object.bottom,clip.bottom)-Math.max(slot.top,object.top,clip.top)):0;
 const coverage=Math.min(1,overlap/height),active=coverage>=.98;
 const f=Math.max(0,Math.min(1,(coverage-.45)/.53));
 return {coverage,active,opacity:active?1:BALL_BACKGROUND_OPACITY+(1-BALL_BACKGROUND_OPACITY)*f*f*(3-2*f)};
}
