import {useLayoutEffect,type RefObject} from 'react';

/** The shared terminal input measures the actual selection, font and horizontal scroll. */
export function useTerminalCaret(input:string,start:number,field:RefObject<HTMLInputElement>,mirror:RefObject<HTMLSpanElement>,caret:RefObject<HTMLSpanElement>){
 useLayoutEffect(()=>{
  const el=field.current,m=mirror.current,c=caret.current;if(!el||!m||!c)return;
  let disposed=false,frame=0;
  const position=()=>{frame=0;if(disposed)return;m.textContent=input.slice(0,start);const x=m.getBoundingClientRect().width-el.scrollLeft;c.style.left=Math.max(0,Math.min(el.clientWidth-2,x))+'px';};
  const schedule=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(position);};
  position();const observer=new ResizeObserver(schedule);observer.observe(el);el.addEventListener('scroll',schedule,{passive:true});void document.fonts.ready.then(schedule);
  return()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();el.removeEventListener('scroll',schedule);};
 },[input,start,field,mirror,caret]);
}
