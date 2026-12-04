import {useEffect,useRef,useState} from 'react';
import {discover} from './visitor-memory.js';
import {portraitEncounter,consumePortrait,PORTRAIT_DWELL,PORTRAIT_FLASH,PORTRAIT_RETURN_GAP,PORTRAIT_COOLDOWN} from './portrait-memory.js';
import {SON_SRC} from './hidden-layer.js';
import {scrambleRole,roleArticle,ROLE_TRANSITION_MS,type Profession} from './role-scramble.js';
type Lang='en'|'zh';
const EN='Eric Tung',ZH='董哲豪';let rememberedChinese=false,rememberedCovered=false;
export function ProfileIdentity({lang,base}:{lang:Lang;base:string}){
 const portrait=useRef<HTMLButtonElement>(null),alternate=useRef<HTMLImageElement>(null),lastTouch=useRef(-Infinity),tap=useRef<{x:number;y:number;at:number}|null>(null),down=useRef<{x:number;y:number}|null>(null);
 const [flash,setFlash]=useState(false),[covered,setCovered]=useState(rememberedCovered),[chinese,setChinese]=useState(rememberedChinese),[typing,setTyping]=useState(false),[name,setName]=useState(rememberedChinese?ZH:EN);
 const rewrite=useRef(0),busy=useRef(false),current=useRef(rememberedChinese?ZH:EN);
 useEffect(()=>{
  let frame=0,poll=0,visibleSince=0,flashAt=0,lastFlash=-Infinity,awaySince=0,returnReady=portraitEncounter()==='seen',ready=false,disposed=false,dwell=PORTRAIT_DWELL;
  const img=alternate.current;if(img)void img.decode().then(()=>{ready=true;wake();}).catch(()=>{});
  const isVisible=()=>{const el=portrait.current;if(!el||document.hidden||document.documentElement.dataset.gravity||document.documentElement.dataset.secretScene)return false;const r=el.getBoundingClientRect(),top=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0;
   if(r.width<=0||r.height<=0)return false;const area=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,top));if(area<r.width*r.height*.75)return false;
   const at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!at&&el.contains(at);
  };
  function tick(now:number){
   frame=0;if(disposed)return;
   if(flashAt){if(!isVisible()||now-flashAt>=PORTRAIT_FLASH){flashAt=0;setFlash(false);}else{frame=requestAnimationFrame(tick);return;}}
   const state=portraitEncounter();
   if(state==='idle'||rememberedCovered){visibleSince=0;return;}
   if(ready&&isVisible()){
    if(awaySince&&now-awaySince>=PORTRAIT_RETURN_GAP)returnReady=true;awaySince=0;
    if(state==='armed'||returnReady){
     if(!visibleSince){visibleSince=now;dwell=PORTRAIT_DWELL+Math.random()*240-100;}
     if(now-visibleSince>=dwell&&now-lastFlash>=PORTRAIT_COOLDOWN){
      visibleSince=0;returnReady=false;lastFlash=now;flashAt=now;consumePortrait();setFlash(true);discover('portrait');if(!frame)frame=requestAnimationFrame(tick);return;
     }
    }
   }else{visibleSince=0;if(!awaySince)awaySince=now;if(now-awaySince>=PORTRAIT_RETURN_GAP)returnReady=true;}
   if(portrait.current)portrait.current.dataset.returnReady=String(returnReady);
   // Only poll while the portrait is eligible. Nothing flashes while simply staring at it.
   if(visibleSince)frame=requestAnimationFrame(tick);else poll=window.setTimeout(()=>{poll=0;wake();},140);
  }
  function wake(){if(disposed)return;clearTimeout(poll);poll=0;if(!frame&&(portraitEncounter()!=='idle'||flashAt))frame=requestAnimationFrame(tick);}
  const onViewport=()=>{if(portraitEncounter()!=='idle'&&!isVisible()&&!awaySince)awaySince=performance.now();wake();};
  window.addEventListener('scroll',onViewport,{passive:true});window.addEventListener('resize',onViewport,{passive:true});
  const memoryClear=()=>{rememberedChinese=false;rememberedCovered=false;setCovered(false);busy.current=false;clearTimeout(rewrite.current);current.current=EN;setName(EN);setChinese(false);setTyping(false);setFlash(false);flashAt=0;visibleSince=0;returnReady=false;awaySince=0;lastFlash=-Infinity;};
  window.addEventListener('portfolio-portrait-encounter',wake);window.addEventListener('portfolio-memory-cleared',memoryClear);document.addEventListener('visibilitychange',wake);wake();
  return()=>{disposed=true;clearTimeout(poll);cancelAnimationFrame(frame);window.removeEventListener('scroll',onViewport);window.removeEventListener('resize',onViewport);window.removeEventListener('portfolio-portrait-encounter',wake);window.removeEventListener('portfolio-memory-cleared',memoryClear);document.removeEventListener('visibilitychange',wake);};
 },[]);
 useEffect(()=>{const settle=()=>{if(busy.current&&(document.hidden||document.documentElement.dataset.gravity||document.documentElement.dataset.secretScene)){clearTimeout(rewrite.current);busy.current=false;current.current=rememberedChinese?ZH:EN;setName(current.current);setChinese(rememberedChinese);setTyping(false);}};document.addEventListener('visibilitychange',settle);const observer=new MutationObserver(settle);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-gravity','data-secret-scene']});return()=>{clearTimeout(rewrite.current);observer.disconnect();document.removeEventListener('visibilitychange',settle);};},[]);
 const changeName=()=>{
  clearTimeout(rewrite.current);
  const next=!rememberedChinese,target=next?ZH:EN;rememberedChinese=next;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){busy.current=false;setTyping(false);current.current=target;setName(target);setChinese(next);return;}
  busy.current=true;setTyping(true);
  const erase=()=>{if(current.current){current.current=Array.from(current.current).slice(0,-1).join('');setName(current.current);rewrite.current=window.setTimeout(erase,55);}else rewrite.current=window.setTimeout(()=>write(0),130);};
  const letters=Array.from(target);
  const write=(i:number)=>{if(i<letters.length){current.current+=letters[i];setName(current.current);rewrite.current=window.setTimeout(()=>write(i+1),next?130:85);}else{setChinese(next);rewrite.current=window.setTimeout(()=>{busy.current=false;setTyping(false);},250);}};
  rewrite.current=window.setTimeout(erase,140);
 };
 const togglePortrait=()=>{
  rememberedCovered=!rememberedCovered;setCovered(rememberedCovered);setFlash(false);
  if(rememberedCovered)discover('portrait');
  changeName();
  window.dispatchEvent(new Event('portfolio-portrait-encounter'));
 };
 const role=lang==='zh'?'軟體工程師 / 護理師':'Software engineer / Registered nurse';
 return <div className="name-block"><button ref={portrait} type="button" className="portrait-wrap" aria-label={lang==='zh'?'Eric 肖像；切換遮臉肖像與姓名':'Portrait of Eric; toggle covered portrait and name'} aria-pressed={covered} data-covered={String(covered)} data-afterimage={flash?'true':'false'}
 onDoubleClick={()=>{if(performance.now()-lastTouch.current>650)togglePortrait();}}
 onPointerDown={e=>{if(e.pointerType==='touch'&&e.isPrimary)down.current={x:e.clientX,y:e.clientY};}}
 onPointerCancel={()=>{down.current=null;tap.current=null;}}
 onPointerUp={e=>{if(e.pointerType!=='touch'||!e.isPrimary)return;const start=down.current;down.current=null;if(!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)>12){tap.current=null;return;}const now=performance.now(),prev=tap.current;if(prev&&now-prev.at<380&&Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<24){tap.current=null;lastTouch.current=now;togglePortrait();}else tap.current={x:e.clientX,y:e.clientY,at:now};}}
 onKeyDown={e=>{if(!e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();togglePortrait();}}}>
  <img src={base+'portrait.webp'} alt="Che-Hao (Eric) Tung" className="portrait" decoding="async" fetchPriority="high" draggable={false}/>
  <img ref={alternate} className="portrait-son" src={SON_SRC} alt="" aria-hidden="true" decoding="async" draggable={false} data-visible={covered||flash?'true':'false'}/>
 </button><div className="profile-name"><h1 className="identity-name" aria-label={chinese?ZH:EN} data-rewriting={typing?'true':'false'}><span className="identity-reserve" aria-hidden="true">{EN}</span><span className="identity-ink" aria-hidden="true">{name}{typing&&<span className="caret identity-caret">_</span>}</span></h1><p className="role">{chinese?<AmbiguousRole/>:role}</p></div></div>;
}

/** The fixed sentence stays legible while the profession resolves from random letters. */
function AmbiguousRole(){
 const [display,setDisplay]=useState<{role:Profession;text:string;scrambling:boolean}>({role:'ENGINEER',text:'ENGINEER',scrambling:false});
 const [reducedMotion,setReducedMotion]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const root=useRef<HTMLSpanElement>(null);
 useEffect(()=>{
  const node=root.current;if(!node)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,timer=0,step=0,role:Profession='ENGINEER';
  const holds=[1650,1450,1900,1550];
  const stop=()=>{clearTimeout(timer);timer=0;};
  const hold=()=>{timer=window.setTimeout(transition,holds[step++%holds.length]);};
  function transition(){
   const target:Profession=role==='ENGINEER'?'NURSE':'ENGINEER',from=performance.now();
   role=target;
   const tick=()=>{const p=Math.min(1,(performance.now()-from)/ROLE_TRANSITION_MS);
    setDisplay({role:target,text:scrambleRole(target,p),scrambling:p<1});
    if(p<1)timer=window.setTimeout(tick,45);else hold();
   };tick();
  }
  const sync=()=>{stop();setReducedMotion(reduced.matches);
   setDisplay({role,text:role,scrambling:false});
   if(visible&&!document.hidden&&!reduced.matches&&!document.documentElement.dataset.gravity&&!document.documentElement.dataset.secretScene)hold();
  };
  const observer=new IntersectionObserver(entries=>{const next=entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.5);if(next!==visible){visible=next;sync();}},{threshold:.5});
  observer.observe(node);const sceneObserver=new MutationObserver(sync);sceneObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-gravity','data-secret-scene']});reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  return()=>{stop();observer.disconnect();sceneObserver.disconnect();reduced.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);};
 },[]);
 return <span ref={root} className="ambiguous-role" lang="en" aria-label="This is not an engineer. This is not a nurse."><span aria-hidden="true">This is not {!reducedMotion?<span className="role-word"><span className="role-reserve">an engineer</span><span className="role-ink" data-scrambling={display.scrambling}><span className="role-article">{roleArticle(display.role)}</span>{' '}<span className="role-letters">{display.text.toLowerCase()}</span></span></span>:<span className="role-static">an engineer / a nurse</span>}</span></span>;
}
