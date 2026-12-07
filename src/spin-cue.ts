// The spin rail: a small ASCII drum under the ball that turns with the ball.
// It never fakes motion. Its phase and lean come from the real orientation,
// so a drag, a key press, a coast and the oracle's own alignment all move it.
import {mul,type Q} from './ball-geometry.js';

/** Tick pattern is ". : " repeated, so one period is four cells. */
export const RAIL_PERIOD=4;
/** Rail cells that pass per radian of surface travel (about one finger width on screen). */
export const RAIL_CELLS_PER_RAD=40;
/** Angular speed, in rad/s, that leans the rail fully to one side. */
export const RAIL_FULL_RATE=4;
/** Lean below this reads as "at rest". */
export const RAIL_REST=.04;

/** Signed surface travel between two poses, in radians.
 * Right and down are positive, matching the way the front surface moves under a finger.
 * Twist about the view axis is ignored: the rail reads left/right/up/down turning. */
export function surfaceTravel(prev:Q,next:Q):number{
 let d=mul(next,[-prev[0],-prev[1],-prev[2],prev[3]]);
 if(d[3]<0)d=d.map(v=>-v) as Q;
 const s=Math.hypot(d[0],d[1],d[2]);
 if(s<1e-9)return 0;
 const a=2*Math.atan2(s,d[3]),h=d[1]/s*a,v=-d[0]/s*a,m=Math.hypot(h,v);
 return (Math.abs(h)>=Math.abs(v)?Math.sign(h):Math.sign(v))*m;
}

const wrap=(x:number)=>((x%RAIL_PERIOD)+RAIL_PERIOD)%RAIL_PERIOD;
export function stepRail(phase:number,lean:number,travel:number,dt:number){
 const next=wrap(phase+travel*RAIL_CELLS_PER_RAD);
 const target=dt>0?Math.max(-1,Math.min(1,travel/dt/RAIL_FULL_RATE)):0;
 // A key press is one frame of travel; the lean must still be seen, so rise fast and fall slowly.
 const k=1-Math.exp(-dt/(Math.abs(target)>Math.abs(lean)?.03:.12));
 const l=lean+(target-lean)*k;
 return {phase:next,lean:Math.abs(l)<.005?0:l};
}

/** Once the visitor has turned the ball, the rail stops teaching and becomes a quiet instrument. */
const KEY='eric_spin_cue_v1';
export const spinKnown=()=>{try{return localStorage.getItem(KEY)==='1';}catch{return false;}};
export const rememberSpin=()=>{try{localStorage.setItem(KEY,'1');}catch{/* storage optional */}};
export const forgetSpin=()=>{try{localStorage.removeItem(KEY);}catch{/* storage optional */}};
