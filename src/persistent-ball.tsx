import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {EightBall,type BallStream} from './eight-ball.js';
import {ballOpacity,type BallScroll} from './ball-scroll.js';
import {protectedRects} from './trace-protection.js';
type Lang='en'|'zh';
type State='idle'|'loading'|'thinking'|'ready'|'error';

/** A single mounted canvas and pose across all ordinary routes. Layout slots
 * reserve space only; they never own a second renderer. */
export function PersistentBall({view,lang,state,stream,loadProgress}:{view:string;lang:Lang;state:State;stream:BallStream;loadProgress:number}){
 const holder=useRef<HTMLDivElement>(null),motion=useRef<BallScroll>({distance:0,decorative:view!=='home'&&view!=='chat'||view==='home'&&scrollY>24});
 const [decorative,setDecorative]=useState(motion.current.decorative),[roll,setRoll]=useState(0);
 const route=useRef(view);route.current=view;
 const lastTop=useRef<number|null>(null);
 const home=view==='home',ai=view==='chat';
 useLayoutEffect(()=>{
  const node=holder.current;if(!node)return;
  let frame=0,maskFrame=0,lastY=scrollY,baselineReady=false,disposed=false,lastMask='',routeMotion:Animation|null=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const original=node.querySelector<HTMLCanvasElement>('canvas');if(original){original.style.maskImage='';original.style.webkitMaskImage='';}
  const blocked=()=>!!(document.documentElement.dataset.gravity||document.documentElement.dataset.secretScene||document.documentElement.dataset.ballSummon);
  const mask=()=>{
   maskFrame=0;if(disposed)return;
   const canvas=node.querySelector<HTMLCanvasElement>('canvas');
   if(!canvas)return;
   if(!motion.current.decorative||blocked()){if(lastMask){canvas.style.maskImage='';canvas.style.webkitMaskImage='';lastMask='';}node.dataset.maskRects='0';return;}
   const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
   // Use the same real text-line geometry as the global cursor trace.
   // The actual ASCII surface stays intact for scene captures.
   const cuts=protectedRects(false).filter(b=>b.right>r.left&&b.left<r.right&&b.bottom>r.top&&b.top<r.bottom).map(b=>{
    const x=Math.max(0,b.left-r.left-3),y=Math.max(0,b.top-r.top-2),w=Math.min(r.width-x,b.right-r.left+3-x),h=Math.min(r.height-y,b.bottom-r.top+2-y);
    return '<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="2" fill="black"/>';
   });
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+r.width+'" height="'+r.height+'" viewBox="0 0 '+r.width+' '+r.height+'"><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="'+r.width+'" height="'+r.height+'"><rect width="100%" height="100%" fill="white"/>'+cuts.join('')+'</mask><rect width="100%" height="100%" fill="white" mask="url(#m)"/></svg>';
   const url=cuts.length?'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")':'';
   if(url!==lastMask){canvas.style.maskImage=url;canvas.style.webkitMaskImage=url;lastMask=url;}node.dataset.maskRects=String(cuts.length);
  };
  const scheduleMask=()=>{if(!maskFrame)maskFrame=requestAnimationFrame(mask);};
  const update=()=>{
   frame=0;if(disposed)return;
   const y=Math.max(0,scrollY),canvas=node.querySelector<HTMLCanvasElement>('canvas');
   const chat=ai?document.querySelector<HTMLElement>('.ai-page .chat-scroll'):null;
   const slot=home?document.querySelector<HTMLElement>('.home .intro>.ball-slot'):null;
   const headerBottom=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0;
   const gap=parseFloat(getComputedStyle(node).getPropertyValue('--persistent-top-gap'))||0;
   // Resolve the CSS clamp via the default fixed anchor, not parseFloat of calc().
   const clearance=slot?slot.getBoundingClientRect().height-node.getBoundingClientRect().height:gap;
   const anchor=headerBottom+Math.max(0,clearance);
   const slotTop=slot?.getBoundingClientRect().top??headerBottom;
   const travel=home&&slot?Math.max(0,slotTop+y-headerBottom):0;
   if(home&&slot)node.style.setProperty('--home-ball-top',Math.max(anchor,slotTop+Math.max(0,clearance))+'px');
   else node.style.removeProperty('--home-ball-top');
   const top=node.getBoundingClientRect().top;
   if(!baselineReady&&lastTop.current!==null&&!reduced.matches&&!blocked()&&Math.abs(lastTop.current-top)>1){
    routeMotion=node.animate([{transform:'translate(-50%,'+(lastTop.current-top)+'px)'},{transform:'translate(-50%,0px)'}],{duration:240,easing:'ease-out'});
   }
   // Store the underlying layout position, not an animated transform.
   lastTop.current=home&&slot?Math.max(anchor,slotTop+Math.max(0,clearance)):node.offsetTop;
   const depth=ai?Math.max(0,chat?.scrollTop??0):home?Math.max(0,y-travel):y;
   const stageBottom=node.getBoundingClientRect().bottom,visibleBottom=(window.visualViewport?.offsetTop??0)+(window.visualViewport?.height??innerHeight);
   const composer=ai?document.querySelector<HTMLElement>('.ai-page .terminal-composer'):null;
   const crowded=ai&&((composer?.getBoundingClientRect().top??visibleBottom)<stageBottom+40||visibleBottom<stageBottom+72);
   const background=home?depth>24:ai?depth>24||crowded: true;
   const locked=blocked();
   if(baselineReady&&!locked&&!ai&&!reduced.matches&&!document.hidden)motion.current.distance+=y-lastY;
   lastY=y;baselineReady=true;
   if(motion.current.decorative!==background){motion.current.decorative=background;setDecorative(background);}
   node.dataset.background=String(background);
   node.style.setProperty('--ball-opacity',String(home||ai?crowded ? .075 : ballOpacity(depth,(canvas?.clientHeight??260)*.78):.075));
   node.dataset.depth=String(depth);node.dataset.crowded=String(crowded);
   node.dataset.scrollDistance=motion.current.distance.toFixed(3);
   node.inert=background||locked;
   if(node.inert&&node.contains(document.activeElement)) (document.activeElement as HTMLElement|null)?.blur();
   scheduleMask();
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
  // The ball sits above the scroll pane only while foreground-interactive.
  // Wheel input over it still scrolls the same conversation, not the document.
  const wheel=(e:WheelEvent)=>{if(!ai||blocked()||e.ctrlKey||!e.deltaY)return;const chat=document.querySelector<HTMLElement>('.ai-page .chat-scroll');if(!chat||chat.scrollHeight<=chat.clientHeight)return;const scale=e.deltaMode===1?16:e.deltaMode===2?chat.clientHeight:1;const before=chat.scrollTop;chat.scrollTop+=e.deltaY*scale;if(chat.scrollTop!==before&&e.cancelable)e.preventDefault();};
  node.addEventListener('wheel',wheel,{passive:false});
  // Route restoration may scroll in the parent layout effect. Establish the
  // new origin only after that effect; never count a route jump as a gesture.
  baselineReady=false;schedule();
  const scene=new MutationObserver(()=>{lastY=Math.max(0,scrollY);schedule();});scene.observe(document.documentElement,{attributes:true,attributeFilter:['data-gravity','data-secret-scene','data-ball-summon','data-theme','lang']});
  const resize=new ResizeObserver(schedule);resize.observe(node);resize.observe(document.body);const chatScroll=ai?document.querySelector('.ai-page .chat-scroll'):null;if(chatScroll)resize.observe(chatScroll);const intro=home?document.querySelector('.home .intro-copy'):null;if(intro)resize.observe(intro);
  const content=new MutationObserver(()=>{if(ai)schedule();else if(motion.current.decorative)scheduleMask();});
  const main=document.querySelector('main:not([hidden] main)');if(main)content.observe(main,{subtree:true,childList:true,characterData:true});
  window.addEventListener('scroll',schedule,{passive:true,capture:true});window.addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);
  void document.fonts.ready.then(()=>{if(!disposed)schedule();});
  return()=>{disposed=true;routeMotion?.cancel();node.removeEventListener('wheel',wheel);cancelAnimationFrame(frame);cancelAnimationFrame(maskFrame);scene.disconnect();resize.disconnect();content.disconnect();window.removeEventListener('scroll',schedule,true);window.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('scroll',schedule);document.removeEventListener('visibilitychange',schedule);reduced.removeEventListener('change',schedule);};
 },[view]);
 useEffect(()=>{const handler=()=>{if(route.current==='home'&&!motion.current.decorative&&!document.documentElement.dataset.gravity&&!document.documentElement.dataset.secretScene)setRoll(r=>r+1);};window.addEventListener('portfolio-roll',handler);return()=>window.removeEventListener('portfolio-roll',handler);},[]);
 return <div ref={holder} className="persistent-ball hero-object" data-context={ai?'ai':home?'home':'reading'} data-background={decorative} aria-hidden={decorative||undefined}><EightBall persistent lang={lang} decorative={decorative} scrollMotion={motion.current} state={ai?state:'idle'} stream={ai?stream:undefined} loadProgress={ai?loadProgress:0} roll={roll}/></div>;
}
