// The camera stays still. A scroll rotates the current world-space quaternion
// about an axis tilted 30 degrees left of screen-up. No initial-pose substitution.
import {applyAngular,type Q} from './ball-geometry.js';
export type ScrollPose=Q;
/** guide: how strongly scrolling holds the upright eight (0 to 1); undefined when scrolling must not steer the pose. */
export type BallScroll={distance:number;decorative:boolean;guide?:number};
export const SCROLL_REVOLUTION=1800;
export function scrollRotate(q:ScrollPose,pixels:number):ScrollPose{
 const angle=-pixels/SCROLL_REVOLUTION*Math.PI*2;
 return applyAngular(q,[-.5*angle,-Math.sqrt(3)/2*angle,0]);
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

/** The document scroll positions at which the ball is interactive: the empty window covers at least 98% of the sphere
 * (the same test as ballStageLight). Slot and sphere are in document coordinates; the range is clamped to what the page can scroll. */
export function ballInteractiveRange(slot:Interval,sphere:Interval,clip:Interval,maxScroll:number){
 const need=.98*Math.max(1,sphere.bottom-sphere.top),hi=Math.min(sphere.bottom,clip.bottom),lo=Math.max(sphere.top,clip.top);
 if(hi-lo<need||slot.bottom-slot.top<need)return null;
 const from=Math.max(0,slot.top-(hi-need)),to=Math.min(Math.max(0,maxScroll),slot.bottom-(lo+need));
 return to>=from?{from,to}:null;
}
const smooth=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
/** The upright eight waits in the middle of the interactive range, on a short plateau, so every screen size has one place
 * where the ball is both interactive and upright. The pull eases in from the top of the page and out below the window. */
export function ballUprightGuide(y:number,range:{from:number;to:number}|null){
 if(!range)return 0;
 const mid=(range.from+range.to)/2,half=(range.to-range.from)/2,hold=half*.5,start=mid-hold,end=mid+hold;
 if(y<start)return smooth((y-(start-Math.max(start,48)))/Math.max(start,48));
 if(y<=end)return 1;
 return smooth(1-(y-end)/Math.max(start,150));
}
