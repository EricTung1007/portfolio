// Pure helpers for the hidden layer. No DOM, no React: tested in Node.
export type Lang='en'|'zh';

const MOON_CYCLE=29.530588853;
const NEW_MOON=Date.UTC(2000,0,6,18,14);
export const MOON_NAMES={
 en:['new moon','waxing crescent','first quarter','waxing gibbous','full moon','waning gibbous','last quarter','waning crescent'],
 zh:['新月','眉月','上弦月','盈凸月','滿月','虧凸月','下弦月','殘月'],
};
/** Mean-cycle approximation. Accurate to about a day, which is enough for a glyph. */
export function moonPhase(date:Date){
 const days=(date.getTime()-NEW_MOON)/86400000;
 const fraction=((days/MOON_CYCLE)%1+1)%1;
 const illumination=(1-Math.cos(2*Math.PI*fraction))/2;
 return {fraction,illumination,waxing:fraction<.5,index:Math.floor(fraction*8+.5)%8};
}
/** SVG path for the lit part of the moon in a 16x16 box. `flip` mirrors it for a waning moon. */
export function moonPath(fraction:number,r=6,c=8):{d:string;flip:boolean}{
 const illum=(1-Math.cos(2*Math.PI*fraction))/2;
 if(illum<.02)return {d:'',flip:false};
 if(illum>.98)return {d:`M${c-r} ${c}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`,flip:false};
 const rx=(Math.abs(Math.cos(2*Math.PI*fraction))*r).toFixed(2);
 return {d:`M${c} ${c-r}A${r} ${r} 0 0 1 ${c} ${c+r}A${rx} ${r} 0 0 ${illum>.5?1:0} ${c} ${c-r}z`,flip:fraction>=.5};
}

export function editDistance(a:string,b:string){
 const row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){let prev=row[0];row[0]=i;for(let j=1;j<=b.length;j++){const keep=row[j];row[j]=Math.min(row[j]+1,row[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=keep;}}
 return row[b.length];
}
export function suggestRoute<T extends {name:string}>(input:string,routes:T[]):T|null{
 const q=input.toLowerCase().replace(/[^a-z0-9._-]/g,'');
 if(!q)return null;
 let best:T|null=null,bestDistance=Infinity;
 for(const r of routes){const d=editDistance(q,r.name);if(d<bestDistance){best=r;bestDistance=d;}}
 return best&&bestDistance<=Math.max(2,Math.floor(q.length/2))?best:null;
}

/** About 450 CJK characters or 220 Latin words per minute. */
export function readMinutes(body:string){
 const cjk=(body.match(/[㐀-鿿]/g)||[]).length;
 const latin=body.replace(/[㐀-鿿]/g,' ').split(/\s+/).filter(Boolean).length;
 return Math.max(1,Math.ceil(cjk/450+latin/220));
}
export function daysAgo(date:string,now:Date){
 const then=Date.parse(date+'T00:00:00Z');
 const today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
 return Number.isFinite(then)?Math.max(0,Math.floor((today-then)/86400000)):0;
}
export function dateNote(date:string,body:string,lang:Lang,now=new Date()){
 return dateNoteMinutes(date,readMinutes(body),lang,now);
}
/** Same note from a precomputed reading time, so lists need no article body. */
export function dateNoteMinutes(date:string,m:number,lang:Lang,now=new Date()){
 const d=daysAgo(date,now);
 return lang==='zh'?(d===0?'今天':d+' 天前')+' · 閱讀約 '+m+' 分鐘':(d===0?'today':d===1?'1 day ago':d+' days ago')+' · '+m+' min read';
}

/** FNV-1a over UTF-8 bytes, as 8 hex digits. Same function as the profile checksum in `cat .sig`. */
export function fnv1a(text:string){
 let h=2166136261;
 for(const byte of new TextEncoder().encode(text))h=Math.imul(h^byte,16777619);
 return (h>>>0).toString(16).padStart(8,'0');
}

export const isNight=(d:Date)=>d.getHours()<5;
export const isNursesDay=(d:Date)=>d.getMonth()===4&&d.getDate()===12;
export const isMagritteDay=(d:Date)=>d.getMonth()===10&&d.getDate()===21;

const clock=(h:number)=>{const t=((h%24)+24)%24,hh=Math.floor(t),mm=Math.round((t-hh)*60);return String(mm===60?(hh+1)%24:hh).padStart(2,'0')+':'+String(mm===60?0:mm).padStart(2,'0');};
/**
 * Overlap of two 09:00-18:00 days, in the visitor's clock.
 * Offsets are minutes east of UTC. The owner is in Taiwan (UTC+8, no DST).
 */
export function zoneOverlap(visitorOffset:number,ownerOffset=480,start=9,end=18){
 const diff=(ownerOffset-visitorOffset)/60;
 let best:{from:number;to:number}|null=null;
 for(const k of [-24,0,24]){
  const lo=Math.max(start,start+diff+k),hi=Math.min(end,end+diff+k);
  if(hi>lo&&(!best||hi-lo>best.to-best.from))best={from:lo-diff-k,to:hi-diff-k};
 }
 return {diff,overlap:best};
}
export function zoneText(visitorOffset:number,lang:Lang){
 const {diff,overlap}=zoneOverlap(visitorOffset),zh=lang==='zh',h=Math.abs(diff);
 const n=Number.isInteger(h)?String(h):h.toFixed(1);
 if(diff===0)return zh?'你和 Eric 在同一個時區（台灣，UTC+8）。':'You are in Eric’s time zone (Taiwan, UTC+8).';
 const where=zh?'台灣比你'+(diff<0?'慢':'快')+' '+n+' 小時':'Taiwan is '+n+' h '+(diff<0?'behind':'ahead of')+' you';
 const shared=overlap?(zh?'雙方 09:00–18:00 的重疊：你的時間 ':'Both 09:00–18:00 days overlap: ')+clock(overlap.from)+'–'+clock(overlap.to)+(zh?'':' your time'):(zh?'雙方 09:00–18:00 沒有重疊。':'Your 09:00–18:00 days do not overlap.');
 return where+' · '+shared;
}
