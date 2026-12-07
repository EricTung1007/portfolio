// Haptic dial. The ball is a safe's combination wheel: it clicks as it turns.
// The wheel has 30 slots per revolution. Every 5th slot is a mark and the 30th is the zero.
// One revolution is 1800 px of scroll (ball-scroll.ts), so a click comes every 60 px,
// a mark every 300 px and the zero every 1800 px. A drag, a coast and an arrow key turn the same wheel.
// Only a person's input turns it: the AI motor and the oracle's own alignment never click.
//
// What a device can do:
//  - Android (Chrome, Firefox): navigator.vibrate. Chrome allows it only after the visitor has tapped the page.
//  - iOS Safari and desktop browsers: no web haptics exist. The rail needle clicks on screen instead.
export const DETENTS_PER_REV=30;
export const DETENT=Math.PI*2/DETENTS_PER_REV;
export const MARK_EVERY=5;
/** The wheel leaves a slot only after it passes the slot edge by this share of a slot, so a trembling finger cannot chatter. */
export const HYSTERESIS=.18;
/** Closest two clicks may be. Faster turning becomes a steady rattle, like a wheel spun hard. */
export const MIN_GAP_MS=34;
/** The zero may break the gap rule, but never by less than this. */
export const ZERO_GAP_MS=12;

/** 0 click, 1 mark, 2 zero. */
export type Weight=0|1|2;
export type Dial={pos:number;idx:number;at:number};
export const newDial=():Dial=>({pos:0,idx:0,at:-Infinity});
export const weightOf=(slot:number):Weight=>slot%DETENTS_PER_REV===0?2:slot%MARK_EVERY===0?1:0;

/** Vibration patterns in ms. A phone motor cannot change strength, so weight is length. */
export const PULSES:Record<Weight|'stop',number|number[]>={0:7,1:12,2:[22,36,10],stop:[26,44,26]};

/** Turn the wheel by a signed angle in radians. Returns the strongest slot edge crossed, or null when none or when the gap rule holds it back.
 * The slot index always advances, so a held-back click never shifts where the marks fall. */
export function turnDial(dial:Dial,delta:number,now:number):Weight|null{
 if(!Number.isFinite(delta))return null;
 dial.pos+=Math.max(-40*DETENT,Math.min(40*DETENT,delta));
 let strongest=-1;
 while(dial.pos>(dial.idx+.5+HYSTERESIS)*DETENT){dial.idx++;strongest=Math.max(strongest,weightOf(dial.idx));}
 while(dial.pos<(dial.idx-.5-HYSTERESIS)*DETENT){dial.idx--;strongest=Math.max(strongest,weightOf(dial.idx));}
 if(strongest<0)return null;
 if(now-dial.at<(strongest===2?ZERO_GAP_MS:MIN_GAP_MS))return null;
 dial.at=now;
 return strongest as Weight;
}

/** End stop. The wheel meets its pin when the page reaches the top or the bottom after a real run.
 * It fires once per arrival, and only after the visitor travelled at least STOP_RUN px since the last stop. */
export const STOP_RUN=240;
export type Stops={at:'top'|'bottom'|null;run:number;y:number|null};
export const newStops=():Stops=>({at:null,run:0,y:null});
export function stepStops(s:Stops,y:number,max:number):boolean{
 const prev=s.y;s.y=y;
 const at=max>0&&y<=.5?'top':max>0&&y>=max-.5?'bottom':null;
 // A first sample, or one after a jump the visitor did not make (route restore), starts a new run.
 if(prev===null){s.at=at;s.run=0;return false;}
 s.run+=Math.abs(y-prev);
 const arrived=at!==null&&at!==s.at&&s.run>=STOP_RUN;
 s.at=at;
 if(arrived)s.run=0;
 return arrived;
}

const KEY='eric_haptics_v1';
let enabled:boolean|null=null;
export function hapticsEnabled():boolean{
 if(enabled===null){try{enabled=localStorage.getItem(KEY)!=='0';}catch{enabled=true;}}
 return enabled;
}
export function setHaptics(on:boolean){enabled=on;try{if(on)localStorage.removeItem(KEY);else localStorage.setItem(KEY,'0');}catch{/* storage optional */}}
export const hapticsSupported=()=>typeof navigator!=='undefined'&&typeof navigator.vibrate==='function';
/** True when a tap has already unlocked vibration (Chrome blocks it before that). Browsers without the flag count as unlocked. */
export function hapticsUnlocked(){
 const a=typeof navigator==='undefined'?undefined:(navigator as Navigator&{userActivation?:{hasBeenActive:boolean}}).userActivation;
 return !a||a.hasBeenActive;
}

/** Play one pattern. Returns true when the browser accepted it. */
export function buzz(kind:Weight|'stop'):boolean{
 if(!hapticsEnabled()||!hapticsSupported()||document.hidden||!hapticsUnlocked())return false;
 try{return navigator.vibrate(PULSES[kind]);}catch{return false;}
}

/** One-line status for the shell. */
export function hapticsStatus(zh:boolean){
 const on=hapticsEnabled(),has=hapticsSupported();
 const state=on?(zh?'開':'on'):(zh?'關':'off');
 const device=has?(hapticsUnlocked()?(zh?'此裝置可震動':'this device can vibrate'):(zh?'此裝置可震動，點一下頁面後啟用':'this device can vibrate; tap the page once to unlock')):(zh?'此瀏覽器不能震動（iOS Safari 與桌面瀏覽器沒有網頁觸覺）；轉盤指針會在畫面上點動':'this browser cannot vibrate (iOS Safari and desktop browsers have no web haptics); the rail needle clicks on screen instead');
 return {on,has,text:'haptics '+state+'\n'+device};
}
