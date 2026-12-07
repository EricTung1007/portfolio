import {useEffect,useRef,useSyncExternalStore} from 'react';
import {discover} from './visitor-memory.js';
import {currentPreview} from './season-state.js';
import {NOTICE_SENDER,noticesAt,transmission,visibleGlyphs,type TerminalNotice} from './terminal-notices.js';
type Lang='en'|'zh';
export type Delivery=TerminalNotice&{progress:number};
const key='eric_delivered_notices_v1';
const delivered=new Set<string>((()=>{try{const v=JSON.parse(sessionStorage.getItem(key)??'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'):[];}catch{return [];}})());
let items:Delivery[]=noticesAt(new Date(),currentPreview()).map(n=>({...n,progress:delivered.has(n.id)?1:0}));
const listeners=new Set<()=>void>();
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};};
const snapshot=()=>items;
const publish=(next:Delivery[])=>{items=next;listeners.forEach(fn=>fn());};
const blocked=()=>!!(document.documentElement.dataset.gravity||document.documentElement.dataset.secretScene);
function refresh(){
 if(blocked())return;
 const newItems=noticesAt(new Date(),currentPreview()).filter(n=>!items.some(old=>old.id===n.id));
 if(newItems.length)publish([...items,...newItems.map(n=>({...n,progress:delivered.has(n.id)?1:0}))].slice(-8));
}
function advance(id:string,delta:number){
 const current=items.find(n=>n.id===id);if(!current||current.progress>=1||blocked())return;
 const progress=Math.min(1,current.progress+delta);
 if(progress>=1){delivered.add(id);try{sessionStorage.setItem(key,JSON.stringify([...delivered].slice(-32)));}catch{}if(current.egg)discover(current.egg);}
 publish(items.map(n=>n.id===id?{...n,progress}:n));
}
export function useTerminalNotices(){
 const entries=useSyncExternalStore(subscribe,snapshot,snapshot);
 useEffect(()=>{
  refresh();const timer=window.setInterval(refresh,15000);
  const observer=new MutationObserver(refresh);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-gravity','data-secret-scene']});
  document.addEventListener('visibilitychange',refresh);window.addEventListener('portfolio-season',refresh);
  return()=>{clearInterval(timer);observer.disconnect();document.removeEventListener('visibilitychange',refresh);window.removeEventListener('portfolio-season',refresh);};
 },[]);
 return entries;
}
/** Shared terminal output syntax. No second prompt, simulated live connection or fake model tokens. */
export function TerminalNotices({entries,lang}:{entries:Delivery[];lang:Lang}){
 const active=entries.find(n=>n.progress<1),row=useRef<HTMLParagraphElement>(null);
 const id=active?.id,body=active?.[lang]??'';
 useEffect(()=>{
  if(!id)return;const node=row.current;if(!node)return;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,frame=0,last=0,disposed=false;
  const duration=transmission(body).duration;
  const eligible=()=>visible&&!document.hidden&&!blocked()&&node.getClientRects().length>0&&!node.closest('[hidden]');
  const stop=()=>{cancelAnimationFrame(frame);frame=0;last=0;};
  const tick=(now:number)=>{frame=0;if(disposed||!eligible())return;
   if(last)advance(id,Math.min(80,now-last)/duration);last=now;
   if(items.some(n=>n.id===id&&n.progress<1))frame=requestAnimationFrame(tick);
  };
  const sync=()=>{if(disposed)return;if(!eligible()){stop();return;}if(media.matches){stop();advance(id,1);return;}if(!frame)frame=requestAnimationFrame(tick);};
  const observer=new IntersectionObserver(e=>{visible=e.some(x=>x.isIntersecting);sync();},{threshold:0});
  observer.observe(node);const scene=new MutationObserver(sync);scene.observe(document.documentElement,{attributes:true,attributeFilter:['data-gravity','data-secret-scene']});
  document.addEventListener('visibilitychange',sync);media.addEventListener('change',sync);
  return()=>{disposed=true;stop();observer.disconnect();scene.disconnect();document.removeEventListener('visibilitychange',sync);media.removeEventListener('change',sync);};
 },[id,body]);
 if(!entries.length)return null;
 return <section className="terminal-notices" aria-label={lang==='zh'?'Eric 的本地預寫訊息':'Authored local messages from Eric'}>
 {entries.map(n=>{const part=visibleGlyphs(n[lang],n.progress);return <p key={n.id} ref={n.id===id?row:undefined} className="terminal-notice" data-notice={n.id} data-progress={n.progress.toFixed(4)} data-phase={n.progress>=1?'sent':n.id===id?'sending':'queued'}><span className="terminal-sender">{NOTICE_SENDER} &gt; </span><span className="terminal-message-text"><span className="terminal-sent">{part.shown}</span><span className="terminal-unsent">{part.remaining}</span></span></p>;})}
 </section>;
}
