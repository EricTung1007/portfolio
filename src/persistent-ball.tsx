import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {EightBall,type BallStream} from './eight-ball.js';
import {ballStageLight,ballInteractiveRange,type BallScroll} from './ball-scroll.js';
import {newStops,stepStops,buzz} from './haptics.js';
import {protectedRects} from './trace-protection.js';
import {setBallCuts} from './ball-composite.js';
type Lang='en'|'zh';
type State='idle'|'loading'|'thinking'|'ready'|'error';

/** A single mounted canvas and pose across all ordinary routes. Layout slots
 * reserve space only; they never own a second renderer. */
export function PersistentBall({view,lang,state,stream,loadProgress}:{view:string;lang:Lang;state:State;stream:BallStream;loadProgress:number}){
 const holder=useRef<HTMLDivElement>(null),motion=useRef<BallScroll>({distance:0,decorative:true});
 const [decorative,setDecorative]=useState(motion.current.decorative),[roll,setRoll]=useState(0);
 const route=useRef(view);route.current=view;
 const home=view==='home',ai=view==='chat';
 const accessory=new Date().getMonth()===11?'christmas-hat':null;
 useLayoutEffect(()=>{
  const node=holder.current;if(!node)return;
  let frame=0,maskFrame=0,lastY=scrollY,baselineReady=false,disposed=false;const stops=newStops();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  
  const blocked=()=>!!(document.documentElement.dataset.gravity||document.documentElement.dataset.secretScene||document.documentElement.dataset.ballSummon);
  const mask=()=>{
   maskFrame=0;if(disposed)return;
   const canvas=node.querySelector<HTMLCanvasElement>('canvas');
   if(!canvas)return;
   if(document.documentElement.dataset.poolPending)return; // keep the last displayed frame until the pool camera owns it
   if(!motion.current.decorative||blocked()){setBallCuts(canvas,[]);node.dataset.maskRects='0';return;}
   const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
   // Use the same real text-line geometry as the global cursor trace.
   // The actual ASCII surface stays intact for scene captures.
   const cuts=protectedRects(false).filter(b=>b.right>r.left&&b.left<r.right&&b.bottom>r.top&&b.top<r.bottom).map(b=>{
    const x=Math.max(0,b.left-r.left-3),y=Math.max(0,b.top-r.top-2),w=Math.min(r.width-x,b.right-r.left+3-x),h=Math.min(r.height-y,b.bottom-r.top+2-y);
    return {x,y,width:w,height:h};
   }).filter(c=>c.width>0&&c.height>0);
   setBallCuts(canvas,cuts);node.dataset.maskRects=String(cuts.length);
  };
  const scheduleMask=()=>{if(!maskFrame)maskFrame=requestAnimationFrame(mask);};
  let observedPane:HTMLElement|null=null,observedSlot:HTMLElement|null=null;
  const update=()=>{
   frame=0;if(disposed)return;
   const y=Math.max(0,scrollY);
   const chat=ai?document.querySelector<HTMLElement>('.ai-page .chat-scroll'):null;
   const slot=home?document.querySelector<HTMLElement>('.home .intro>.ball-slot'):chat?.querySelector<HTMLElement>('.ball-slot')??null;
   if(chat!==observedPane){if(observedPane)resize.unobserve(observedPane);if(chat)resize.observe(chat);observedPane=chat;}
   if(slot!==observedSlot){if(observedSlot)resize.unobserve(observedSlot);if(slot)resize.observe(slot);observedSlot=slot;}
   const headerBottom=document.querySelector('.site-header')?.getBoundingClientRect().bottom??0;
   const viewport=window.visualViewport;
   const visibleTop=Math.max(headerBottom,viewport?.offsetTop??0);
   const visibleBottom=(viewport?.offsetTop??0)+(viewport?.height??innerHeight);
   const pane=chat?.getBoundingClientRect();
   const clip={top:Math.max(visibleTop,pane?.top??visibleTop),bottom:Math.min(visibleBottom,pane?.bottom??visibleBottom)};
   const canvas=node.querySelector('canvas');
   const object=canvas?.getBoundingClientRect()??node.getBoundingClientRect(),windowRect=slot?.getBoundingClientRect()??null;
   const diameter=Number(canvas?.dataset.ballDiameter)||object.height,center=object.top+object.height/2;
   const sphere={top:center-diameter/2,bottom:center+diameter/2};
   const light=ballStageLight(windowRect,sphere,clip);
   // Hysteresis prevents repeated interaction/layer changes at the blank-window edge.
   const background=motion.current.decorative?!light.active:light.coverage<.94;
   const depth=ai?Math.max(0,chat?.scrollTop??0):y;
   const locked=blocked()||!!document.documentElement.dataset.routeTransition;
   // The dial meets its end stop when a real run of scrolling reaches the top or the bottom of the page.
   if(baselineReady&&!locked&&!ai&&!reduced.matches&&!document.hidden){motion.current.distance+=y-lastY;if(stepStops(stops,y,Math.max(0,document.documentElement.scrollHeight-innerHeight)))buzz('stop');}else stops.y=null;
   lastY=y;baselineReady=true;
   if(motion.current.decorative!==background){motion.current.decorative=background;setDecorative(background);}
   // The ball keeps turning with the page at one rate about one axis. Only its starting angle is chosen per screen: the middle of the
   // scroll range where the empty window makes it interactive is where the eight is upright.
   const phaseOn=home&&!locked&&!document.hidden&&!document.documentElement.dataset.boot&&!!windowRect;
   const range=phaseOn?ballInteractiveRange({top:windowRect.top+y,bottom:windowRect.bottom+y},sphere,clip,document.documentElement.scrollHeight-innerHeight):null;
   motion.current.uprightAt=range?(range.from+range.to)/2:undefined;motion.current.y=y;
   if(range)node.dataset.uprightAt=String(Math.round(motion.current.uprightAt!));else delete node.dataset.uprightAt;
   node.dataset.background=String(background);
   node.style.setProperty('--ball-opacity',String(light.opacity));document.documentElement.style.setProperty('--shared-ball-opacity',String(light.opacity));
   node.dataset.depth=String(depth);node.dataset.coverage=light.coverage.toFixed(4);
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
  const scene=new MutationObserver(()=>{lastY=Math.max(0,scrollY);schedule();});scene.observe(document.documentElement,{attributes:true,attributeFilter:['data-gravity','data-secret-scene','data-ball-summon','data-route-transition','data-theme','lang']});
  const resize=new ResizeObserver(schedule);resize.observe(node);resize.observe(document.body);const chatScroll=ai?document.querySelector('.ai-page .chat-scroll'):null;if(chatScroll)resize.observe(chatScroll);const intro=home?document.querySelector('.home .intro-copy'):null;if(intro)resize.observe(intro);const header=document.querySelector('.site-header');if(header)resize.observe(header);const slot=home?document.querySelector('.home .ball-slot'):chatScroll?.querySelector('.ball-slot');if(slot)resize.observe(slot);
  const content=new MutationObserver(()=>{if(ai)schedule();else if(motion.current.decorative)scheduleMask();});
  const main=document.querySelector('main:not([hidden] main)');if(main)content.observe(main,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','open','data-build-phase']});const footer=document.querySelector('.site-footer');if(footer)content.observe(footer,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','open','aria-expanded']});
  // Page motion (rows, panels) moves real text. Re-cut the ball every frame until the motion settles.
  let followUntil=0,following=false;
  const follow=(e:Event)=>{if(!(e.target instanceof Element)||!e.target.closest('.oracle-questions,#chat-settings'))return;const d=e.type==='animationstart'?900:500;followUntil=Math.max(followUntil,performance.now()+d);if(following)return;following=true;const tick=()=>{scheduleMask();if(!disposed&&performance.now()<followUntil)requestAnimationFrame(tick);else following=false;};tick();};
  document.addEventListener('animationstart',follow,true);document.addEventListener('transitionrun',follow,true);
  window.addEventListener('portfolio-route-frame',scheduleMask);window.addEventListener('scroll',schedule,{passive:true,capture:true});window.addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('resize',schedule);window.visualViewport?.addEventListener('scroll',schedule);document.addEventListener('visibilitychange',schedule);reduced.addEventListener('change',schedule);
  void document.fonts.ready.then(()=>{if(!disposed)schedule();});
  return()=>{disposed=true;node.removeEventListener('wheel',wheel);cancelAnimationFrame(frame);cancelAnimationFrame(maskFrame);scene.disconnect();resize.disconnect();content.disconnect();window.removeEventListener('portfolio-route-frame',scheduleMask);document.removeEventListener('animationstart',follow,true);document.removeEventListener('transitionrun',follow,true);window.removeEventListener('scroll',schedule,true);window.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('scroll',schedule);document.removeEventListener('visibilitychange',schedule);reduced.removeEventListener('change',schedule);};
 },[view]);
 useLayoutEffect(()=>{
  const node=holder.current,canvas=node?.querySelector<HTMLCanvasElement>('canvas'),hat=node?.querySelector<HTMLImageElement>('.ball-accessory');
  if(!node||!canvas||!hat)return;
  let last='';
  const position=()=>{
   const d=Number(canvas.dataset.ballDiameter),x=Number(canvas.dataset.ballCenterX),y=Number(canvas.dataset.ballCenterY);
   if(!(d>0)||!Number.isFinite(x)||!Number.isFinite(y))return;
   const key=[d,x,y].join(':');if(key===last)return;last=key;
   const width=d*.54;
   // The fluffy brim occupies the left 78% of the sprite. Anchor its center to the sphere.
   hat.style.width=width+'px';
   hat.style.left=(canvas.offsetLeft+x-width*.39)+'px';
   hat.style.top=(canvas.offsetTop+Math.max(0,y-d*.57))+'px';
   hat.dataset.positioned='true';
  };
  const observer=new MutationObserver(position);
  observer.observe(canvas,{attributes:true,attributeFilter:['data-ball-diameter','data-ball-center-x','data-ball-center-y']});
  position();
  return()=>observer.disconnect();
 },[accessory]);
 useEffect(()=>{const handler=()=>{if(route.current==='home'&&!motion.current.decorative&&!document.documentElement.dataset.gravity&&!document.documentElement.dataset.secretScene)setRoll(r=>r+1);};window.addEventListener('portfolio-roll',handler);return()=>window.removeEventListener('portfolio-roll',handler);},[]);
 return <div ref={holder} className="persistent-ball hero-object" data-context={ai?'ai':home?'home':'reading'} data-background={decorative} aria-hidden={decorative||undefined}><EightBall persistent aiContext={ai} lang={lang} decorative={decorative} scrollMotion={motion.current} state={ai||state==='thinking'?state:'idle'} stream={ai||state==='thinking'?stream:undefined} loadProgress={ai?loadProgress:0} roll={roll}/>{accessory&&<img className="ball-accessory" data-accessory={accessory} src={`${import.meta.env.BASE_URL}accessories/${accessory}.png`} alt="" aria-hidden="true" draggable={false}/>}</div>;
}
