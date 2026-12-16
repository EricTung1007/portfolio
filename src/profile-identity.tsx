import {useEffect,useRef,useState} from 'react';
import {discover} from './visitor-memory.js';
import {portraitEncounter,consumePortrait,PORTRAIT_DWELL,PORTRAIT_FLASH,PORTRAIT_RETURN_GAP,PORTRAIT_COOLDOWN} from './portrait-memory.js';
import {SON_SRC} from './hidden-layer.js';
import {scrambleRolePhrase,rolePhrase,roleLead,roleLabel,roleBoth,ROLE_TRANSITION_MS,type Profession} from './role-scramble.js';
import {startRewrite} from './rewrite-text.js';
type Lang='en'|'zh';
const EN='Eric Tung',REAL_EN='Che-Hao,Tung',ZH='董哲豪';let rememberedChinese=false;
const plainRole=(lang:Lang)=>lang==='zh'?'軟體工程師 / 護理師':'Software engineer / Registered nurse';
/** The portrait accessory follows the visitor's actual local calendar, independently of festival previews. */
const wearsHat=(now=new Date())=>now.getMonth()===11;
/** The first phrase of the covered subtitle, which is where its rewrite ends. */
const coveredRole=(lang:Lang)=>roleLead(lang)+rolePhrase('ENGINEER',lang);
export function ProfileIdentity({lang,base}:{lang:Lang;base:string}){
 const realName=lang==='zh'?ZH:REAL_EN,latestReal=useRef(realName);latestReal.current=realName;
 const portrait=useRef<HTMLButtonElement>(null),alternate=useRef<HTMLImageElement>(null);
 const [flash,setFlash]=useState(false),[covered,setCovered]=useState(rememberedChinese),[chinese,setChinese]=useState(rememberedChinese),[typing,setTyping]=useState(false),[name,setName]=useState(rememberedChinese?realName:EN);
 const [hat,setHat]=useState(wearsHat);
 useEffect(()=>{
  let timer=0;
  const sync=()=>{clearTimeout(timer);const now=new Date();setHat(wearsHat(now));
   const midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
   timer=window.setTimeout(sync,Math.max(1,midnight.getTime()-now.getTime()));};
  sync();window.addEventListener('focus',sync);document.addEventListener('visibilitychange',sync);
  return()=>{clearTimeout(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',sync);};
 },[]);
 const rewrite=useRef(0),busy=useRef(false),current=useRef(rememberedChinese?realName:EN);
 // The subtitle is rewritten with the name: same phases, same end. These hold what it shows right now.
 const [roleText,setRoleText]=useState(''),roleCur=useRef(''),roleStop=useRef<()=>void>(()=>{}),ambient=useRef(coveredRole(lang));
 useEffect(()=>{
  let frame=0,poll=0,visibleSince=0,flashAt=0,lastFlash=-Infinity,awaySince=0,returnReady=portraitEncounter()==='seen',ready=false,disposed=false,dwell=PORTRAIT_DWELL;
  const img=alternate.current;if(img)void img.decode().then(()=>{ready=true;wake();}).catch(()=>{});
  const isVisible=()=>{const el=portrait.current;if(!el||document.hidden||document.documentElement.dataset.gravity||document.documentElement.dataset.secretScene)return false;const r=el.getBoundingClientRect(),top=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0;
   if(r.width<=0||r.height<=0)return false;const area=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,top));if(area<r.width*r.height*.75)return false;
   const at=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!at&&el.contains(at);
  };
  function tick(now:number){
   frame=0;if(disposed)return;
   // Explicit portrait selection takes precedence over the brief afterimage.
   if(rememberedChinese){flashAt=0;visibleSince=0;setFlash(false);return;}
   if(flashAt){if(!isVisible()||now-flashAt>=PORTRAIT_FLASH){flashAt=0;setFlash(false);}else{frame=requestAnimationFrame(tick);return;}}
   const state=portraitEncounter();
   if(state==='idle'){visibleSince=0;return;}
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
  const memoryClear=()=>{rememberedChinese=false;setCovered(false);busy.current=false;clearTimeout(rewrite.current);roleStop.current();current.current=EN;setName(EN);setChinese(false);setTyping(false);setFlash(false);flashAt=0;visibleSince=0;returnReady=false;awaySince=0;lastFlash=-Infinity;};
  window.addEventListener('portfolio-portrait-encounter',wake);window.addEventListener('portfolio-memory-cleared',memoryClear);document.addEventListener('visibilitychange',wake);wake();
  return()=>{disposed=true;clearTimeout(poll);cancelAnimationFrame(frame);window.removeEventListener('scroll',onViewport);window.removeEventListener('resize',onViewport);window.removeEventListener('portfolio-portrait-encounter',wake);window.removeEventListener('portfolio-memory-cleared',memoryClear);document.removeEventListener('visibilitychange',wake);};
 },[]);
 useEffect(()=>{const settle=()=>{if(busy.current&&(document.hidden||document.documentElement.dataset.gravity||document.documentElement.dataset.secretScene)){clearTimeout(rewrite.current);roleStop.current();busy.current=false;current.current=rememberedChinese?latestReal.current:EN;setName(current.current);setChinese(rememberedChinese);setTyping(false);}};document.addEventListener('visibilitychange',settle);const observer=new MutationObserver(settle);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-gravity','data-secret-scene']});return()=>{clearTimeout(rewrite.current);roleStop.current();observer.disconnect();document.removeEventListener('visibilitychange',settle);};},[]);
 useEffect(()=>{if(!rememberedChinese)return;clearTimeout(rewrite.current);roleStop.current();busy.current=false;current.current=realName;setName(realName);setChinese(true);setTyping(false);},[realName]);
 // A language change during a rewrite would finish it in the wrong language: settle it in the new one.
 useEffect(()=>{if(!busy.current)return;clearTimeout(rewrite.current);roleStop.current();busy.current=false;current.current=rememberedChinese?latestReal.current:EN;setName(current.current);setChinese(rememberedChinese);setTyping(false);},[lang]);
 const changeName=()=>{
  clearTimeout(rewrite.current);roleStop.current();
  // What the subtitle shows now, read before anything changes: typed text, the live scramble, or the plain line.
  const roleFrom=busy.current?roleCur.current:chinese?ambient.current:plainRole(lang);
  const next=!rememberedChinese,target=next?realName:EN,roleTo=next?coveredRole(lang):plainRole(lang);rememberedChinese=next;setCovered(next);setFlash(false);
  if(next)discover('portrait');
  window.dispatchEvent(new Event('portfolio-portrait-encounter'));
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){busy.current=false;setTyping(false);current.current=target;setName(target);setChinese(next);return;}
  busy.current=true;setTyping(true);
  const erase=()=>{if(current.current){current.current=Array.from(current.current).slice(0,-1).join('');setName(current.current);rewrite.current=window.setTimeout(erase,55);}else rewrite.current=window.setTimeout(()=>write(0),130);};
  const letters=Array.from(target);
  const write=(i:number)=>{if(i<letters.length){current.current+=letters[i];setName(current.current);rewrite.current=window.setTimeout(()=>write(i+1),next?130:85);}else{setChinese(next);rewrite.current=window.setTimeout(()=>{busy.current=false;setTyping(false);},250);}};
  rewrite.current=window.setTimeout(erase,140);
  // Same erase, pause and write phases as the name, so both lines finish together.
  const step=next?130:85,pace=(text:string)=>Array.from(text).length*14;
  roleCur.current=roleFrom;setRoleText(roleFrom);
  roleStop.current=startRewrite({from:roleFrom,to:roleTo,delay:140,erase:Math.max(Array.from(current.current).length*55,pace(roleFrom)),gap:130,write:Math.max(letters.length*step,pace(roleTo)),onFrame:text=>{roleCur.current=text;setRoleText(text);},onDone:()=>{}});
 };
 return <div className="name-block"><button ref={portrait} type="button" className="portrait-wrap" aria-label={lang==='zh'?'Eric 肖像；點擊或按 Enter 切換肖像及姓名':'Portrait of Eric; click or press Enter to switch portrait and name'} aria-pressed={covered} data-covered={covered?'true':'false'} data-afterimage={flash&&!covered?'true':'false'}
 onClick={changeName}>
  <img src={base+'portrait.webp'} alt="Che-Hao (Eric) Tung" className="portrait" decoding="async" {...{fetchpriority:'high'}} draggable={false}/>
  <img ref={alternate} className="portrait-son" src={SON_SRC} alt="" aria-hidden="true" decoding="async" draggable={false} data-visible={flash&&!covered?'true':'false'}/>
  <img className="portrait-selected" src={base+'portrait-selected.webp'} alt="" aria-hidden="true" decoding="async" draggable={false} data-visible={covered?'true':'false'}/>
  {hat&&<img className="portrait-hat" src={base+'accessories/christmas-hat.png'} alt="" aria-hidden="true" decoding="async" draggable={false}/>}
 </button><div className="profile-name"><h1 className="identity-name" aria-label={chinese?realName:EN} data-rewriting={typing?'true':'false'}><span className="identity-reserve" aria-hidden="true">{REAL_EN}</span><span className="identity-ink" aria-hidden="true">{name}{typing&&<span className="caret identity-caret">_</span>}</span></h1><p className="role">{typing?<TypedRole text={roleText} lang={lang} label={covered?roleLabel(lang):plainRole(lang)}/>:chinese?<AmbiguousRole key={lang} lang={lang} shown={ambient}/>:plainRole(lang)}</p></div></div>;
}

/** The fixed sentence stays legible while the complete role phrase resolves. */
function AmbiguousRole({lang,shown}:{lang:Lang;shown:{current:string}}){
 const [display,setDisplay]=useState<{role:Profession;text:string;scrambling:boolean}>({role:'ENGINEER',text:rolePhrase('ENGINEER',lang),scrambling:false});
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
    setDisplay({role:target,text:scrambleRolePhrase(target,p,Math.random,lang),scrambling:p<1});
    if(p<1)timer=window.setTimeout(tick,45);else hold();
   };tick();
  }
  const sync=()=>{stop();setReducedMotion(reduced.matches);
   setDisplay({role,text:rolePhrase(role,lang),scrambling:false});
   if(visible&&!document.hidden&&!reduced.matches&&!document.documentElement.dataset.gravity&&!document.documentElement.dataset.secretScene)hold();
  };
  const observer=new IntersectionObserver(entries=>{const next=entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.5);if(next!==visible){visible=next;sync();}},{threshold:.5});
  observer.observe(node);const sceneObserver=new MutationObserver(sync);sceneObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-gravity','data-secret-scene']});reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  return()=>{stop();observer.disconnect();sceneObserver.disconnect();reduced.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);};
 },[]);
 // The subtitle's own rewrite starts from exactly this text when the cover is lifted.
 shown.current=roleLead(lang)+(reducedMotion?roleBoth(lang):display.text);
 return <span ref={root} className="ambiguous-role" lang={lang==='zh'?'zh-Hant':'en'} aria-label={roleLabel(lang)}><span aria-hidden="true">{roleLead(lang)}{!reducedMotion?<span className="role-word"><span className="role-reserve">{rolePhrase('ENGINEER',lang)}</span><span className="role-ink role-letters" data-scrambling={display.scrambling}>{display.text}</span></span>:<span className="role-static">{roleBoth(lang)}</span>}</span></span>;
}

/** The subtitle while it is being rewritten. It looks like the line on either side of the rewrite. */
function TypedRole({text,lang,label}:{text:string;lang:Lang;label:string}){
 const lead=roleLead(lang),covered=text.length>lead.length&&text.startsWith(lead);
 return <span className="ambiguous-role role-typed" lang={lang==='zh'?'zh-Hant':'en'}><span className="sr-only">{label}</span><span aria-hidden="true">{covered?<>{lead}<span className="role-letters">{text.slice(lead.length)}</span></>:text}<span className="caret identity-caret">_</span></span></span>;
}
