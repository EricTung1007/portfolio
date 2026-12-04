import {isNight,isNursesDay,isMagritteDay,type Lang} from './hidden-helpers.js';

// Authored local messages, never a live human connection or model output.
export type TerminalNotice={id:string;egg:'night'|'calendar';en:string;zh:string};
export const NOTICE_SENDER='eric@local';
export function noticesAt(now:Date):TerminalNotice[]{
 const date=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
 const result:TerminalNotice[]=[];
 if(isNight(now))result.push({id:'night:'+date,egg:'night',en:'Still up? Night shift, or just curious? Either is fine.',zh:'還沒睡？值夜班，還是只是好奇？都好。'});
 if(isNursesDay(now))result.push({id:'nurses:'+date,egg:'calendar',en:'May 12 is International Nurses Day.',zh:'5 月 12 日是國際護師節。'});
 if(isMagritteDay(now))result.push({id:'magritte:'+date,egg:'calendar',en:'November 21. Look twice.',zh:'11 月 21 日。再看一次。'});
 return result;
}
export function transmission(text:string){
 const glyphs=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),s=>s.segment):Array.from(text);
 let duration=240;
 const stops=glyphs.map((g,i)=>(duration+=/[.!?。！？]/u.test(g)?105:/[,，；;]/u.test(g)?65:/\s/u.test(g)?18:24+(i%5)*4));
 return {glyphs,stops,duration};
}
export function visibleGlyphs(text:string,progress:number){const {glyphs,stops,duration}=transmission(text);let n=0;while(n<stops.length&&stops[n]<=duration*progress)n++;return {shown:glyphs.slice(0,n).join(''),remaining:glyphs.slice(n).join('')};}
