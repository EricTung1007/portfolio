import {useEffect,useRef,useState} from 'react';
import {discover} from './visitor-memory.js';
import {portraitEncounter,consumePortrait,PORTRAIT_DWELL,PORTRAIT_FLASH,PORTRAIT_RETURN_GAP,PORTRAIT_COOLDOWN} from './portrait-memory.js';
import {SON_SRC} from './hidden-layer.js';
type Lang='en'|'zh';
const EN='Eric Tung',ZH='董哲豪';
export function ProfileIdentity({lang,base}:{lang:Lang;base:string}){
 const portrait=useRef<HTMLButtonElement>(null),alternate=useRef<HTMLImageElement>(null),lastTouch=useRef(-Infinity),tap=useRef<{x:number;y:number;at:number}|null>(null),down=useRef<{x:number;y:number}|null>(null);
 const [flash,setFlash]=useState(false),[chinese,setChinese]=useState(false),[typing,setTyping]=useState(false),[name,setName]=useState(EN);
 const rewrite=useRef(0),busy=useRef(false),current=useRef(EN);
 useEffect(()=>{
  let frame=0,poll=0,visibleSince=0,flashAt=0,lastFlash=-Infinity,awaySince=0,returnReady=portraitEncounter()==='seen',ready=false,disposed=false;
  const img=alternate.current;if(img)void img.decode().then(()=>{ready=true;wake();}).catch(()=>{});
  const isVisible=()=>{const el=portrait.current;if(!el||document.hidden||document.documentElement.dataset.gravity||document.documentElement.dataset.secretScene)return false;const r=el.getBoundingClientRect(),top=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0;
   if(r.width<=0||r.height<=0)return false;const area=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,top));if(area<r.width*r.height*.75)return false;
   const at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!at&&el.contains(at);
  };
  function tick(now:number){
   frame=0;if(disposed)return;
   if(flashAt){if(!isVisible()||now-flashAt>=PORTRAIT_FLASH){flashAt=0;setFlash(false);}else{frame=requestAnimationFrame(tick);return;}}
   const state=portraitEncounter();
   if(state==='idle'){visibleSince=0;return;}
   if(ready&&isVisible()){
    awaySince=0;
    if(state==='armed'||returnReady){
     if(!visibleSince)visibleSince=now;
     if(now-visibleSince>=PORTRAIT_DWELL&&now-lastFlash>=PORTRAIT_COOLDOWN){
      visibleSince=0;returnReady=false;lastFlash=now;flashAt=now;consumePortrait();setFlash(true);discover('portrait');if(!frame)frame=requestAnimationFrame(tick);return;
     }
    }
   }else{visibleSince=0;if(!awaySince)awaySince=now;if(now-awaySince>=PORTRAIT_RETURN_GAP)returnReady=true;}
   // Only poll while the portrait is eligible. Nothing flashes while simply staring at it.
   if(visibleSince)frame=requestAnimationFrame(tick);else poll=window.setTimeout(()=>{poll=0;wake();},140);
  }
  function wake(){if(disposed)return;clearTimeout(poll);poll=0;if(!frame&&(portraitEncounter()!=='idle'||flashAt))frame=requestAnimationFrame(tick);}
  const memoryClear=()=>{setFlash(false);flashAt=0;visibleSince=0;returnReady=false;awaySince=0;lastFlash=-Infinity;};
  window.addEventListener('portfolio-portrait-encounter',wake);window.addEventListener('portfolio-memory-cleared',memoryClear);document.addEventListener('visibilitychange',wake);wake();
  return()=>{disposed=true;clearTimeout(poll);cancelAnimationFrame(frame);window.removeEventListener('portfolio-portrait-encounter',wake);window.removeEventListener('portfolio-memory-cleared',memoryClear);document.removeEventListener('visibilitychange',wake);};
 },[]);
 useEffect(()=>()=>clearTimeout(rewrite.current),[]);
 const changeName=()=>{
  if(busy.current)return;
  const next=!chinese,target=next?ZH:EN;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){current.current=target;setName(target);setChinese(next);return;}
  busy.current=true;setTyping(true);
  const erase=()=>{if(current.current){current.current=Array.from(current.current).slice(0,-1).join('');setName(current.current);rewrite.current=window.setTimeout(erase,55);}else rewrite.current=window.setTimeout(()=>write(0),130);};
  const letters=Array.from(target);
  const write=(i:number)=>{if(i<letters.length){current.current+=letters[i];setName(current.current);rewrite.current=window.setTimeout(()=>write(i+1),next?130:85);}else{setChinese(next);rewrite.current=window.setTimeout(()=>{busy.current=false;setTyping(false);},250);}};
  rewrite.current=window.setTimeout(erase,140);
 };
 const role=lang==='zh'?'軟體工程師 / 護理師':'Software engineer / Registered nurse';
 return <div className="name-block"><button ref={portrait} type="button" className="portrait-wrap" aria-label={lang==='zh'?'Eric 肖像；按 Enter 切換姓名':'Portrait of Eric; press Enter to change name'} data-afterimage={flash?'true':'false'}
 onDoubleClick={()=>{if(performance.now()-lastTouch.current>650)changeName();}}
 onPointerDown={e=>{if(e.pointerType==='touch'&&e.isPrimary)down.current={x:e.clientX,y:e.clientY};}}
 onPointerCancel={()=>{down.current=null;tap.current=null;}}
 onPointerUp={e=>{if(e.pointerType!=='touch'||!e.isPrimary)return;const start=down.current;down.current=null;if(!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)>12){tap.current=null;return;}const now=performance.now(),prev=tap.current;if(prev&&now-prev.at<380&&Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<24){tap.current=null;lastTouch.current=now;changeName();}else tap.current={x:e.clientX,y:e.clientY,at:now};}}
 onKeyDown={e=>{if(!e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();changeName();}}}>
  <img src={base+'portrait.webp'} alt="Che-Hao (Eric) Tung" className="portrait" decoding="async" fetchPriority="high" draggable={false}/>
  <img ref={alternate} className="portrait-son" src={SON_SRC} alt="" aria-hidden="true" decoding="async" draggable={false} data-visible={flash?'true':'false'}/>
 </button><div className="profile-name"><h1 className="identity-name" aria-label={chinese?ZH:EN} data-rewriting={typing?'true':'false'}><span className="identity-reserve" aria-hidden="true">{EN}</span><span className="identity-ink" aria-hidden="true">{name}{typing&&<span className="caret identity-caret">_</span>}</span></h1><p className="role">{chinese?<AmbiguousRole/>:role}</p></div></div>;
}

/** Only the profession changes. Keep the sentence and its width stable. */
function AmbiguousRole(){
 const [phase,setPhase]=useState<'engineer'|'nurse'>('engineer'),[reducedMotion,setReducedMotion]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const root=useRef<HTMLSpanElement>(null);
 useEffect(()=>{
  const node=root.current;if(!node)return;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,timer=0,step=0;
  // Uneven, restrained substitutions evoke a terminal unable to settle on a label.
  const durations=[1650,240,1100,280,1900,410,1250];
  const stop=()=>clearTimeout(timer);
  const start=()=>{stop();setReducedMotion(reduced.matches);if(!visible||document.hidden||reduced.matches)return;const next=()=>{setPhase(p=>p==='engineer'?'nurse':'engineer');timer=window.setTimeout(next,durations[++step%durations.length]);};timer=window.setTimeout(next,durations[step%durations.length]);};
  const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);start();},{threshold:.5});observer.observe(node);
  reduced.addEventListener('change',start);document.addEventListener('visibilitychange',start);
  return()=>{clearTimeout(timer);observer.disconnect();reduced.removeEventListener('change',start);document.removeEventListener('visibilitychange',start);};
 },[]);
 return <span ref={root} className="ambiguous-role" aria-label="Ceci n’est ni un ingénieur ni un infirmier"><span aria-hidden="true">Ceci n’est pas {!reducedMotion?<span className="role-word"><span className="role-reserve" aria-hidden="true">un ingénieur</span><span className="role-ink">{phase==='engineer'?'un ingénieur':'un infirmier'}</span></span>:<span className="role-static">un ingénieur / un infirmier</span>}</span></span>;
}
