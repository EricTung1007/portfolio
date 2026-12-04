// One fleeting encounter per tab session. Only a real ball interaction arms it.
const key='eric_portrait_encounter_v1';
export type Encounter='idle'|'armed'|'seen';
function load():Encounter{try{const v=sessionStorage.getItem(key);return v==='armed'||v==='seen'?v:'idle';}catch{return 'idle';}}
let encounter:Encounter=load();
export const portraitEncounter=()=>encounter;
function setEncounter(v:Encounter){encounter=v;try{sessionStorage.setItem(key,v);}catch{}window.dispatchEvent(new Event('portfolio-portrait-encounter'));}
export function armPortrait(){if(encounter==='idle')setEncounter('armed');}
export function consumePortrait(){if(encounter!=='armed')return false;setEncounter('seen');return true;}
export function resetPortraitEncounter(){setEncounter('idle');}
export const PORTRAIT_DWELL=720, PORTRAIT_FLASH=180;
export const PORTRAIT_TITLE='Le Fils du huit';
