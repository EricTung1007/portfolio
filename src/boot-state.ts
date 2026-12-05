// Boot choreography for the ball. It is a layer on the drawn pose only:
// the stored pose never changes, so the ball always arrives on its real starting orientation.
import {identity,mul,rotation,slerp,type Q} from './ball-geometry.js';
export const BOOT_FULL=11;
const BOOT_MIN=4;
let target=BOOT_FULL,shown=BOOT_FULL,seen=0,active=false,started=0;
let settle:{from:number;at:number;ms:number}|null=null,entry:{at:number;ms:number}|null=null;
export const bootActive=()=>active;
/** Glyph density, BOOT_MIN (faint but readable 8) to 11 (full). It glides toward the target; it never steps. */
export const bootLevel=()=>{
 if(!active)return BOOT_FULL;
 const now=performance.now(),dt=Math.min(100,now-seen);seen=now;
 let goal=target;
 if(entry){const t=(now-entry.at)/entry.ms;if(t<1)goal=Math.min(goal,BOOT_FULL*(1-t*t*(3-2*t)));}
 shown+=(goal-shown)*(1-Math.exp(-dt/200));
 return Math.max(BOOT_MIN,shown);
};
export const setBootLevel=(value:number)=>{target=Math.max(0,Math.min(BOOT_FULL,value));};
/** Power-on: the 8 faces the audience, upright and a little unsteady, while the firmware checks run. */
/** From a running page (reboot) the ball empties and turns to the front over entryMs instead of jumping. */
export function bootBegin(entryMs=0){active=true;started=seen=performance.now();settle=null;entry=entryMs>0?{at:started,ms:entryMs}:null;target=entryMs>0?BOOT_FULL:BOOT_MIN;shown=entryMs>0?BOOT_FULL:BOOT_MIN;}
/** Loaded: turn from the front pose to the real starting pose. */
export function bootSettle(ms:number){settle={from:0,at:performance.now(),ms};}
function progress(){if(!settle){if(!entry)return 0;return Math.max(0,1-(performance.now()-entry.at)/entry.ms);}return Math.min(1,settle.from+(1-settle.from)*Math.min(1,(performance.now()-settle.at)/Math.max(1,settle.ms)));}
/** Skip pressed mid-turn: finish from the angle shown now, in less time. */
export function bootHurry(ms:number){if(!settle)return;settle={from:progress(),at:performance.now(),ms};}
export function bootEnd(){active=false;settle=null;entry=null;target=shown=BOOT_FULL;}
export function bootSettled(){return !!settle&&performance.now()-settle.at>=settle.ms;}
/** The pose to draw while booting, given the real pose. */
export function bootPose(real:Q):Q{
 const p=progress(),eased=p<.5?4*p*p*p:1-(-2*p+2)**3/2,t=(performance.now()-started)/1000;
 const base=slerp(identity,real,eased),shake=(1-eased)*.06;
 return shake>1e-4?mul(mul(rotation(1,0,0,Math.sin(t*2.3)*shake),rotation(0,1,0,Math.sin(t*1.4+1)*shake)),base):base;
}
