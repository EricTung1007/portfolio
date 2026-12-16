import {THEME_SHIFT_MS} from './theme-shift.js';
import {sampleBallMaterial,windowGlyph,drawBallWindow} from './ball-material.js';
import {bootLevel,bootPose,bootActive} from './boot-state.js';
import {identity,back,normalized,forwardRotate,inverseRotate,inverseMatrix,applyMatrix,slerp,alignAtSpeed,moveToward,roll,applyAngular,mul,rotation,shellSeamNormal,seamPresentationPose,prefersVerticalOpening,SHELL_SEAM_WIDTH,type Q} from './ball-geometry.js';
import {routeSpinTarget,setRouteSpinAngle,routeSpinAngle} from './route-assembly.js';
import {useEffect,useId,useRef,useState} from 'react';
import {discover,loadPose,savePose} from './visitor-memory.js';
import {armPortrait} from './portrait-memory.js';
import type {OrbitGeometry} from './orbit-transition.js';
import {nextReading} from './season-state.js';
import {ballSnapshot,readBallState,writeBallState,writeDrawnPose,type BallSnapshot} from './ball-state.js';
import {scrollRotate,ballPhasePose,SCROLL_REVOLUTION,type BallScroll} from './ball-scroll.js';
import {newDial,turnDial,buzz} from './haptics.js';
import {rememberSurface} from './ascii-snapshot.js';
import {surfaceTravel,stepRail,spinKnown,rememberSpin,RAIL_REST,RAIL_PERIOD} from './spin-cue.js';
import {stepAIOrientation,AI_WINDOW,type AngularVelocity} from './ai-ball-motion.js';
import {ballBacking,publishBallFrame,type TrailGuard} from './ball-composite.js';
import {wantedTopic,wantedLevel,newTopicState,stepTopic,topicHeld,reportSealed,type Topic,type TopicState} from './ball-topic.js';
import {bowlLayout,makeBowls,keepForBowl,fillOpenBall,bowlFacing,objectPose,ease as openEase,type OpenCell} from './open-ball.js';
import {sculptureFor,prepareSculpture} from './topic-objects.js';
import {advanceOracle,answerPair,seasonNote,recordReading,tapeHead,drainHead,tapePosition,visibleTapeCell,DRAIN_MS,instrumentStatus,aimStep,AIM_DWELL,contactGlow,contactEase,tokenFlowOwnsSurface,loadRim,trackballDelta,angularStep,sampleAngular,releaseSpin,type OracleGate} from './ball-behavior.js';
type Lang='en'|'zh';
type BallState='idle'|'loading'|'thinking'|'ready'|'error';
export type BallStream={glyphs:string[];chunks:number;characters:number};
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
// First visit only: the 8 starts turned down and to the left, so a natural spin carries it through the centre.
const FIRST_LOOK=rotation(-Math.SQRT1_2,-Math.SQRT1_2,0,.9);
const RAMP=' .,:;-=+*#%@';
const dimGlyph=(g:string,level:number)=>{const i=RAMP.indexOf(g);return i<0?g:RAMP[Math.round(i*level/11)];};
export function EightBall({lang,state='idle',stream,loadProgress=0,orbital=false,persistent=false,aiContext=false,decorative=false,scrollMotion,orbitGeometry,orbitPose,orbitState,orbitGlyphSize,orbitSourceRadius,roll:rollRequest=0,onRolled}:{lang:Lang;state?:BallState;stream?:BallStream;loadProgress?:number;orbital?:boolean;persistent?:boolean;aiContext?:boolean;decorative?:boolean;scrollMotion?:BallScroll;orbitGeometry?:OrbitGeometry;orbitPose?:number[];orbitState?:BallSnapshot;orbitGlyphSize?:number;orbitSourceRadius?:number;roll?:number;onRolled?:()=>void}){
 const instrument=stream!==undefined;
 const canvas=useRef<HTMLCanvasElement>(null),live=useRef({state,stream,onRolled,loadProgress,decorative,aiContext});
 live.current={state,stream,onRolled,loadProgress,decorative,aiContext};
 // Start phase: until anything but scrolling has turned the ball, its pose follows the screen's upright-eight phase (see ballPhasePose).
 const phase=useRef<{untouched:boolean;last:Q|null}>({untouched:true,last:null});
 // What is inside the ball (reading pages only). The shell pose is frozen while it is open; the sculpture takes the scroll.
 const topicRef=useRef<{s:TopicState;latchAt:number;wasOpen:boolean;sculpture:Topic;presentation:Q|null;vertical:boolean|null}>({s:newTopicState(),latchAt:-1e9,wasOpen:false,sculpture:'ouroboros',presentation:null,vertical:null});
 const suppressAim=useRef(false),manualUntil=useRef(0),tap=useRef<{at:number;x:number;y:number}|null>(null);
 const displayCenter=useRef<{x:number;y:number}|null>(null);
 const contact=useRef({x:0,y:0,target:0,light:0,px:0,py:0,pressure:.5});
 const initialState=useRef<BallSnapshot|null>(instrument&&!persistent?null:orbitState??readBallState());
 const initialPose=useRef<Q|null>(null);if(!initialPose.current){const saved=orbital?initialState.current?.q??orbitPose??loadPose():!instrument||persistent?initialState.current?.q??loadPose():null;initialPose.current=saved?normalized(saved as Q):instrument?back:persistent?FIRST_LOOK:identity;}
 const pose=useRef({q:initialPose.current as Q,dx:0,dy:0,x:0,y:0,vx:initialState.current?.spin[0]??0,vy:initialState.current?.spin[1]??0,vz:initialState.current?.spin[2]??0,r:140,active:false,id:-1,lastX:0,lastY:0,lastT:0,rollStart:0,rollFrom:identity as Q,rollSettling:false,reset:false,turnBack:instrument});
 const [dragging,setDragging]=useState(false),[paused,setPaused]=useState(false);
 // Quiet controls until the visitor first uses the ball or its buttons (a real spin also counts, see `spun`).
 const [touched,setTouched]=useState(false);
 const stop=useRef(false);stop.current=paused;
 const [rolling,setRolling]=useState(false);
 // Spin rail: teaches the drag until the visitor has turned the ball once, then rests as a quiet instrument.
 const cueRef=useRef<HTMLDivElement>(null),cue=useRef({prev:null as Q|null,phase:0,lean:0,timer:0,written:''}),spunRef=useRef(spinKnown()),cueHelp=useId();
 const [spun,setSpun]=useState(spunRef.current),[keys,setKeys]=useState(false);
 // The safe dial. Only a person's input feeds it (scroll, drag, coast, arrow keys); each click is felt and also seen on the rail needle.
 const dial=useRef(newDial()),dialClicks=useRef(0),inView=useRef(true),reducedMq=useRef<MediaQueryList|null>(null);
 function clickDial(delta:number){
  const w=turnDial(dial.current,delta,performance.now());if(w===null)return;
  buzz(w);const c=canvas.current;
  if(c){c.dataset.dialSlot=String(dial.current.idx);c.dataset.dialClicks=String(++dialClicks.current);c.dataset.dialWeight=String(w);}
  const needle=cueRef.current?.querySelector<HTMLElement>('.spin-cue-needle');
  // The needle pulse is skipped while the ball is off screen or motion is reduced; scroll clicks arrive many times a second.
  if(!reducedMq.current)reducedMq.current=matchMedia('(prefers-reduced-motion: reduce)');
  if(needle&&inView.current&&!reducedMq.current.matches)needle.animate([{boxShadow:`0 0 ${4+4*w}px ${w}px var(--accent)`,opacity:1},{boxShadow:'0 0 0 0 transparent',opacity:.55}],{duration:120,easing:'ease-out'});
 }
 function markSpun(){if(instrument||orbital||spunRef.current)return;spunRef.current=true;rememberSpin();setSpun(true);}
 useEffect(()=>{const forget=()=>{spunRef.current=false;setSpun(false);};window.addEventListener('portfolio-memory-cleared',forget);return()=>window.removeEventListener('portfolio-memory-cleared',forget);},[]);
 const [feedback,setFeedback]=useState('');
 const [hint,setHint]=useState<'idle'|'spinning'|'aiming'>('idle');const hintRef=useRef<'idle'|'spinning'|'aiming'>('idle');
 const [fortune,setFortune]=useState<number|null>(initialState.current?.answer??null);
 const frontAim=useRef<{gate:OracleGate;align:boolean}>({gate:{since:null,revealed:false},align:false});
 const oracle=useRef<{gate:OracleGate;answer:number|null;at:number;align:boolean}>({gate:{since:null,revealed:initialState.current?.answer!=null},answer:initialState.current?.answer??null,at:-1000,align:false});
 const flow=useRef<{active:boolean;glyphs:string[];count:number;head:number;ended:number;endHead:number;capacity:number}>({active:false,glyphs:[],count:0,head:0,ended:-Infinity,endHead:0,capacity:0});
 function interruptAim(){frontAim.current={gate:{since:null,revealed:false},align:false};const o=oracle.current;o.align=false;if(!o.gate.revealed)o.gate.since=null;}
 function clearOracle(){frontAim.current={gate:{since:null,revealed:false},align:false};oracle.current={gate:{since:null,revealed:false},answer:null,at:0,align:false};setFortune(null);}
 useEffect(()=>{if(orbital||instrument&&!persistent)return;const adopt=(event:Event)=>{const value=(event as CustomEvent<BallSnapshot>).detail;if(!value)return;const p=pose.current;suppressAim.current=true;p.q=normalized(value.q as Q);[p.vx,p.vy,p.vz]=value.spin;p.active=false;p.reset=false;p.rollStart=0;p.x=p.y=0;setRolling(false);setDragging(false);frontAim.current={gate:{since:null,revealed:false},align:false};oracle.current={gate:{since:null,revealed:value.answer!==null},answer:value.answer,at:performance.now()-650,align:false};setFortune(value.answer);};window.addEventListener('portfolio-ball-restored',adopt);return()=>window.removeEventListener('portfolio-ball-restored',adopt);},[instrument,orbital,persistent]);
 useEffect(()=>{if(!persistent)return;suppressAim.current=true;interruptAim();if(decorative){const p=pose.current;if(p.active){p.active=false;setDragging(false);if(canvas.current?.hasPointerCapture(p.id))canvas.current.releasePointerCapture(p.id);}p.reset=false;p.rollStart=0;setRolling(false);contact.current.target=0;}},[decorative,instrument,persistent]);
 const prevRequest=useRef(rollRequest);
 useEffect(()=>{if(rollRequest===prevRequest.current)return;prevRequest.current=rollRequest;if(decorative)return;suppressAim.current=false;if(!instrument&&!orbital)armPortrait();clearOracle();const p=pose.current;p.rollStart=performance.now();p.rollSettling=false;p.active=false;p.vx=0;p.vy=0;p.vz=0;setRolling(true);setFeedback(lang==='zh'?'擲球中':'Rolling');},[rollRequest,lang]);
 useEffect(()=>{
  const c=canvas.current;if(!c)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let scrollApplied=scrollMotion?.distance??0;
  let frame=0,last=0,cost=0,lowRes=false,time=0,spinTurns=persistent?routeSpinAngle():0,aiVelocity:AngularVelocity=[0,0,0],visible=true,ink='',paper='',accent='',paintKey='',paintCount=0;
  let baseEl:HTMLElement|null=null;
  let lastBox:{x:number;y:number;w:number;h:number;vw:number;vh:number}|null=null,rx=0,ry=0,rvx=0,rvy=0,themeAt=-Infinity,wasShifting=false,lightShift=0,lightFrom=0,lightTo=0,savedAt=0,savedQ='';
  const persist=()=>{if((persistent||!live.current.stream)&&!orbital)savePose(readBallState()?.q??pose.current.q);};window.addEventListener('pagehide',persist);
  const lightDark=()=>document.documentElement.dataset.theme==='dark'?1:0;
  const textureFont='"Geist Mono", "SFMono-Regular", Consolas, monospace';
  const textFont='"Geist Mono", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", monospace';
  const readTheme=()=>{const s=getComputedStyle(document.documentElement);ink=s.getPropertyValue('--ink').trim()||'#171917';paper=s.getPropertyValue('--paper').trim()||'#f8f7f3';accent=s.getPropertyValue('--accent').trim()||'#345c42';};
  readTheme();lightShift=lightFrom=lightTo=lightDark();const mo=new MutationObserver(()=>{readTheme();lightFrom=lightShift;lightTo=lightDark();themeAt=performance.now();});mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const io=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;inView.current=visible;});io.observe(c);
  // The rail reads the real pose each frame; it has no motion of its own.
  const writeRail=()=>{const el=cueRef.current,k=cue.current;if(!el)return;const phase=(k.phase-RAIL_PERIOD).toFixed(2),lean=k.lean.toFixed(2),key=phase+'|'+lean;if(key===k.written)return;k.written=key;el.style.setProperty('--rail-phase',phase);el.style.setProperty('--rail-lean',lean);el.dataset.dir=k.lean>RAIL_REST?'r':k.lean<-RAIL_REST?'l':'';};
  const paintRail=(dt:number,q:Q)=>{if(!cueRef.current)return;const k=cue.current,travel=k.prev?surfaceTravel(k.prev,q):0,r=stepRail(k.phase,k.lean,travel,dt);if(pose.current.active)clickDial(travel);k.prev=q;k.phase=r.phase;k.lean=r.lean;writeRail();clearTimeout(k.timer);if(k.lean!==0)k.timer=window.setTimeout(()=>{k.lean=0;writeRail();},240);};
  function draw(now:number){
   frame=requestAnimationFrame(draw);if(orbital&&document.documentElement.dataset.gravitySuspended){last=0;return;}if(!orbital&&(persistent||!live.current.stream)&&(document.documentElement.dataset.secretScene||document.documentElement.dataset.gravity||document.documentElement.dataset.splitLive)){last=0;paintKey='';return;}if((!visible&&paintCount>0)||document.hidden){interruptAim();last=0;paintKey='';pose.current.vx=0;pose.current.vy=0;pose.current.vz=0;contact.current.target=0;contact.current.light=0;return;}
   const sceneHandoff=!!document.documentElement.dataset.sceneHandoff&&!orbital&&persistent;
   const routeFrozen=persistent&&!!document.documentElement.dataset.routeTransition;
   if(sceneHandoff||routeFrozen)scrollApplied=scrollMotion?.distance??scrollApplied;
   const scrollDelta=(scrollMotion?.distance??scrollApplied)-scrollApplied;
   // Page-change turn: a whole revolution added to the drawn pose only (stored pose is untouched).
   const booting=persistent&&bootActive();
   const spinGoal=persistent?routeSpinTarget(now):0,spinning=persistent&&(!!document.documentElement.dataset.routeTransition||spinTurns!==spinGoal);
   const motionActive=booting||spinning||live.current.aiContext||live.current.state==='thinking'||!!scrollDelta||!!orbitGeometry||pose.current.active||pose.current.reset||!!pose.current.rollStart||oracle.current.align||frontAim.current.align||Math.hypot(pose.current.vx,pose.current.vy,pose.current.vz)>.035;
   // A slow device gets a longer gap between ball frames (never during a drag), so the page keeps its own frame budget.
   if(now-last<(motionActive?(pose.current.active?15:Math.max(15,Math.min(100,cost*1.5))):24))return;
   const drawStart=performance.now();
   const dt=last?Math.min(.1,(now-last)/1000):.016;last=now;
   const rect=c!.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
   // The closed ball is sized by the home canvas height even where a page gives the canvas more room, so it never changes size between pages.
   const baseH=persistent?(baseEl??(baseEl=c!.closest('.persistent-ball')?.querySelector<HTMLElement>('.ball-base')??null))?.getBoundingClientRect().height||h:h,sizeH=Math.min(h,baseH);
   if(!lowRes&&cost>34)lowRes=true;else if(lowRes&&cost<8)lowRes=false;
   // On a device that cannot keep up, the ball is drawn at 1x pixels; glyph layout and every behaviour stay the same.
   const dpr=lowRes?1:Math.min(2,devicePixelRatio||1),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
   const model=live.current,position=pose.current,pausedNow=stop.current||reduced.matches,glow=contact.current;
   // What the page is about decides whether the ball is open. Scenes, gravity, the boot, a page turn and the local AI own the ball and want it whole.
   const topic=topicRef.current,owner=persistent&&!orbital,roots=document.documentElement.dataset;
   const handedOver=!!(roots.gravity||roots.secretScene||roots.ballSummon||roots.sceneHandoff||roots.poolPending||roots.splitLive);
   const topicBlocked=handedOver||!!roots.boot||!!roots.routeTransition||live.current.stream!==undefined||live.current.state!=='idle'||flow.current.active||flow.current.glyphs.length>0||!/^(weekly|post:[^.])/.test(roots.routeView??'');
   const wanted=owner&&!topicBlocked&&!topicHeld()?wantedTopic():null,topicTarget=wanted&&prepareSculpture(wanted)?wanted:null;
   const portrait=prefersVerticalOpening(window.innerWidth,window.innerHeight);
   const preparing=owner&&!!topicTarget&&topic.s.open===0;
   let waitForSeam=false;
   if(preparing){
    // Open only after the actual material seam faces the available space.
    // The same shell quaternion drives the visible turn; no seam is reassigned.
    if(!topic.presentation||topic.vertical!==portrait){topic.vertical=portrait;topic.presentation=seamPresentationPose(position.q,portrait);}
    const goal=topic.presentation;
    position.q=pausedNow?goal:alignAtSpeed(position.q,goal,dt);
    const dot=Math.abs(position.q.reduce((sum,x,i)=>sum+x*goal[i],0));
    waitForSeam=dot<.99998;
    if(!waitForSeam)position.q=goal;
    position.vx=position.vy=position.vz=0;phase.current.untouched=false;
   }else if(owner&&topic.s.open>0&&topicTarget){
    // Orientation changes rotate the same open shell smoothly. The sculpture's
    // turntable remains independent, and the layout fits each intermediate pose.
    if(topic.vertical!==portrait){topic.vertical=portrait;topic.presentation=seamPresentationPose(position.q,portrait);}
    if(topic.presentation){const goal=topic.presentation;position.q=pausedNow?goal:alignAtSpeed(position.q,goal,dt);if(Math.abs(position.q.reduce((s,v,i)=>s+v*goal[i],0))>.99998){position.q=goal;topic.presentation=null;}}
   }else{topic.presentation=null;topic.vertical=null;}
   let turnFromScroll=false,firstOpen=false;
   if(owner){
    topic.s=stepTopic(topic.s,topicTarget,waitForSeam?0:dt,{fast:handedOver||topicHeld()||!!roots.routeTransition,instant:reduced.matches,level:wantedLevel()});
    if(topic.s.shown)topic.sculpture=topic.s.shown;
    const now0=topic.s.open>0;if(topic.wasOpen&&!now0&&!handedOver&&!topicHeld()&&!reduced.matches)topic.latchAt=now;
    // Shut, the sculpture waits at the angle the page's scroll gives it; opening starts from there and the scroll goes on turning it.
    if(!now0||!topic.wasOpen){const showAt=scrollMotion?.showAt,y=scrollMotion?.y;topic.s.turn=showAt!==undefined&&y!==undefined?(y-showAt)/SCROLL_REVOLUTION*Math.PI*2:0;turnFromScroll=true;}
    firstOpen=now0&&!topic.wasOpen;topic.wasOpen=now0;
   }
   const openNow=owner?openEase(topic.s.open):0,shellLocked=preparing||openNow>0;
   if(openNow>0){const d=Math.exp(-dt*9);position.vx*=d;position.vy*=d;position.vz*=d;}
   if(persistent){const goal=reduced.matches?Math.round(spinTurns):spinGoal;spinTurns=Math.abs(goal-spinTurns)<1e-4||reduced.matches||routeFrozen?goal:moveToward(spinTurns,goal,dt*.95);setRouteSpinAngle(spinTurns);c!.dataset.routeSpin=spinTurns.toFixed(4);}
   const turned=spinTurns!==Math.round(spinTurns);
   const startPhase=phase.current;
   if(startPhase.last&&position.q!==startPhase.last)startPhase.untouched=false; // a drag, roll, alignment, motor or scene wrote the pose: it is the visitor's now
   if(scrollDelta){const step=pausedNow||position.active||firstOpen?scrollDelta:Math.abs(scrollDelta)<.2?scrollDelta:scrollDelta*(1-Math.exp(-dt*22));scrollApplied+=step;if(!pausedNow&&!position.active){if(!shellLocked)position.q=scrollRotate(position.q,step);if(owner&&!turnFromScroll)topic.s.turn=(topic.s.turn+step/SCROLL_REVOLUTION*Math.PI*2)%(Math.PI*2);clickDial(step/SCROLL_REVOLUTION*Math.PI*2);suppressAim.current=true;interruptAim();}}
   {const at=persistent&&startPhase.untouched&&!shellLocked&&!stop.current&&!position.active&&!routeFrozen&&!sceneHandoff&&!document.documentElement.dataset.gravity&&!document.documentElement.dataset.secretScene?scrollMotion?.uprightAt:undefined,y=scrollMotion?.y;
    if(at!==undefined&&y!==undefined){
     // Where the pose must be now so that, once the pending scroll has been applied, it is the phase pose for this scroll position.
     const target=reduced.matches?identity:ballPhasePose(y-((scrollMotion?.distance??scrollApplied)-scrollApplied),at);
     const near=Math.abs(position.q.reduce((sum,v,i)=>sum+v*target[i],0))>.99999;
     if(!near)position.q=slerp(position.q,target,1-Math.exp(-dt/.14));else if(position.q!==target&&Math.abs(position.q.reduce((sum,v,i)=>sum+v*target[i],0))<1-1e-12)position.q=target;
     c!.dataset.phase='on';
    }else c!.dataset.phase=startPhase.untouched?'idle':'released';
    startPhase.last=position.q;}
   const box={x:rect.left+w/2,y:rect.top+h*(persistent?.5:.49),w,h,vw:innerWidth,vh:innerHeight};
   if(lastBox&&!persistent&&!live.current.stream&&!orbital&&!pausedNow&&!position.active&&!document.documentElement.dataset.secretScene&&(box.vw!==lastBox.vw||(!matchMedia('(pointer: coarse)').matches&&box.vh!==lastBox.vh))){
    const dx=lastBox.x-box.x,dy=lastBox.y-box.y;rx+=dx;ry+=dy;rvx+=dx*.8;rvy+=dy*.8;
    if(Math.abs(box.vw-lastBox.vw)+Math.abs(box.vh-lastBox.vh)>15){discover('window');}
   }lastBox=box;
   if(pausedNow){rx=ry=rvx=rvy=0;}else if(position.active){rvx=rvy=0;}else{rvx+=(-rx*72-rvx*11)*dt;rvy+=(-ry*72-rvy*11)*dt;rx+=rvx*dt;ry+=rvy*dt;if(Math.abs(rx)+Math.abs(ry)+Math.abs(rvx)+Math.abs(rvy)<.07)rx=ry=rvx=rvy=0;}
   // The page palette travels with the lamp (theme-shift.ts): follow it each frame, then once more after it lands.
   const shifting=document.documentElement.hasAttribute('data-theme-shift');if(shifting||wasShifting)readTheme();wasShifting=shifting;
   const fTheme=pausedNow?1:clamp((now-themeAt)/THEME_SHIFT_MS,0,1);lightShift=lightFrom+(lightTo-lightFrom)*(fTheme*fTheme*(3-2*fTheme));
   if((persistent||!model.stream)&&!orbital&&!position.active&&now-savedAt>900){const q=position.q.map(v=>v.toFixed(4)).join(',');if(q!==savedQ){savedQ=q;persist();}savedAt=now;}
   const targetLight=pausedNow?0:glow.target;
   const lightMoving=Math.abs(glow.light-targetLight)>.005||(targetLight>.005&&(Math.abs(glow.x-glow.px)+Math.abs(glow.y-glow.py)>.005));
   glow.light=lightMoving?contactEase(glow.light,targetLight,dt):targetLight;
   if(lightMoving){glow.px=contactEase(glow.px,glow.x,dt);glow.py=contactEase(glow.py,glow.y,dt);}else{glow.px=glow.x;glow.py=glow.y;}
   c!.dataset.contactGlow=glow.light.toFixed(3);
   const pending=([oracle.current.gate,frontAim.current.gate]).some(g=>g.since!==null&&!g.revealed);
   const revealPending=oracle.current.answer!==null&&now-oracle.current.at<680;
   const animated=booting||spinning||!!topic.presentation||!!scrollDelta||!!(rx||ry||rvx||rvy)||fTheme<1||(orbital&&(!pausedNow||!!orbitGeometry))||lightMoving||(motionActive&&!pausedNow)||position.active||position.reset||!!position.rollStart||pending||revealPending||(model.state==='thinking'&&(flow.current.head<(model.stream?.characters??0)||!flow.current.active))||(model.state!=='thinking'&&(flow.current.active||flow.current.glyphs.length>0))||Math.abs(position.x)+Math.abs(position.y)>.07||(owner&&(topic.s.shown!==topicTarget||(topic.s.open>0&&topic.s.open<1)||(!reduced.matches&&topic.s.open>0&&now-topic.latchAt<900)));
   const topicKey=owner?topic.s.shown+'|'+topic.s.open.toFixed(3)+'|'+topic.s.turn.toFixed(3)+'|'+(topic.s.open>0&&!pausedNow?Math.floor(now/90):0)+'|'+(openNow===0&&now-topic.latchAt<900?Math.floor((now-topic.latchAt)/40):0):'';
   const key=[topicKey,Math.floor(bootLevel()),w,h,dpr,ink,paper,accent,document.fonts.status,model.state,model.stream?.chunks,model.stream?.characters,model.loadProgress,model.decorative,model.aiContext,pausedNow,stop.current,glow.light,glow.px,glow.py,position.active,...position.q].join('|');
   if(!animated&&paintKey===key)return;
   paintKey=key;c!.dataset.paintCount=String(++paintCount);c!.dataset.q=pose.current.q.map(v=>v.toFixed(4)).join(',');
   const target=persistent?ballBacking(c!,pw,ph):c!;
   if(target.width!==pw||target.height!==ph){target.width=pw;target.height=ph;}
   const ctx=target.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
   const p=pose.current,settled:Q=turned?mul(rotation(0,1,0,spinTurns*Math.PI*2),pose.current.q):pose.current.q,drawn:Q=booting?bootPose(settled):settled,active=live.current.state==='thinking',loading=live.current.state==='loading',still=stop.current||reduced.matches;
   if(persistent||live.current.stream===undefined)writeDrawnPose(drawn);// the favicon mirrors what is painted, not the stored pose
   const f=flow.current,src=live.current.stream;
   if(active){
    if(!f.active||((src?.characters??0)<f.count)){f.active=true;f.head=0;f.count=0;f.ended=-Infinity;f.glyphs=[];}
    f.count=src?.characters??0;f.glyphs=src?.glyphs??[];
    f.head=still?f.count:tapeHead(f.head,f.count,dt);
   }else if(f.active){
    // Capture the final React batch too; state and last delta may arrive together.
    f.count=src?.characters??f.count;f.glyphs=src?.glyphs??f.glyphs;
    f.active=false;f.ended=now;f.endHead=f.head;
   }
   const drain=now-f.ended,draining=!active&&!still&&f.glyphs.length>0&&drain>=0&&drain<DRAIN_MS;
   if(!active&&!draining){f.glyphs=[];f.head=f.count;}
   const tapePriority=persistent&&tokenFlowOwnsSurface(active,draining,f.glyphs.length);
   const automatic=model.aiContext&&!routeFrozen&&!sceneHandoff&&!document.documentElement.dataset.ballSummon&&!p.active&&!p.reset&&!p.rollStart&&now>=manualUntil.current;
   const alignAI=active||loading;
   c!.dataset.motionOwner=tapePriority?'tokens+surface':'ball';
   c!.dataset.aiMotion=model.aiContext?(automatic?(alignAI?'align':'idle-spin'):'manual'):'rest';
   if((!automatic&&!routeFrozen)||still)aiVelocity=[0,0,0];
   if(!still)time+=dt;
   const isInstrument=live.current.stream!==undefined;
   p.r=orbital?(orbitGeometry?.radius??Math.min(w*.265,h*.265)):Math.min(w*(persistent ? .49 : isInstrument ? .45 : .345),sizeH*(persistent ? .48 : isInstrument ? .465 : .44));const R=p.r;
   c!.dataset.ballDiameter=String(Math.round(2*R));
   if(routeFrozen){if(p.rollStart)p.rollStart+=dt*1000;if(oracle.current.gate.since!==null)oracle.current.gate.since+=dt*1000;if(frontAim.current.gate.since!==null)frontAim.current.gate.since+=dt*1000;}
   if(!routeFrozen&&!shellLocked){
   if(p.reset){const target=p.turnBack?back:identity;p.q=still?target:slerp(p.q,target,Math.min(1,dt*12));if(Math.abs(p.q[p.turnBack?1:3])>.9999){p.q=target;p.reset=false;}}
   if(p.rollStart){
    const age=(now-p.rollStart)/1000;
    if(reduced.matches||age>=1.15){p.q=identity;p.rollStart=0;p.rollSettling=false;setRolling(false);setFeedback(lang==='zh'?'選擇完成':'Decision made');live.current.onRolled?.();}
    else if(age<.68){p.q=roll(p.q,dt*(8-5*age),dt*2.4);}
    else{if(!p.rollSettling){p.rollFrom=p.q;p.rollSettling=true;}const f=clamp((age-.68)/.47,0,1);p.q=slerp(p.rollFrom,identity,1-(1-f)**3);}
   }else if(!p.active&&!p.reset&&!still){
    const step=angularStep([p.vx,p.vy,p.vz],dt);[p.vx,p.vy,p.vz]=step.velocity;p.q=applyAngular(p.q,step.delta);if(cueRef.current)clickDial((Math.abs(step.delta[1])>=Math.abs(step.delta[0])?Math.sign(step.delta[1]):-Math.sign(step.delta[0]))*Math.hypot(step.delta[0],step.delta[1]));
    if(automatic){
     // Manual inertia and the AI motor must not compete during alignment.
     if(alignAI){p.vx=p.vy=p.vz=0;}
     const next=stepAIOrientation(p.q,aiVelocity,dt,alignAI);p.q=next.q;aiVelocity=next.velocity;
     if(next.aligned)c!.dataset.aiMotion='window';
    }else if(!persistent&&!sceneHandoff&&loading)p.q=roll(p.q,dt*.10,dt*.08);
   }
   }
   if(automatic&&reduced.matches&&!stop.current&&alignAI){p.q=AI_WINDOW.slice() as Q;c!.dataset.aiMotion='window';}
   c!.dataset.inferenceSpin=Math.hypot(...aiVelocity).toFixed(3);
   c!.dataset.aiAngularVelocity=aiVelocity.map(v=>v.toFixed(5)).join(',');
   const o=oracle.current,backDot=-inverseRotate(p.q,0,0,1)[2];
   const quiet=!!(persistent&&(sceneHandoff||model.decorative||isInstrument||suppressAim.current||shellLocked));
   const blocked=quiet||automatic||orbital||(!isInstrument&&(active||loading||draining))||p.active||!!p.rollStart||p.reset||stop.current;
   const previous=o.gate;if(!quiet&&!routeFrozen)o.gate=advanceOracle(previous,now,backDot,Math.hypot(p.vx,p.vy,p.vz),blocked);
   if(previous.revealed&&!o.gate.revealed){o.answer=null;o.align=false;setFortune(null);}
   if(!previous.revealed&&o.gate.revealed){if(!isInstrument){o.answer=nextReading();recordReading(o.answer);setFortune(o.answer);if(answerPair(o.answer)[0]==='42')discover('answer');}o.at=now;o.align=true;p.vx=0;p.vy=0;p.vz=0;}
   if(o.align&&!blocked&&!routeFrozen){p.q=reduced.matches?back:slerp(p.q,back,aimStep(dt));if(Math.abs(p.q[1])>.99998){p.q=back;o.align=false;}}
   if(blocked&&o.align&&!routeFrozen)o.align=false;
   const front=frontAim.current,wasFront=front.gate.revealed;
   if(!quiet&&!routeFrozen)front.gate=advanceOracle(front.gate,now,-backDot,Math.hypot(p.vx,p.vy,p.vz),blocked);
   if(!wasFront&&front.gate.revealed){front.align=true;p.vx=0;p.vy=0;p.vz=0;}
   if(!routeFrozen&&(blocked||!front.gate.revealed))front.align=false;
   if(front.align&&!routeFrozen){p.q=reduced.matches?identity:slerp(p.q,identity,aimStep(dt));if(Math.abs(p.q[3])>.99998){p.q=identity;front.align=false;}}
   c!.dataset.frontPhase=front.gate.revealed?'aligned':front.gate.since!==null?'aiming':'idle';
   c!.dataset.q=p.q.map(v=>v.toFixed(6)).join(',');c!.dataset.spinVector=[p.vx,p.vy,p.vz].join(',');c!.dataset.answer=o.answer===null?'':String(o.answer);if(persistent||!isInstrument)writeBallState(ballSnapshot(p.q,[p.vx,p.vy,p.vz],o.answer));
   c!.dataset.spinSpeed=String(Math.hypot(p.vx,p.vy,p.vz));c!.dataset.axialSpin=String(p.vz);
   paintRail(dt,p.q);
   const nextHint=blocked?'idle':oracle.current.align||frontAim.current.align||(!o.gate.revealed&&o.gate.since!==null)||(!front.gate.revealed&&front.gate.since!==null)?'aiming':Math.hypot(p.vx,p.vy,p.vz)>.15?'spinning':'idle';
   if(hintRef.current!==nextHint){hintRef.current=nextHint;setHint(nextHint);}
   const aimProgress=!o.gate.revealed&&o.gate.since!==null?clamp((now-o.gate.since)/AIM_DWELL,0,1):o.gate.revealed?1:0;
   const targetX=p.active&&!persistent?clamp(p.dx*.055,-13,13):0,targetY=p.active&&!persistent?clamp(p.dy*.055,-13,13):0;
   if(!routeFrozen){p.x+=(targetX-p.x)*Math.min(1,dt*14);p.y+=(targetY-p.y)*Math.min(1,dt*14);if(!p.active&&Math.abs(p.x)+Math.abs(p.y)<.07){p.x=0;p.y=0;}}
   const mx=Math.max(0,w/2-R-3),my=Math.max(0,Math.min(h*.49,h*.51)-R-3);if(Math.abs(rx)>mx){rx=clamp(rx,-mx,mx);rvx*=-.35;}if(Math.abs(ry)>my){ry=clamp(ry,-my,my);rvy*=-.35;}
   const cx=(orbitGeometry?.x??w/2)+(orbitGeometry?0:p.x+rx),cy=(orbitGeometry?.y??h*(persistent?.5:.49))+(orbitGeometry?0:p.y+ry+(orbital&&!still?Math.sin(time*.85)*Math.min(7,R*.055):0));displayCenter.current={x:cx,y:cy};c!.dataset.ballCenterX=String(cx);c!.dataset.ballCenterY=String(cy);
   const size=isInstrument&&!persistent?clamp(R/16,6.0,12):orbital&&orbitGeometry?(orbitGlyphSize&&orbitSourceRadius?clamp(orbitGlyphSize*R/orbitSourceRadius,3,16):clamp(R/15,4,9.6)):clamp(w/91,6.0,9.6);
   ctx.font='600 '+size+'px '+textureFont;const cw=ctx.measureText('M').width,ch=size*1.14;ctx.textAlign='center';ctx.textBaseline='middle';
   if(persistent){c!.dataset.gridSize=String(size);c!.dataset.gridWidth=String(cw);c!.dataset.gridHeight=String(ch);c!.dataset.gridOriginX=String(rect.left+cx);c!.dataset.gridOriginY=String(rect.top+cy);}
   // Ray-cast every terminal character cell onto the visible hemisphere. The white
   // disc and number eight are evaluated in object space after inverse quaternion rotation.
   const glyphs=f.glyphs;
   const cells:{x:number;y:number;glyph:string;alpha:number;color:string;slot:number;r:number;c:number}[]=[];
   const slots:{x:number;y:number;alpha:number;protected:boolean}[]=[];
   const guard:TrailGuard|undefined=persistent&&(active||loading||draining)?{cx,cy,cw,ch,keys:new Set<string>()}:undefined;
   const protect=(x:number,y:number)=>guard?.keys.add(Math.round((x-cx)/cw)+','+Math.round((y-cy)/ch));
   const hasFortune=!isInstrument&&o.answer!==null&&!active&&!loading&&!draining;
   const surfaceText=isInstrument?instrumentStatus(live.current.state,draining,lang==='zh'):hasFortune&&o.answer!==null?answerPair(o.answer)[lang==='zh'?1:0]:'';
   const reveal=isInstrument?1:hasFortune?(still?1:clamp((now-o.at)/650,0,1)*clamp((backDot-.65)/.3,0,1)*Math.exp(-Math.hypot(p.vx,p.vy,p.vz)*.3)):0;
   const stress=p.active&&!still&&!tapePriority?Math.min(.035,Math.hypot(p.dx,p.dy)/R*.014)*(.75+.5*glow.pressure):0;
   const direction=Math.hypot(p.dx,p.dy)||1,axisX=Math.abs(p.dx)/direction,axisY=Math.abs(p.dy)/direction;
   const stretchX=1+stress*(axisX-.55*axisY),stretchY=1+stress*(axisY-.55*axisX);
   const ringText='LOCAL FIRST / 0x2A / FREE TO THINK / 010101 / ';const ringCount=orbital?(orbitGeometry?Math.floor(ringText.length*orbitGeometry.ring):still?ringText.length:Math.min(ringText.length,Math.floor(time*19))):0;
   const orbitGlyphs:{x:number;y:number;z:number;glyph:string;alpha:number}[]=[];
   if(orbital){for(let i=0;i<ringCount;i++){const a=i/ringText.length*Math.PI*2+(still?0:Math.max(0,time-ringText.length/19)*.23),radius=1+(orbitGeometry?.ring??1)*.63;const u=Math.cos(a)*radius,v=Math.sin(a)*radius;const world=forwardRotate(p.q,u*.94-v*.19,u*.34+v*.52,v*.83);const [x,y,z]=world;if(x*x+y*y<1&&z<Math.sqrt(1-x*x-y*y))continue;orbitGlyphs.push({x,y,z,glyph:ringText[i],alpha:clamp(.54+z*.20,.25,.94)*clamp((ringCount-i)*.7,0,1)});}orbitGlyphs.sort((a,b)=>a.z-b.z);c!.dataset.ringExtent=String(Math.max(R,...orbitGlyphs.map(g=>Math.hypot(g.x,g.y)*R)));}
   const drawRing=(front:boolean)=>{ctx.save();ctx.font='600 '+clamp(R*.105,8,14)+'px '+textureFont;ctx.fillStyle=accent;for(const g of orbitGlyphs){if((g.z>=0)!==front)continue;ctx.globalAlpha=g.alpha;ctx.fillText(g.glyph,cx+g.x*R,cy+g.y*R);}ctx.restore();};
   if(orbital)drawRing(false);
   // The open ball uses two material bowls; once shut the ordinary sphere owns the latch glint.
   // A latch that was hidden by a page turn or a scene handoff is dropped, not postponed: otherwise its tail shows up as a stray flash of the
   // seam when the new page has settled (article to writing).
   if(owner&&openNow===0&&(handedOver||routeFrozen))topic.latchAt=-1e9;
   const latch=owner&&openNow===0&&!handedOver&&!routeFrozen?clamp(1-(now-topic.latchAt)/800,0,1):0;
   const sculpted=owner&&!isInstrument&&openNow>0;
   const sculpture=sculpted?sculptureFor(topic.sculpture):null,bowl=sculpted&&sculpture?bowlLayout(w,h,R,openNow,drawn):null,Re=bowl?bowl.radius:R;
   const reachX=Re*1.10+(bowl?bowl.reachX:0),reachY=Re*1.10+(bowl?bowl.reachY:0);
   const startX=cx-Math.ceil(reachX/cw)*cw,endX=cx+reachX,startY=cy-Math.ceil(reachY/ch)*ch,endY=cy+reachY;
   ctx.fillStyle=ink;
   const lit=persistent?Math.floor(bootLevel()):11,drawnInverse=inverseMatrix(drawn),objectPoint=[0,0,0];
   let ri=-1;
   const hasFortuneNow=hasFortune,bowls=bowl?makeBowls(bowl,drawn):[];
   if(bowl)fillOpenBall(cells,{cx,cy,cw,ch,startX,endX,startY,endY,layout:bowl,bowls,object:objectPose(sculpture!,topic.s.turn),sculpture:sculpture!,clock:still?0:time,lightShift,ink,accent,rimAlpha:clamp(openNow*14,0,1),open:openNow,hasFortune:hasFortuneNow});
   else for(let y=startY;y<endY;y+=ch){ri++;let ci=-1;for(let x=startX;x<endX;x+=cw){ci++;
    const sx=(x-cx)/(R*stretchX),sy=(y-cy)/(R*stretchY),rr=sx*sx+sy*sy;if(rr>=1)continue;
    const z=Math.sqrt(1-rr),o=applyMatrix(drawnInverse,sx,sy,z,objectPoint);
    // The contact glint is a light on the curved surface.
    const contactSpec=glow.light*.44*Math.exp(-((sx-glow.px)**2+(sy-glow.py)**2)*5.5);
    // The closing glint is evaluated on the same inverse-rotated material point.
    // It is not a line painted in screen space, and it can rotate out of view.
    if(latch>.01&&Math.abs(o[0])<SHELL_SEAM_WIDTH){cells.push({x,y,glyph:'=',alpha:latch*.8,color:accent,slot:-1,r:ri,c:ci});continue;}
    const material=sampleBallMaterial(sx,sy,z,o[0],o[1],o[2],lightShift,contactSpec);
    const {disc,windowFace,rim,triangleEdge}=material;
    const shown=windowFace?windowGlyph(material,isInstrument,hasFortune):material.glyph;
    // After boot the ball warms from blank to full density: glyphs denser than the current level are capped.
    const glyph=lit<11&&!windowFace?dimGlyph(shown,lit):shown;
    const rimLevel=isInstrument&&loading ? .26+.70*loadRim(-o[0],o[1],model.loadProgress):.60+.28*aimProgress;
    const alpha=windowFace?(rim ? rimLevel : triangleEdge ? .58+.22*aimProgress : .26):material.alpha;
    // Keep the projected tape address stable as the sphere rotates. The
    // number disc and window are physical occluders, not deleted tape slots.
    // A token behind either is hidden, then reappears on the ordinary shell.
    const protectedSurface=disc||windowFace;
    if(protectedSurface)protect(x,y);
    const slot=tapePriority||!protectedSurface?slots.length:-1;
    if(slot>=0)slots.push({x,y,alpha:tapePriority?clamp(.66+z*.32,.65,1):alpha,protected:protectedSurface});
    cells.push({x,y,glyph,alpha,color:windowFace?accent:ink,slot,r:ri,c:ci});
   }}
   const windowTexture={text:surfaceText,lang,instrument:isInstrument,reveal,font:textFont};
   if(!bowl&&(persistent||!isInstrument))rememberSurface(c!,{radius:R,size,cellWidth:cw,font:textureFont,instrument:isInstrument,hasFortune,window:windowTexture,ring:orbital?orbitGlyphs.map(g=>({...g})):undefined,cells:cells.map(({x,y,glyph,alpha,color})=>({x:x-cx,y:y-cy,glyph,alpha,color}))});
   f.capacity=slots.length;c!.dataset.tapeCapacity=String(f.capacity);
   if(draining)f.head=drainHead(f.endHead,f.count,f.capacity,drain);
   // Position glyphs by absolute sequence number rather than hashing or re-shuffling.
   // Fractional positions slide inside a row; at a wrap, a pair of short fades preserves
   // the left-to-right reading order without a glyph flying across the entire sphere.
   const coverage=new Float32Array(slots.length);
   const moving:{glyph:string;x:number;y:number;alpha:number}[]=[];
   if((active||draining)&&glyphs.length&&slots.length){
    const first=f.count-glyphs.length;
    for(let j=0;j<glyphs.length;j++){
     if(tapePriority){
      const index=visibleTapeCell(first+j,f.head,slots),cell=slots[index];
      if(cell){coverage[index]=1;protect(cell.x,cell.y);moving.push({glyph:glyphs[j],x:cell.x,y:cell.y,alpha:cell.alpha});}
      continue;
     }
     const pos=tapePosition(first+j,f.head,slots.length),lo=Math.floor(pos),hi=lo+1,t=pos-lo;
     if(pos<=-1||pos>=slots.length)continue;
     const a=slots[lo],b=slots[hi],wa=1-t,wb=t;
     if(a)coverage[lo]=Math.min(1,coverage[lo]+wa);
     if(b)coverage[hi]=Math.min(1,coverage[hi]+wb);
     if(a&&b&&Math.abs(a.y-b.y)<ch*.25&&b.x-a.x<cw*1.6){
      moving.push({glyph:glyphs[j],x:a.x+(b.x-a.x)*t,y:a.y,alpha:a.alpha+(b.alpha-a.alpha)*t});
     }else{
      if(a&&wa>.01)moving.push({glyph:glyphs[j],x:a.x,y:a.y,alpha:a.alpha*wa});
      if(b&&wb>.01)moving.push({glyph:glyphs[j],x:b.x,y:b.y,alpha:b.alpha*wb});
     }
    }
   }
   // Same-colour, same-opacity cells are drawn as one row string: identical pixels, a fraction of the text calls.
   // A zero-width non-joiner between cells stops the font from fusing neighbours into ligatures.
   {
    const cols=Math.ceil((endX-startX)/cw)+1,groups=new Map<string,{color:string;alpha:number;rows:Map<number,string[]>}>();
    for(const cell of cells){
     if(cell.glyph===' ')continue;
     const a=cell.alpha*(cell.slot>=0?1-coverage[cell.slot]:1);if(a<=.01)continue;
     if(cell.glyph.length!==1||cell.glyph.charCodeAt(0)>126){ctx.fillStyle=cell.color;ctx.globalAlpha=a;ctx.fillText(cell.glyph,cell.x,cell.y,cw*1.02);continue;}
     const q=Math.max(1,Math.round(a*24)),key=cell.color+q;let g=groups.get(key);if(!g){g={color:cell.color,alpha:q/24,rows:new Map()};groups.set(key,g);}
     let row=g.rows.get(cell.r);if(!row){row=new Array(cols).fill(' ');g.rows.set(cell.r,row);}row[cell.c]=cell.glyph;
    }
    ctx.textAlign='left';
    for(const g of groups.values()){ctx.fillStyle=g.color;ctx.globalAlpha=g.alpha;for(const [r,row] of g.rows){
     // Split each row at wide gaps so no call shapes long runs of blanks.
     const y=startY+r*ch;let from=-1,gap=0;
     for(let i=0;i<=row.length;i++){
      const blank=i===row.length||row[i]===' ';
      if(!blank){if(from<0)from=i;gap=0;}
      else if(from>=0&&(++gap>5||i===row.length)){const to=i-gap+1;ctx.fillText(row.slice(from,to).join('‌'),startX-cw/2+from*cw,y);from=-1;gap=0;}
     }
    }}
    ctx.textAlign='center';
   }
   ctx.fillStyle=ink;
   for(const g of moving){ctx.globalAlpha=g.alpha;ctx.fillText(g.glyph,g.x,g.y,cw*1.02);}
   // The answer is itself a spherical texture. Each letter sits on the back
   // hemisphere, rotates with the ball, and is foreshortened by its surface tangent.
   // No HTML panel, billboard or background is drawn over the canvas.
   let painted=0;
   if(bowl){for(const H of bowls)painted+=drawBallWindow(ctx,windowTexture,H.wq,cx+H.ux*Re,cy+H.uy*Re,Re,accent,1,1,1,keepForBowl(bowl,H,drawn));}
   else painted=drawBallWindow(ctx,windowTexture,drawn,cx,cy,R,accent,stretchX,stretchY);
   c!.dataset.oraclePainted=String(isInstrument?0:painted);
   c!.dataset.statusPainted=String(isInstrument?painted:0);
   c!.dataset.modelWindow=isInstrument?surfaceText:'';
   c!.dataset.loadProgress=String(model.loadProgress);
   c!.dataset.tapeVisible=String(moving.length);
   if(orbital){drawRing(true);c!.dataset.ringTyped=String(ringCount);c!.dataset.ringVisible=String(orbitGlyphs.length);c!.dataset.ringPose=p.q.map(v=>v.toFixed(3)).join(',');}
   // Sparse character shadow, anchored to the ball instead of emitted particles.
   ctx.fillStyle=ink;for(let i=orbital?17:-16;i<=16;i++){const f=1-(i/17)**2;ctx.globalAlpha=f*.17;ctx.fillText(i%4===0?':':'.',cx+i*Re/21,Math.min(h-5,cy+Re*1.10));}
   ctx.globalAlpha=1;
   c!.dataset.streamPhase=active?'in':draining?'out':'idle';
   c!.dataset.oraclePhase=oracle.current.gate.revealed?'revealed':oracle.current.gate.since!==null?'aiming':'idle';
   if(owner){
    reportSealed(!bowl);
    c!.dataset.topic=bowl||topic.s.shown?topic.s.shown??'':'';c!.dataset.topicOpen=openNow.toFixed(3);if(openNow>.02)c!.dataset.topicStill='1';else delete c!.dataset.topicStill;c!.dataset.topicRest=openEase(wantedLevel()).toFixed(3);c!.dataset.topicTurn=topic.s.turn.toFixed(4);c!.dataset.topicLatch=latch.toFixed(2);
    // The opened ball is lit: the page's backdrop ball rises toward full strength with the bowls, so what is inside can be read through the lines of text.
    const lift=(openNow*.55).toFixed(2),holder=c!.closest<HTMLElement>('.persistent-ball');if(holder&&holder.style.getPropertyValue('--topic-lift')!==lift)holder.style.setProperty('--topic-lift',lift);
    c!.dataset.seamNormal=shellSeamNormal(drawn).map(v=>v.toFixed(6)).join(',');
    c!.dataset.bowlFacing=bowl?bowlFacing(bowls):'';c!.dataset.topicRadius=Re.toFixed(1);c!.dataset.topicSplit=bowl?(bowl.vertical?'vertical':'horizontal'):'';
   }
   if(persistent){const reach=Math.max(R*1.25,(Number(c!.dataset.ringExtent)||0)+24);publishBallFrame(c!,guard,bowl?{x:0,y:0,w,h}:{x:cx-reach,y:cy-reach,w:reach*2,h:reach*2});}
   cost=cost*.75+(performance.now()-drawStart)*.25;c!.dataset.drawCost=cost.toFixed(1);
  }
  frame=requestAnimationFrame(draw);return()=>{persist();window.removeEventListener('pagehide',persist);cancelAnimationFrame(frame);clearTimeout(cue.current.timer);io.disconnect();mo.disconnect();};
 },[lang,orbital]);
 function touchSurface(e:{clientX:number;clientY:number;pointerType:string;pressure:number},node:HTMLCanvasElement){const r=node.getBoundingClientRect(),p=pose.current,g=contact.current;const x=(e.clientX-r.left-(displayCenter.current?.x??r.width/2+p.x))/Math.max(1,p.r),y=(e.clientY-r.top-(displayCenter.current?.y??r.height*.49+p.y))/Math.max(1,p.r);g.x=clamp(x,-1,1);g.y=clamp(y,-1,1);g.pressure=e.pointerType==='mouse' ? .5:clamp(e.pressure||.5,0,1);g.target=contactGlow(x,y);return Math.hypot(x,y)<=(orbital?1.8:1.12);}
 function finish(cancelled=false){const p=pose.current;if(!p.active)return;if(!cancelled&&!instrument&&!orbital&&Math.hypot(p.dx,p.dy)>=8){armPortrait();markSpun();}p.active=false;manualUntil.current=performance.now()+1400;contact.current.target=0;const factor=cancelled||stop.current||matchMedia('(prefers-reduced-motion: reduce)').matches?0:releaseSpin(1,0,performance.now()-p.lastT).vx;p.vx*=factor;p.vy*=factor;p.vz*=factor;setDragging(false);setFeedback(lang==='zh'?'已釋放':'Released');}
 function rotateBy(x:number,y:number){if(decorative)return;markSpun();manualUntil.current=performance.now()+1600;suppressAim.current=false;if(!instrument&&!orbital)armPortrait();contact.current.target=0;interruptAim();const p=pose.current;p.reset=false;p.vx=0;p.vy=0;p.vz=0;p.q=roll(p.q,x,y);clickDial((x||-y)>0?Math.hypot(x,y):-Math.hypot(x,y));setFeedback(lang==='zh'?'已旋轉':'Rotated');}
 function reset(){if(decorative)return;manualUntil.current=performance.now()+1600;suppressAim.current=false;clearOracle();const p=pose.current;p.turnBack=instrument;p.reset=true;p.vx=0;p.vy=0;p.vz=0;setFeedback(lang==='zh'?'已復位':'Reset');}
 function alignFace(){if(decorative||rolling||pose.current.active)return;const p=pose.current,dot=inverseRotate(p.q,0,0,1)[2];if(!instrument&&!orbital)armPortrait();suppressAim.current=false;interruptAim();clearOracle();p.turnBack=Math.abs(dot)>.985?dot>=0:dot<0;p.reset=true;p.vx=0;p.vy=0;p.vz=0;manualUntil.current=performance.now()+1600;setFeedback(lang==='zh'?'正在對準':'Aligning');}
 const modelLabel={idle:lang==='zh'?'未載入':'not loaded',loading:lang==='zh'?'載入中':'loading',thinking:lang==='zh'?'生成中':'generating',ready:lang==='zh'?'就緒':'ready',error:lang==='zh'?'載入失敗':'error'}[state];
 return <div className={orbital?"ball-stage orbital-stage":"ball-stage"}>
  <canvas ref={canvas} className={'ball-canvas '+(dragging?'dragging':'')} tabIndex={decorative?-1:0} role="img" aria-label={lang==='zh'?'可旋轉的三維 ASCII 八號球':'Interactive 3D ASCII eight ball'} aria-describedby={decorative||instrument||orbital?undefined:cueHelp} onFocus={e=>setKeys(e.currentTarget.matches(':focus-visible'))} onBlur={()=>setKeys(false)}
   onKeyDown={e=>{if(decorative)return;const keys:Record<string,[number,number]>={ArrowLeft:[-.34,0],ArrowRight:[.34,0],ArrowUp:[0,-.34],ArrowDown:[0,.34]};if(keys[e.key]){e.preventDefault();rotateBy(...keys[e.key]);}if(e.key==='Home'){e.preventDefault();reset();}if(e.key==='Enter'){e.preventDefault();alignFace();}}}
   onDoubleClick={e=>{if(decorative||performance.now()-(tap.current?.at??-Infinity)<400)return;if(touchSurface({...e,pointerType:'mouse',pressure:.5,clientX:e.clientX,clientY:e.clientY},e.currentTarget)){alignFace();contact.current.target=0;}}}
   onPointerDown={e=>{if(decorative||e.button!==0||!e.isPrimary)return;const p=pose.current;if(p.active||!touchSurface(e,e.currentTarget))return;if(p.rollStart){p.rollStart=0;p.rollSettling=false;setRolling(false);}suppressAim.current=false;interruptAim();p.reset=false;p.active=true;p.id=e.pointerId;p.lastX=e.clientX;p.lastY=e.clientY;p.lastT=performance.now();p.dx=0;p.dy=0;p.vx=0;p.vy=0;p.vz=0;setDragging(true);setFeedback(lang==='zh'?'旋轉中':'Rolling by hand');e.currentTarget.setPointerCapture(e.pointerId);}}
   onPointerLeave={()=>{if(!pose.current.active)contact.current.target=0;if(cueRef.current)cueRef.current.dataset.over='';}}
   onPointerMove={e=>{if(decorative)return;const p=pose.current;if(p.active&&p.id!==e.pointerId)return;if(!p.active&&e.pointerType==='touch')return;
    const hit=touchSurface(e,e.currentTarget);e.currentTarget.style.cursor=p.active?'grabbing':hit?'grab':'default';if(cueRef.current)cueRef.current.dataset.over=hit&&e.pointerType==='mouse'?'1':'';if(!p.active)return;
    const native=e.nativeEvent,samples=native.getCoalescedEvents?.()??[],points=samples.length?samples:[native],now=performance.now(),end=points[points.length-1].timeStamp;
    const rect=e.currentTarget.getBoundingClientRect(),cx=rect.left+(displayCenter.current?.x??rect.width/2+p.x),cy=rect.top+(displayCenter.current?.y??rect.height*.49+p.y);
    for(const point of points){const at=Math.max(p.lastT+.1,Math.min(now,now+point.timeStamp-end)),dx=point.clientX-p.lastX,dy=point.clientY-p.lastY,dt=(at-p.lastT)/1000;
     const tp=topicRef.current;
     if(persistent&&tp.s.open>.05){
      // An open ball is still: the shell stays put and only the page's scroll turns the sculpture. A drag does nothing, so no cursor spins the art.
     }else{
     const delta=trackballDelta((p.lastX-cx)/p.r,(p.lastY-cy)/p.r,(point.clientX-cx)/p.r,(point.clientY-cy)/p.r);p.q=applyAngular(p.q,delta);[p.vx,p.vy,p.vz]=sampleAngular([p.vx,p.vy,p.vz],delta,dt);}p.dx+=dx;p.dy+=dy;p.lastX=point.clientX;p.lastY=point.clientY;p.lastT=at;}
   }}
   onPointerUp={e=>{const p=pose.current;if(e.pointerId===p.id){const short=p.active&&Math.hypot(p.dx,p.dy)<9;finish();e.currentTarget.style.cursor='grab';if(e.pointerType==='touch'&&short){const now=performance.now(),previous=tap.current;if(previous&&now-previous.at<380&&Math.hypot(e.clientX-previous.x,e.clientY-previous.y)<35){alignFace();tap.current={at:now,x:Infinity,y:Infinity};}else tap.current={at:now,x:e.clientX,y:e.clientY};}}}} onPointerCancel={e=>{if(e.pointerId===pose.current.id)finish(true);}} onLostPointerCapture={e=>{if(e.pointerId===pose.current.id)finish(true);}}/>
  <span className="sr-only" role="status">{instrument?modelLabel:fortune!==null?answerPair(fortune)[lang==='zh'?1:0]:''}</span>
  {!orbital&&<div className="ball-controls" data-engaged={spun||touched?'1':'0'}><span>{instrument?(lang==='zh'?'本地 AI':'local AI'):(lang==='zh'?'八號球 / ASCII':'8ball / ASCII')}</span><div className="ball-actions"><button onClick={()=>rotateBy(-.55,0)} aria-label={lang==='zh'?'左轉':'Rotate left'} disabled={rolling}>[&lt;]</button><button onClick={()=>rotateBy(.55,0)} aria-label={lang==='zh'?'右轉':'Rotate right'} disabled={rolling}>[&gt;]</button><button onClick={()=>{setTouched(true);reset();}} disabled={rolling} aria-label={instrument?(lang==='zh'?'查看模型狀態':'Show model status'):undefined}>{instrument?(lang==='zh'?'狀態':'status'):(lang==='zh'?'復位':'reset')}</button><button aria-pressed={paused} onClick={()=>{setTouched(true);setPaused(v=>!v);}}>{paused?(lang==='zh'?'繼續':'resume'):(lang==='zh'?'暫停':'pause')}</button></div></div>}
  {!orbital&&!instrument&&<div ref={cueRef} className="spin-cue" aria-hidden="true" data-spun={spun?'1':'0'} data-keys={keys?'1':'0'} data-dragging={dragging?'1':'0'} data-paused={paused?'1':'0'}>
   <span className="spin-cue-end" data-side="l">&lt;</span>
   <span className="spin-cue-drum"><span className="spin-cue-ticks">{'. : '.repeat(10)}</span><i className="spin-cue-needle"/></span>
   <span className="spin-cue-end" data-side="r">&gt;</span>
   <span className="spin-cue-label">{keys?(lang==='zh'?'方向鍵轉動':'arrow keys to turn'):(lang==='zh'?'拖曳旋轉':'drag to spin')}</span>
  </div>}
  {!orbital&&!instrument&&<span id={cueHelp} className="sr-only">{lang==='zh'?'拖曳旋轉。使用鍵盤時，方向鍵轉動，Enter 對準最近的面，Home 復位。':'Drag to spin. With a keyboard, arrow keys turn it, Enter aligns the nearest face, Home resets.'}</span>}
  {!orbital&&!instrument&&<p className="ball-help" aria-live="polite">{paused?(lang==='zh'?'已暫停':'paused'):dragging?feedback:hint==='aiming'?(lang==='zh'?'正在對準…':'aligning…'):hint==='spinning'?(lang==='zh'?'慣性旋轉中':'coasting'):fortune!==null?(answerPair(fortune)[0]==='42'?<a className="ball-byte" href="#/writing/.answer">0x2A · 101010</a>:seasonNote(fortune,lang==='zh')??(lang==='zh'?'答案已浮現於球面':'answer revealed on surface')):(spun?(lang==='zh'?'翻向背面，短暫停留即可查看答案':'turn toward the window · pause briefly'):'')}</p>}
 </div>;
}
