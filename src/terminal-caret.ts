import {useLayoutEffect,type RefObject} from 'react';

/** Both terminal inputs measure the actual selection, font and horizontal scroll. */
export function useTerminalCaret(input:string,start:number,field:RefObject<HTMLInputElement>,mirror:RefObject<HTMLSpanElement>,caret:RefObject<HTMLSpanElement>){
 useLayoutEffect(()=>{
  const el=field.current,m=mirror.current,c=caret.current;if(!el||!m||!c)return;
  let disposed=false;
  const position=()=>{if(disposed)return;m.textContent=input.slice(0,start);const x=m.getBoundingClientRect().width-el.scrollLeft;c.style.left=Math.max(0,Math.min(el.clientWidth-2,x))+'px';};
  position();const observer=new ResizeObserver(position);observer.observe(el);el.addEventListener('scroll',position,{passive:true});void document.fonts.ready.then(position);
  return()=>{disposed=true;observer.disconnect();el.removeEventListener('scroll',position);};
 },[input,start,field,mirror,caret]);
}
