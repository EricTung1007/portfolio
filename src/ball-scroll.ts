// The camera stays still. A scroll rotates the current world-space quaternion
// about an axis tilted 30 degrees left of screen-up. No initial-pose substitution.
import {applyAngular,type Q} from './ball-geometry.js';
export type ScrollPose=Q;
/** The ball always turns with the page at the same rate about the same axis. Only its starting angle depends on the screen:
 * uprightAt is the scroll position (px) where the eight must be upright, y the current scroll position. Both are home-route only. */
export type BallScroll={distance:number;decorative:boolean;uprightAt?:number;y?:number;/** Scroll position (px) where an open topic's window is centred on the ball: the sculpture faces front there. */showAt?:number;/** A topic article's cover window is on the page: the ball follows it and opens inside it. */cover?:boolean;/** The cover window has scrolled out of view: the ball shuts. */coverGone?:boolean};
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
/** The pose scrolling alone gives at scroll position y when the eight is upright at `at`. One scroll rotation is a one-parameter
 * rotation group, so this is also the pose the ball keeps while the page moves on: only the starting angle is chosen. */
export function ballPhasePose(y:number,at:number):ScrollPose{return scrollRotate([0,0,0,1],y-at);}
