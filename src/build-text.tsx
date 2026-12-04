import {useEffect,useLayoutEffect,useRef,useState} from 'react';
type Agent='profile'|'eng'|'care'|'research';
const completed=new Set<string>();let suppressUntil=0;
const returning=(()=>{try{return Boolean(localStorage.getItem('eric_visit_v2'));}catch{return false;}})();
export function suppressBuildAnimation(){suppressUntil=performance.now()+1500;}
const split=(text:string)=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),s=>s.segment):Array.from(text);
type Props={text:string;agent?:Agent;delay?:number;duration?:number;lang:'en'|'zh';replay?:number};
/** Real text is always in the layout and accessible. Only the visual text is typed. */
export function BuildText({text,agent,delay=0,duration=680,lang,replay=0}:Props){
 const root=useRef<HTMLSpanElement>(null),typed=useRef<HTMLSpanElement>(null),cursor=useRef<HTMLSpanElement>(null);
 const key=lang+':'+text+(replay?'#'+replay:'');
 const chars=split(text),previousLanguage=useRef(lang);
 const weights=chars.map((c,i)=>/[.!?。！？；;:：]/u.test(c)?(agent==='care'?3:agent==='research'?2.7:2.05):/\s/u.test(c)?(agent==='eng'?1.65:1.25):agent==='eng'&&/[\/._0-9]/.test(c)?.7:agent==='research'&&i%9===0?1.35:1);
 let total=0;const thresholds=weights.map(w=>(total+=w));
 const [count,setCount]=useState(chars.length);
 const [running,setRunning]=useState(false);
 useEffect(()=>{
  const node=root.current;if(!node)return;
  const pref=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,started=false,finished=false,elapsed=0,last=0,shown=-1;
  const visibleNow=()=>{const r=node.getBoundingClientRect(),header=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0;
   return !document.hidden&&!document.documentElement.dataset.gravity&&!document.documentElement.dataset.secretScene&&r.bottom>Math.max(0,header)&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;};
  const settle=()=>{if(finished)return;finished=true;cancelAnimationFrame(frame);frame=0;observer.disconnect();completed.add(key);setCount(chars.length);setRunning(false);};
  const interrupt=(event:Event)=>{if(!started||!visibleNow())return;if(event instanceof PointerEvent&&event.pointerType==='touch')return;if(event instanceof KeyboardEvent&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))return;settle();};
  const changed=()=>{if(pref.matches)settle();};
  const pause=()=>{cancelAnimationFrame(frame);frame=0;last=0;setRunning(false);};
  const tick=(now:number)=>{
   frame=0;if(finished)return;
   if(!visibleNow()){pause();return;}
   if(last)elapsed+=Math.min(50,Math.max(0,now-last));last=now;
   const startDelay=returning?delay*.65:delay,typingDuration=returning?duration*.72:duration;
   if(elapsed>=startDelay){setRunning(true);const progress=Math.min(1,(elapsed-startDelay)/typingDuration)*total;let n=0;while(n<thresholds.length&&thresholds[n]<=progress)n++;if(n!==shown){shown=n;setCount(n);}if(n>=chars.length){settle();return;}}
   frame=requestAnimationFrame(tick);
  };
  const sync=()=>{if(finished)return;const next=visibleNow();if(!next){pause();return;}if(!started){if(completed.has(key)||pref.matches){settle();return;}started=true;setCount(0);}if(!frame){last=0;frame=requestAnimationFrame(tick);}};
  const observer=new IntersectionObserver(()=>sync(),{threshold:[0,.12,1]});
  const sceneObserver=new MutationObserver(()=>sync());sceneObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-gravity','data-secret-scene']});
  const languageChanged=previousLanguage.current!==lang;previousLanguage.current=lang;
  if(completed.has(key)||pref.matches||languageChanged||replay>0||performance.now()<suppressUntil){settle();}else{observer.observe(node);}
  const viewport=()=>sync();
  window.addEventListener('scroll',viewport,{passive:true,capture:true});window.addEventListener('resize',viewport,{passive:true});document.addEventListener('visibilitychange',viewport);
  window.addEventListener('pointerdown',interrupt,{passive:true,capture:true});
  window.addEventListener('keydown',interrupt,{capture:true});
  pref.addEventListener('change',changed);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();sceneObserver.disconnect();window.removeEventListener('scroll',viewport,true);window.removeEventListener('resize',viewport);document.removeEventListener('visibilitychange',viewport);window.removeEventListener('pointerdown',interrupt,true);window.removeEventListener('keydown',interrupt,true);pref.removeEventListener('change',changed);};
 },[key,delay,duration]);
 const complete=count>=chars.length;
 useLayoutEffect(()=>{
  const node=root.current,ink=typed.current,marker=cursor.current;
  if(!running||!node||!ink||!marker)return;
  let raf=0,disposed=false;
  const position=()=>{raf=0;if(disposed)return;const parent=node.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(ink);const rects=range.getClientRects(),last=rects[rects.length-1];
   const x=last?last.right-parent.left:0,y=last?last.top-parent.top:0;
   marker.style.left=x+'px';marker.style.top=y+'px';
   const top=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0;
   marker.dataset.clipped=String(parent.top+y<top||parent.top+y>innerHeight);
   marker.dataset.flip=String(parent.left+x+marker.offsetWidth+12>innerWidth);
  };
  const update=()=>{if(!raf)raf=requestAnimationFrame(position);};
  position();const resize=new ResizeObserver(update);resize.observe(node);
  window.addEventListener('scroll',update,{capture:true,passive:true});window.addEventListener('resize',update,{passive:true});void document.fonts.ready.then(()=>{if(!disposed)update();});
  return()=>{disposed=true;cancelAnimationFrame(raf);resize.disconnect();window.removeEventListener('scroll',update,true);window.removeEventListener('resize',update);};
 },[count,running]);
 const label=agent?({profile:lang==='zh'?'識別':'profile',eng:lang==='zh'?'工程':'eng',care:lang==='zh'?'臨床':'care',research:lang==='zh'?'研究':'research'}[agent]):'';
 return <span ref={root} className={'build-text'+(agent?' build-'+agent:'')} data-build-phase={complete?'done':running?'typing':'waiting'}>
  <span className="build-reserve">{text}</span>
  {!complete&&<span className="build-ink" aria-hidden="true"><span ref={typed} className="build-typed">{chars.slice(0,count).join('')}</span><span className="build-untyped">{chars.slice(count).join('')}</span></span>}
  {running&&agent&&!complete&&<span ref={cursor} className="build-cursor" aria-hidden="true"><i/><svg viewBox="0 0 16 20" width="13" height="16"><path d="M1 1 1 15 5 11.5 8.5 18 11 16.5 7.5 10.5 14 10Z" fill="currentColor" stroke="var(--paper)" strokeWidth="1"/></svg><b>{label}</b></span>}
 </span>;
}
