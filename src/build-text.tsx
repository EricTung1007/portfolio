import {useLayoutEffect,useRef,useState,useId} from 'react';
import {registerBuildTask,syncBuildInsertion,type Agent,type BuildTask} from './build-agents.js';
const completed=new Set<string>(),partial=new Map<string,{count:number;elapsed:number}>();
let suppressUntil=0;
const returning=(()=>{try{return Boolean(localStorage.getItem('eric_visit_v2'));}catch{return false;}})();
export function suppressBuildAnimation(){suppressUntil=performance.now()+1500;}
const split=(text:string)=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),s=>s.segment):Array.from(text);
type Props={text:string;agent?:Agent;delay?:number;duration?:number;lang:'en'|'zh';replay?:number};
/** One role owns a sequence of real text chunks, not one cursor per chunk. */
export function BuildText({text,agent='profile',delay=0,duration=680,lang,replay=0}:Props){
 const root=useRef<HTMLSpanElement>(null),id=useId(),key=lang+':'+agent+':'+text+(replay?'#'+replay:'');
 const chars=split(text),previousLanguage=useRef(lang);
 const weights=chars.map((c,i)=>/[.!?。！？；;:：]/u.test(c)?(agent==='care'?3:agent==='research'?2.7:2.05):/\s/u.test(c)?(agent==='eng'?1.65:1.25):agent==='eng'&&/[\/._0-9]/.test(c)?.7:agent==='research'&&i%9===0?1.35:1);
 let total=0;const thresholds=weights.map(w=>(total+=w));
 const [count,setCount]=useState(chars.length),[running,setRunning]=useState(false);
 useLayoutEffect(()=>{
  const node=root.current;if(!node)return;
  const languageChanged=previousLanguage.current!==lang;previousLanguage.current=lang;
  const done=completed.has(key)||matchMedia('(prefers-reduced-motion: reduce)').matches||languageChanged||replay>0||performance.now()<suppressUntil||!chars.length;
  if(done){completed.add(key);setCount(chars.length);setRunning(false);return;}
  const saved=partial.get(key),task:BuildTask={id,agent,lang,node,length:chars.length,count:saved?.count??0,elapsed:saved?.elapsed??0,delay:delay*(returning ? .65 : 1),duration:duration*(returning ? .72 : 1),thresholds,total,done:false,paint:(n,active)=>{
   setCount(n);setRunning(active);
   if(n>=chars.length){completed.add(key);partial.delete(key);}else partial.set(key,{count:n,elapsed:task.elapsed});
  }};
  setCount(task.count);setRunning(false);
  const unregister=registerBuildTask(task);
  return()=>{if(!task.done)partial.set(key,{count:task.count,elapsed:task.elapsed});unregister();};
 },[key,delay,duration,id]);
 useLayoutEffect(()=>{syncBuildInsertion(id);},[count,running,id]);
 const complete=count>=chars.length;
 return <span ref={root} className={'build-text build-'+agent} data-build-task={id} data-build-phase={complete?'done':running?'typing':'waiting'}>
  <span className="build-reserve">{text}</span>
  {!complete&&<span className="build-ink" aria-hidden="true"><span className="build-typed">{chars.slice(0,count).join('')}</span><span className="build-untyped">{chars.slice(count).join('')}</span></span>}
 </span>;
}
