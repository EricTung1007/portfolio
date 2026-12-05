/** One line of text rewritten the way the name is: erase to empty, pause, write the new text.
 * The frame depends only on elapsed time, so two lines given the same phases end together. */
export function rewriteFrame(from:string,to:string,t:number,erase:number,gap:number,write:number):string{
 const a=Array.from(from),b=Array.from(to);
 if(t<erase)return a.slice(0,a.length-Math.floor(a.length*Math.max(0,t)/erase)).join('');
 if(t<erase+gap)return '';
 if(t>=erase+gap+write)return to;
 return b.slice(0,Math.min(b.length,Math.floor((t-erase-gap)/(write/b.length))+1)).join('');
}
/** Run a rewrite from the text that is on screen now. Returns a cancel function; cancelling leaves the last frame. */
export function startRewrite(o:{from:string;to:string;delay:number;erase:number;gap:number;write:number;onFrame:(text:string)=>void;onDone:()=>void}):()=>void{
 let timer=0,live=true;const begin=performance.now()+o.delay;
 const tick=()=>{timer=0;if(!live)return;const t=performance.now()-begin;
  if(t<0){timer=window.setTimeout(tick,Math.min(16,-t));return;}
  o.onFrame(rewriteFrame(o.from,o.to,t,o.erase,o.gap,o.write));
  if(t>=o.erase+o.gap+o.write){live=false;o.onDone();return;}
  timer=window.setTimeout(tick,16);};
 timer=window.setTimeout(tick,Math.min(16,o.delay));
 return()=>{live=false;clearTimeout(timer);};
}
