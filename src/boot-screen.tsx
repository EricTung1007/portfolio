import {useEffect,useLayoutEffect,useRef} from 'react';
import {BOOT_FULL,setBootLevel,bootBegin,bootSettle,bootHurry,bootSettled,bootEnd} from './boot-state.js';
import {lastVisit} from './visitor-memory.js';
import {inspectBrowserCapability} from './browser-capability.js';
import {publicChecksum} from './easter-eggs.js';
import {warmUp,warmStatus} from './warmup.js';
import {activeGreeting} from './season-state.js';
type Lang='en'|'zh';
export const BOOT_KEY='eric_boot_v1';
/** First visit only, on the home route, for a real person who accepts motion. The reboot command clears the key. */
export function shouldBoot(home:boolean){
 if(!home||typeof window==='undefined'||navigator.webdriver||matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
 try{return !localStorage.getItem(BOOT_KEY);}catch{return false;}
}
const esc=(s:string)=>s.replace(/[&<>]/g,c=>c==='&'?'&amp;':c==='<'?'&lt;':'&gt;');
const tag=(kind:'ok'|'warn'|'dim',text:string)=>`<b class="${kind}">${text}</b>`;
type Result={value:string;mark:'OK'|'WARN'|'--'};
type Step={label:string;run:()=>Promise<Result>|Result;count?:number};
const days=(ms:number)=>Math.max(0,Math.round(ms/864e5));

export function BootScreen({lang,lead=0,onHandoff,onDone}:{lang:Lang;lead?:number;onHandoff:()=>void;onDone:()=>void}){
 const root=useRef<HTMLDivElement>(null),screen=useRef<HTMLPreElement>(null),probe=useRef<HTMLSpanElement>(null);
 // The page behind (header, footer, cursors) stays out of the way while the firmware runs.
 useLayoutEffect(()=>{document.documentElement.dataset.boot='1';return()=>{delete document.documentElement.dataset.boot;};},[]);
 useEffect(()=>{
  const pre=screen.current,host=root.current,meter=probe.current;if(!pre||!host||!meter)return;
  let skipped=false,gone=false,pump=0,done=0;
  const sleep=(ms:number)=>skipped?Promise.resolve():new Promise<void>(r=>setTimeout(r,ms));
  const skip=()=>{skipped=true;bootHurry(320);};
  const events=['keydown','pointerdown','wheel','touchstart'] as const;
  events.forEach(e=>window.addEventListener(e,skip,{capture:true,passive:true}));
  // Real facts, gathered up front so every line prints something true.
  const gpu=inspectBrowserCapability();
  warmUp();
  const cached=(async()=>{try{return (await caches.keys()).some(k=>/webllm/i.test(k));}catch{return null;}})();
  const mem=(navigator as Navigator&{deviceMemory?:number}).deviceMemory;
  const festival=activeGreeting(),visit=lastVisit(),dpr=Math.round((devicePixelRatio||1)*100)/100;
  const steps:Step[]=[
   {label:'CPU',run:()=>({value:(navigator.hardwareConcurrency||1)+' threads',mark:'OK'})},
   {label:'MEMORY',count:mem?mem*1024:0,run:()=>mem?{value:mem+' GB',mark:'OK'}:{value:'not reported',mark:'--'}},
   {label:'DISPLAY',run:()=>({value:innerWidth+'x'+innerHeight+' @'+dpr+'x',mark:'OK'})},
   {label:'GPU',run:async()=>{const c=await gpu;return c.gpuAvailable?{value:'WebGPU'+(c.supportsF16?' f16':''),mark:'OK'}:{value:'none, records only',mark:'WARN'};}},
   {label:'MODEL CACHE',run:async()=>{const c=await cached;return c===null?{value:'unavailable',mark:'--'}:c?{value:'weights found',mark:'OK'}:{value:'empty',mark:'--'};}},
   {label:'LOCALE',run:()=>({value:(document.documentElement.lang||navigator.language)+' / '+(document.documentElement.dataset.theme||'light'),mark:'OK'})},
   {label:'NETWORK',run:()=>navigator.onLine?{value:'online',mark:'OK'}:{value:'offline, records local',mark:'WARN'}},
   {label:'PROFILE',run:()=>({value:'sig 0x'+publicChecksum(),mark:'OK'})},
   // Read, never awaited: the line reports what the warm-up really finished, and boot does not wait for it.
   {label:'PREFETCH',run:()=>{const {done,total}=warmStatus();return total===0?{value:'saver on, skipped',mark:'--'}:done>=total?{value:done+'/'+total+' ready',mark:'OK'}:{value:done+'/'+total+', rest follows',mark:'--'};}},
   {label:'ORACLE',run:()=>({value:'0x2A',mark:'OK'})},
   {label:'VISITOR',run:()=>visit?{value:days(Date.now()-visit.at)<1?'back today':'back after '+days(Date.now()-visit.at)+' d',mark:'OK'}:{value:'first boot',mark:'OK'}},
  ];
  // Only on a festival, and only the real calendar's word for it. Other days print no line.
  if(festival)steps.push({label:'CALENDAR',run:()=>({value:festival.label,mark:'OK'})});
  const cw=meter.getBoundingClientRect().width||7.2,cols=Math.max(34,Math.min(64,Math.floor((host.clientWidth-56)/cw)));
  pre.style.width=cols+'ch';
  // Wide line spacing lets the ball show between the lines. The spacing is the largest that still fits every line on this screen.
  const LINES=steps.length+9,fit=()=>{const cs=getComputedStyle(host),room=host.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-30;pre.style.lineHeight=Math.max(16,Math.min(44,Math.floor(room/LINES)))+'px';};
  fit();window.addEventListener('resize',fit);
  const lines:string[]=[];let live='',cursor=true;
  const paint=()=>{pre.innerHTML=lines.concat([live]).join('\n')+(cursor&&!gone?tag('dim','_'):'');};
  const bar='+'+'-'.repeat(cols-2)+'+',title='ERIC.EXE FIRMWARE',rev='REV 2026.12',pad=' '.repeat(Math.max(1,cols-4-title.length-rev.length));
  const tick=()=>{window.dispatchEvent(new Event('portfolio-route-frame'));pump=requestAnimationFrame(tick);};
  const run=async()=>{
   bootBegin(lead?460:0);tick();await sleep(lead);
   lines.push(bar);paint();await sleep(70);lines.push('| '+title+pad+rev+' |');paint();await sleep(50);lines.push(bar,'');paint();await sleep(120);
   for(const step of steps){
    for(let i=1;i<=step.label.length;i++){live=esc(step.label.slice(0,i));paint();await sleep(5);}
    const pending=Promise.resolve(step.run());
    if(step.count){const total=step.count,ticks=6;for(let i=1;i<=ticks;i++){const n=Math.round(total*i/ticks);live=esc(step.label)+' '+tag('dim',String(n).padStart(String(total).length,' ')+' MB');paint();await sleep(30);}}
    const dotsTotal=Math.max(2,cols-step.label.length-24);
    for(let i=1;i<=4;i++){live=esc(step.label)+' '+tag('dim','.'.repeat(Math.round(dotsTotal*i/4)));paint();await sleep(12);}
    const t0=performance.now(),spin='|/-\\';let k=0;
    const result=await Promise.race([pending,sleep(900).then(()=>({value:'timeout',mark:'--'} as Result))]);
    while(performance.now()-t0<40&&!skipped){live=esc(step.label)+' '+tag('dim','.'.repeat(dotsTotal))+' '+tag('dim',spin[k++%4]);paint();await sleep(20);}
    const mark=result.mark==='OK'?tag('ok','[ OK ]'):result.mark==='WARN'?tag('warn','[WARN]'):tag('dim','[ -- ]');
    const room=Math.max(2,cols-step.label.length-result.value.length-9);
    lines.push(esc(step.label)+' '+tag('dim','.'.repeat(room))+' '+esc(result.value)+' '+mark);live='';paint();setBootLevel(BOOT_FULL*(steps.indexOf(step)+1)/steps.length);await sleep(18);
   }
   lines.push('');paint();
   // The progress bar is the hand-off to the page, not a fake measure of work.
   const width=cols-9;for(let i=0;i<=width;i++){live='['+'#'.repeat(i)+tag('dim','.'.repeat(width-i))+'] '+String(Math.round(i/width*100)).padStart(3,' ')+'%';paint();await sleep(9);}
   lines.push(live,'','> BOOT eric.exe');live='';cursor=false;paint();
   // Loaded: the 8 turns from facing the audience to its real starting pose.
   bootSettle(skipped?320:1100);
   while(!bootSettled())await new Promise<void>(r=>setTimeout(r,30));
   await sleep(120);
   // Hand-off: the ball is at rest on its real pose; the text wipes upward, the page fades in and begins to build.
   // The frame ticks keep running through the wipe: the ball's text cut follows the wiped text and is released with it.
   gone=true;bootEnd();delete document.documentElement.dataset.boot;host.dataset.wipe='1';onHandoff();
   try{localStorage.setItem(BOOT_KEY,String(Date.now()));}catch{/* storage is optional */}
   done=window.setTimeout(onDone,520);
  };
  void run();
  return()=>{events.forEach(e=>window.removeEventListener(e,skip,{capture:true}));window.removeEventListener('resize',fit);cancelAnimationFrame(pump);window.clearTimeout(done);bootEnd();
   // The boot text is gone from the page; cut the ball once more so no stale text-shaped hole is left in it.
   window.dispatchEvent(new Event('portfolio-route-frame'));};
 },[]);
 return <div ref={root} className="boot" aria-hidden="true"><span ref={probe} className="boot-probe">M</span><pre ref={screen}/><div className="boot-skip">{lang==='zh'?'按任意鍵略過':'PRESS ANY KEY TO SKIP'}</div></div>;
}
